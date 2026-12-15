// Builds example/showcase_java.html: ONE self-contained file with a live demo of every JavaScript kit.
// The demos come straight from the docs examples (docs/src/kits/*.md and the interactive component pages), so they stay in sync.
// Usage: node tools/build-showcase-js.js
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), DIR = path.join(ROOT, 'example/showcase-js');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'vx.config.json'), 'utf8'));
const SKIP = new Set(['overview', 'ajax', 'pwa', 'crud', 'blocks', 'admin']);
const EXTRA = [['components/modal', 'Modal'], ['components/disclosure', 'Collapse and accordion'], ['components/dropdown-extra', 'Dropdown extras'], ['components/navigation', 'Tabs and navigation'], ['components/feedback', 'Toast and tooltip']];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function parse(file, onlyJs) {
  const t = fs.readFileSync(file, 'utf8'); const fm = /^---\n([\s\S]*?)\n---\n/.exec(t); const meta = {};
  if (fm) fm[1].split('\n').forEach((l) => { const m = /^(\w+):\s*(.*)$/.exec(l); if (m) meta[m[1]] = m[2]; });
  const body = fm ? t.slice(fm[0].length) : t, demos = []; let head = '', note = '';
  const lines = body.split('\n'); let i = 0, buf = [];
  while (i < lines.length) {
    const l = lines[i], h = /^#{2,3}\s+(.+)/.exec(l), f = /^```example\b(.*)$/.exec(l);
    if (h) { head = h[1].replace(/`/g, ''); buf = []; }
    else if (f) { let j = i + 1, code = []; while (j < lines.length && !/^```\s*$/.test(lines[j])) code.push(lines[j++]); const src = code.join('\n'); if (!onlyJs || /data-vx-/.test(src)) demos.push({ head, src, note: buf.join(' ').replace(/`/g, '').slice(0, 260) }); i = j; buf = []; }
    else if (l.trim() && !/^[|:>\-]/.test(l) && !/^```/.test(l)) buf.push(l.trim());
    i++;
  }
  return { meta, demos };
}
const groups = [];
for (const f of fs.readdirSync(path.join(ROOT, 'docs/src/kits')).sort()) {
  const id = f.replace(/\.md$/, ''); if (SKIP.has(id)) continue; const p = parse(path.join(ROOT, 'docs/src/kits', f), false);
  if (p.demos.length) groups.push({ id: 'k-' + id, title: p.meta.title || id, demos: p.demos });
}
for (const [rel, title] of EXTRA) { const p = parse(path.join(ROOT, 'docs/src', rel + '.md'), true); if (p.demos.length) groups.push({ id: 'c-' + rel.split('/')[1], title, demos: p.demos }); }
// every id on the page must be unique, so rename duplicates and the references to them
const seen = {}; let n = 0, ids = 0;
for (const g of groups) for (const d of g.demos) {
  const mine = [...d.src.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  mine.forEach((id) => { seen[id] = (seen[id] || 0) + 1; });
}
const used = {};
for (const g of groups) for (const d of g.demos) {
  const mine = [...new Set([...d.src.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))];
  for (const id of mine) { if (used[id]) { const nid = id + '-' + (++n); const re = new RegExp('(["\'#=(])' + id.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&') + '(?=["\'\\s)\\]>,]|$)', 'g'); d.src = d.src.replace(re, '$1' + nid); ids++; } else used[id] = 1; }
}
// the docs examples point at files a real site would have; the showcase has to carry its own
const WAV = fs.readFileSync(path.join(__dirname, 'demo.wav.b64'), 'utf8'), PDF = fs.readFileSync(path.join(__dirname, 'demo.pdf.b64'), 'utf8');
for (const g of groups) for (const d of g.demos) d.src = d.src.replace(/<video\b[^>]*data-vx-player[^>]*><\/video>/, '<audio data-vx-player src="data:audio/wav;base64,' + WAV + '" aria-label="Demo player"></audio>').replace(/data-src="\/files\/handbook\.pdf"/, 'data-src="data:application/pdf;base64,' + PDF + '"');
let total = 0;
const body = groups.map((g) => { total += g.demos.length; return '<section id="' + g.id + '"><div class="sec-head"><h2>' + esc(g.title) + '</h2><span class="count">' + g.demos.length + ' demo' + (g.demos.length > 1 ? 's' : '') + '</span></div>' +
  g.demos.map((d) => '<div class="demo">' + (d.head ? '<h3>' + esc(d.head) + '</h3>' : '') + (d.note ? '<p class="note">' + esc(d.note) + '</p>' : '') + '<div class="stage">' + d.src + '</div><details class="code"><summary>Show code</summary><pre>' + esc(d.src) + '</pre></details></div>').join('') + '</section>'; }).join('\n');
const nav = groups.map((g) => [g.id, g.title]);
const chrome = '\nbody{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}.top{position:sticky;top:0;z-index:40;background:var(--vx-color-bg);border-bottom:1px solid var(--vx-color-border)}.top-in{display:flex;align-items:center;gap:.75rem;padding:.6rem 1rem;max-width:72rem;margin:0 auto}.brand{font-size:1.05rem}.sub{flex:1;font-size:.8rem;opacity:.65}.pills{display:flex;gap:.4rem;overflow-x:auto;padding:.4rem 1rem .6rem;max-width:72rem;margin:0 auto;scrollbar-width:none}.pills a{white-space:nowrap;padding:.3rem .7rem;border-radius:9999px;background:var(--vx-color-surface-2);color:var(--vx-color-fg);font-size:.8rem;text-decoration:none}.pills a:hover{background:var(--vx-color-primary);color:var(--vx-color-primary-fg)}main{max-width:72rem;margin:0 auto;padding:1rem}section{padding:1.2rem 0 1.6rem;border-bottom:1px solid var(--vx-color-border);scroll-margin-top:7rem}.sec-head{display:flex;align-items:baseline;gap:.75rem;margin-bottom:.6rem}.sec-head h2{font-size:1.4rem;font-weight:700;margin:0}.count{font-size:.75rem;opacity:.6}.demo{margin:0 0 1.4rem}.demo h3{font-size:.85rem;text-transform:uppercase;letter-spacing:.05em;opacity:.65;margin:1rem 0 .3rem}.note{font-size:.85rem;opacity:.7;margin:0 0 .5rem}.stage{padding:1rem;border:1px solid var(--vx-color-border);border-radius:.8rem;background:var(--vx-color-surface);overflow:auto}.code{margin-top:.4rem;font-size:.8rem}.code summary{cursor:pointer;opacity:.7}.code pre{margin:.4rem 0 0;padding:.8rem;border-radius:.6rem;background:#0f172a;color:#e2e8f0;overflow:auto;font:.75rem/1.55 ui-monospace,Menlo,Consolas,monospace;white-space:pre}footer{padding:2rem 1rem;text-align:center;opacity:.6;font-size:.8rem}';
const themeJs = 'var b=document.getElementById("dk");if(b)b.addEventListener("click",function(){var d=document.documentElement.classList.toggle("dark");try{localStorage.setItem("vx-dark",d?"1":"0")}catch(e){}});';
const page = (css1, js1) => '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>vx-css JavaScript showcase</title>\n<style>' + css1 + '</style>\n' +
  '<script>try{var d=localStorage.getItem("vx-dark");if(d==="1"||(d===null&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}</script></head>\n<body class="bg-bg text-fg">\n' +
  '<header class="top"><div class="top-in"><strong class="brand">vx-css JavaScript showcase</strong><span class="sub">' + nav.length + ' groups · ' + total + ' live demos · one file: vx.pro.js</span><button class="vx-btn vx-btn-sm" id="dk" type="button">Dark</button></div>' +
  '<nav class="pills">' + nav.map(([i, t]) => '<a href="#' + i + '">' + esc(t) + '</a>').join('') + '</nav></header>\n<main>\n' + body + '\n</main>\n<footer>Every demo is live. Use "Show code" to copy the markup.</footer>\n<script>' + js1 + '</script>\n<script>' + themeJs + '</script>\n</body></html>';
fs.mkdirSync(DIR, { recursive: true });
const tmp = path.join(DIR, '_scan.html'); fs.writeFileSync(tmp, page('', ''));
const out = path.join(DIR, '_vx.css');
const cfg = Object.assign({}, CONFIG, { content: ['example/showcase-js/_scan.html'], output: 'example/showcase-js/_vx.css', minify: true, layers: true, safelist: ['bg-primary', 'bg-success', 'bg-danger', 'bg-warning'] });
const cp = path.join(ROOT, '.vx.showcasejs.config.json'); fs.writeFileSync(cp, JSON.stringify(cfg));
const r = spawnSync(process.execPath, [path.join(ROOT, 'bin/vx.js'), 'build', '--config=' + cp], { cwd: ROOT, encoding: 'utf8' }); fs.rmSync(cp, { force: true });
if (r.status) { console.error(r.stdout + r.stderr); process.exit(1); }
const vx = fs.readFileSync(out, 'utf8'); const min = path.join(DIR, '_vx.min.css'); if (fs.existsSync(min)) fs.rmSync(min);
const pro = fs.readFileSync(path.join(ROOT, 'css/pro.css'), 'utf8');
const js = (fs.readFileSync(path.join(ROOT, 'dist/vx.ui.js'), 'utf8') + '\n' + fs.readFileSync(path.join(ROOT, 'dist/vx.pro.js'), 'utf8')).replace(/<\/script/gi, '<\\/script');
fs.writeFileSync(path.join(ROOT, 'example/showcase_java.html'), page(vx + '\n' + pro + chrome, js));
for (const f of ['_scan.html', '_vx.css']) fs.rmSync(path.join(DIR, f), { force: true });
try { fs.rmdirSync(DIR); } catch (e) {}
console.log('example/showcase_java.html', (fs.statSync(path.join(ROOT, 'example/showcase_java.html')).size / 1024) | 0, 'KB;', nav.length, 'groups,', total, 'demos;', ids, 'duplicate ids renamed');
