/* vx-a11y: dev-time accessibility checker + overlay. Load in development only.
   VXA11y.run(root?) -> [{rule, el, message}]   VXA11y.overlay() shows a floating report panel. */
(function (root) {
  'use strict';
  var doc = root.document;
  function lum(rgb) { var c = rgb.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function parse(s) { var q = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/.exec(s || ''); if (q) return [q[1] * 255, q[2] * 255, q[3] * 255, q[4] === undefined ? 1 : +q[4]]; var m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?/.exec(s || ''); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; }
  function bgOf(el) { var layers = []; while (el && el.nodeType === 1) { var st = root.getComputedStyle(el); if (st.backgroundImage && st.backgroundImage !== 'none') return null; var c = parse(st.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] > 0.95) break; } el = el.parentElement; }
    var base = [255, 255, 255]; for (var i = layers.length - 1; i >= 0; i--) { var l = layers[i]; base = [l[0] * l[3] + base[0] * (1 - l[3]), l[1] * l[3] + base[1] * (1 - l[3]), l[2] * l[3] + base[2] * (1 - l[3])]; } return base; }
  function ratio(a, b) { var l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
  function visible(el) { var s = root.getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden') return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function name(el) {
    if (el.getAttribute('aria-label')) return el.getAttribute('aria-label').trim();
    var lb = el.getAttribute('aria-labelledby'); if (lb) { var t = lb.split(/\s+/).map(function (i) { var n = doc.getElementById(i); return n ? n.textContent : ''; }).join(' ').trim(); if (t) return t; }
    if (el.id) { var l = doc.querySelector('label[for="' + el.id.replace(/"/g, '\\"') + '"]'); if (l && l.textContent.trim()) return l.textContent.trim(); }
    if (el.closest && el.closest('label') && el.closest('label').textContent.trim()) return 'label';
    if (el.getAttribute('title')) return el.getAttribute('title').trim();
    if (el.getAttribute('placeholder') && /^(INPUT|TEXTAREA)$/.test(el.tagName)) return '';
    var txt = (el.textContent || '').trim(); if (txt) return txt;
    var img = el.querySelector && el.querySelector('img[alt]:not([alt=""])'); if (img) return img.alt;
    var svg = el.querySelector && el.querySelector('svg[aria-label],svg title'); if (svg) return 'svg';
    return '';
  }
  var RULES = {
    'img-alt': function (r, out) { r.querySelectorAll('img:not([alt])').forEach(function (e) { out(e, 'Image has no alt attribute (use alt="" if decorative)'); }); },
    'button-name': function (r, out) { r.querySelectorAll('button,[role=button],input[type=button],input[type=submit]').forEach(function (e) { if (!visible(e)) return; if (e.tagName === 'INPUT' ? !e.value && !name(e) : !name(e)) out(e, 'Button has no accessible name'); }); },
    'link-name': function (r, out) { r.querySelectorAll('a[href]').forEach(function (e) { if (visible(e) && !name(e)) out(e, 'Link has no accessible name'); }); },
    'form-label': function (r, out) { r.querySelectorAll('input:not([type=hidden]):not([type=button]):not([type=submit]):not([type=reset]):not([type=image]),select,textarea').forEach(function (e) { if (visible(e) && !name(e)) out(e, 'Form field has no label'); }); },
    'html-lang': function (r, out) { if (r === doc && !doc.documentElement.getAttribute('lang')) out(doc.documentElement, '<html> has no lang attribute'); },
    'page-title': function (r, out) { if (r === doc && !doc.title.trim()) out(doc.documentElement, 'Page has no <title>'); },
    'dup-id': function (r, out) { var seen = {}; r.querySelectorAll('[id]').forEach(function (e) { if (seen[e.id]) out(e, 'Duplicate id "' + e.id + '"'); seen[e.id] = 1; }); },
    'heading-order': function (r, out) { var last = 0; r.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(function (e) { var n = +e.tagName[1]; if (last && n > last + 1) out(e, 'Heading jumps from h' + last + ' to h' + n); last = n; }); },
    'h1-count': function (r, out) { if (r === doc && doc.querySelectorAll('h1').length > 1) out(doc.querySelectorAll('h1')[1], 'More than one <h1>'); },
    'aria-ref': function (r, out) { ['aria-labelledby', 'aria-describedby', 'aria-controls'].forEach(function (a) { r.querySelectorAll('[' + a + ']').forEach(function (e) { e.getAttribute(a).split(/\s+/).forEach(function (id) { if (id && !doc.getElementById(id)) out(e, a + ' points to missing id "' + id + '"'); }); }); }); },
    'tabindex': function (r, out) { r.querySelectorAll('[tabindex]').forEach(function (e) { if (+e.getAttribute('tabindex') > 0) out(e, 'Positive tabindex disrupts focus order'); }); },
    'click-div': function (r, out) { r.querySelectorAll('div[onclick],span[onclick]').forEach(function (e) { if (!e.getAttribute('role') && e.tabIndex < 0) out(e, 'Clickable element is not keyboard reachable (use <button>)'); }); },
    'dialog-name': function (r, out) { r.querySelectorAll('[role=dialog],[role=alertdialog],dialog').forEach(function (e) { if (!e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')) out(e, 'Dialog has no accessible name'); }); },
    'target-size': function (r, out) { r.querySelectorAll('button,a[href],input:not([type=hidden]),select,[role=button]').forEach(function (e) { if (!visible(e)) return; var b = e.getBoundingClientRect(); if ((b.width < 24 || b.height < 24) && e.tagName !== 'A') out(e, 'Touch target is ' + Math.round(b.width) + 'x' + Math.round(b.height) + 'px (WCAG 2.2 minimum is 24x24)'); }); },
    'contrast': function (r, out) {
      var walker = doc.createTreeWalker(r === doc ? doc.body : r, 4), n, seen = new Set();
      while ((n = walker.nextNode())) {
        var el = n.parentElement; if (!el || seen.has(el) || !n.nodeValue.trim() || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName)) continue; seen.add(el);
        if (!visible(el)) continue; var st = root.getComputedStyle(el), fg = parse(st.color), bg = bgOf(el); if (!fg || !bg || (st.backgroundClip === 'text' || st.webkitBackgroundClip === 'text')) continue; /* gradients/images cannot be checked */
        if (fg[3] < 1) fg = [fg[0] * fg[3] + bg[0] * (1 - fg[3]), fg[1] * fg[3] + bg[1] * (1 - fg[3]), fg[2] * fg[3] + bg[2] * (1 - fg[3])];
        var size = parseFloat(st.fontSize), bold = +st.fontWeight >= 700, large = size >= 24 || (size >= 18.66 && bold), need = large ? 3 : 4.5, cr = ratio(fg, bg);
        if (cr < need) out(el, 'Low contrast ' + cr.toFixed(2) + ':1 (needs ' + need + ':1)');
      }
    }
  };
  function run(rootEl, only) {
    rootEl = rootEl || doc; var res = [];
    Object.keys(RULES).forEach(function (k) { if (only && only.indexOf(k) < 0) return; try { RULES[k](rootEl, function (el, msg) { res.push({ rule: k, el: el, message: msg }); }); } catch (e) { res.push({ rule: k, el: null, message: 'rule crashed: ' + e.message }); } });
    return res;
  }
  function sel(el) { if (!el) return ''; if (el.id) return '#' + el.id; var s = el.tagName.toLowerCase(); if (el.className && typeof el.className === 'string') s += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.'); return s; }
  function overlay() {
    var old = doc.getElementById('vx-a11y-panel'); if (old) old.remove();
    var res = run(), p = doc.createElement('div'); p.id = 'vx-a11y-panel'; p.setAttribute('role', 'region'); p.setAttribute('aria-label', 'Accessibility report');
    p.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:2147483000;width:340px;max-height:60vh;overflow:auto;background:#111827;color:#f9fafb;font:12px/1.4 system-ui,sans-serif;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.4);padding:10px';
    var h = doc.createElement('div'); h.style.cssText = 'display:flex;justify-content:space-between;font-weight:700;margin-bottom:6px'; h.textContent = 'a11y: ' + res.length + ' issue' + (res.length === 1 ? '' : 's');
    var x = doc.createElement('button'); x.type = 'button'; x.textContent = 'x'; x.setAttribute('aria-label', 'Close report'); x.style.cssText = 'background:none;border:0;color:inherit;cursor:pointer'; x.onclick = function () { p.remove(); clear(); }; h.appendChild(x); p.appendChild(h);
    var marked = [];
    function clear() { marked.forEach(function (e) { e.style.outline = e.__o || ''; }); marked = []; }
    res.forEach(function (r) { var d = doc.createElement('div'); d.style.cssText = 'padding:4px 0;border-top:1px solid #374151;cursor:pointer'; d.textContent = '[' + r.rule + '] ' + r.message + ' - ' + sel(r.el); d.onclick = function () { clear(); if (r.el && r.el.style) { r.el.__o = r.el.style.outline; r.el.style.outline = '3px solid #f43f5e'; marked.push(r.el); r.el.scrollIntoView({ block: 'center' }); } }; p.appendChild(d); });
    doc.body.appendChild(p); return res;
  }
  root.VXA11y = { run: run, overlay: overlay, rules: Object.keys(RULES) };
  if (typeof module !== 'undefined') module.exports = root.VXA11y;
})(typeof window !== 'undefined' ? window : this);
