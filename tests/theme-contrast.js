'use strict';
// Every ready-made theme bundle (and the plain default + `.dark`) must pass WCAG 2.2 AA, in light and in dark.
// The same cascade the browser applies is rebuilt here: default colours, then the dark theme, then the bundle, then the bundle's dark colours.
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'vx.config.json'), 'utf8'));
const lib = JSON.parse(fs.readFileSync(path.join(root, 'themes', 'bundles.json'), 'utf8')).bundles;
const base = cfg.theme.colors, baseDark = cfg.theme.themes.dark.colors;

const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const lum = (h) => { const n = parseInt(h.slice(1), 16); return 0.2126 * lin((n >> 16) / 255) + 0.7152 * lin(((n >> 8) & 255) / 255) + 0.0722 * lin((n & 255) / 255); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

const failures = [];
function need(label, a, b, min) {
  const r = ratio(a, b);
  if (r < min) failures.push(label + ': ' + a + ' on ' + b + ' = ' + r.toFixed(2) + ' (needs ' + min + ')');
}
function check(name, mode, c) {
  const t = name + ' ' + mode;
  for (const surf of ['bg', 'surface', 'surface-2']) {
    need(t + ' text on ' + surf, c.fg, c[surf], 4.5);
    need(t + ' muted text on ' + surf, c['muted-fg'], c[surf], 4.5);
  }
  need(t + ' muted text on muted', c['muted-fg'], c.muted, 4.5);
  for (const k of ['primary', 'secondary', 'accent', 'success', 'warning', 'danger', 'info']) need(t + ' ' + k + ' button text', c[k + '-fg'], c[k], 4.5);
  for (const k of ['primary', 'secondary']) { // used as link / text colour
    need(t + ' ' + k + ' as text on bg', c[k], c.bg, 4.5);
    need(t + ' ' + k + ' as text on surface', c[k], c.surface, 4.5);
  }
  if (mode === 'dark') for (const k of ['success', 'warning', 'danger', 'info']) need(t + ' ' + k + ' as text on bg', c[k], c.bg, 4.5);
  need(t + ' focus ring on bg', c.ring, c.bg, 3);
  need(t + ' focus ring on surface', c.ring, c.surface, 3);
  need(t + ' primary button against the page', c.primary, c.bg, 3);
}

// the plain default and the plain `.dark`
check('default', 'light', base);
check('default', 'dark', Object.assign({}, base, baseDark));

assert.strictEqual(Object.keys(lib).length, 9, 'nine bundles');
for (const [name, b] of Object.entries(lib)) {
  assert.ok(b.colors && b.dark && b.dark.colors, name + ' has light and dark colours');
  const light = Object.assign({}, base, b.colors);
  const dark = Object.assign({}, base, baseDark, b.colors, b.dark.colors); // the order the CSS rules apply in
  check(name, 'light', light);
  check(name, 'dark', dark);
  // the dark section must be complete, so no light neutral can leak into dark mode
  for (const k of ['bg', 'surface', 'surface-2', 'fg', 'muted', 'muted-fg', 'border', 'ring', 'primary', 'primary-fg', 'secondary', 'secondary-fg', 'accent', 'accent-fg', 'success', 'success-fg', 'warning', 'warning-fg', 'danger', 'danger-fg', 'info', 'info-fg']) {
    assert.ok(b.dark.colors[k], name + ' dark is missing ' + k);
  }
}
if (failures.length) { console.log(failures.join('\n')); console.log(failures.length + ' contrast failure(s)'); process.exit(1); }
console.log('theme contrast: default + ' + Object.keys(lib).length + ' bundles pass in light and dark (AA 4.5:1 text, 3:1 focus ring)');
