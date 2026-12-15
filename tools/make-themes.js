#!/usr/bin/env node
'use strict';
/**
 * make-themes.js - builds themes/bundles.json (the ready-made light + dark theme bundles).
 *
 * Run it only when you change a bundle's recipe:   node tools/make-themes.js
 * The engines never run this maths: they just read the finished hex colours from themes/bundles.json,
 * so the PHP and Node builds stay byte-identical. tests/theme-contrast.js checks every bundle again.
 *
 * Colours are picked in OKLCH (even lightness steps for every hue), then pushed lighter or darker until
 * the contrast rules are met (WCAG 2.2 AA: 4.5:1 for text, 3:1 for the focus ring).
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'vx.config.json'), 'utf8')).theme;

// ------------------------------------------------------------------ colour maths
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const fromLin = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
function oklchToLinear(L, C, H) {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ];
}
const inGamut = (rgb) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);
function maxChroma(L, H, cap) {
  if (inGamut(oklchToLinear(L, cap, H))) return cap;
  let lo = 0, hi = cap;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (inGamut(oklchToLinear(L, mid, H))) lo = mid; else hi = mid; }
  return lo;
}
function hex(L, C, H) {
  const c = maxChroma(L, H, C);
  const rgb = oklchToLinear(L, c, H).map((v) => Math.round(Math.min(1, Math.max(0, fromLin(Math.min(1, Math.max(0, v))))) * 255));
  return '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
}
function lum(h) {
  const n = parseInt(h.slice(1), 16);
  return 0.2126 * toLin((n >> 16) / 255) + 0.7152 * toLin(((n >> 8) & 255) / 255) + 0.0722 * toLin((n & 255) / 255);
}
function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

/** Walk the lightness until test(hex) passes; dir -1 = darker, +1 = lighter. */
function search(from, to, step, make, test) {
  const dir = to > from ? 1 : -1;
  for (let L = from; dir > 0 ? L <= to + 1e-9 : L >= to - 1e-9; L += dir * step) {
    const h = make(L);
    if (test(h)) return h;
  }
  throw new Error('no colour found');
}

// ------------------------------------------------------------------ recipes
// hue = primary hue (OKLCH degrees); sec / acc = [hue, chroma]; accent 'bright' uses dark text on the fill
const RECIPES = [
  { name: 'slate',  label: 'Slate',  family: 'Calm',     harmony: 'monochromatic',       hue: 255, c: 0.045, sec: [255, 0.085], acc: [255, 0.17], accentMode: 'deep',   nc: 0.012 },
  { name: 'ocean',  label: 'Ocean',  family: 'Calm',     harmony: 'analogous',           hue: 225, c: 0.12,  sec: [255, 0.16],  acc: [195, 0.12], accentMode: 'deep',   nc: 0.014 },
  { name: 'forest', label: 'Forest', family: 'Calm',     harmony: 'analogous',           hue: 150, c: 0.13,  sec: [180, 0.10],  acc: [125, 0.13], accentMode: 'deep',   nc: 0.014 },
  { name: 'indigo', label: 'Indigo', family: 'Balanced', harmony: 'default palette',     hue: 277, c: 0.2,   sec: [240, 0.12],  acc: [355, 0.2],  accentMode: 'deep',   literal: true },
  { name: 'rose',   label: 'Rose',   family: 'Balanced', harmony: 'split-complementary', hue: 10,  c: 0.19,  sec: [220, 0.12],  acc: [160, 0.13], accentMode: 'deep',   nc: 0.016 },
  { name: 'teal',   label: 'Teal',   family: 'Balanced', harmony: 'split-complementary', hue: 190, c: 0.11,  sec: [345, 0.16],  acc: [55, 0.15],  accentMode: 'deep',   nc: 0.014 },
  { name: 'sunset', label: 'Sunset', family: 'Vibrant',  harmony: 'complementary',       hue: 45,  c: 0.17,  sec: [225, 0.11],  acc: [78, 0.16],  accentMode: 'bright', nc: 0.016 },
  { name: 'violet', label: 'Violet', family: 'Vibrant',  harmony: 'triadic',             hue: 300, c: 0.18,  sec: [180, 0.10],  acc: [62, 0.16],  accentMode: 'bright', nc: 0.016 },
  { name: 'citrus', label: 'Citrus', family: 'Vibrant',  harmony: 'triadic',             hue: 118, c: 0.15,  sec: [235, 0.13],  acc: [355, 0.19], accentMode: 'bright', nc: 0.016 },
];

const WHITE = '#ffffff';
const MIN = 4.7; // a little above 4.5 so rounding never matters

