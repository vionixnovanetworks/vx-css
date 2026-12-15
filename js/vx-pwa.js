'use strict';
/**
 * vx pwa: writes manifest.webmanifest, sw.js, offline.html, icons and a snippet of tags to paste into <head>.
 *   node bin/vx.js pwa [--out pwa] [--icon logo.png]
 * Settings come from the "pwa" section of vx.config.json. Same output as `php bin/vx pwa`.
 */
const fs = require('fs'); const path = require('path'); const zlib = require('zlib');
const DEF = { name: 'My App', shortName: '', description: '', startUrl: '/', scope: '/', display: 'standalone', themeColor: '#4f46e5', backgroundColor: '#ffffff', lang: 'en', version: '1', precache: ['/'], offlinePage: '/offline.html', queueMethods: ['POST', 'PUT', 'PATCH', 'DELETE'], networkOnly: ['^/api/auth', '^/logout'], shortcuts: [], icon: '' };
function merge(c) { const p = Object.assign({}, DEF, c || {}); if (!p.shortName) p.shortName = String(p.name).slice(0, 12); return p; }
function tpl(s, m) { return s.replace(/\{\{(\w+)\}\}/g, (a, k) => (k in m ? m[k] : a)); }
function hexRgb(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map((x) => x + x).join(''); const n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
let CT = null; function crc32(buf) { if (!CT) { CT = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CT[n] = c; } } let c = -1; for (let i = 0; i < buf.length; i++) c = CT[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
/** placeholder icon: coloured tile with a light disc. maskable = full bleed. Replace with your own logo (pwa.icon). */
function icon(n, bg, fg, maskable) {
  const raw = Buffer.alloc((n * 4 + 1) * n), B = hexRgb(bg), F = hexRgb(fg), rad = n * 0.22, R = n * (maskable ? 0.2 : 0.27), cx = n / 2, cy = n / 2;
  for (let y = 0; y < n; y++) { const row = y * (n * 4 + 1); raw[row] = 0; for (let x = 0; x < n; x++) {
    let a = 255; if (!maskable) { const dx = Math.max(rad - x - .5, 0, x + .5 - (n - rad)), dy = Math.max(rad - y - .5, 0, y + .5 - (n - rad)), d = Math.sqrt(dx * dx + dy * dy); a = Math.round(255 * Math.min(1, Math.max(0, rad - d + .5))); }
    const dd = Math.sqrt((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2), t = Math.min(1, Math.max(0, R - dd + .5)), o = row + 1 + x * 4;
    raw[o] = Math.round(B[0] + (F[0] - B[0]) * t); raw[o + 1] = Math.round(B[1] + (F[1] - B[1]) * t); raw[o + 2] = Math.round(B[2] + (F[2] - B[2]) * t); raw[o + 3] = a; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
function pngSize(buf) { return buf.length > 24 && buf.slice(1, 4).toString() === 'PNG' ? [buf.readUInt32BE(16), buf.readUInt32BE(20)] : null; }
function build(cfg, outDir, iconPath) {
  const p = merge(cfg.pwa), here = path.join(__dirname, 'pwa'), made = []; fs.mkdirSync(path.join(outDir, 'icons'), { recursive: true });
  const w = (f, d) => { const t = path.join(outDir, f); fs.writeFileSync(t, d); made.push(t); };
  let icons = [], src = iconPath || p.icon, big = null;
  if (src && fs.existsSync(src)) { const b = fs.readFileSync(src), s = pngSize(b); if (s && s[0] >= 512 && s[0] === s[1]) big = b; }
  if (big) { w('icons/icon-512.png', big); w('icons/icon-maskable-512.png', big); icons = [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]; }
  else { w('icons/icon-192.png', icon(192, p.themeColor, '#ffffff', false)); w('icons/icon-512.png', icon(512, p.themeColor, '#ffffff', false)); w('icons/icon-maskable-512.png', icon(512, p.themeColor, '#ffffff', true));
    icons = [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]; }
  const man = { name: p.name, short_name: p.shortName, description: p.description, start_url: p.startUrl, scope: p.scope, display: p.display, theme_color: p.themeColor, background_color: p.backgroundColor, lang: p.lang, icons };
  if (p.shortcuts && p.shortcuts.length) man.shortcuts = p.shortcuts;
  if (!man.description) delete man.description;
  w('manifest.webmanifest', JSON.stringify(man, null, 2) + '\n');
  const m = { NAME: p.name, VERSION: String(p.version), PRECACHE: JSON.stringify(p.precache), OFFLINE: p.offlinePage, METHODS: JSON.stringify(p.queueMethods), NETWORK_ONLY: JSON.stringify(p.networkOnly), THEME: p.themeColor, BG: p.backgroundColor, LANG: p.lang };
  w('sw.js', tpl(fs.readFileSync(path.join(here, 'sw.tpl.js'), 'utf8'), m)); w('offline.html', tpl(fs.readFileSync(path.join(here, 'offline.tpl.html'), 'utf8'), m));
  w('pwa-snippet.html', '<!-- paste inside <head> -->\n<link rel="manifest" href="/manifest.webmanifest">\n<meta name="theme-color" content="' + p.themeColor + '">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<link rel="apple-touch-icon" href="/icons/icon-192.png">\n\n<!-- on <html> or <body>: registers the worker -->\n<html data-vx-sw="/sw.js">\n\n<!-- anywhere in the page -->\n<div data-vx-offline hidden>You are offline. Changes are saved and will sync later.</div>\n<button data-vx-install hidden>Install app</button>\n');
  return made;
}
function cli(args) {
  const o = { out: 'pwa', icon: '' }; for (let i = 0; i < args.length; i++) { if (args[i] === '--out') o.out = args[++i]; else if (args[i] === '--icon') o.icon = args[++i]; }
  const cfg = JSON.parse(fs.readFileSync(path.resolve('vx.config.json'), 'utf8')); const made = build(cfg, path.resolve(o.out), o.icon ? path.resolve(o.icon) : '');
  made.forEach((f) => console.log('wrote ' + path.relative(process.cwd(), f))); console.log('\nCopy these files to your web root (the service worker must be served from the folder it controls).'); return 0;
}
module.exports = { build, cli, icon, merge };
