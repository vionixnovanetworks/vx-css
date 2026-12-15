// Builds example/showcase.html: ONE self-contained file (CSS and JS inlined) showing every component class, grouped.
// Usage: node tools/build-showcase.js
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), DIR = path.join(ROOT, 'example/showcase');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'vx.config.json'), 'utf8'));
let body = fs.readFileSync(path.join(DIR, 'body.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'css/components.css'), 'utf8') + fs.readFileSync(path.join(ROOT, 'css/pro.css'), 'utf8');
const all = [...new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.((?:vx-|liquid|neon|aurora|noise|border-spin|gradient-anim)[\w-]*)/g)].map((m) => m[1]))];
const bp = /-(sm|md|lg|xl|2xl)(-|$)/;
const GROUPS = { buttons: ['vx-btn'], choices: ['vx-check', 'vx-switch'], inputs: ['vx-input', 'vx-field', 'vx-label', 'vx-hint', 'vx-textarea'], selects: ['vx-select', 'vx-range'], groups: ['vx-input-group', 'vx-floating', 'vx-valid', 'vx-invalid', 'vx-was', 'vx-has-validation'], badges: ['vx-badge', 'vx-avatar', 'vx-chip', 'vx-tag', 'vx-kbd'], alerts: ['vx-alert', 'vx-callout', 'vx-toast'], cards: ['vx-card'], lists: ['vx-list-group'], tables: ['vx-table'], sidebar: ['vx-sidebar'], slider: ['vx-carousel', 'vx-slide'], kits2: ['vx-hl', 'vx-widget', 'vx-map', 'vx-masonry', 'vx-spark', 'vx-player', 'vx-codeedit', 'vx-pdf', 'vx-rv'], scrollbars: ['vx-scrollbar', 'vx-scroll-area'], navigation: ['vx-nav', 'vx-tab', 'vx-breadcrumb', 'vx-page', 'vx-pagination'], dropdowns: ['vx-dropdown', 'vx-dropup', 'vx-dropend', 'vx-dropstart', 'vx-menu'], overlays: ['vx-modal', 'vx-drawer', 'vx-tip', 'vx-popover'], disclosure: ['vx-accordion', 'vx-collapse'], feedback: ['vx-progress', 'vx-spinner', 'vx-skeleton', 'vx-placeholder'], layout: ['vx-container', 'vx-row', 'vx-col', 'vx-g-', 'vx-gx', 'vx-gy', 'vx-offset'], typography: ['vx-display', 'vx-h1', 'vx-h2', 'vx-h3', 'vx-h4', 'vx-h5', 'vx-h6', 'vx-lead', 'vx-mark', 'vx-blockquote', 'vx-list-unstyled', 'vx-list-inline', 'vx-img', 'vx-figure', 'vx-ratio', 'vx-focus-ring', 'vx-icon-link', 'vx-stretched', 'vx-vr', 'vx-clearfix', 'vx-initialism', 'vx-code'], effects: ['vx-liquid', 'vx-neon', 'vx-aurora', 'vx-noise', 'vx-border-spin', 'vx-gradient-anim'] };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const nav = []; let total = 0;
body = body.replace(/<section id="(\w+)" data-title="([^"]+)">/g, (m, id, title) => {
  const pre = GROUPS[id] || []; const norm = (c) => c.replace(/^vx-/, 'vx-');
  const list = all.filter((c) => pre.some((p) => (p.endsWith('-') || /^vx-(g|gx|gy)/.test(p) ? c.startsWith(p) : c === p || c.startsWith(p + '-'))) && !bp.test(c));
  const n = list.length; total += n; nav.push([id, title]);
  return '<section id="' + id + '"><div class="sec-head"><h2>' + title + '</h2><span class="count">' + n + ' classes</span></div>' +
    '<details class="chips"><summary>All classes in this group</summary><div class="chip-list">' + list.map((c) => '<code>' + esc(c) + '</code>').join('') + '</div></details>';
});
const page = (css1, js1) => '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>vx-css showcase</title>\n<style>' + css1 + '</style>\n' +
  '<script>try{var d=localStorage.getItem("vx-dark");if(d==="1"||(d===null&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}</script></head>\n<body class="bg-bg text-fg">\n' +
  '<header class="top"><div class="top-in"><strong class="brand">vx-css showcase</strong><span class="sub">' + nav.length + ' groups · ' + total + ' component classes</span><button class="vx-btn vx-btn-sm" id="dk" type="button">Dark</button></div>' +
  '<nav class="pills">' + nav.map(([i, t]) => '<a href="#' + i + '">' + t + '</a>').join('') + '</nav></header>\n<main>\n' + body + '\n</main>\n<footer>vx-css · every group is live: tap, type and resize.</footer>\n<script>' + js1 + '</script>\n<script>(function(){var b=document.getElementById("dk");b.onclick=function(){var d=document.documentElement.classList.toggle("dark");try{localStorage.setItem("vx-dark",d?"1":"0")}catch(e){}}})()</script>\n</body></html>\n';
