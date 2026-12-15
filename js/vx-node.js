'use strict';
/**
 * vx-node.js - the Node.js build engine for vx-css. Same output as the PHP engine (tests/parity-build.js proves it),
 * so Python, React, Vue, Laravel or any other project can build with `npx vx-css build` and no PHP installed.
 * Needs Node 16+ and no npm packages.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const VXCore = require('./vx-core.js');

const VERSION = '0.4.0';

// ---------- Scanner ----------
function candidates(text) {
  const found = new Set();
  const m = text.match(/[A-Za-z0-9_\-@!:\/\.\[\]#%,()*+]+/g);
  if (m) {
    for (const tok of m) {
      found.add(tok);
      const t = tok.replace(/^[.,:;]+|[.,:;]+$/g, '');
      if (t !== '' && t !== tok) found.add(t);
      const t2 = t.replace(/^\(+/, '').replace(/\)+$/, '');
      if (t2 !== '' && t2 !== t) found.add(t2);
    }
  }
  return Array.from(found);
}

function expand(base, patterns) {
  const regexes = patterns.map((p) => {
    p = p.replace(/\\/g, '/');
    let re = p.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    re = re.replace(/\*\*\//g, '\u0001').replace(/\*\*/g, '\u0002').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]');
    re = re.replace(/\u0001/g, '(?:.*/)?').replace(/\u0002/g, '.*');
    return new RegExp('^' + re + '$');
  });
  const skip = new Set(['node_modules', 'vendor', '.git', 'dist']);
  const files = [];
  let baseReal;
  try { baseReal = fs.realpathSync(base); } catch (e) { return []; }
  (function walk(dir) {
    let names;
    try { names = fs.readdirSync(dir); } catch (e) { return; }
    for (const name of names) {
      const p = path.join(dir, name);
      let st;
      try { st = fs.statSync(p); } catch (e) { continue; }
      if (st.isDirectory()) { if (!skip.has(name)) walk(p); continue; }
      const rel = path.relative(baseReal, p).split(path.sep).join('/');
      if (regexes.some((r) => r.test(rel))) files.push(p);
    }
  })(baseReal);
  return files.sort();
}

function scanFiles(files) {
  const all = new Set();
  for (const f of files) {
    let text;
    try { text = fs.readFileSync(f, 'utf8'); } catch (e) { continue; }
    if (text.length > 5000000) continue;
    for (const c of candidates(text)) all.add(c);
  }
  return Array.from(all);
}

// ---------- Minifier ----------
function minifyCss(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  css = css.replace(/\s+/g, ' ');
  css = css.replace(/\s*([{};,])\s*/g, '$1');
  css = css.replace(/:\s+/g, ':');
  css = css.split(';}').join('}');
  return css.trim();
}

// ---------- Tokens ----------
function declarations(section, scales) {
  let out = '';
  if (section.space !== undefined && section.space !== null) out += '--vx-space:' + section.space + ';';
  for (const scale of Object.keys(scales)) {
    const prefix = scales[scale];
    const sec = section[scale];
    if (!sec || typeof sec !== 'object' || Array.isArray(sec)) continue;
    for (const key of Object.keys(sec)) {
      const val = sec[key];
      const name = '--vx-' + prefix + '-' + key;
      if (Array.isArray(val)) {
        out += name + ':' + val[0] + ';';
        if (val[1] !== undefined && val[1] !== null) out += name + '--lh:' + val[1] + ';';
      } else out += name + ':' + val + ';';
    }
  }
  return out;
}
function cssVars(theme, scales, darkMode, minify, extra) {
  const sep = minify ? '' : '\n';
  const root = Object.assign({}, theme); delete root.themes;
  let css = ':root{color-scheme:light;' + declarations(root, scales) + '}' + sep;
  const themes = Object.assign({}, theme.themes || {});
  for (const name of Object.keys(extra || {})) if (!Object.prototype.hasOwnProperty.call(themes, name)) themes[name] = extra[name];
  for (const name of Object.keys(themes)) {
    const decl = declarations(themes[name], scales);
    if (name === 'dark') {
      if (darkMode === 'media') css += '@media (prefers-color-scheme:dark){:root{color-scheme:dark;' + decl + '}}' + sep;
      else css += '.dark,[data-theme=dark]{color-scheme:dark;' + decl + '}' + sep;
      continue;
    }
    css += '[data-theme=' + name + ']{' + decl + '}' + sep;
    const dark = themes[name].dark && typeof themes[name].dark === 'object' ? declarations(themes[name].dark, scales) : '';
    if (dark !== '') {
      if (darkMode === 'media') css += '@media (prefers-color-scheme:dark){[data-theme=' + name + ']{color-scheme:dark;' + dark + '}}' + sep;
      else css += '.dark[data-theme=' + name + '],.dark [data-theme=' + name + '],[data-theme=' + name + '] .dark{color-scheme:dark;' + dark + '}' + sep;
    }
  }
  return css;
}

