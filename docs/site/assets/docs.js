/* docs shell behaviour: mobile menu, copy buttons, search palette (Ctrl+K or /), table-of-contents highlight, class finder. */
(function () {
  'use strict';
  var doc = document, root = (doc.currentScript && doc.currentScript.getAttribute('data-root')) || './';
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }

  // colour chips (CSP-safe: set through CSSOM)
  $$('[data-bg]').forEach(function (e) { e.style.setProperty('background', e.getAttribute('data-bg')); });

  // mobile menu
  var side = $('.docs-side'), scrim = $('.docs-scrim'), menu = $('.docs-menu');
  function nav(open) { if (!side) return; side.classList.toggle('is-open', open); if (scrim) scrim.hidden = !open; if (menu) menu.setAttribute('aria-expanded', String(open)); }
  if (menu) menu.addEventListener('click', function () { nav(!side.classList.contains('is-open')); });
  if (scrim) scrim.addEventListener('click', function () { nav(false); });
  if (scrim) scrim.hidden = true;
  (function () {
    var all = $('.docs-side-all'), fl = $('.docs-side-filter'), secs = $$('.docs-side-sec');
    if (all) all.addEventListener('click', function () { var open = all.getAttribute('data-state') !== 'open'; secs.forEach(function (d) { d.open = open; }); all.setAttribute('data-state', open ? 'open' : 'closed'); all.textContent = open ? 'Collapse all' : 'Expand all'; });
    if (fl) fl.addEventListener('input', function () {
      var q = fl.value.trim().toLowerCase();
      secs.forEach(function (d) { var any = false; $$('li', d).forEach(function (li) { var m = !q || li.textContent.toLowerCase().indexOf(q) > -1; li.hidden = !m; if (m) any = true; }); $$('.docs-side-group', d).forEach(function (g) { g.hidden = !!q && !$$('li:not([hidden])', g).length; }); d.hidden = !!q && !any; if (q && any) d.open = true; });
    });
  })();
  var cur = $('.docs-side .is-current'); if (cur && cur.scrollIntoView) { try { cur.scrollIntoView({ block: 'center' }); } catch (e) {} }

  // copy
  function copyText(t, btn, done) {
    function ok() { if (btn) { var o = btn.textContent; btn.textContent = done || 'Copied'; btn.classList.add('is-done'); setTimeout(function () { btn.textContent = o; btn.classList.remove('is-done'); }, 1400); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { fallback(); }); else fallback();
    function fallback() { var a = doc.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.className = 'sr-only'; doc.body.appendChild(a); a.select(); try { doc.execCommand('copy'); } catch (e) {} a.remove(); ok(); }
  }
  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.docs-copy'); if (b) { var pre = b.closest('.docs-code').querySelector('code'); copyText(pre.textContent, b); return; }
    var s = e.target.closest && e.target.closest('[data-copy]'); if (s) { var tag = s.querySelector('code'); copyText(s.getAttribute('data-copy'), tag, 'Copied'); }
  });

  // table of contents highlight
  var links = $$('.docs-toc a');
  if (links.length && 'IntersectionObserver' in window) {
    var map = {}; links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var heads = Object.keys(map).map(function (id) { return doc.getElementById(id); }).filter(Boolean);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { links.forEach(function (l) { l.classList.remove('is-active'); }); map[en.target.id].classList.add('is-active'); } });
    }, { rootMargin: '-70px 0px -70% 0px' });
    heads.forEach(function (h) { io.observe(h); });
  }

  // search palette
  var data = null, box = null, input, list, sel = 0, hits = [];
  function load(cb) { if (data) return cb(); fetch(root + 'assets/search.json').then(function (r) { return r.json(); }).then(function (d) { data = d; cb(); }).catch(function () { data = []; cb(); }); }
  function score(e, terms) {
    var t = e.t.toLowerCase(), k = (e.k || '').toLowerCase(), d = (e.d || '').toLowerCase(), s = (e.s || '').toLowerCase(), sc = 0;
    for (var i = 0; i < terms.length; i++) {
      var q = terms[i], x = 0;
      if (t === q) x = 100; else if (t.indexOf(q) === 0) x = 60; else if (t.indexOf(q) > -1) x = 40; else if (k.indexOf(q) > -1) x = 25; else if (s.indexOf(q) > -1) x = 12; else if (d.indexOf(q) > -1) x = 8; else return 0;
      sc += x;
    }
    return sc;
  }
  function run(q) {
    q = q.trim().toLowerCase(); list.innerHTML = ''; hits = [];
    if (!q) { list.innerHTML = '<li class="docs-search-empty">Type a class (<code>p-4</code>), an attribute (<code>data-vx-tour</code>), or a topic (<code>dark mode</code>).</li>'; return; }
    var terms = q.split(/\s+/);
    data.forEach(function (e) { var s = score(e, terms); if (s) hits.push({ e: e, s: s - (e.u.indexOf('#') > -1 ? 0 : -5) }); });
    hits.sort(function (a, b) { return b.s - a.s; }); hits = hits.slice(0, 40); sel = 0;
    if (!hits.length) { list.innerHTML = '<li class="docs-search-empty">Nothing found for “' + q.replace(/</g, '&lt;') + '”. Try a shorter word.</li>'; return; }
    hits.forEach(function (h, i) {
      var li = doc.createElement('li'), a = doc.createElement('a'), b = doc.createElement('b'), sm = doc.createElement('small');
      a.href = root + h.e.u; b.textContent = h.e.t; sm.textContent = h.e.s + (h.e.d ? ' · ' + h.e.d : ''); a.appendChild(b); a.appendChild(sm);
      if (i === 0) a.className = 'is-sel'; li.appendChild(a); list.appendChild(li);
    });
  }
  function mark() { $$('a', list).forEach(function (a, i) { a.classList.toggle('is-sel', i === sel); if (i === sel && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' }); }); }
  function open() {
    if (!box) {
      box = doc.createElement('div'); box.className = 'docs-search'; box.hidden = true;
      box.innerHTML = '<div class="docs-search-panel" role="dialog" aria-label="Search the docs"><input type="search" placeholder="Search classes, components, attributes…" aria-label="Search" autocomplete="off" spellcheck="false"><ul class="docs-search-list"></ul></div>';
      doc.body.appendChild(box); input = $('input', box); list = $('ul', box);
      box.addEventListener('mousedown', function (e) { if (e.target === box) close(); });
      input.addEventListener('input', function () { run(input.value); });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(hits.length - 1, sel + 1); mark(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
        else if (e.key === 'Enter' && hits[sel]) { location.href = root + hits[sel].e.u; }
        else if (e.key === 'Escape') close();
      });
    }
    box.hidden = false; input.value = ''; load(function () { run(''); }); input.focus();
  }
  function close() { if (box) box.hidden = true; }
  var sb = $('.docs-search-btn'); if (sb) sb.addEventListener('click', open);
  doc.addEventListener('keydown', function (e) {
    var typing = e.target.closest && e.target.closest('input,textarea,select,[contenteditable]');
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey) && !doc.querySelector('dialog[data-vx-command]')) { e.preventDefault(); open(); }
    else if (e.key === '/' && !typing) { e.preventDefault(); open(); }
    else if (e.key === 'Escape') { close(); nav(false); }
  });

  // class finder
  var fl = $('#finder-list');
  if (fl) {
    var items = JSON.parse(fl.getAttribute('data-items')), fi = $('#finder-filter'), fc = $('#finder-count'), shown = 0;
    function render() {
      var q = fi.value.trim().toLowerCase(), f = doc.createDocumentFragment(); shown = 0; fl.textContent = '';
      for (var i = 0; i < items.length && shown < 250; i++) {
        var it = items[i]; if (q && (it[0] + ' ' + it[1] + ' ' + it[2]).toLowerCase().indexOf(q) < 0) continue;
        var r = doc.createElement('div'); r.className = 'docs-finder-row';
        var a = doc.createElement('code'); a.textContent = it[0]; var b = doc.createElement('span'); b.className = 'css'; b.textContent = it[1]; var c = doc.createElement('span'); c.className = 'cat'; c.textContent = it[2];
        r.appendChild(a); r.appendChild(b); r.appendChild(c); f.appendChild(r); shown++;
      }
      fl.appendChild(f); var total = 0; if (q) { items.forEach(function (it) { if ((it[0] + ' ' + it[1] + ' ' + it[2]).toLowerCase().indexOf(q) > -1) total++; }); } else total = items.length;
      fc.textContent = total + ' match' + (total === 1 ? '' : 'es') + (total > shown ? ' (showing the first ' + shown + ', type more to narrow)' : '');
    }
    fi.addEventListener('input', render); render();
    var inp = $('#finder-input'), res = $('#finder-result');
    function tryClass() {
      var v = inp.value.trim(); res.textContent = '';
      if (!v) { res.innerHTML = '<p class="docs-dim">Type any class to see the CSS it makes. Use variants and arbitrary values too.</p>'; return; }
      var list = v.split(/\s+/), pre = doc.createElement('pre'), out = [], bad = [];
      list.forEach(function (c) { if (window.VX && VX.isValid(c)) out.push(VX.utilities([c]).replace(/^@layer[^{]*\{\s*/, '').replace(/\}\s*$/, '')); else bad.push(c); });
      pre.textContent = out.join('\n') || '/* no CSS */'; res.appendChild(pre);
      if (bad.length) { var p = doc.createElement('p'); p.className = 'docs-dim'; p.textContent = 'Not a vx class: ' + bad.join(', ') + '. Check the spelling in the list below.'; res.appendChild(p); }
    }
    inp.addEventListener('input', tryClass); tryClass();
  }
})();
(function () { var i = document.getElementById('font-sample'); if (!i) return; i.addEventListener('input', function () { var v = i.value || ' '; document.querySelectorAll('.docs-font-sample').forEach(function (p) { p.textContent = v; }); }); })();
