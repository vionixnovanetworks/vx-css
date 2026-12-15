// Builds the example catalog: example/catalog/  (every component, kit and class, with live examples)
// Usage: node tools/build-catalog.js
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), SRC = path.join(ROOT, 'docs/src'), OUT = path.join(ROOT, 'example/catalog');
const walk = (d, o = []) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p, o) : o.push(p); } return o; };
const fm = (t) => { const m = /^---\n([\s\S]*?)\n---/.exec(t.replace(/\r/g, '')); const o = {}; if (m) m[1].split('\n').forEach((l) => { const k = /^(\w+):\s*(.*)$/.exec(l); if (k) o[k[1]] = k[2]; }); return o; };
const secs = [['components', 'Components', 'Buttons, forms, cards, tables, navigation, modals and more. Every variant, live.'], ['kits', 'Kits', 'Data tables, calendars, charts, editors, drag and drop and the other big building blocks.'], ['utilities', 'Classes', 'Every utility class family with live examples, plus the full colour palette and a class finder.'], ['customize', 'Customize', 'Themes, dark mode, variants and arbitrary values.'], ['js', 'JavaScript', 'The runtime, lifecycle and events.']];
let md = '---\ntitle: Catalog\ndesc: Every component, kit and class in one place, with live examples you can tap.\ngroup: Start here\norder: 0\n---\n';
md += '```raw\n<div class="rounded-2xl p-6 bg-surface-2 mb-6"><p class="text-sm opacity-70">vx-css catalog</p><h2 class="text-3xl font-bold mt-1">See how everything works</h2><p class="mt-2">Open a page, tap the live example, then copy the code underneath. Works on a phone: use the menu button to switch pages and the Dark button to switch themes.</p></div>\n```\n';
for (const [id, label, blurb] of secs) {
  const pages = walk(path.join(SRC, id)).filter((f) => f.endsWith('.md')).map((f) => { const m = fm(fs.readFileSync(f, 'utf8')); const slug = path.basename(f, '.md'); const body = fs.readFileSync(f, 'utf8'); return { slug, title: m.title || slug, desc: m.desc || '', n: (body.match(/^```example/gm) || []).length, group: m.group || '', order: +(m.order || 50) }; }).sort((a, b) => a.group.localeCompare(b.group) || a.order - b.order);
  const ex = pages.reduce((s, p) => s + p.n, 0);
  md += '\n## ' + label + '\n\n' + blurb + ' (' + pages.length + ' pages, ' + ex + ' live examples)\n\n```raw\n<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">\n';
  for (const p of pages) md += '<a href="' + id + '/' + p.slug + '.html" class="block p-4 rounded-xl bg-surface shadow-sm hover:shadow-md transition no-underline"><strong>' + p.title + '</strong><span class="block text-sm opacity-70 mt-1">' + p.desc + '</span>' + (p.n ? '<span class="vx-badge vx-badge-accent mt-2">' + p.n + ' examples</span>' : '') + '</a>\n';
  md += '</div>\n```\n';
}
fs.writeFileSync(path.join(SRC, 'catalog.md'), md);
let r = spawnSync(process.execPath, [path.join(ROOT, 'docs/build.js')], { cwd: ROOT, encoding: 'utf8' }); process.stdout.write(r.stdout); if (r.status) { console.error(r.stderr); process.exit(1); }
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'docs/site'), OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'docs-home.html'), fs.readFileSync(path.join(OUT, 'index.html')));
fs.copyFileSync(path.join(OUT, 'catalog.html'), path.join(OUT, 'index.html'));
console.log('catalog -> example/catalog/ (open index.html)');