// ---------- Enumerator (common classes for vx.full.css) ----------
const SPACE = ['px', '0', '0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '5', '6', '7', '8', '9', '10', '11', '12', '14', '16', '20', '24', '28', '32', '36', '40', '44', '48', '52', '56', '60', '64', '72', '80', '96'];
const FRACS = ['1/2', '1/3', '2/3', '1/4', '3/4', '1/5', '2/5', '3/5', '4/5', '1/6', '5/6'];
const INTS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '15', '20', '25', '30', '40', '50', '60', '70', '75', '80', '90', '95', '100', '105', '110', '125', '150'];
const PX = ['0', '1', '2', '3', '4', '5', '6', '8', '10', '12', '16', '20', '24', '32'];
const DEG = ['0', '1', '2', '3', '6', '12', '15', '30', '45', '60', '90', '180'];
const MS = ['0', '75', '100', '150', '200', '300', '500', '700', '1000'];
const OPACITIES = ['5', '10', '20', '25', '30', '40', '50', '60', '70', '75', '80', '90', '95'];
const RESPONSIVE_STATIC = /^(block|inline|inline-block|inline-flex|flex|grid|inline-grid|contents|hidden|table|static|fixed|absolute|relative|sticky|flex-[a-z0-9-]+|items-[a-z]+|justify-[a-z-]+|self-[a-z]+|content-[a-z]+|place-[a-z-]+|text-(left|center|right|justify|start|end)|overflow-[a-z-]+|visible|invisible|grow|grow-0|shrink|shrink-0|order-[a-z]+|float-[a-z]+|truncate|rounded|border|border-[trblxy]|shadow|shadow-none|uppercase|lowercase|capitalize|italic|underline|no-underline|col-span-full|grid-cols-none|center|object-[a-z-]+|aspect-[a-z]+|sr-only|not-sr-only|bg-cover|bg-contain|bg-center|text-balance|antialiased)$/;
const RESPONSIVE_DYNAMIC = ['p', 'px', 'py', 'pt', 'pr', 'pb', 'pl', 'ps', 'pe', 'm', 'mx', 'my', 'mt', 'mr', 'mb', 'ml', 'ms', 'me', 'gap', 'gap-x', 'gap-y', 'w', 'h', 'min-w', 'min-h', 'max-w', 'max-h', 'size', 'grid-cols', 'grid-rows', 'col-span', 'row-span', 'space-x', 'space-y', 'order', 'basis', 'inset', 'inset-x', 'inset-y', 'top', 'right', 'bottom', 'left', 'text-fluid', 'leading', 'rounded', 'opacity', 'stack', 'hstack', 'grid-fit', 'grid-fill', 'line-clamp'];
const STATE_PREFIXES = ['bg', 'text', 'border', 'ring', 'outline', 'fill', 'stroke', 'decoration', 'accent'];
const STATE_VARIANTS = ['hover', 'focus', 'active', 'focus-visible', 'dark', 'group-hover', 'disabled'];
const EXTRAS = ['hover:underline', 'hover:no-underline', 'hover:opacity-100', 'hover:opacity-90', 'hover:opacity-75', 'hover:opacity-50', 'hover:shadow-md', 'hover:shadow-lg', 'hover:shadow-xl', 'hover:shadow-glow', 'hover:scale-105', 'hover:scale-110', 'hover:-translate-y-0.5', 'hover:-translate-y-1', 'hover:-translate-y-2', 'hover:translate-x-1', 'hover:rotate-3', 'focus:outline-none', 'focus:ring-2', 'focus:ring-4', 'focus-visible:ring-2', 'focus-visible:ring-4', 'focus:shadow-glow', 'active:scale-95', 'active:scale-90', 'disabled:opacity-50', 'disabled:cursor-not-allowed', 'disabled:pointer-events-none', 'group-hover:opacity-100', 'group-hover:translate-x-1', 'group-hover:scale-105', 'group-hover:underline', 'dark:shadow-none', 'dark:border-border', 'motion-reduce:transition-none', 'motion-reduce:animate-none', 'motion-safe:animate-fade-in', 'print:hidden', 'print:block', 'peer-checked:bg-primary', 'peer-checked:text-primary-fg', 'placeholder:text-muted-fg', 'file:border-0', 'before:content-empty', 'after:content-empty', 'first:mt-0', 'last:mb-0', 'odd:bg-surface-2', 'even:bg-surface-2', 'rtl:flex-row-reverse', 'rtl:text-right'];

