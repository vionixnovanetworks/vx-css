// ---- runtime (appended to the generated tokens by `vx native`) ----
// tw('p-4 bg-primary rounded-lg dark:bg-surface md:p-8', { dark: false, width: 390, theme: 'ocean' }) -> style object for React Native
const REM = 16;
const BP = TOKENS.breakpoints;
const DIM = { 'auto': 'auto', 'full': '100%', 'screen': '100%', 'px': 1 };
const unknownSeen = new Set();

function px(v) {
  if (typeof v === 'number') return v;
  v = String(v).trim();
  if (/^-?\d+(\.\d+)?px$/.test(v)) return parseFloat(v);
  if (/^-?\d+(\.\d+)?rem$/.test(v)) return parseFloat(v) * REM;
  if (/^-?\d+(\.\d+)?$/.test(v)) return parseFloat(v);
  return undefined;
}
function sp(n) { // spacing scale: 4 -> 16px; also 0.5, 1.5, px, [12px]
  if (n === 'px') return 1;
  if (/^\[.+\]$/.test(n)) return px(n.slice(1, -1));
  if (/^-?\d+(\.\d+)?$/.test(n)) return parseFloat(n) * TOKENS.space;
  return undefined;
}
function frac(n) { const m = /^(\d+)\/(\d+)$/.exec(n); return m ? (parseInt(m[1], 10) / parseInt(m[2], 10) * 100) + '%' : undefined; }
function size(n) { if (n in DIM) return DIM[n]; const f = frac(n); if (f) return f; return sp(n); }
function alpha(hex, a) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex); if (!m) return hex;
  const v = parseInt(m[1], 16); return 'rgba(' + (v >> 16 & 255) + ',' + (v >> 8 & 255) + ',' + (v & 255) + ',' + a + ')';
}
function color(name, ctx) {
  let a = 1; const sl = name.lastIndexOf('/');
  if (sl > 0) { a = parseInt(name.slice(sl + 1), 10) / 100; name = name.slice(0, sl); }
  const pal = ctx.colors; let c = pal[name];
  if (c === undefined && /^\[#[0-9a-fA-F]{6}\]$/.test(name)) c = name.slice(1, -1);
  if (c === undefined) return undefined;
  if (name === 'transparent') return 'transparent';
  return a === 1 ? c : alpha(c, a);
}
const SIDE = { '': ['', ''], x: ['Horizontal', ''], y: ['Vertical', ''], t: ['Top', ''], r: ['Right', ''], b: ['Bottom', ''], l: ['Left', ''], s: ['Start', ''], e: ['End', ''] };
const ALIGN = { start: 'flex-start', end: 'flex-end', center: 'center', stretch: 'stretch', baseline: 'baseline', between: 'space-between', around: 'space-around', evenly: 'space-evenly' };
const CORNER = { '': ['borderRadius'], t: ['borderTopLeftRadius', 'borderTopRightRadius'], b: ['borderBottomLeftRadius', 'borderBottomRightRadius'], l: ['borderTopLeftRadius', 'borderBottomLeftRadius'], r: ['borderTopRightRadius', 'borderBottomRightRadius'], tl: ['borderTopLeftRadius'], tr: ['borderTopRightRadius'], bl: ['borderBottomLeftRadius'], br: ['borderBottomRightRadius'] };

function one(cls, ctx) {
  let m, neg = false, c = cls;
  if (c[0] === '-') { neg = true; c = c.slice(1); }
  const sgn = v => (neg && typeof v === 'number') ? -v : v;
  // exact keywords
  switch (c) {
    case 'flex': return { display: 'flex' };
    case 'hidden': return { display: 'none' };
    case 'flex-row': return { flexDirection: 'row' };
    case 'flex-col': return { flexDirection: 'column' };
    case 'flex-row-reverse': return { flexDirection: 'row-reverse' };
    case 'flex-col-reverse': return { flexDirection: 'column-reverse' };
    case 'flex-wrap': return { flexWrap: 'wrap' };
    case 'flex-nowrap': return { flexWrap: 'nowrap' };
    case 'flex-1': return { flex: 1 };
    case 'flex-auto': return { flexGrow: 1, flexShrink: 1, flexBasis: 'auto' };
    case 'flex-none': return { flexGrow: 0, flexShrink: 0 };
    case 'grow': return { flexGrow: 1 };
    case 'grow-0': return { flexGrow: 0 };
    case 'shrink': return { flexShrink: 1 };
    case 'shrink-0': return { flexShrink: 0 };
    case 'absolute': return { position: 'absolute' };
    case 'relative': return { position: 'relative' };
    case 'overflow-hidden': return { overflow: 'hidden' };
    case 'overflow-visible': return { overflow: 'visible' };
    case 'overflow-scroll': return { overflow: 'scroll' };
    case 'text-left': return { textAlign: 'left' };
    case 'text-center': return { textAlign: 'center' };
    case 'text-right': return { textAlign: 'right' };
    case 'text-justify': return { textAlign: 'justify' };
    case 'uppercase': return { textTransform: 'uppercase' };
    case 'lowercase': return { textTransform: 'lowercase' };
    case 'capitalize': return { textTransform: 'capitalize' };
    case 'normal-case': return { textTransform: 'none' };
    case 'italic': return { fontStyle: 'italic' };
    case 'not-italic': return { fontStyle: 'normal' };
    case 'underline': return { textDecorationLine: 'underline' };
    case 'line-through': return { textDecorationLine: 'line-through' };
    case 'no-underline': return { textDecorationLine: 'none' };
    case 'border': return { borderWidth: 1 };
    case 'border-solid': return { borderStyle: 'solid' };
    case 'border-dashed': return { borderStyle: 'dashed' };
    case 'border-dotted': return { borderStyle: 'dotted' };
    case 'rounded': return { borderRadius: TOKENS.radius.DEFAULT };
    case 'shadow': return shadow('DEFAULT');
    case 'aspect-square': return { aspectRatio: 1 };
    case 'aspect-video': return { aspectRatio: 16 / 9 };
    case 'self-auto': return { alignSelf: 'auto' };
    case 'sr-only': return { position: 'absolute', width: 1, height: 1, overflow: 'hidden' };
    default: break;
  }
  if ((m = /^(p|m)([xytrblse]?)-(.+)$/.exec(c))) {
    const v = m[3] === 'auto' && m[1] === 'm' ? 'auto' : sp(m[3]); if (v === undefined) return null;
    const prop = (m[1] === 'p' ? 'padding' : 'margin') + SIDE[m[2]][0]; return { [prop]: sgn(v) };
  }
  if ((m = /^gap(-x|-y)?-(.+)$/.exec(c))) { const v = sp(m[2]); if (v === undefined) return null; return { [m[1] === '-x' ? 'columnGap' : m[1] === '-y' ? 'rowGap' : 'gap']: v }; }
  if ((m = /^space-(x|y)-(.+)$/.exec(c))) return null; // needs sibling selectors: use gap-*
  if ((m = /^(w|h|size|min-w|min-h|max-w|max-h)-(.+)$/.exec(c))) {
    const key = { w: 'width', h: 'height', 'min-w': 'minWidth', 'min-h': 'minHeight', 'max-w': 'maxWidth', 'max-h': 'maxHeight' }[m[1]];
    let v;
    if (m[1] === 'max-w' && TOKENS.maxWidth[m[2]] !== undefined) v = px(TOKENS.maxWidth[m[2]]); else v = size(m[2]);
    if (v === undefined) return null;
    if (m[1] === 'size') return { width: v, height: v };
    return { [key]: v };
  }
  if ((m = /^(top|right|bottom|left|start|end)-(.+)$/.exec(c))) { const v = size(m[2]); if (v === undefined || v === 'auto') return null; return { [m[1]]: sgn(v) }; }
  if ((m = /^inset(-x|-y)?-(.+)$/.exec(c))) { const v = size(m[2]); if (v === undefined) return null; const w = sgn(v); return m[1] === "-x" ? { left: w, right: w } : m[1] === "-y" ? { top: w, bottom: w } : { top: w, right: w, bottom: w, left: w }; }
  if ((m = /^z-(.+)$/.exec(c))) { const z = TOKENS.z[m[1]]; return z === undefined ? null : { zIndex: parseInt(z, 10) }; }
  if ((m = /^flex-(\d+)$/.exec(c))) return { flex: parseInt(m[1], 10) };
  if ((m = /^basis-(.+)$/.exec(c))) { const v = size(m[1]); return v === undefined ? null : { flexBasis: v }; }
  if ((m = /^items-(.+)$/.exec(c))) return ALIGN[m[1]] ? { alignItems: ALIAS_FIX(ALIGN[m[1]]) } : null;
  if ((m = /^justify-(.+)$/.exec(c))) return ALIGN[m[1]] ? { justifyContent: ALIGN[m[1]] } : null;
  if ((m = /^content-(.+)$/.exec(c))) return ALIGN[m[1]] ? { alignContent: ALIGN[m[1]] } : null;
  if ((m = /^self-(.+)$/.exec(c))) return ALIGN[m[1]] ? { alignSelf: ALIGN[m[1]] } : null;
  if ((m = /^opacity-(\d+)$/.exec(c))) return { opacity: parseInt(m[1], 10) / 100 };
  if ((m = /^rounded(?:-(t|b|l|r|tl|tr|bl|br))?(?:-(.+))?$/.exec(c))) {
    const key = m[2] === undefined ? 'DEFAULT' : m[2]; let r = TOKENS.radius[key];
    if (r === undefined && /^\[.+\]$/.test(key)) r = key.slice(1, -1);
    r = px(r); if (r === undefined) return null; if (r > 9000) r = 9999;
    const o = {}; CORNER[m[1] || ''].forEach(k => { o[k] = r; }); return o;
  }
  if ((m = /^border(?:-([xytrblse]))?-(\d+)$/.exec(c))) return { ['border' + (m[1] ? SIDE[m[1]][0] : '') + 'Width']: parseInt(m[2], 10) };
  if ((m = /^border(?:-([xytrblse]))$/.exec(c))) return { ['border' + SIDE[m[1]][0] + 'Width']: 1 };
  if ((m = /^border-(.+)$/.exec(c))) { const col = color(m[1], ctx); return col === undefined ? null : { borderColor: col }; }
  if ((m = /^bg-(.+)$/.exec(c))) { const col = color(m[1], ctx); return col === undefined ? null : { backgroundColor: col }; }
  if ((m = /^text-(.+)$/.exec(c))) {
    const fs = TOKENS.fontSize[m[1]];
    if (fs) return { fontSize: px(fs[0]), lineHeight: /^\d+(\.\d+)?$/.test(fs[1]) ? px(fs[0]) * parseFloat(fs[1]) : px(fs[1]) };
    if (/^\[\d+(px)?\]$/.test(m[1])) return { fontSize: px(m[1].slice(1, -1)) };
    const col = color(m[1], ctx); return col === undefined ? null : { color: col };
  }
  if ((m = /^font-(.+)$/.exec(c))) {
    if (TOKENS.fontWeight[m[1]]) return { fontWeight: String(TOKENS.fontWeight[m[1]]) };
    if (m[1] === 'sans' || m[1] === 'serif' || m[1] === 'mono') return { fontFamily: TOKENS.fontFamilyNative[m[1]] };
    return null;
  }
  if ((m = /^leading-(.+)$/.exec(c))) { const v = TOKENS.leading[m[1]]; if (v !== undefined) return { lineHeightMultiplier: parseFloat(v) }; const n = sp(m[1]); return n === undefined ? null : { lineHeight: n }; }
  if ((m = /^tracking-(.+)$/.exec(c))) { const v = TOKENS.tracking[m[1]]; return v === undefined ? null : { letterSpacingEm: parseFloat(v) }; }
  if ((m = /^shadow-(.+)$/.exec(c))) { if (m[1] === 'none') return { shadowOpacity: 0, elevation: 0 }; return TOKENS.shadow[m[1]] ? shadow(m[1]) : (color(m[1], ctx) ? { shadowColor: color(m[1], ctx) } : null); }
  return null;
}
function ALIAS_FIX(v) { return v; }
function shadow(key) { return Object.assign({}, TOKENS.shadowNative[key]); }

/** Resolve a class string to a React Native style object. Unknown (web only) classes are skipped. */
function tw(classes, opts) {
  opts = opts || {};
  const theme = opts.theme || '';
  const colors = Object.assign({}, TOKENS.colors, TOKENS.themes[theme] || {}, opts.dark ? (TOKENS.themes.dark || {}) : {});
  if (opts.theme && opts.dark) Object.assign(colors, TOKENS.themes[theme] || {}, TOKENS.themes.dark || {}); // dark keeps its surfaces
  const ctx = { colors };
  const width = opts.width === undefined ? 0 : opts.width;
  const out = {};
  const list = String(classes || '').split(/\s+/).filter(Boolean);
  // apply plain first, then breakpoints in ascending order, then dark
  const order = ['sm', 'md', 'lg', 'xl', '2xl'];
  const buckets = { base: [], sm: [], md: [], lg: [], xl: [], '2xl': [], dark: [] };
  list.forEach(tok => {
    const parts = tok.split(':'); const base = parts.pop(); let slot = 'base';
    for (const p of parts) {
      if (p === 'dark') { slot = 'dark'; } else if (BP[p] !== undefined) { if (slot !== 'dark') slot = p; } else { slot = null; break; } // hover:, focus:, print: ... have no touch equivalent
    }
    if (slot === null) return;
    buckets[slot].push(base);
  });
  const run = arr => arr.forEach(cls => {
    const r = one(cls, ctx);
    if (r === null) { if (!unknownSeen.has(cls)) { unknownSeen.add(cls); tw.unknown.add(cls); } return; }
    Object.assign(out, r);
  });
  run(buckets.base);
  order.forEach(bp => { if (width >= BP[bp]) run(buckets[bp]); });
  if (opts.dark) {
    const dctx = ctx; buckets.dark.forEach(cls => { const r = one(cls, dctx); if (r) Object.assign(out, r); });
  }
  if (out.lineHeightMultiplier !== undefined) { if (out.fontSize) out.lineHeight = Math.round(out.fontSize * out.lineHeightMultiplier * 100) / 100; delete out.lineHeightMultiplier; }
  if (out.letterSpacingEm !== undefined) { out.letterSpacing = Math.round((out.fontSize || 14) * out.letterSpacingEm * 100) / 100; delete out.letterSpacingEm; }
  return out;
}
tw.unknown = new Set();
/** Same as tw but memoised by (classes, options) for use in render functions. */
const cache = new Map();
function twm(classes, opts) { const k = classes + '|' + (opts ? (opts.dark ? 'd' : '') + (opts.theme || '') + (opts.width || '') : ''); let v = cache.get(k); if (!v) { v = tw(classes, opts); cache.set(k, v); } return v; }

/** Ready made styles for the most common components (buttons, inputs, cards, badges). */
function components(opts) {
  return {
    button: tw('px-4 py-2 rounded-md bg-primary items-center justify-center', opts),
    buttonText: tw('text-primary-fg font-semibold text-sm', opts),
    buttonOutline: tw('px-4 py-2 rounded-md border border-border items-center justify-center', opts),
    input: tw('px-3 py-2 rounded-md border border-border bg-surface text-fg text-base', opts),
    card: Object.assign(tw('p-4 rounded-lg bg-surface border border-border', opts), shadow('sm')),
    badge: tw('px-2 py-1 rounded-full bg-primary', opts),
    badgeText: tw('text-xs font-semibold text-primary-fg', opts),
    screen: tw('flex-1 bg-bg', opts),
    title: tw('text-2xl font-bold text-fg', opts),
    muted: tw('text-sm text-muted-fg', opts)
  };
}
