#!/usr/bin/env node
'use strict';
/**
 * vx docs generator.   node docs/build.js
 *
 * Reads docs/src/**.md (+ rules/rules.json and vx.config.json for the generated reference),
 * writes a static site to docs/site/ and builds its CSS with vx-css itself.
 *
 * Page front matter:   title, desc, group, order, pro (true to force-load vx.pro.js), kit
 * Markdown extras:
 *   ```example [classes]   live preview + code     ```html / js / css / json / bash   code only
 *   ::: note | tip | warn | danger  ...  :::       callouts
 *   {{utilities:<category>}}  {{colors}}  {{tokens}}  {{finder}}  {{attrs}}  {{events}}  {{kits}}   generated blocks
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(__dirname, 'src');
const OUT = path.join(__dirname, 'site');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'vx.config.json'), 'utf8'));
const RULES = JSON.parse(fs.readFileSync(path.join(ROOT, 'rules/rules.json'), 'utf8'));
const PKG = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')); } catch (e) { return {}; } })();
const VERSION = PKG.version || RULES.version || '0.3.0';

const SECTIONS = [
  { id: 'start', label: 'Get started' },
  { id: 'customize', label: 'Customize' },
  { id: 'utilities', label: 'Utilities' },
  { id: 'components', label: 'Components' },
  { id: 'kits', label: 'Kits' },
  { id: 'js', label: 'JavaScript' },
  { id: 'reference', label: 'Reference' }
];

// ------------------------------------------------------------------ helpers
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = (s) => String(s).toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const stripTags = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"');

function walk(dir, out) {
  out = out || [];
  for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) walk(p, out); else out.push(p); }
  return out;
}

// ------------------------------------------------------------------ syntax highlighting (small, good enough)
function hlHtml(code) {
  let out = ''; const re = /(<!--[\s\S]*?-->)|(<\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?>)|([^<]+)|(<)/g; let m;
  while ((m = re.exec(code))) {
    if (m[1]) out += '<span class="tk-c">' + esc(m[1]) + '</span>';
    else if (m[3]) {
      let attrs = m[4] || '';
      attrs = attrs.replace(/(\s+)([^\s=>\/]+)(\s*=\s*)?("[^"]*"|'[^']*'|[^\s>]+)?/g, (all, sp, name, eq, val) => {
        const cls = /^(data-vx|data-get|data-post|data-put|data-patch|data-delete)/.test(name) || /^data-/.test(name) ? 'tk-d' : 'tk-a';
        return sp + '<span class="' + cls + '">' + esc(name) + '</span>' + (eq ? esc(eq) : '') + (val ? '<span class="tk-s">' + esc(val) + '</span>' : '');
      });
      out += esc(m[2]) + '<span class="tk-t">' + esc(m[3]) + '</span>' + attrs + esc(m[5]);
    } else out += esc(m[6] || m[7] || '');
  }
  return out;
}
function hlJs(code) {
  const KW = /^(const|let|var|function|return|if|else|for|while|new|this|true|false|null|undefined|async|await|class|import|from|export|try|catch|throw|typeof|of|in)$/;
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|([\s\S])/g; let m, out = '';
  while ((m = re.exec(code))) {
    if (m[1]) out += '<span class="tk-c">' + esc(m[1]) + '</span>';
    else if (m[2]) out += '<span class="tk-s">' + esc(m[2]) + '</span>';
    else if (m[3]) out += '<span class="tk-n">' + m[3] + '</span>';
    else if (m[4]) out += KW.test(m[4]) ? '<span class="tk-k">' + m[4] + '</span>' : esc(m[4]);
    else out += esc(m[5]);
  }
  return out;
}
function hlCss(code) {
  return esc(code).replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="tk-c">$1</span>').replace(/([a-z-]+)(\s*:)/g, '<span class="tk-a">$1</span>$2').replace(/(--[\w-]+)/g, '<span class="tk-d">$1</span>');
}
function hlBash(code) {
  return code.split('\n').map((l) => {
    if (/^\s*#/.test(l)) return '<span class="tk-c">' + esc(l) + '</span>';
    const m = /^(.*?)(\s+#\s.*)?$/.exec(l); const body = m[1], cm = m[2] || '';
    let first = true;
    const h = esc(body).replace(/(\s|^)(--?[a-z][\w-]*)|^(\s*\$?\s*)(\w[\w.\/@-]*)/g, (all, sp, flag, lead, cmd) => {
      if (flag) return sp + '<span class="tk-a">' + flag + '</span>';
      return lead + '<span class="tk-t">' + cmd + '</span>';
    });
    return h + (cm ? '<span class="tk-c">' + esc(cm) + '</span>' : '');
  }).join('\n');
}
function highlight(code, lang) {
  lang = (lang || '').toLowerCase();
  if (lang === 'html' || lang === 'example' || lang === 'xml' || lang === 'vue' || lang === 'php-html') return hlHtml(code);
  if (lang === 'js' || lang === 'javascript' || lang === 'json' || lang === 'ts' || lang === 'jsx' || lang === 'php' || lang === 'python' || lang === 'py') return hlJs(code);
  if (lang === 'css') return hlCss(code);
  if (lang === 'bash' || lang === 'sh' || lang === 'shell' || lang === 'cmd') return hlBash(code);
  return esc(code);
}
function codeBlock(code, lang, label) {
  const shown = code.replace(/\s+$/, '');
  return '<div class="docs-code" data-lang="' + esc(lang || 'text') + '">' +
    '<div class="docs-code-bar"><span>' + esc(label || lang || 'code') + '</span><button type="button" class="docs-copy" aria-label="Copy code">Copy</button></div>' +
    '<pre><code>' + highlight(shown, lang) + '</code></pre></div>';
}

// ------------------------------------------------------------------ markdown
function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return '\u0001' + (codes.length - 1) + '\u0001'; });
  s = esc(s);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => '<a href="' + u.replace(/\.md(#|$)/, '.html$1') + '">' + t + '</a>');
  s = s.replace(/\u0001(\d+)\u0001/g, (m, i) => '<code>' + esc(codes[+i]) + '</code>');
  return s;
}
function parseTable(lines) {
  const cells = (l) => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
  const head = cells(lines[0]); const body = lines.slice(2).map(cells);
  return '<div class="docs-table"><table><thead><tr>' + head.map((h) => '<th>' + inline(h) + '</th>').join('') + '</tr></thead><tbody>' +
    body.map((r) => '<tr>' + r.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
}
function markdown(src, ctx) {
  const lines = src.replace(/\r/g, '').split('\n'); const out = []; const toc = []; let i = 0;
  const flushPara = (buf) => { if (buf.length) out.push('<p>' + inline(buf.join(' ')) + '</p>'); buf.length = 0; };
  const para = [];
  while (i < lines.length) {
    const line = lines[i];
    let m;
    if ((m = /^```(\S*)\s*(.*)$/.exec(line))) {
      flushPara(para); const lang = m[1]; const extra = m[2]; const buf = []; i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) buf.push(lines[i++]); i++;
      const code = buf.join('\n');
      if (lang === 'example') {
        ctx.examples.push(code);
        out.push('<div class="docs-example"><div class="docs-preview ' + esc(extra) + '">' + code + '</div>' + codeBlock(code, 'html', 'HTML') + '</div>');
      } else if (lang === 'raw') out.push(code);
      else out.push(codeBlock(code, lang || 'text', extra || (lang || 'code').toUpperCase()));
      continue;
    }
    if ((m = /^:::\s*(note|tip|warn|danger)\s*(.*)$/.exec(line))) {
      flushPara(para); const kind = m[1]; const title = m[2]; const buf = []; i++;
      while (i < lines.length && !/^:::\s*$/.test(lines[i])) buf.push(lines[i++]); i++;
      const inner = markdown(buf.join('\n'), ctx).html;
      out.push('<div class="docs-callout docs-' + kind + '"><strong class="docs-callout-title">' + esc(title || { note: 'Note', tip: 'Tip', warn: 'Careful', danger: 'Warning' }[kind]) + '</strong>' + inner + '</div>');
      continue;
    }
    if ((m = /^\{\{(\w+)(?::([\w-]+))?\}\}\s*$/.exec(line))) { flushPara(para); out.push(ctx.generate(m[1], m[2])); i++; continue; }
    if ((m = /^(#{1,4})\s+(.*)$/.exec(line))) {
      flushPara(para); const level = m[1].length; const text = m[2].trim(); const id = slug(text);
      if (level === 1) { i++; continue; }
      if (level <= 3) toc.push({ level, text: stripTags(inline(text)), id });
      out.push('<h' + level + ' id="' + id + '">' + inline(text) + (level <= 3 ? '<a class="docs-anchor" href="#' + id + '" aria-label="Link to this section">#</a>' : '') + '</h' + level + '>');
      i++; continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      flushPara(para); const buf = []; while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) buf.push(lines[i++]);
      out.push(parseTable(buf)); continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      flushPara(para); const ordered = /^\s*\d+\./.test(line); const items = [];
      while (i < lines.length && (/^\s*([-*]|\d+\.)\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        if (/^\s*([-*]|\d+\.)\s+/.test(lines[i])) items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, '')); else items[items.length - 1] += ' ' + lines[i].trim();
        i++;
      }
      out.push('<' + (ordered ? 'ol' : 'ul') + '>' + items.map((t) => '<li>' + inline(t) + '</li>').join('') + '</' + (ordered ? 'ol' : 'ul') + '>'); continue;
    }
    if (/^>\s?/.test(line)) { flushPara(para); const buf = []; while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, '')); out.push('<blockquote>' + inline(buf.join(' ')) + '</blockquote>'); continue; }
    if (/^---+\s*$/.test(line)) { flushPara(para); out.push('<hr>'); i++; continue; }
    if (/^\s*$/.test(line)) { flushPara(para); i++; continue; }
    para.push(line.trim()); i++;
  }
  flushPara(para);
  return { html: out.join('\n'), toc };
}
function frontMatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text.replace(/\r/g, ''));
  if (!m) return { meta: {}, body: text };
  const meta = {}; m[1].split('\n').forEach((l) => { const k = /^(\w+):\s*(.*)$/.exec(l); if (k) meta[k[1]] = k[2].replace(/^["']|["']$/g, ''); });
  return { meta, body: text.slice(m[0].length) };
}

// ------------------------------------------------------------------ generated reference (utilities)
const SPACE = ['px', '0', '0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '5', '6', '7', '8', '9', '10', '11', '12', '14', '16', '20', '24', '28', '32', '36', '40', '44', '48', '52', '56', '60', '64', '72', '80', '96'];
const FRACS = ['1/2', '1/3', '2/3', '1/4', '3/4', '1/5', '2/5', '3/5', '4/5', '1/6', '5/6'];
const THEME = CONFIG.theme || {};
const CATS = [
  ['layout', 'Layout', /^(display|position|inset|top|right|bottom|left|z-index|float|clear|overflow|overscroll|object-|visibility|box-sizing|isolation|columns|column-|break-|aspect-ratio|contain|container|content-visibility|inset-)/],
  ['flex-grid', 'Flexbox and grid', /^(flex|grid|gap|row-gap|column-gap|justify|align|place|order)/],
  ['spacing', 'Spacing', /^(margin|padding)/],
  ['sizing', 'Sizing', /^(width|height|min-|max-|inline-size|block-size)/],
  ['typography', 'Typography', /^(font|text|letter-spacing|line-height|white-space|word|overflow-wrap|list-style|vertical-align|hyphens|-webkit-line-clamp|line-clamp|tab-size|direction|writing-mode|color$|quotes)/],
  ['backgrounds', 'Backgrounds', /^(background|--vx-from|--vx-to|--vx-via|-webkit-background)/],
  ['borders', 'Borders and outlines', /^(border|outline|--vx-ring|--vx-ring-sh)/],
  ['effects', 'Effects', /^(box-shadow|--vx-sh|opacity|mix-blend|background-blend|mask|clip)/],
  ['filters', 'Filters', /^(filter|backdrop-filter|--vx-f-|--vx-bf-)/],
  ['motion', 'Transitions and animation', /^(transition|animation|will-change|--vx-anim)/],
  ['transforms', 'Transforms', /^(transform|translate|rotate|scale|perspective|--vx-t)/],
  ['interactivity', 'Interactivity', /^(cursor|pointer-events|user-select|-webkit-user-select|resize|scroll|touch-action|appearance|accent-color|caret|field-sizing|-webkit-appearance|-webkit-tap)/]
];
const EXTRA_CAT = { glass: 'Glass and liquid glass', liquid: 'Glass and liquid glass', modern: 'Modern CSS' };
function catOf(rule) {
  const name = rule.n || rule.p;
  if (/^(glass|liquid)/.test(name)) return 'glass';
  if (/^(scroll-reveal|scroll-progress|scroll-parallax|scroll-timeline|select-base|field-sizing|transition-discrete|text-trim|stagger|anchor-center|overlay-auto)/.test(name)) return 'modern';
  if (/^(center|stack|hstack|text-gradient|bg-dots|bg-grid|bg-stripes|sr-only|not-sr-only|truncate|line-clamp|safe-|no-scrollbar|scrollbar|container|prose|fluid)/.test(name) && !/^scroll-/.test(name)) { if (/^(center|stack|hstack|text-gradient|bg-dots|bg-grid|bg-stripes|no-scrollbar)/.test(name)) return 'presets'; }
  if (/^(from|via|to)$/.test(name) || /^(fill|stroke)/.test(name)) return 'backgrounds';
  if (/^snap-|^scroll-/.test(name)) return 'interactivity';
  if (/antialiased/.test(name)) return 'typography';
  if (/^backface/.test(name)) return 'transforms';
  if (/^content-(none|empty)$/.test(name)) return 'layout';
  const props = Object.keys(rule.d || {}); const first = props.find((p) => !/^--vx-(sh|ring)/.test(p)) || props[0] || '';
  const all = props.concat([first]);
  for (const [id, , re] of CATS) { if (re.test(first) || (id === 'effects' && props.some((p) => /^box-shadow/.test(p))) || (id === 'borders' && /^(border|outline|--vx-ring)/.test(props[0] || ''))) return id; }
  for (const [id, , re] of CATS) if (all.some((p) => re.test(p))) return id;
  return 'misc';
}
const CAT_LABEL = Object.assign({ misc: 'Other', presets: 'Presets and helpers' }, EXTRA_CAT);
CATS.forEach(([id, label]) => { CAT_LABEL[id] = label; });

function valuesFor(rule) {
  const t = rule.t;
  const sc = (k) => Object.keys(THEME[k] || {});
  if (t === 'space') return { text: SPACE.join(', '), note: 'Spacing steps. Each step is ' + (THEME.space || '0.25rem') + ' (so 4 = 1rem). `px` is 1px.' };
  if (t === 'spaceauto') return { text: SPACE.concat(['auto']).join(', '), note: 'Spacing steps plus `auto`. Negative values: prefix the class with `-`.' };
  if (t === 'size') return { text: SPACE.concat(['auto', 'full', 'min', 'max', 'fit']).join(', ') + ', fractions', note: 'Fractions such as 1/2, 2/3, 3/4.' };
  if (t === 'sizew') return { text: SPACE.concat(['auto', 'full', 'min', 'max', 'fit', 'screen']).join(', ') + ', fractions' };
  if (t === 'sizeh') return { text: SPACE.concat(['auto', 'full', 'min', 'max', 'fit', 'screen', 'svh', 'dvh']).join(', ') + ', fractions' };
  if (t === 'inset') return { text: SPACE.concat(['auto', 'full']).join(', ') + ', fractions', note: 'Negative values allowed.' };
  if (t === 'int') return { text: '0 to 12, then 15 to 150 in common steps' };
  if (t === 'px') return { text: '0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32', note: 'Pixels.' };
  if (t === 'deg') return { text: '0, 1, 2, 3, 6, 12, 15, 30, 45, 60, 90, 180', note: 'Degrees. Negative values allowed.' };
  if (t === 'ms') return { text: '0, 75, 100, 150, 200, 300, 500, 700, 1000', note: 'Milliseconds.' };
  if (t === 'color') return { text: 'any theme colour, `transparent`, `current`', note: 'Add `/<opacity>` (5 to 95) for transparency: `bg-primary/20`.' };
  if (t === 'arb') return { text: 'any value in brackets', note: 'Example: `aspect-[16/9]`.' };
  if (t.indexOf('scale:') === 0) { const k = t.slice(6); return { text: sc(k).map((x) => x === 'DEFAULT' ? '(none)' : x).join(', '), note: 'From `theme.' + k + '`.' }; }
  return { text: '' };
}
const cssPreview = (d) => Object.entries(d || {}).filter(([k]) => !/^--vx-(sh|ring-sh)$/.test(k) || true).map(([k, v]) => k + ':' + String(v).replace(/\{v\}/g, 'value').replace(/\{lh\}/g, 'line-height')).join('; ');
function compactCss(s, n) { s = s.replace(/var\(--vx-[a-z-]+,[^)]*\)/g, '…'); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

function utilitiesHtml(cat) {
  const statics = RULES.rules.filter((r) => r.n !== undefined && catOf(r) === cat);
  const dyn = RULES.rules.filter((r) => r.p !== undefined && catOf(r) === cat);
  let h = '';
  if (dyn.length) {
    h += '<h2 id="patterns">Class patterns<a class="docs-anchor" href="#patterns">#</a></h2><p>These classes take a value after the dash. Replace <code>{value}</code> with one of the listed values, or put your own value in brackets.</p>';
    h += '<div class="docs-table"><table><thead><tr><th>Class</th><th>CSS</th><th>Values</th></tr></thead><tbody>';
    for (const r of dyn) {
      const v = valuesFor(r); const first = (v.text.split(', ')[0] || 'value').replace('(none)', '');
      const ex = r.t === 'arb' ? r.p + '-[16/9]' : (r.p + '-' + (r.t === 'color' ? 'primary' : (first && first !== 'value' ? first : '4')));
      h += '<tr id="p-' + esc(r.p) + '"><td><code>' + esc(r.p) + '-{value}</code>' + (r.neg ? '<br><span class="docs-dim">negative: <code>-' + esc(r.p) + '-{value}</code></span>' : '') + '<br><span class="docs-dim">e.g. <code>' + esc(ex) + '</code></span></td>' +
        '<td><code>' + esc(compactCss(cssPreview(r.d), 110)) + '</code>' + (r.sel ? '<br><span class="docs-dim">on children: <code>' + esc(r.sel) + '</code></span>' : '') + '</td>' +
        '<td>' + (v.text.length > 220 ? '<details><summary>' + esc(v.text.slice(0, 90)) + '…</summary>' + esc(v.text) + '</details>' : esc(v.text)) + (v.note ? '<br><span class="docs-dim">' + inline(v.note) + '</span>' : '') + '<br><span class="docs-dim">or arbitrary: <code>' + esc(r.p) + '-[…]</code></span></td></tr>';
    }
    h += '</tbody></table></div>';
  }
  if (statics.length) {
    h += '<h2 id="classes">Single classes<a class="docs-anchor" href="#classes">#</a></h2><p>These classes work as they are.</p>';
    h += '<div class="docs-table"><table><thead><tr><th>Class</th><th>CSS</th></tr></thead><tbody>';
    for (const r of statics) h += '<tr id="c-' + esc(r.n) + '"><td><code>' + esc(r.n) + '</code></td><td><code>' + esc(compactCss(cssPreview(r.d), 160)) + '</code></td></tr>';
    h += '</tbody></table></div>';
  }
  return h;
}

function colorsHtml() {
  const colors = THEME.colors || {}; let h = '<div class="docs-swatches">';
  for (const [k, v] of Object.entries(colors)) {
    h += '<button type="button" class="docs-swatch" data-copy="' + esc(k) + '" title="Copy name"><span class="docs-chip" data-bg="' + esc(v) + '"></span><code>' + esc(k) + '</code><span class="docs-dim">' + esc(v) + '</span></button>';
  }
  return h + '</div>';
}
function tokensHtml() {
  let h = '';
  for (const k of ['fontSize', 'fontWeight', 'fontFamily', 'leading', 'tracking', 'radius', 'shadow', 'blur', 'z', 'ease', 'gradient', 'maxWidth', 'fluid', 'fluidSpace', 'breakpoints', 'containers']) {
    const v = THEME[k]; if (!v) continue;
    h += '<h3 id="theme-' + slug(k) + '">theme.' + k + '<a class="docs-anchor" href="#theme-' + slug(k) + '">#</a></h3><div class="docs-table"><table><thead><tr><th>Key</th><th>Value</th></tr></thead><tbody>' +
      Object.entries(v).map(([a, b]) => '<tr><td><code>' + esc(a) + '</code></td><td><code>' + esc(typeof b === 'object' ? JSON.stringify(b) : b) + '</code></td></tr>').join('') + '</tbody></table></div>';
  }
  return h;
}
function fontsHtml() {
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'fonts/fonts.json'), 'utf8'));
  const cats = [['sans', 'Sans-serif'], ['serif', 'Serif'], ['mono', 'Monospace'], ['display', 'Display (headlines)']];
  let h = '<div class="docs-fonts"><label class="docs-finder-box"><span class="sr-only">Sample text</span><input id="font-sample" type="text" class="vx-input" value="The quick brown fox jumps over the lazy dog 0123456789" autocomplete="off"></label>';
  for (const [c, label] of cats) {
    h += '<h3>' + label + '</h3><div class="grid grid-cols-1 md:grid-cols-2 gap-3">';
    for (const f of list.filter((x) => x.category === c)) {
      h += '<div class="vx-card p-4"><div class="flex items-baseline justify-between gap-2"><strong>' + esc(f.name) + '</strong><code>font-' + f.key + '</code></div>' +
        '<p class="docs-font-sample font-' + f.key + ' text-xl mt-2 mb-2">The quick brown fox jumps over the lazy dog 0123456789</p>' +
        '<p class="text-xs text-muted-fg m-0">Weights ' + esc(f.weights.map((w) => w.replace(' ', '–')).join(', ')) + ' · ' + f.kb + ' KB</p></div>';
    }
    h += '</div>';
  }
  return h + '</div>';
}
function finderHtml() {
  const statics = RULES.rules.filter((r) => r.n !== undefined).map((r) => ({ c: r.n, css: compactCss(cssPreview(r.d), 120), cat: catOf(r), kind: 'class' }));
  const dyn = RULES.rules.filter((r) => r.p !== undefined).map((r) => ({ c: r.p + '-{value}', css: compactCss(cssPreview(r.d), 120), cat: catOf(r), kind: 'pattern' }));
  return '<div class="docs-finder"><label class="docs-finder-box"><span class="sr-only">Type a class</span><input id="finder-input" type="search" class="vx-input" placeholder="Try a class: md:hover:bg-primary/20" autocomplete="off" spellcheck="false"></label>' +
    '<div id="finder-result" class="docs-finder-result" aria-live="polite"></div>' +
    '<div class="docs-finder-filter"><input id="finder-filter" type="search" class="vx-input" placeholder="Filter the list: flex, padding, shadow, blur…" autocomplete="off"><span id="finder-count" class="docs-dim"></span></div>' +
    '<div id="finder-list" class="docs-finder-list" data-items="' + esc(JSON.stringify(dyn.concat(statics).map((x) => [x.c, x.css, CAT_LABEL[x.cat], x.kind === 'pattern' ? 1 : 0]))) + '"></div></div>';
}

// ------------------------------------------------------------------ generated: data-attribute and event index (scanned from the pro modules)
function attrsHtml() {
  const jsFiles = ['js/vx-ui.js', 'js/vx-pro.js'].map((f) => path.join(ROOT, f)).filter(fs.existsSync);
  const seen = new Map();
  for (const f of jsFiles) {
    const s = fs.readFileSync(f, 'utf8'); const re = /register\('([^']+)'/g; let m;
    while ((m = re.exec(s))) for (const a of m[1].match(/data-vx-[a-z0-9-]+/g) || []) if (!seen.has(a)) seen.set(a, m[1]);
    const re2 = /\bdata-vx-[a-z0-9-]+/g; while ((m = re2.exec(s))) if (!seen.has(m[0]) && f.endsWith('vx-ui.js')) seen.set(m[0], '');
  }
  const idx = ctxIndex.attrs || {};
  const rows = Array.from(seen.keys()).sort().map((a) => '<tr><td><code>' + a + '</code></td><td>' + (idx[a] ? '<a href="' + ctxRoot + idx[a].url + '">' + esc(idx[a].title) + '</a>' : '<span class="docs-dim">see the kit pages</span>') + '</td></tr>');
  return '<div class="docs-table"><table><thead><tr><th>Attribute</th><th>Documented in</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
}
function eventsHtml() {
  const idx = ctxIndex.events || {};
  const rows = Object.keys(idx).sort().map((e) => '<tr><td><code>' + esc(e) + '</code></td><td><a href="' + ctxRoot + idx[e].url + '">' + esc(idx[e].title) + '</a></td></tr>');
  return '<div class="docs-table"><table><thead><tr><th>Event</th><th>Documented in</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
}
let ctxIndex = { attrs: {}, events: {} }; let ctxRoot = '';
function kitsHtml(pages) {
  const groups = {}; pages.filter((p) => p.section === 'kits' && p.meta.kit).forEach((p) => { (groups[p.meta.kit] = groups[p.meta.kit] || []).push(p); });
  return Object.keys(groups).map((k) => '<h3>' + esc(k) + '</h3><div class="docs-table"><table><thead><tr><th>Component</th><th>What it does</th></tr></thead><tbody>' + groups[k].sort((a, b) => a.order - b.order).map((p) => '<tr><td><a href="' + ctxRoot + p.url + '">' + esc(p.title) + '</a></td><td>' + inline(p.meta.desc || '') + '</td></tr>').join('') + '</tbody></table></div>').join('');
}

// ------------------------------------------------------------------ pages
function loadPages() {
  const pages = [];
  for (const file of walk(SRC).filter((f) => f.endsWith('.md'))) {
    const rel = path.relative(SRC, file).split(path.sep).join('/');
    const { meta, body } = frontMatter(fs.readFileSync(file, 'utf8'));
    const parts = rel.replace(/\.md$/, '').split('/');
    const section = parts.length > 1 ? parts[0] : 'start';
    pages.push({ file, rel, meta, body, section, slug: parts[parts.length - 1], url: rel.replace(/\.md$/, '.html'), title: meta.title || parts[parts.length - 1], order: +(meta.order || 50), group: meta.group || '' });
  }
  return pages;
}

const TEMPLATE_BRAND = 'vx-css';
function layout(page, ctx, nav) {
  const depth = page.url.split('/').length - 1; const root = depth ? '../'.repeat(depth) : './';
  const sec = SECTIONS.find((s) => s.id === page.section) || SECTIONS[0];
  const secHtml = (s) => {
    const sp = nav.filter((p) => p.section === s.id); if (!sp.length) return '';
    const groups = []; sp.forEach((p) => { let g = groups.find((x) => x.name === p.group); if (!g) { g = { name: p.group, pages: [] }; groups.push(g); } g.pages.push(p); });
    const inner = groups.map((g) => '<div class="docs-side-group">' + (g.name && g.name !== s.label ? '<h4 class="docs-side-title">' + esc(g.name) + '</h4>' : '') + '<ul>' +
      g.pages.map((p) => '<li><a href="' + root + p.url + '"' + (p === page ? ' aria-current="page" class="is-current"' : '') + '>' + esc(p.title) + '</a></li>').join('') + '</ul></div>').join('');
    return '<details class="docs-side-sec"' + (s.id === page.section ? ' open' : '') + '><summary>' + esc(s.label) + '<span class="docs-side-count">' + sp.length + '</span></summary>' + inner + '</details>';
  };
  const sideHtml = '<div class="docs-side-tools"><input type="search" class="docs-side-filter" placeholder="Filter pages…" aria-label="Filter pages"><button type="button" class="docs-side-all" data-state="closed">Expand all</button></div>' +
    SECTIONS.map(secHtml).join('');
  const topNav = SECTIONS.filter((s) => nav.some((p) => p.section === s.id)).map((s) => {
    const first = nav.filter((p) => p.section === s.id).sort((a, b) => a.order - b.order)[0];
    return '<a class="docs-tab' + (s.id === page.section ? ' is-current' : '') + '" href="' + root + first.url + '">' + s.label + '</a>';
  }).join('');
  const ordered = nav;
  const idx = ordered.indexOf(page); const prev = ordered[idx - 1], next = ordered[idx + 1];
  const tocHtml = ctx.toc.length ? '<nav class="docs-toc" aria-label="On this page"><h4>On this page</h4><ul>' + ctx.toc.map((t) => '<li class="lvl' + t.level + '"><a href="#' + t.id + '">' + esc(t.text) + '</a></li>').join('') + '</ul></nav>' : '';
  const needsPro = page.meta.pro === 'true' || ctx.examples.some((e) => /data-vx-(?!modal|dropdown|tabs|panel|tab\b|collapse|accordion|toast|theme|dark)|data-(get|post|put|patch|delete)=|data-scroll-scrub|scroll-reveal|vx-3d-|class="[^"]*\bstagger/.test(e));
  const finder = /docs-finder/.test(ctx.body); const fontsPg = /docs-fonts|\{\{fonts\}\}/.test(ctx.body);
  return '<!DOCTYPE html>\n<html lang="en" data-vx-dark-auto>\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
    '<title>' + esc(page.title) + ' · vx-css docs</title>\n<meta name="claude:search" content="Documentation page for vx-css, a utility-first CSS framework with ready-made components and optional behaviour kits. Readable layout with a left menu, live examples with copyable code, a search box and a class finder.">\n<meta name="description" content="' + esc(page.meta.desc || '') + '">\n' +
    '<link rel="stylesheet" href="' + root + 'assets/vx.css">\n<link rel="stylesheet" href="' + root + 'assets/pro.css">\n<link rel="stylesheet" href="' + root + 'assets/docs.css">\n' + (fontsPg ? '<link rel="stylesheet" href="' + root + 'fonts/fonts.css">\n' : '') + (fontsPg ? '<link rel="stylesheet" href="' + root + 'fonts/fonts.css">\n' : '') +
    '<script>try{var d=localStorage.getItem("vx-dark");if(d==="1"||(d===null&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}</script>\n' +
    '<script src="' + root + 'assets/vx.ui.js" defer></script>\n' + (needsPro ? '<script src="' + root + 'assets/vx.pro.js" defer></script>\n' : '') +
    (finder ? '<script src="' + root + 'assets/vx.runtime.js" data-manual></script>\n' : '') +
    '<script src="' + root + 'assets/docs.js" defer data-root="' + root + '"></script>\n</head>\n<body class="bg-bg text-fg">\n' +
    '<a class="docs-skip" href="#main">Skip to content</a>\n' +
    '<header class="docs-top">\n  <button type="button" class="docs-menu vx-btn vx-btn-ghost vx-btn-sm" aria-label="Open menu" aria-expanded="false">Menu</button>\n' +
    '  <a class="docs-brand" href="' + root + 'index.html"><span class="docs-logo">vx</span><span>css</span><small>v' + esc(VERSION) + '</small></a>\n' +
    '  <nav class="docs-tabs" aria-label="Sections">' + topNav + '</nav>\n' +
    '  <div class="docs-top-right"><button type="button" class="docs-search-btn" aria-label="Search the docs"><span>Search</span><kbd>Ctrl K</kbd></button>' +
    '<button type="button" class="vx-btn vx-btn-ghost vx-btn-sm" data-vx-dark-toggle aria-label="Toggle dark mode" aria-pressed="false">Dark</button></div>\n</header>\n' +
    '<div class="docs-shell">\n<aside class="docs-side" aria-label="Documentation navigation"><div class="docs-side-head">All documentation</div>' + sideHtml + '</aside>\n' +
    '<main id="main" class="docs-main"><article class="docs-article">\n<p class="docs-crumb"><a href="' + root + 'index.html">Docs</a> / <span>' + esc(sec.label) + '</span>' + (page.group ? ' / <span>' + esc(page.group) + '</span>' : '') + '</p>\n' +
    '<h1 class="docs-h1">' + esc(page.title) + '</h1>\n' + (page.meta.desc ? '<p class="docs-lead">' + inline(page.meta.desc) + '</p>\n' : '') +
    '<div class="docs-prose">\n' + ctx.html + '\n</div>\n' +
    '<nav class="docs-pager" aria-label="Previous and next">' + (prev ? '<a class="docs-prev" href="' + root + prev.url + '"><small>Previous</small>' + esc(prev.title) + '</a>' : '<span></span>') + (next ? '<a class="docs-next" href="' + root + next.url + '"><small>Next</small>' + esc(next.title) + '</a>' : '<span></span>') + '</nav>\n' +
    '<footer class="docs-foot">vx-css ' + esc(VERSION) + ' · Found a mistake or something unclear? Fix the page in <code>docs/src/' + esc(page.rel) + '</code> and run <code>node docs/build.js</code>.</footer>\n</article>\n' + tocHtml + '</main>\n</div>\n' +
    '<div class="docs-scrim" hidden></div>\n</body>\n</html>\n';
}

function homePage(pages) {
  return null; // the home page is a normal markdown page: src/index.md
}

function build() {
  const t0 = Date.now();
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
  const pages = loadPages();
  const secOrder = (p) => SECTIONS.findIndex((s) => s.id === p.section);
  // group order inside a section follows the lowest page order in that group
  const gMin = {}; pages.forEach((p) => { const k = p.section + '|' + p.group; gMin[k] = Math.min(gMin[k] === undefined ? 1e9 : gMin[k], p.order); });
  pages.sort((a, b) => secOrder(a) - secOrder(b) || gMin[a.section + '|' + a.group] - gMin[b.section + '|' + b.group] || a.order - b.order || a.title.localeCompare(b.title));
  // pass 1: render all (so generated indexes can link)
  const search = [];
  const attrIdx = {}, evtIdx = {};
  const rendered = [];
  for (const page of pages) {
    const depth = page.url.split('/').length - 1; ctxRoot = depth ? '../'.repeat(depth) : './';
    const ctx = { examples: [], body: page.body, generate: null };
    ctx.generate = (kind, arg) => {
      if (kind === 'utilities') return utilitiesHtml(arg);
      if (kind === 'colors') return colorsHtml();
      if (kind === 'tokens') return tokensHtml();
      if (kind === 'finder') return finderHtml();
      if (kind === 'fonts') return fontsHtml();
      if (kind === 'attrs') return '<!--ATTRS-->';
      if (kind === 'events') return '<!--EVENTS-->';
      if (kind === 'kits') return '<!--KITS-->';
      return '';
    };
    const r = markdown(page.body, ctx); ctx.html = r.html; ctx.toc = r.toc;
    rendered.push({ page, ctx });
    // indexes: data attributes and events mentioned in inline code or code blocks of this page
    const text = page.body;
    (text.match(/data-vx-[a-z0-9-]+/g) || []).forEach((a) => { if (!attrIdx[a] || (page.section === 'kits' || page.section === 'components') && attrIdx[a].section !== 'kits') { if (/^(kits|components|js)$/.test(page.section) && (new RegExp('^#{2,3}.*' + a.replace(/[-]/g, '\\-'), 'm').test(text) || page.body.indexOf('`' + a + '`') > -1)) attrIdx[a] = { url: page.url, title: page.title, section: page.section }; } });
    (text.match(/vx:[a-z-]+/g) || []).forEach((e) => { if (!evtIdx[e] || (page.section === 'kits' && evtIdx[e].section !== 'kits')) evtIdx[e] = { url: page.url, title: page.title, section: page.section }; });
  }
  ctxIndex = { attrs: attrIdx, events: evtIdx };
  for (const { page, ctx } of rendered) {
    const depth = page.url.split('/').length - 1; ctxRoot = depth ? '../'.repeat(depth) : './';
    ctx.html = ctx.html.replace('<!--ATTRS-->', attrsHtml()).replace('<!--EVENTS-->', eventsHtml()).replace('<!--KITS-->', kitsHtml(pages));
    const out = path.join(OUT, page.url); fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, layout(page, ctx, pages));
    // search entries
    const base = page.url; const secLabel = (SECTIONS.find((s) => s.id === page.section) || {}).label;
    search.push({ t: page.title, u: base, s: secLabel, d: page.meta.desc || '', k: '' });
    const hs = ctx.html.split(/(?=<h[23] id=)/);
    hs.slice(1).forEach((chunk) => {
      const m = /^<h([23]) id="([^"]+)">([\s\S]*?)<a class="docs-anchor"/.exec(chunk); if (!m) return;
      const body = stripTags(chunk.replace(/<pre[\s\S]*?<\/pre>/g, ' ')).replace(/\s+/g, ' ').trim();
      const codes = (chunk.match(/<code>([^<]{2,60})<\/code>/g) || []).map((c) => stripTags(c)).slice(0, 40).join(' ');
      search.push({ t: stripTags(m[3]), u: base + '#' + m[2], s: page.title, d: body.slice(0, 140), k: codes });
    });
  }
  // class-family entries for search
  RULES.rules.filter((r) => r.p !== undefined).forEach((r) => { const c = catOf(r); search.push({ t: r.p + '-{value}', u: 'utilities/' + c + '.html#p-' + r.p, s: 'Utilities · ' + CAT_LABEL[c], d: compactCss(cssPreview(r.d), 80), k: r.p }); });
  RULES.rules.filter((r) => r.n !== undefined).forEach((r) => { const c = catOf(r); search.push({ t: r.n, u: 'utilities/' + c + '.html#c-' + r.n, s: 'Utilities · ' + CAT_LABEL[c], d: compactCss(cssPreview(r.d), 80), k: '' }); });
  fs.writeFileSync(path.join(OUT, 'assets/search.json'), JSON.stringify(search));
  // assets
  for (const f of fs.readdirSync(path.join(__dirname, 'assets'))) fs.copyFileSync(path.join(__dirname, 'assets', f), path.join(OUT, 'assets', f));
  fs.copyFileSync(path.join(ROOT, 'css/pro.css'), path.join(OUT, 'assets/pro.css'));
  fs.cpSync(path.join(ROOT, 'fonts'), path.join(OUT, 'fonts'), { recursive: true, filter: (src) => !/fonts\.json$/.test(src) && !/[\\/]css([\\/]|$)/.test(src) });
  // css built by vx-css itself from the generated pages
  const cfg = Object.assign({}, CONFIG, { bundles: ['all'], content: ['docs/site/**/*.html', 'docs/assets/docs.js'], output: 'docs/site/assets/vx.css', minify: false, layers: true, safelist: ['bg-primary', 'bg-success', 'bg-danger', 'bg-warning'] });
  const cfgPath = path.join(ROOT, '.vx.docs.config.json'); fs.writeFileSync(cfgPath, JSON.stringify(cfg));
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin/vx.js'), 'build', '--config=' + cfgPath], { cwd: ROOT, encoding: 'utf8' });
  fs.rmSync(cfgPath, { force: true });
  if (r.status !== 0) { process.stderr.write(r.stdout + r.stderr); process.exit(1); }
  for (const f of ['vx.min.css']) fs.rmSync(path.join(OUT, 'assets', f), { force: true });
  console.log('docs: ' + pages.length + ' pages, ' + search.length + ' search entries, built in ' + (Date.now() - t0) + ' ms -> docs/site/');
}
build();