function values(r, theme) {
  const t = r.t;
  switch (t) {
    case 'space': return SPACE;
    case 'spaceauto': return SPACE.concat(['auto']);
    case 'size': return SPACE.concat(['auto', 'full', 'min', 'max', 'fit'], FRACS);
    case 'sizew': return SPACE.concat(['auto', 'full', 'min', 'max', 'fit', 'screen'], FRACS);
    case 'sizeh': return SPACE.concat(['auto', 'full', 'min', 'max', 'fit', 'screen', 'svh', 'dvh'], FRACS);
    case 'inset': return SPACE.concat(['auto', 'full'], FRACS);
    case 'int': return INTS;
    case 'px': return PX;
    case 'deg': return DEG;
    case 'ms': return MS;
    case 'color': return Object.keys(theme.colors || {}).concat(['transparent', 'current']);
    case 'arb': return [];
  }
  if (t.indexOf('scale:') === 0) return Object.keys(theme[t.slice(6)] || {});
  return [];
}
function enumerate(rulesData, theme, breakpoints) {
  const stat = []; const dyn = [];
  rulesData.rules.forEach((rule) => { if (rule.n !== undefined && rule.n !== null) stat.push(rule.n); else dyn.push(rule); });
  const base = []; const responsive = [];
  for (const name of stat) { base.push(name); if (RESPONSIVE_STATIC.test(name)) responsive.push(name); }
  const semantic = Object.keys(theme.colors || {}).filter((k) => !/-[0-9]{2,3}$/.test(k));
  const NOEXT = ['auto', 'full', 'min', 'max', 'fit', 'screen'];
  for (const r of dyn) {
    const isResp = RESPONSIVE_DYNAMIC.indexOf(r.p) > -1;
    const isState = STATE_PREFIXES.indexOf(r.p) > -1;
    for (const v of values(r, theme)) {
      const names = [r.p + '-' + v];
      if (r.neg && NOEXT.indexOf(v) < 0 && v !== '0') names.push('-' + r.p + '-' + v);
      for (const n of names) { base.push(n); if (isResp && r.t !== 'scale:fontSize') responsive.push(n); }
      if (r.t === 'scale:fontSize') responsive.push(names[0]);
      if (isState && r.t === 'color' && semantic.concat(['transparent', 'current']).indexOf(v) > -1) {
        for (const sv of STATE_VARIANTS) base.push(sv + ':' + names[0]);
      }
    }
    if (r.t === 'color' && ['bg', 'text', 'border', 'from', 'to', 'ring', 'divide', 'outline'].indexOf(r.p) > -1) {
      for (const key of semantic) for (const o of OPACITIES) base.push(r.p + '-' + key + '/' + o);
    }
  }
  for (const c of responsive) for (const bp of Object.keys(breakpoints)) base.push(bp + ':' + c);
  for (const e of EXTRAS) base.push(e);
  return Array.from(new Set(base));
}

