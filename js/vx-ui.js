/*!
 * vx-ui.js - tiny behaviours for the vx-css components. No dependencies, ~4 KB.
 * Everything works through data attributes and event delegation, so content added later works too.
 *
 *   Modal      <button data-vx-modal-open="#m">  <dialog id="m" class="vx-modal"> ... <button data-vx-modal-close>
 *   Dropdown   <div data-vx-dropdown> <button data-vx-dropdown-trigger> <div class="vx-dropdown-menu">
 *   Tabs       <div data-vx-tabs> <button data-vx-tab="panel-id"> ... <div data-vx-panel id="panel-id">
 *   Collapse   <button data-vx-collapse="#id">  <div class="vx-collapse" id="id"><div>...</div></div>
 *   Accordion  <div data-vx-accordion="single"> <details class="vx-accordion-item"> ...
 *   Toast      VXUI.toast('Saved', { type: 'success' })   or   <button data-vx-toast="Saved">
 *   Theme      <button data-vx-theme="ocean">   <button data-vx-dark-toggle>
 */
(function (root) {
  'use strict';
  var doc = document;
  var html = doc.documentElement;
  html.classList.add('vx-js');

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function store(k, v) { try { if (v === null) localStorage.removeItem(k); else if (v !== undefined) localStorage.setItem(k, v); else return localStorage.getItem(k); } catch (e) { /* storage blocked */ } return null; }

  // ---------------------------------------------------------------- theme & dark mode
  function setTheme(name) {
    if (name) html.setAttribute('data-theme', name); else html.removeAttribute('data-theme');
    store('vx-theme', name || null);
    $$('[data-vx-theme]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-vx-theme') === (name || ''))); });
  }
  function setDark(on) {
    html.classList.toggle('dark', !!on);
    store('vx-dark', on ? '1' : '0');
    $$('[data-vx-dark-toggle]').forEach(function (b) { b.setAttribute('aria-pressed', String(!!on)); });
  }
  function isDark() { return html.classList.contains('dark'); }

  var savedTheme = store('vx-theme');
  if (savedTheme) html.setAttribute('data-theme', savedTheme);
  var savedDark = store('vx-dark');
  if (savedDark === '1' || (savedDark === null && html.hasAttribute('data-vx-dark-auto') && root.matchMedia && root.matchMedia('(prefers-color-scheme: dark)').matches)) {
    html.classList.add('dark');
  }

  // ---------------------------------------------------------------- modal
  function openModal(d) {
    if (!d) return;
    if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else { d.setAttribute('open', ''); }
    html.classList.add('vx-scroll-lock');
  }
  function closeModal(d) {
    if (!d) return;
    if (typeof d.close === 'function') d.close(); else d.removeAttribute('open');
    if (!$('dialog[open]')) html.classList.remove('vx-scroll-lock');
  }

  // ---------------------------------------------------------------- tabs
  function selectTab(btn) {
    var wrap = btn.closest('[data-vx-tabs]');
    if (!wrap) return;
    $$('[data-vx-tab]', wrap).forEach(function (t) {
      var on = t === btn;
      t.setAttribute('aria-selected', String(on));
      t.setAttribute('tabindex', on ? '0' : '-1');
      if (on) t.setAttribute('data-active', ''); else t.removeAttribute('data-active');
      var p = doc.getElementById(t.getAttribute('data-vx-tab'));
      if (p) { p.hidden = !on; }
    });
  }

  // ---------------------------------------------------------------- dropdown
  function closeDropdowns(except) {
    $$('[data-vx-dropdown][data-open]').forEach(function (d) {
      if (d === except) return;
      d.removeAttribute('data-open');
      var t = $('[data-vx-dropdown-trigger]', d);
      if (t) t.setAttribute('aria-expanded', 'false');
    });
  }

  // ---------------------------------------------------------------- toast
  function toast(message, o) {
    o = o || {};
    var region = $('.vx-toast-region');
    if (!region) {
      region = doc.createElement('div');
      region.className = 'vx-toast-region';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      doc.body.appendChild(region);
    }
    var el = doc.createElement('div');
    el.className = 'vx-toast' + (o.type ? ' vx-toast-' + o.type : '');
    el.textContent = message;
    region.appendChild(el);
    var life = o.duration === undefined ? 3500 : o.duration, timer, left = life, started = 0, bar = null;
    function remove() { clearTimeout(timer); el.setAttribute('data-leaving', ''); setTimeout(function () { el.remove(); }, 250); }
    function run() { started = Date.now(); timer = setTimeout(remove, left); if (bar) bar.style.animationPlayState = 'running'; }
    if (life > 0) {
      if (o.progress !== false) { bar = doc.createElement('span'); bar.className = 'vx-toast-bar'; bar.setAttribute('aria-hidden', 'true'); bar.style.animationDuration = life + 'ms'; el.appendChild(bar); }
      run();
      el.addEventListener('mouseenter', function () { clearTimeout(timer); left -= Date.now() - started; if (bar) bar.style.animationPlayState = 'paused'; });
      el.addEventListener('mouseleave', function () { if (!el.hasAttribute('data-leaving')) run(); });
    }
    el.addEventListener('click', remove);
    return el;
  }

  // ---------------------------------------------------------------- events
  doc.addEventListener('click', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    var el;

    if ((el = t.closest('[data-vx-modal-open]'))) { e.preventDefault(); openModal($(el.getAttribute('data-vx-modal-open'))); return; }
    if ((el = t.closest('[data-vx-modal-close]'))) { closeModal(el.closest('dialog')); return; }
    if (t.tagName === 'DIALOG' && t.classList.contains('vx-modal')) {
      var r = t.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeModal(t);
      return;
    }

    if ((el = t.closest('[data-vx-tab]'))) { selectTab(el); return; }

    if ((el = t.closest('[data-vx-dropdown-trigger]'))) {
      var dd = el.closest('[data-vx-dropdown]');
      var open = dd.hasAttribute('data-open');
      closeDropdowns(dd);
      if (open) dd.removeAttribute('data-open'); else dd.setAttribute('data-open', '');
      el.setAttribute('aria-expanded', String(!open));
      return;
    }
    if (!t.closest('[data-vx-dropdown]')) closeDropdowns();

    if ((el = t.closest('[data-vx-collapse]'))) {
      var target = $(el.getAttribute('data-vx-collapse'));
      if (target) {
        var on = !target.hasAttribute('data-open');
        if (on) target.setAttribute('data-open', ''); else target.removeAttribute('data-open');
        el.setAttribute('aria-expanded', String(on));
      }
      return;
    }

    if ((el = t.closest('[data-vx-toast]'))) { toast(el.getAttribute('data-vx-toast'), { type: el.getAttribute('data-vx-toast-type') || '' }); return; }
    if ((el = t.closest('[data-vx-theme]'))) { setTheme(el.getAttribute('data-vx-theme')); return; }
    if (t.closest('[data-vx-dark-toggle]')) { setDark(!isDark()); return; }
  });

  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeDropdowns();
    var t = e.target;
    if (t instanceof Element && t.matches('[data-vx-tab]') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      var tabs = $$('[data-vx-tab]', t.closest('[data-vx-tabs]'));
      var i = tabs.indexOf(t) + (e.key === 'ArrowRight' ? 1 : -1);
      var next = tabs[(i + tabs.length) % tabs.length];
      next.focus();
      selectTab(next);
      e.preventDefault();
    }
  });

  // dialogs closed with Escape or form[method=dialog]
  doc.addEventListener('close', function (e) {
    if (e.target instanceof HTMLDialogElement && !$('dialog[open]')) html.classList.remove('vx-scroll-lock');
  }, true);

  // single-open accordions
  doc.addEventListener('toggle', function (e) {
    var d = e.target;
    if (!(d instanceof HTMLDetailsElement) || !d.open) return;
    var wrap = d.closest('[data-vx-accordion="single"]');
    if (!wrap) return;
    $$('details[open]', wrap).forEach(function (o) { if (o !== d && o.parentElement === d.parentElement) o.open = false; });
  }, true);

  // scroll-reveal fallback for browsers without scroll-driven animations
  function initReveal() {
    var supported = root.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
    if (supported || !('IntersectionObserver' in root)) { if (!supported) $$('.vx-reveal').forEach(function (n) { n.setAttribute('data-revealed', ''); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.setAttribute('data-revealed', ''); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    $$('.vx-reveal').forEach(function (n) { io.observe(n); });
  }


  // ---------------------------------------------------------------- liquid glass
  // Injects the SVG refraction filter used by .liquid-refract (backdrop-filter:url(#vx-liquid)),
  // and makes the specular sheen of .vx-liquid follow the pointer.
  function initLiquid() {
    if (!doc.getElementById('vx-liquid-svg')) {
      var wrap = doc.createElement('div');
      wrap.id = 'vx-liquid-svg';
      wrap.setAttribute('aria-hidden', 'true');
      wrap.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      wrap.innerHTML = '<svg width="0" height="0" xmlns="http://www.w3.org/2000/svg"><defs>' +
        '<filter id="vx-liquid" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="7" result="n"/>' +
        '<feGaussianBlur in="n" stdDeviation="2" result="nb"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="nb" scale="38" xChannelSelector="R" yChannelSelector="G"/>' +
        '</filter></defs></svg>';
      (doc.body || html).appendChild(wrap);
    }
  }
  doc.addEventListener('pointermove', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    var el = t.closest('.vx-liquid');
    if (!el) return;
    var r = el.getBoundingClientRect();
    el.style.setProperty('--vx-lx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    el.style.setProperty('--vx-ly', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  }, { passive: true });

  function init() {
    initLiquid();
    $$('[data-vx-tabs]').forEach(function (w) {
      var first = $('[aria-selected="true"][data-vx-tab]', w) || $('[data-vx-tab]', w);
      if (first) selectTab(first);
    });
    var on = isDark();
    $$('[data-vx-dark-toggle]').forEach(function (b) { b.setAttribute('aria-pressed', String(on)); });
    var th = html.getAttribute('data-theme') || '';
    $$('[data-vx-theme]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-vx-theme') === th)); });
    initReveal();
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();

  root.VXUI = { openModal: openModal, closeModal: closeModal, toast: toast, setTheme: setTheme, setDark: setDark, isDark: isDark, init: init };
})(window);