function lightPalette(r) {
  const H = r.hue, n = r.nc;
  const bg = hex(0.985, n, H), surface = WHITE, surface2 = hex(0.968, n * 1.2, H);
  const muted = hex(0.94, n * 1.5, H), border = hex(0.915, n * 1.5, H);
  const fg = hex(0.21, n * 2.2, H);
  const mutedFg = search(0.55, 0.30, 0.005, (L) => hex(L, n * 2.4, H), (h) => [bg, surface, surface2, muted].every((b) => contrast(h, b) >= MIN));
  const brand = (hue, c) => search(0.62, 0.28, 0.005, (L) => hex(L, c, hue), (h) => contrast(h, WHITE) >= MIN && contrast(h, bg) >= MIN && contrast(h, surface2) >= MIN);
  const primary = brand(r.hue, r.c), secondary = brand(r.sec[0], r.sec[1]);
  let accent, accentFg;
  if (r.accentMode === 'bright') {
    accentFg = fg;
    accent = search(0.58, 0.90, 0.005, (L) => hex(L, r.acc[1], r.acc[0]), (h) => contrast(h, fg) >= 6);
  } else {
    accentFg = WHITE;
    accent = brand(r.acc[0], r.acc[1]);
  }
  const ring = search(0.72, 0.40, 0.005, (L) => hex(L, r.c, r.hue), (h) => contrast(h, bg) >= 3.2 && contrast(h, surface) >= 3.2);
  return {
    bg, surface, 'surface-2': surface2, fg, muted, 'muted-fg': mutedFg, border, ring,
    primary, 'primary-fg': WHITE, secondary, 'secondary-fg': WHITE, accent, 'accent-fg': accentFg,
  };
}

function darkPalette(r, literalNeutrals) {
  const H = r.hue, n = (r.nc || 0.014) * 2.4;
  const N = literalNeutrals || {
    bg: hex(0.165, n, H), surface: hex(0.205, n, H), 'surface-2': hex(0.245, n, H),
    muted: hex(0.285, n, H), border: hex(0.325, n, H), fg: hex(0.94, n * 0.4, H),
  };
  const mutedFg = literalNeutrals ? literalNeutrals['muted-fg']
    : search(0.70, 0.92, 0.005, (L) => hex(L, n * 0.9, H), (h) => [N.bg, N.surface, N['surface-2'], N.muted].every((b) => contrast(h, b) >= MIN));
  const ink = N.bg; // dark text on the bright dark-mode fills
  const brand = (hue, c, from) => search(from, 0.93, 0.005, (L) => hex(L, c, hue), (h) => contrast(h, ink) >= MIN && contrast(h, N.bg) >= MIN && contrast(h, N['surface-2']) >= MIN && contrast(h, N.muted) >= MIN);
  const primary = brand(r.hue, r.c, 0.66), secondary = brand(r.sec[0], r.sec[1], 0.68), accent = brand(r.acc[0], r.acc[1], 0.72);
  const ring = search(0.60, 0.9, 0.005, (L) => hex(L, r.c, r.hue), (h) => contrast(h, N.bg) >= 3.2 && contrast(h, N.surface) >= 3.2);
  const semantic = (hue) => search(0.68, 0.93, 0.005, (L) => hex(L, 0.16, hue), (h) => contrast(h, ink) >= MIN && contrast(h, N.bg) >= MIN && contrast(h, N['surface-2']) >= MIN && contrast(h, N.muted) >= MIN);
  const out = {
    bg: N.bg, surface: N.surface, 'surface-2': N['surface-2'], fg: N.fg, muted: N.muted, 'muted-fg': mutedFg, border: N.border, ring,
    primary, 'primary-fg': ink, secondary, 'secondary-fg': ink, accent, 'accent-fg': ink,
  };
  for (const [k, hue] of [['success', 150], ['warning', 85], ['danger', 25], ['info', 235]]) { out[k] = semantic(hue); out[k + '-fg'] = ink; }
  return out;
}

// the existing default palette (kept exactly) and its dark neutrals
const DARK_NEUTRALS = (() => { const d = base.themes.dark.colors; return { bg: d.bg, surface: d.surface, 'surface-2': d['surface-2'], fg: d.fg, muted: d.muted, 'muted-fg': d['muted-fg'], border: d.border }; })();
const KEYS = ['bg', 'surface', 'surface-2', 'fg', 'muted', 'muted-fg', 'border', 'ring', 'primary', 'primary-fg', 'secondary', 'secondary-fg', 'accent', 'accent-fg'];

const bundles = {};
for (const r of RECIPES) {
  let light;
  if (r.literal) { light = {}; for (const k of KEYS) light[k] = base.colors[k]; }
  else light = lightPalette(r);
  const dark = darkPalette(r, r.literal ? DARK_NEUTRALS : null);
  bundles[r.name] = { label: r.label, family: r.family, harmony: r.harmony, colors: light, dark: { colors: dark } };
}

const out = {
  _about: 'Ready-made light + dark theme bundles. Generated by tools/make-themes.js, checked by tests/theme-contrast.js. Use with `@theme ocean forest;` in input.css, or "bundles" in vx.config.json.',
  bundles,
};
fs.mkdirSync(path.join(ROOT, 'themes'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'themes', 'bundles.json'), JSON.stringify(out, null, 2) + '\n');
// the built-in dark theme = the default palette's dark (so plain `.dark` is accessible too)
fs.writeFileSync(path.join(ROOT, 'themes', 'base-dark.json'), JSON.stringify({ colors: bundles.indigo.dark.colors }, null, 2) + '\n');
console.log('wrote themes/bundles.json (' + Object.keys(bundles).length + ' bundles) and themes/base-dark.json');
for (const [n, b] of Object.entries(bundles)) {
  const L = b.colors, D = b.dark.colors;
  console.log(n.padEnd(7), 'light primary', L.primary, contrast(L.primary, WHITE).toFixed(2), '| dark primary', D.primary, contrast(D.primary, D.bg).toFixed(2), '| accent', L.accent, D.accent);
}