// ---------- Cache (hashed file) ----------
function cacheWrite(dir, css, keep) {
  keep = keep || 3;
  fs.mkdirSync(dir, { recursive: true });
  const name = 'vx-' + crypto.createHash('sha1').update(css).digest('hex').slice(0, 8) + '.css';
  const p = path.join(dir, name);
  if (!fs.existsSync(p)) { const tmp = p + '.tmp' + process.pid; fs.writeFileSync(tmp, css); fs.renameSync(tmp, p); }
  const files = fs.readdirSync(dir).filter((f) => /^vx-[0-9a-f]{8}\.css$/.test(f)).map((f) => ({ f, t: fs.statSync(path.join(dir, f)).mtimeMs })).sort((a, b) => b.t - a.t);
  for (const o of files.slice(keep)) { if (o.f !== name) { try { fs.unlinkSync(path.join(dir, o.f)); } catch (e) { /* ignore */ } } }
  return name;
}

// ---------- Engine ----------
class Engine {
  constructor(config, root) {
    this.config = Object.assign({ content: [], output: 'dist/vx.css', minify: false, layers: true, darkMode: 'class', classPrefix: '', safelist: [], bundles: [], rules: 'rules/rules.json', css: 'css' }, config);
    this.root = root.replace(/[\\/]+$/, '');
    this.pkg = path.resolve(__dirname, '..');
    const rulesText = fs.readFileSync(this.res(this.config.rules), 'utf8');
    this.rulesData = JSON.parse(rulesText);
    this.rulesPristine = JSON.parse(rulesText);
    this.theme = this.config.theme || {};
    this.extraBundles = [];
    this.core = VXCore.createEngine({ rules: this.rulesData, theme: this.theme, darkMode: this.config.darkMode, classPrefix: this.config.classPrefix, layers: this.config.layers });
  }
  static fromFile(configPath) {
    const full = path.resolve(configPath);
    const config = JSON.parse(fs.readFileSync(full, 'utf8'));
    const own = path.join(__dirname, '..', 'vx.config.json');
    if (fs.existsSync(own) && fs.realpathSync(own) !== fs.realpathSync(full)) {
      // Your file only needs the tokens you change: the theme is merged over the built-in one
      // (lists such as a font size [size, line-height] are replaced as a whole).
      const base = JSON.parse(fs.readFileSync(own, 'utf8'));
      if (base.theme && typeof base.theme === 'object') config.theme = Engine.mergeTheme(base.theme, config.theme && typeof config.theme === 'object' ? config.theme : {});
    }
    return new Engine(config, path.dirname(full));
  }
  /** Objects merge key by key, everything else (numbers, strings, lists) from `over` replaces the base value. */
  static mergeTheme(base, over) {
    const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
    const out = Object.assign({}, base);
    for (const k of Object.keys(over)) out[k] = isObj(over[k]) && isObj(base[k]) ? Engine.mergeTheme(base[k], over[k]) : over[k];
    return out;
  }
  /** Resolve a framework file (rules, css, js): the project folder first, then the vx-css package itself. */
  res(rel) { const a = this.path(rel); if (fs.existsSync(a)) return a; const b = path.join(this.pkg, rel); return fs.existsSync(b) ? b : a; }
  path(rel) { return path.isAbsolute(rel) || /^[A-Za-z]:[\\/]/.test(rel) ? rel : path.join(this.root, rel); }
  utilities(classes, minify, layers) {
    const set = Array.from(new Set(classes.concat(this.config.safelist || [])));
    return this.core.utilities(set, minify === undefined ? !!this.config.minify : minify, layers === undefined ? !!this.config.layers : layers);
  }
  /** Switch on more theme bundles (names, or "all"). Same as the "bundles" config key; used for `@theme` in input.css. */
  useBundles(names) { for (let n of names || []) { n = String(n).trim(); if (n && !this.extraBundles.includes(n)) this.extraBundles.push(n); } }
  /** Every ready-made bundle: name -> section (colours, dark colours, label, family). */
  bundleLibrary() {
    const file = this.res('themes/bundles.json');
    if (!Engine._lib) Engine._lib = {};
    if (!Engine._lib[file]) {
      let j = {}; try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { /* no library */ }
      Engine._lib[file] = j && typeof j.bundles === 'object' && j.bundles ? j.bundles : {};
    }
    return Engine._lib[file];
  }
  wantedBundles() {
    let cfg = this.config.bundles || [];
    if (typeof cfg === 'string') cfg = cfg.split(/[\s,]+/).filter(Boolean);
    return [].concat(cfg, this.extraBundles).map((n) => String(n).trim()).filter(Boolean);
  }
  /** The bundles that are switched on, in the order of the library. */
  themeBundles() {
    const want = this.wantedBundles(); const lib = this.bundleLibrary(); const all = want.includes('all'); const out = {};
    for (const name of Object.keys(lib)) if (all || want.includes(name)) out[name] = lib[name];
    return out;
  }
  /** Asked-for names that are neither a bundle nor a theme of your own. */
  unknownBundles() {
    const lib = this.bundleLibrary(); const own = (this.theme && this.theme.themes) || {};
    return this.wantedBundles().filter((n) => n !== 'all' && !lib[n] && !own[n]);
  }
  staticCss(minify) {
    minify = minify === undefined ? !!this.config.minify : minify;
    const layers = !!this.config.layers; const sep = minify ? '' : '\n';
    const dir = this.res(this.config.css);
    const rd = (n) => { try { return fs.readFileSync(path.join(dir, n), 'utf8'); } catch (e) { return ''; } };
    let base = rd('base.css'); let components = rd('components.css') + rd('pro.css');
    if (minify) { base = minifyCss(base); components = minifyCss(components); }
    const vars = cssVars(this.theme, this.rulesData.scales, String(this.config.darkMode), minify, this.themeBundles());
    if (layers) return '@layer vx.base,vx.components,vx.utilities;' + sep + '@layer vx.base{' + sep + vars + base + sep + '}' + sep + '@layer vx.components{' + sep + components + sep + '}' + sep;
    return vars + base + sep + components + sep;
  }
  build(classes, minify) {
    minify = minify === undefined ? !!this.config.minify : minify;
    const css = this.staticCss(minify) + this.utilities(classes, minify);
    return minify ? css : '/* vx-css ' + VERSION + ' */\n' + css;
  }
  buildFromText(text, minify) { return this.build(candidates(text), minify); }
  contentFiles() { return expand(this.root, this.config.content); }
  scanContent() { return scanFiles(this.contentFiles()); }
  commonClasses() { return enumerate(this.rulesData, this.theme, this.theme.breakpoints || {}); }
  explain(list) {
    const classes = list.split(/\s+/).filter(Boolean);
    const bad = classes.filter((c) => !this.core.isValid(c));
    let css = this.utilities(classes, false, false);
    if (bad.length) css += '/* not recognised: ' + bad.join(' ') + ' */\n';
    return css;
  }
  runtimeJs() {
    const dir = this.res('js');
    const core = fs.readFileSync(path.join(dir, 'vx-core.js'), 'utf8');
    const runtime = fs.readFileSync(path.join(dir, 'vx-runtime.js'), 'utf8');
    const payload = { rules: this.rulesPristine, theme: this.theme, baseCss: this.staticCss(true), darkMode: this.config.darkMode, classPrefix: this.config.classPrefix, layers: !!this.config.layers, version: VERSION };
    const json = JSON.stringify(payload).split(String.fromCharCode(0x2028)).join('\\u2028').split(String.fromCharCode(0x2029)).join('\\u2029');
    return '/* vx-css runtime ' + VERSION + ' - generated by `vx build`, do not edit */\n(function(root){\n' + core + '\n' + runtime + '\nroot.VX.configure(' + json + ');\n})(typeof window!==\'undefined\'?window:globalThis);\n';
  }
  /** Platform hook: write a hashed CSS file for the given page bodies, return its file name. */
  regenerate(texts, outDir) {
    const set = new Set();
    for (const t of texts) for (const c of candidates(t)) set.add(c);
    return cacheWrite(outDir, this.build(Array.from(set), true));
  }
}

module.exports = { Engine, candidates, expand, scanFiles, minifyCss, cssVars, enumerate, cacheWrite, VERSION };
