'use strict';
/**
 * vx HTML sanitiser for Node (no dependencies). Rebuilds the output from an allow-list, so nothing
 * from the input is copied through unless it is explicitly allowed. Use it on anything the vx editor
 * (or any user) sends to your server before you store or print it.
 *
 *   const { clean } = require('vx-css/packages/node/vx-sanitize');
 *   const safe = clean(req.body.html);
 *
 * Differences from the PHP version: inline styles are dropped (not filtered). Everything else matches
 * and both are checked against tests/sanitizer-corpus.json.
 * For very hostile, very large inputs a DOM based library such as DOMPurify (with jsdom) is also a fine choice.
 */
const TAGS = new Set('p h1 h2 h3 h4 ul ol li blockquote pre code strong em u s del ins sub sup mark a br hr span table thead tbody tfoot tr th td caption colgroup col figure figcaption img div kbd small abbr'.split(' '));
const ALIAS = { b: 'strong', i: 'em', strike: 's', h5: 'h4', h6: 'h4' };
const DROP = new Set('script style iframe object embed noscript template svg math form input textarea select button title meta link head canvas audio video frame frameset applet base xmp plaintext noembed noframes'.split(' '));
const RAW = new Set(['script', 'style', 'textarea', 'title', 'xmp', 'noembed', 'noframes', 'plaintext', 'noscript', 'template']);
const VOID = new Set(['br', 'hr', 'img', 'col']);
const KEEP_DIV = /(^|\s)(vx-pagebreak|vx-toc|vx-footnotes|vx-callout)(\s|$)/;

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function decode(s) {
  return s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,6});?/gi, (m, e) => {
    if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : ''; }
    const v = NAMED[e.toLowerCase()]; return v === undefined ? m : v;
  });
}
const escText = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const norm = v => v.replace(/[\u0000- ­​]+/g, '');

function href(v) { v = v.trim(); return /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(v) && !/[\u0000-\u001f]/.test(v) ? v : null; }
function src(v) {
  v = v.trim();
  if (/^(https?:\/\/|\/(?!\/))/i.test(v)) return v;
  if (/^data:image\/(png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=\s]+$/i.test(v)) return v;
  if (!/^([a-z][a-z0-9+.-]*:|\/\/|\\\\)/i.test(v) && /^[^\s<>"']+$/.test(v)) return v;
  return null;
}

function parseAttrs(s) {
  const out = {}; const re = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g; let m;
  while ((m = re.exec(s))) { const k = m[1].toLowerCase(); if (!(k in out)) out[k] = decode(m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : ''); }
  return out;
}

function clean(html) {
  html = String(html == null ? '' : html).replace(/​/g, '');
  const out = []; const stack = []; let dropDepth = 0, dropTag = ''; let i = 0; const n = html.length;
  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/y;
  while (i < n) {
    const lt = html.indexOf('<', i);
    if (lt === -1) { if (!dropDepth) out.push(escText(decode(html.slice(i)))); break; }
    if (lt > i && !dropDepth) out.push(escText(decode(html.slice(i, lt))));
    i = lt;
    if (html.startsWith('<!--', i)) { const e = html.indexOf('-->', i + 4); i = e === -1 ? n : e + 3; continue; }
    if (html[i + 1] === '!' || html[i + 1] === '?') { const e = html.indexOf('>', i); i = e === -1 ? n : e + 1; continue; }
    tagRe.lastIndex = i; const m = tagRe.exec(html);
    if (!m) { if (!dropDepth) out.push('&lt;'); i++; continue; }
    i = tagRe.lastIndex;
    const closing = m[1] === '/', raw = m[2].toLowerCase(), attrText = m[3];
    if (RAW.has(raw) && !closing) {
      // skip to the matching close tag without interpreting the inside
      const cl = new RegExp('</' + raw + '[\\s/>]', 'i'); const rest = html.slice(i); const f = cl.exec(rest);
      if (!f) { i = n; } else { const e = rest.indexOf('>', f.index); i += e === -1 ? rest.length : e + 1; }
      continue;
    }
    if (dropDepth) {
      if (raw === dropTag) { if (closing) { dropDepth--; } else if (!/\/\s*$/.test(attrText)) dropDepth++; }
      continue;
    }
    if (DROP.has(raw)) { if (!closing && !/\/\s*$/.test(attrText) && !VOID.has(raw)) { dropDepth = 1; dropTag = raw; } continue; }
    const name = ALIAS[raw] || raw;
    if (!TAGS.has(name)) continue; // unknown tag: unwrap
    if (closing) {
      const k = stack.map(s => s.name).lastIndexOf(name);
      if (k === -1) continue;
      while (stack.length > k) out.push('</' + stack.pop().name + '>');
      continue;
    }
    const a = parseAttrs(attrText), cls = (a.class || '');
    if (/(^|\s)vx-ui(\s|$)/.test(cls)) { // skip editor chrome, with its content
      if (!/\/\s*$/.test(attrText) && !VOID.has(name)) { dropDepth = 1; dropTag = raw; } continue;
    }
    let tagName = name; if (name === 'div' && !KEEP_DIV.test(cls)) tagName = 'p';
    let attrs = '';
    const keep = cls.split(/\s+/).filter(c => /^(vx-[\w-]+|language-[\w-]+|mermaid|todo)$/.test(c));
    if (keep.length) attrs += ' class="' + escAttr(keep.join(' ')) + '"';
    if (a.dir === 'rtl' || a.dir === 'ltr') attrs += ' dir="' + a.dir + '"';
    if (/^[A-Za-z][\w:-]{0,63}$/.test(a.id || '') && !/^(mso|docs-internal)/i.test(a.id)) attrs += ' id="' + escAttr(a.id) + '"';
    if (tagName === 'a') {
      const h = a.href !== undefined ? href(a.href) : null;
      if (h) attrs += ' href="' + escAttr(h) + '" rel="noopener noreferrer nofollow"';
    } else if (tagName === 'img') {
      const s = a.src !== undefined ? src(a.src) : null; if (s === null) continue;
      attrs += ' src="' + escAttr(s) + '" alt="' + escAttr((a.alt || '').slice(0, 300)) + '"';
      for (const k of ['width', 'height']) if (/^\d{1,4}$/.test(a[k] || '')) attrs += ' ' + k + '="' + a[k] + '"';
      attrs += ' loading="lazy"';
    } else if (tagName === 'td' || tagName === 'th') {
      for (const k of ['colspan', 'rowspan']) if (/^\d{1,2}$/.test(a[k] || '') && +a[k] > 1) attrs += ' ' + k + '="' + a[k] + '"';
      if (a.scope === 'row' || a.scope === 'col') attrs += ' scope="' + a.scope + '"';
    } else if (tagName === 'ol' || tagName === 'ul') {
      if (/^-?\d{1,6}$/.test(a.start || '')) attrs += ' start="' + a.start + '"';
    }
    out.push('<' + tagName + attrs + '>');
    if (!VOID.has(tagName)) stack.push({ name: tagName });
  }
  while (stack.length) out.push('</' + stack.pop().name + '>');
  return out.join('').trim();
}
module.exports = { clean };
