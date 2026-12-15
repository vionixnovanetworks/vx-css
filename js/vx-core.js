/*!
 * vx-core.js - the vx-css engine in JavaScript.
 *
 * A line-for-line port of src/Parser.php, src/Generator.php and src/Sanitizer.php.
 * It reads the same rules/rules.json and tokens as the PHP engine, so both produce
 * identical CSS (tests/parity.php checks this).
 */
var VXCore = (function () {
  'use strict';

  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };

  // ------------------------------------------------------------------ sanitizer
  var FUNCS = ['calc', 'min', 'max', 'clamp', 'var', 'rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch',
    'oklab', 'oklch', 'color-mix', 'minmax', 'repeat', 'fit-content', 'cubic-bezier'];
  var COLOR_FUNCS = ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color-mix', 'var'];
  var LENGTH_FUNCS = ['calc', 'min', 'max', 'clamp', 'var'];
  var UNITS = 'px|rem|em|%|vh|vw|vmin|vmax|svh|dvh|lvh|svw|dvw|lvw|ch|ex|cqw|cqh|fr|deg|s|ms';
  var RE_LENGTH = new RegExp('^-?([0-9]+\\.?[0-9]*|\\.[0-9]+)(' + UNITS + ')?$');

  function isSafe(v) {
    var n = v.length;
    if (n === 0 || n > 200) return false;
    if (!/^[A-Za-z0-9#%.,+\-*\/() ]+$/.test(v)) return false;
    if (v.indexOf('/*') !== -1 || v.indexOf('*/') !== -1) return false;
    var m, re = /([A-Za-z-]*)\(/g;
    while ((m = re.exec(v)) !== null) {
      if (FUNCS.indexOf(m[1]) === -1) return false;
    }
    var depth = 0;
    for (var i = 0; i < n; i++) {
      var c = v.charAt(i);
      if (c === '(') depth++;
      else if (c === ')') { depth--; if (depth < 0) return false; }
    }
    if (depth !== 0) return false;
    var re2 = /var\(([^)]{0,2})/g, m2;
    while ((m2 = re2.exec(v)) !== null) {
      if (m2[1].substr(0, 2) !== '--') return false;
    }
    return true;
  }

  function isFn(v, names) {
    var m = /^([A-Za-z-]+)\(/.exec(v);
    if (!m) return false;
    return names.indexOf(m[1]) !== -1 && v.charAt(v.length - 1) === ')';
  }

  function kindOk(kind, v) {
    switch (kind) {
      case 'any': return true;
      case 'length': return RE_LENGTH.test(v) || isFn(v, LENGTH_FUNCS);
      case 'color':
        return /^#[0-9a-fA-F]{3,8}$/.test(v) || v === 'transparent' || v === 'currentColor' || v === 'currentcolor' ||
          isFn(v, COLOR_FUNCS);
      case 'number': return /^-?([0-9]+\.?[0-9]*|\.[0-9]+)$/.test(v) || isFn(v, ['var', 'calc']);
      case 'percentage': return /^[0-9]+(\.[0-9]+)?%$/.test(v) || isFn(v, ['var', 'calc']);
    }
    return false;
  }

  function negate(v) {
    if (/^-?([0-9]+\.?[0-9]*|\.[0-9]+)[a-z%]*$/.test(v)) {
      return v.charAt(0) === '-' ? v.substr(1) : '-' + v;
    }
    if (isFn(v, LENGTH_FUNCS)) return 'calc(-1 * ' + v + ')';
    return null;
  }

  // ------------------------------------------------------------------ helpers
  function splitTop(s, sep) {
    var out = [], depth = 0, cur = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (c === '[') depth++;
      else if (c === ']') depth--;
      if (c === sep && depth === 0) { out.push(cur); cur = ''; }
      else cur += c;
    }
    out.push(cur);
    return out;
  }

  function replaceFirst(subject, search, replace) {
    var pos = subject.indexOf(search);
    if (pos === -1) return subject;
    return subject.substr(0, pos) + replace + subject.substr(pos + search.length);
  }

  function replaceAll(subject, search, replace) {
    return subject.split(search).join(replace);
  }

  function escapeClass(cls) {
    var out = '', i = 0;
    for (var ch of cls) {
      if (i === 0 && /^[0-9]$/.test(ch)) out += '\\3' + ch + ' ';
      else if (/^[A-Za-z0-9_-]$/.test(ch) || ch.codePointAt(0) > 127) out += ch;
      else out += '\\' + ch;
      i++;
    }
    return out;
  }

  function defaultKind(type) {
    if (type === 'color') return 'color';
    if (type === 'int') return 'number';
    if (type === 'arb' || type === 'scale' || type.indexOf('scale:') === 0) return 'any';
    return 'length';
  }

  function fill(tpl, val) {
    if (val === null) return tpl;
    if (tpl.indexOf('{lh}') !== -1) {
      if (val.lh === undefined) return null;
      tpl = replaceAll(tpl, '{lh}', val.lh);
    }
    return replaceAll(tpl, '{v}', val.v);
  }

  function spaceValue(type, raw, neg) {
    if (/^[0-9]+(\.[0-9]+)?$/.test(raw)) {
      if (raw === '0') return '0px';
      return 'calc(var(--vx-space)*' + (neg ? '-' : '') + raw + ')';
    }
    if (raw === 'px') return neg ? '-1px' : '1px';
    if (type === 'space') return null;
    if (raw === 'auto') return neg ? null : 'auto';
    if (type === 'spaceauto') return null;
    var m = /^([0-9]+)\/([0-9]+)$/.exec(raw);
    if (m) {
      if (parseInt(m[2], 10) === 0) return null;
      return 'calc(' + m[1] + ' / ' + m[2] + ' * ' + (neg ? '-' : '') + '100%)';
    }
    if (raw === 'full') return neg ? '-100%' : '100%';
    if (neg || type === 'inset') return null;
    if (raw === 'min') return 'min-content';
    if (raw === 'max') return 'max-content';
    if (raw === 'fit') return 'fit-content';
    var map = {};
    if (type === 'sizew') map = { screen: '100vw', svw: '100svw', dvw: '100dvw', lvw: '100lvw', svh: '100svh', dvh: '100dvh', lvh: '100lvh' };
    else if (type === 'sizeh') map = { screen: '100vh', svh: '100svh', dvh: '100dvh', lvh: '100lvh', svw: '100svw', dvw: '100dvw', lvw: '100lvw', lh: '1lh' };
    else if (type === 'size') map = { svw: '100svw', dvw: '100dvw', lvw: '100lvw', svh: '100svh', dvh: '100dvh', lvh: '100lvh' };
    return has(map, raw) ? map[raw] : null;
  }

  // ------------------------------------------------------------------ engine
  function createEngine(opts) {
    var rulesData = opts.rules;
    var theme = opts.theme || {};
    var darkMode = opts.darkMode || 'class';
    var classPrefix = opts.classPrefix || '';
    var scales = rulesData.scales;
    var variants = rulesData.variants;

    var statics = new Map();
    var dynamics = [];
    rulesData.rules.forEach(function (r, i) {
      r.rank = i;
      if (r.n !== undefined) statics.set(r.n, r); else dynamics.push(r);
    });

    var pseudo = new Map(Object.entries(variants.pseudo));
    var pseudoEl = new Map(Object.entries(variants.pseudoEl));
    var selector = new Map(Object.entries(variants.selector));
    var media = new Map();
    Object.keys(variants.media).forEach(function (k) {
      media.set(k, ['@media ' + variants.media[k][0], variants.media[k][1]]);
    });
    Object.keys(variants.atrule || {}).forEach(function (k) { media.set(k, [variants.atrule[k][0], variants.atrule[k][1]]); });
    if (darkMode === 'media') media.set('dark', ['@media ' + variants.dark.media, 700]);
    else selector.set('dark', variants.dark['class']);
    var bps = theme.breakpoints || {};
    var bpNames = Object.keys(bps);
    bpNames.forEach(function (name, i) {
      var px = parseInt(bps[name], 10);
      media.set(name, ['@media (min-width:' + px + 'px)', 100 + i * 10]);
      media.set('max-' + name, ['@media (max-width:' + (px - 1) + 'px)', 10 + (bpNames.length - 1 - i) * 5]);
    });
    Object.keys(theme.containers || {}).forEach(function (name, i) {
      media.set('@' + name, ['@container (min-width:' + theme.containers[name] + ')', 300 + i * 10]);
    });

    function tokenHas(scale, key) {
      return has(theme, scale) && theme[scale] !== null && typeof theme[scale] === 'object' && has(theme[scale], key);
    }
    function varName(scale, key) { return '--vx-' + scales[scale] + '-' + key; }

    function builtin(type, raw, neg) {
      if (type.indexOf('scale:') === 0) {
        var scale = type.substr(6);
        if (!tokenHas(scale, raw)) return null;
        var base = varName(scale, raw);
        if (neg) return { v: 'calc(var(' + base + ') * -1)' };
        var item = theme[scale][raw];
        var out = { v: 'var(' + base + ')' };
        if (Array.isArray(item) && item.length > 1) out.lh = 'var(' + base + '--lh)';
        return out;
      }
      switch (type) {
        case 'color':
          if (neg) return null;
          if (raw === 'transparent') return { v: 'transparent' };
          if (raw === 'current') return { v: 'currentColor' };
          if (raw === 'inherit') return { v: 'inherit' };
          if (!tokenHas('colors', raw)) return null;
          return { v: 'var(' + varName('colors', raw) + ')' };
        case 'int':
          if (!/^[0-9]+$/.test(raw)) return null;
          return { v: (neg && raw !== '0' ? '-' : '') + raw };
        case 'px':
          if (!/^[0-9]+$/.test(raw)) return null;
          return { v: raw === '0' ? '0px' : (neg ? '-' : '') + raw + 'px' };
        case 'deg':
          if (!/^[0-9]+(\.[0-9]+)?$/.test(raw)) return null;
          return { v: (neg ? '-' : '') + raw + 'deg' };
        case 'ms':
          if (!/^[0-9]+$/.test(raw)) return null;
          return { v: raw + 'ms' };
        case 'pct':
          if (!/^[0-9]+%$/.test(raw)) return null;
          return { v: raw };
        case 'frac':
          var fm = /^([0-9]+)\/([0-9]+)$/.exec(raw);
          if (!fm || parseInt(fm[2], 10) === 0) return null;
          return { v: 'calc(' + fm[1] + ' / ' + fm[2] + ' * ' + (neg ? '-' : '') + '100%)' };
        case 'space': case 'spaceauto': case 'size': case 'sizew': case 'sizeh': case 'inset':
          var sv = spaceValue(type, raw, neg);
          return sv === null ? null : { v: sv };
      }
      return null;
    }

    function value(rule, raw, neg) {
      var type = rule.t;
      var kind = rule.k !== undefined ? rule.k : defaultKind(type);
      var op = null, m;
      if (type === 'color') {
        m = /^([\s\S]*)\/([0-9]{1,3})$/.exec(raw);
        if (m && parseInt(m[2], 10) <= 100) { raw = m[1]; op = m[2]; }
      }
      var len = raw.length;
      if (len >= 3 && raw.charAt(0) === '[' && raw.charAt(len - 1) === ']') {
        var inner = raw.substr(1, len - 2);
        var h = /^(color|length|number|percentage|any):([\s\S]*)$/.exec(inner);
        if (h) {
          if (h[1] !== kind) return null;
          inner = h[2];
        }
        inner = inner.split('_').join(' ');
        if (!isSafe(inner) || !kindOk(kind, inner)) return null;
        if (neg) {
          inner = negate(inner);
          if (inner === null) return null;
        }
        if (op !== null) inner = 'color-mix(in srgb,' + inner + ' ' + op + '%,transparent)';
        return { v: inner, arb: true };
      }
      if (type === 'arb') return null;
      var v = builtin(type, raw, neg);
      if (v === null) return null;
      if (op !== null) v.v = 'color-mix(in srgb,' + v.v + ' ' + op + '%,transparent)';
      return v;
    }

    var cache = new Map();

    function resolve(cls) {
      if (cls === '' || cls.length > 300) return null;
      var parts = splitTop(cls, ':');
      var utility = parts.pop();
      if (utility === undefined || utility === '') return null;
      var important = false;
      if (utility.charAt(0) === '!') {
        important = true;
        utility = utility.substr(1);
        if (utility === '') return null;
      }
      var neg;
      if (classPrefix !== '') {
        neg = utility.charAt(0) === '-';
        var u0 = neg ? utility.substr(1) : utility;
        if (u0.substr(0, classPrefix.length) !== classPrefix) return null;
        utility = (neg ? '-' : '') + u0.substr(classPrefix.length);
      }

      var sel = '.' + escapeClass(cls);
      var wrappers = [], orders = [], weight = 0, needContent = false;
      for (var i = 0; i < parts.length; i++) {
        var name = parts[i];
        if (pseudo.has(name)) {
          sel += pseudo.get(name)[0];
          weight += pseudo.get(name)[1];
        } else if (pseudoEl.has(name)) {
          sel += pseudoEl.get(name);
          if (name === 'before' || name === 'after') needContent = true;
        } else if (selector.has(name)) {
          sel = replaceFirst(selector.get(name)[0], '&', sel);
          weight += selector.get(name)[1];
        } else if (media.has(name)) {
          wrappers.push(media.get(name)[0]);
          orders.push(media.get(name)[1]);
        } else {
          return null;
        }
      }

      var rule = null, val = null;
      neg = utility.charAt(0) === '-';
      if (!neg && statics.has(utility)) {
        rule = statics.get(utility);
      } else {
        var u = neg ? utility.substr(1) : utility;
        for (var j = 0; j < dynamics.length; j++) {
          var r = dynamics[j];
          if (neg && !r.neg) continue;
          var p = r.p + '-';
          if (u.substr(0, p.length) !== p || u.length === p.length) continue;
          var v = value(r, u.substr(p.length), neg);
          if (v !== null) { rule = r; val = v; break; }
        }
      }
      if (rule === null) return null;

      var templates = (val !== null && val.arb && rule.da !== undefined) ? rule.da : rule.d;
      var decls = [];
      Object.keys(templates).forEach(function (prop) {
        var out = fill(String(templates[prop]), val);
        if (out === null) return;
        decls.push([prop, important ? out + ' !important' : out]);
      });
      if (decls.length === 0) return null;
      if (needContent && !decls.some(function (d) { return d[0] === 'content'; })) decls.unshift(['content', '""']);
      if (rule.sel !== undefined) sel += rule.sel;
      return { cls: cls, selector: sel, decls: decls, wrappers: wrappers, orders: orders, weight: weight, rank: rule.rank, kf: rule.kf !== undefined ? rule.kf : null };
    }

    function parse(cls) {
      if (cache.has(cls)) return cache.get(cls);
      var e = resolve(cls);
      cache.set(cls, e);
      return e;
    }

    function compare(a, b) {
      var x = a.orders, y = b.orders, n = Math.min(x.length, y.length);
      for (var i = 0; i < n; i++) {
        if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
      }
      if (x.length !== y.length) return x.length < y.length ? -1 : 1;
      if (a.weight !== b.weight) return a.weight < b.weight ? -1 : 1;
      if (a.rank !== b.rank) return a.rank < b.rank ? -1 : 1;
      return a.cls < b.cls ? -1 : (a.cls > b.cls ? 1 : 0);
    }

    function render(entries, minify, layers) {
      if (entries.length === 0) return '';
      var seen = new Set(), unique = [];
      entries.forEach(function (e) {
        if (!seen.has(e.cls)) { seen.add(e.cls); unique.push(e); }
      });
      unique.sort(compare);
      var sep = minify ? '' : '\n', out = '', stack = [], kfs = new Set();
      unique.forEach(function (e) {
        if (e.kf !== null) kfs.add(e.kf);
        var w = e.wrappers, i = 0;
        while (i < stack.length && i < w.length && stack[i] === w[i]) i++;
        while (stack.length > i) { stack.pop(); out += '}' + sep; }
        for (var j = i; j < w.length; j++) { out += w[j] + '{' + sep; stack.push(w[j]); }
        out += e.selector + '{' + e.decls.map(function (d) { return d[0] + ':' + d[1]; }).join(';') + '}' + sep;
      });
      while (stack.length) { stack.pop(); out += '}' + sep; }
      if (layers) out = '@layer vx.utilities{' + sep + out + '}' + sep;
      var head = '';
      Array.from(kfs).sort().forEach(function (name) {
        if (has(rulesData.keyframes, name)) head += '@keyframes ' + name + '{' + rulesData.keyframes[name] + '}' + sep;
      });
      return head + out;
    }

    function utilities(classes, minify, layers) {
      var entries = [];
      var seen = new Set();
      classes.forEach(function (c) {
        c = String(c);
        if (seen.has(c)) return;
        seen.add(c);
        var e = parse(c);
        if (e !== null) entries.push(e);
      });
      return render(entries, !!minify, layers === undefined ? !!opts.layers : !!layers);
    }

    return {
      parse: parse,
      utilities: utilities,
      isValid: function (cls) { return parse(cls) !== null; },
      theme: theme
    };
  }

  return {
    createEngine: createEngine,
    escapeClass: escapeClass,
    splitTop: splitTop,
    isSafe: isSafe,
    kindOk: kindOk
  };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = VXCore; }