const chrome = '\nbody{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}.top{position:sticky;top:0;z-index:40;background:var(--vx-color-bg);border-bottom:1px solid var(--vx-color-border)}.top-in{display:flex;align-items:center;gap:.75rem;padding:.6rem 1rem;max-width:72rem;margin:0 auto}.brand{font-size:1.05rem}.sub{flex:1;font-size:.8rem;opacity:.65}.pills{display:flex;gap:.4rem;overflow-x:auto;padding:.4rem 1rem .6rem;max-width:72rem;margin:0 auto;scrollbar-width:none}.pills a{white-space:nowrap;padding:.3rem .7rem;border-radius:9999px;background:var(--vx-color-surface-2);color:var(--vx-color-fg);font-size:.8rem;text-decoration:none}.pills a:hover{background:var(--vx-color-primary);color:var(--vx-color-primary-fg)}main{max-width:72rem;margin:0 auto;padding:1rem}section{padding:1.2rem 0 1.6rem;border-bottom:1px solid var(--vx-color-border);scroll-margin-top:7rem}.sec-head{display:flex;align-items:baseline;gap:.75rem;margin-bottom:.4rem}.sec-head h2{font-size:1.4rem;font-weight:700;margin:0}.count{font-size:.75rem;opacity:.6}section h3{font-size:.85rem;text-transform:uppercase;letter-spacing:.05em;opacity:.6;margin:1.1rem 0 .5rem}.row-wrap{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center}.chips{margin:.2rem 0 1rem;font-size:.8rem}.chips summary{cursor:pointer;opacity:.7}.chip-list{display:flex;flex-wrap:wrap;gap:.3rem;margin-top:.5rem}.chip-list code{background:var(--vx-color-surface-2);padding:.15rem .45rem;border-radius:.4rem;font-size:.72rem}footer{text-align:center;padding:2rem 1rem;font-size:.8rem;opacity:.6}\n';
// build CSS from the page itself
const tmp = path.join(DIR, '_scan.html'); fs.writeFileSync(tmp, page('', ''));
const out = path.join(DIR, '_vx.css');
const cfg = Object.assign({}, CONFIG, { content: ['example/showcase/_scan.html'], output: 'example/showcase/_vx.css', minify: true, layers: true, safelist: ['bg-primary', 'bg-success', 'bg-danger', 'bg-warning'] });
const cp = path.join(ROOT, '.vx.showcase.config.json'); fs.writeFileSync(cp, JSON.stringify(cfg));
const r = spawnSync(process.execPath, [path.join(ROOT, 'bin/vx.js'), 'build', '--config=' + cp], { cwd: ROOT, encoding: 'utf8' }); fs.rmSync(cp, { force: true });
if (r.status) { console.error(r.stdout + r.stderr); process.exit(1); }
const vx = fs.readFileSync(out, 'utf8'); const min = path.join(DIR, '_vx.min.css'); if (fs.existsSync(min)) fs.rmSync(min);
const pro = fs.readFileSync(path.join(ROOT, 'css/pro.css'), 'utf8');
const ui = (fs.readFileSync(path.join(ROOT, 'dist/vx.ui.js'), 'utf8') + '\n' + fs.readFileSync(path.join(ROOT, 'dist/vx.pro.js'), 'utf8')).replace(/<\/script/gi, '<\\/script');
fs.writeFileSync(path.join(ROOT, 'example/showcase.html'), page(vx + '\n' + pro + chrome, ui));
for (const f of ['_scan.html', '_vx.css']) fs.rmSync(path.join(DIR, f), { force: true });
console.log('example/showcase.html', (fs.statSync(path.join(ROOT, 'example/showcase.html')).size / 1024) | 0, 'KB;', nav.length, 'groups,', total, 'classes listed');
