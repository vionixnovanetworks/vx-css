/*!
 * vx-pro.js - the vx-css pro component pack (premium tier). No dependencies.
 * Date picker + range, combobox / multi-select, data table, sortable lists + kanban, calendar, gantt,
 * context menu, command palette, file manager, rich text editor.
 * Everything starts from data attributes; call VXPro.init(element) after adding markup dynamically.
 * Every component fires a bubbling CustomEvent ("vx:...") with details in event.detail.
 */
(function (root) {
  'use strict';
  var doc = document;
  var uidN = 0;
  var inits = [];

  function uid(p) { return 'vx-' + p + '-' + (++uidN); }
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function emit(el, name, detail) {
    var ev = new CustomEvent(name, { bubbles: true, cancelable: true, detail: detail || {} });
    el.dispatchEvent(ev);
    return ev;
  }
  function h(tag, attrs, kids) {
    var el = doc.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    if (kids) (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c);
    });
    return el;
  }
  function json(s, fallback) { try { return s ? JSON.parse(s) : fallback; } catch (e) { return fallback; } }
  var TD = new Set(); // elements that have clean-up functions
  /** register(selector, fn): fn(el) mounts a component; it may return a function that is called when the element leaves the page. */
  function register(selector, fn) { inits.push([selector, fn]); }
  /** Run clean-up for elements that were removed from the document (single-page apps swap the DOM all the time). */
  function sweep() {
    TD.forEach(function (el) {
      if (el.isConnected) return;
      TD.delete(el);
      var list = el.__vxTd || []; el.__vxTd = null;
      list.forEach(function (f) { try { f(); } catch (e) { if (root.console) console.error('[vx-pro] cleanup', e); } });
      el.__vxReady = null; // can be mounted again if it is put back
    });
  }
  function init(ctx) {
    ctx = ctx || doc;
    inits.forEach(function (pair, pi) {
      var list = $$(pair[0], ctx);
      if (ctx.matches && ctx !== doc && ctx.matches(pair[0])) list.unshift(ctx);
      list.forEach(function (el) {
        var rd = el.__vxReady || (el.__vxReady = {});
        if (rd[pi]) return;
        rd[pi] = true;
        try {
          var td = pair[1](el);
          if (typeof td === 'function') { (el.__vxTd || (el.__vxTd = [])).push(td); TD.add(el); }
        } catch (e) { if (root.console) console.error('[vx-pro]', pair[0], e); }
      });
    });
  }

  // ---- dates --------------------------------------------------------------
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getMonth() === +m[2] - 1 ? d : null;
  }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function addMonths(d, n) {
    var r = new Date(d.getFullYear(), d.getMonth() + n, 1);
    r.setDate(Math.min(d.getDate(), new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate()));
    return r;
  }
  function sameDay(a, b) { return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function dayDiff(a, b) { return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); }
  function monthName(d, locale, style) { return new Intl.DateTimeFormat(locale, { month: style || 'long' }).format(d); }
  function weekdayNames(locale, ws, style) {
    var out = [];
    for (var i = 0; i < 7; i++) out.push(new Intl.DateTimeFormat(locale, { weekday: style || 'short' }).format(new Date(2023, 0, 1 + ((ws + i) % 7))));
    return out;
  }
  /** 42 consecutive days starting on the week start before the 1st of the month. */
  function monthGrid(year, month, ws) {
    var first = new Date(year, month, 1);
    var back = (first.getDay() - ws + 7) % 7;
    var start = addDays(first, -back);
    var days = [];
    for (var i = 0; i < 42; i++) days.push(addDays(start, i));
    return days;
  }
  function fmtDate(d, fmt, locale) {
    return fmt.replace(/YYYY|MMMM|MMM|MM|DD|D|M/g, function (t) {
      switch (t) {
        case 'YYYY': return d.getFullYear();
        case 'MMMM': return monthName(d, locale, 'long');
        case 'MMM': return monthName(d, locale, 'short');
        case 'MM': return pad(d.getMonth() + 1);
        case 'DD': return pad(d.getDate());
        case 'D': return d.getDate();
        default: return d.getMonth() + 1;
      }
    });
  }
  function parseFmt(s, fmt) {
    var order = [];
    var re = fmt.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&').replace(/YYYY|MM|DD|D|M/g, function (t) {
      order.push(t[0]);
      return t === 'YYYY' ? '(\\d{4})' : '(\\d{1,2})';
    });
    var m = new RegExp('^\\s*' + re + '\\s*$').exec(s || '');
    if (!m) return null;
    var y = 0, mo = 0, da = 0;
    order.forEach(function (t, i) { if (t === 'Y') y = +m[i + 1]; else if (t === 'M') mo = +m[i + 1]; else da = +m[i + 1]; });
    var d = new Date(y, mo - 1, da);
    return d.getFullYear() === y && d.getMonth() === mo - 1 && d.getDate() === da ? d : null;
  }

  // ---- popovers (one open at a time) --------------------------------------
  var openPop = null;
  function closePop() {
    if (!openPop) return;
    var p = openPop; openPop = null;
    if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
    if (p.onClose) p.onClose();
  }
  function place(el, anchor, align) {
    var r = anchor.getBoundingClientRect();
    el.style.position = 'fixed';
    el.style.left = '0px'; el.style.top = '0px';
    var w = el.offsetWidth, hgt = el.offsetHeight;
    var left = align === 'end' ? r.right - w : r.left;
    left = Math.max(8, Math.min(left, root.innerWidth - w - 8));
    var top = r.bottom + 6;
    if (top + hgt > root.innerHeight - 8 && r.top - hgt - 6 > 8) top = r.top - hgt - 6;
    el.style.left = left + 'px';
    el.style.top = top + 'px';
  }
  function showPop(el, anchor, opts) {
    closePop();
    opts = opts || {};
    doc.body.appendChild(el);
    place(el, anchor, opts.align);
    openPop = { el: el, anchor: anchor, onClose: opts.onClose, reposition: function () { place(el, anchor, opts.align); } };
    return openPop;
  }
  doc.addEventListener('pointerdown', function (e) {
    if (openPop && !openPop.el.contains(e.target) && !(openPop.anchor && openPop.anchor.contains(e.target))) closePop();
  }, true);
  root.addEventListener('resize', function () { if (openPop) openPop.reposition(); });
  root.addEventListener('scroll', function (e) { if (openPop && !openPop.el.contains(e.target)) openPop.reposition(); }, true);
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openPop) { var a = openPop.anchor; closePop(); if (a && a.focus) a.focus(); } });

  function announce(msg) {
    var r = $('#vx-live');
    if (!r) { r = h('div', { id: 'vx-live', class: 'vx-sr-only', 'aria-live': 'assertive', role: 'status' }); doc.body.appendChild(r); }
    r.textContent = ''; setTimeout(function () { r.textContent = msg; }, 20);
  }
  function icon(name) {
    var p = {
      left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', cal: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z',
      x: 'M6 6l12 12M18 6L6 18', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.5-4.5', down: 'M6 9l6 6 6-6', up: 'M6 15l6-6 6 6',
      folder: 'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z', file: 'M7 3h7l5 5v11a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2zM14 3v5h5',
      grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', list: 'M4 6h16M4 12h16M4 18h16', plus: 'M12 5v14M5 12h14', upload: 'M12 16V4m0 0l-4 4m4-4l4 4M4 20h16',
      grip: 'M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01', trash: 'M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'
    }[name] || '';
    return '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + p + '"/></svg>';
  }

  // =========================================================================
  // DATE PICKER (single + range)  <input class="vx-input" data-vx-datepicker [data-range]>
  // options: data-min, data-max (YYYY-MM-DD), data-format ("YYYY-MM-DD"), data-week-start (0=Sun), data-locale
  // =========================================================================
  function buildCalendarGrid(o) {
    // o: view(Date), ws, locale, min, max, start, end, hover, onPick(date), events(map iso->array)
    var days = monthGrid(o.view.getFullYear(), o.view.getMonth(), o.ws);
    var head = h('div', { class: 'vx-cal-row vx-cal-weekdays', role: 'row' }, weekdayNames(o.locale, o.ws).map(function (n) {
      return h('span', { class: 'vx-cal-wd', role: 'columnheader', text: n });
    }));
    var rows = [head];
    var today = new Date();
    for (var r = 0; r < 6; r++) {
      var cells = [];
      for (var c = 0; c < 7; c++) {
        var d = days[r * 7 + c], key = iso(d);
        var out = d.getMonth() !== o.view.getMonth();
        var dis = (o.min && d < o.min) || (o.max && d > o.max);
        var lo = o.start, hi = o.end || (o.start && o.hover && o.hover > o.start ? o.hover : null);
        var isStart = sameDay(d, o.start), isEnd = sameDay(d, o.end);
        var inRange = lo && hi && d > lo && d < hi;
        var cls = 'vx-cal-day' + (out ? ' is-out' : '') + (sameDay(d, today) ? ' is-today' : '') + (isStart ? ' is-start' : '') + (isEnd ? ' is-end' : '') +
          (inRange ? ' is-range' : '') + (isStart && !hi ? ' is-solo' : '');
        var btn = h('button', {
          type: 'button', class: cls, 'data-date': key, tabindex: sameDay(d, o.focus) ? '0' : '-1', disabled: dis ? true : null,
          role: 'gridcell', 'aria-selected': (isStart || isEnd || inRange) ? 'true' : 'false',
          'aria-label': new Intl.DateTimeFormat(o.locale, { dateStyle: 'full' }).format(d), text: String(d.getDate())
        });
        cells.push(btn);
      }
      rows.push(h('div', { class: 'vx-cal-row', role: 'row' }, cells));
    }
    return h('div', { class: 'vx-cal-grid', role: 'grid' }, rows);
  }

  register('[data-vx-datepicker]', function (input) {
    var D = input.dataset;
    var range = input.hasAttribute('data-range');
    var locale = D.locale || undefined;
    var ws = D.weekStart !== undefined ? +D.weekStart : 1;
    var fmt = D.format || 'YYYY-MM-DD';
    var min = parseISO(D.min), max = parseISO(D.max);
    var SEP = ' – ';
    var start = null, end = null, hover = null, view = new Date(), focus = new Date();
    var pop = null;

    function format(d) { return fmtDate(d, fmt, locale); }
    function text() { return start ? (end ? format(start) + SEP + format(end) : format(start) + (range ? SEP : '')) : ''; }
    function readInput() {
      var v = input.value.trim();
      if (!v) { start = end = null; return; }
      var parts = range ? v.split(/\s+[–\-]\s+|\s+to\s+/) : [v];
      var a = parseFmt(parts[0], fmt) || parseISO(parts[0]);
      var b = range && parts[1] ? (parseFmt(parts[1], fmt) || parseISO(parts[1])) : null;
      if (a) { start = a; end = b && b >= a ? b : null; view = new Date(a); focus = new Date(a); }
    }
    function commit(silent) {
      input.value = text();
      input.setAttribute('data-value', start ? iso(start) + (end ? '/' + iso(end) : '') : '');
      if (!silent) {
        input.dispatchEvent(new Event('input', { bubbles: true }));
        emit(input, 'vx:change', { start: start ? iso(start) : null, end: end ? iso(end) : null, value: input.value });
      }
    }
    function inBounds(d) { return !((min && d < min) || (max && d > max)); }

    function render(keepFocus) {
      if (!pop) return;
      pop.innerHTML = '';
      var title = h('div', { class: 'vx-cal-title', 'aria-live': 'polite', text: monthName(view, locale) + ' ' + view.getFullYear() });
      pop.appendChild(h('div', { class: 'vx-cal-head' }, [
        h('button', { type: 'button', class: 'vx-cal-nav', 'aria-label': 'Previous month', 'data-nav': '-1', html: icon('left') }),
        title,
        h('button', { type: 'button', class: 'vx-cal-nav', 'aria-label': 'Next month', 'data-nav': '1', html: icon('right') })
      ]));
      pop.appendChild(buildCalendarGrid({ view: view, ws: ws, locale: locale, min: min, max: max, start: start, end: end, hover: hover, focus: focus }));
      pop.appendChild(h('div', { class: 'vx-cal-foot' }, [
        h('button', { type: 'button', class: 'vx-btn vx-btn-ghost vx-btn-sm', 'data-act': 'today', text: 'Today' }),
        h('button', { type: 'button', class: 'vx-btn vx-btn-ghost vx-btn-sm', 'data-act': 'clear', text: 'Clear' })
      ]));
      if (keepFocus) { var f = $('.vx-cal-day[tabindex="0"]', pop) || $('.vx-cal-day:not([disabled])', pop); if (f) f.focus(); }
    }
    function pick(d) {
      if (!inBounds(d)) return;
      if (!range) { start = d; end = null; commit(); closePop(); input.focus(); return; }
      if (!start || end) { start = d; end = null; hover = null; commit(); render(true); }
      else { if (d < start) { end = start; start = d; } else end = d; commit(); closePop(); input.focus(); }
    }
    function open() {
      readInput();
      pop = h('div', { class: 'vx-popover vx-calendar', role: 'dialog', 'aria-label': 'Choose date' });
      view = start ? new Date(start) : new Date(); focus = start ? new Date(start) : new Date();
      if (!inBounds(focus)) focus = min || max || focus;
      showPop(pop, input, { onClose: function () { pop = null; input.setAttribute('aria-expanded', 'false'); } });
      input.setAttribute('aria-expanded', 'true');
      render(false);
      pop.addEventListener('click', function (e) {
        var t = e.target.closest('button'); if (!t) return;
        if (t.dataset.nav) { view = addMonths(view, +t.dataset.nav); focus = new Date(view); render(false); place(pop, input); return; }
        if (t.dataset.act === 'today') { var n = new Date(); view = new Date(n); if (inBounds(n)) pick(n); else render(false); return; }
        if (t.dataset.act === 'clear') { start = end = null; commit(); closePop(); input.focus(); return; }
        if (t.dataset.date) pick(parseISO(t.dataset.date));
      });
      pop.addEventListener('pointerover', function (e) {
        var t = e.target.closest('.vx-cal-day'); if (!t || !range || !start || end) return;
        var d = parseISO(t.dataset.date); if (!sameDay(d, hover)) { hover = d; $$('.vx-cal-day', pop).forEach(function (b) { var bd = parseISO(b.dataset.date); b.classList.toggle('is-range', bd > start && bd < hover); }); }
      });
      pop.addEventListener('keydown', function (e) {
        var t = e.target.closest('.vx-cal-day'); if (!t) return;
        var d = parseISO(t.dataset.date), n = null;
        switch (e.key) {
          case 'ArrowLeft': n = addDays(d, -1); break; case 'ArrowRight': n = addDays(d, 1); break;
          case 'ArrowUp': n = addDays(d, -7); break; case 'ArrowDown': n = addDays(d, 7); break;
          case 'PageUp': n = addMonths(d, e.shiftKey ? -12 : -1); break; case 'PageDown': n = addMonths(d, e.shiftKey ? 12 : 1); break;
          case 'Home': n = addDays(d, -((d.getDay() - ws + 7) % 7)); break; case 'End': n = addDays(d, 6 - ((d.getDay() - ws + 7) % 7)); break;
          default: return;
        }
        e.preventDefault(); focus = n; view = new Date(n); render(true);
      });
    }

    input.setAttribute('autocomplete', 'off');
    input.setAttribute('aria-haspopup', 'dialog');
    input.setAttribute('aria-expanded', 'false');
    input.classList.add('vx-datepicker-input');
    readInput(); if (start) commit(true);
    input.addEventListener('click', function () { if (!pop) open(); });
    input.addEventListener('keydown', function (e) {
      if ((e.key === 'ArrowDown' || e.key === 'Enter') && !pop) { e.preventDefault(); open(); }
      else if (e.key === 'ArrowDown' && pop) { e.preventDefault(); var f = $('.vx-cal-day[tabindex="0"]', pop); if (f) f.focus(); }
    });
    input.addEventListener('change', function () { var before = text(); readInput(); if (input.value.trim() && !start) { input.value = before; } else commit(); });
    input.__vxDate = { get: function () { return { start: start ? iso(start) : null, end: end ? iso(end) : null }; }, set: function (a, b) { start = parseISO(a); end = parseISO(b); commit(true); } };
  });

  // =========================================================================
  // COMBOBOX / MULTI-SELECT  <input data-vx-combobox name="x" data-options='["A","B"]' [data-multiple] [data-source="/api?q="] [data-create]>
  // options: strings or {value,label,group}.  data-value = initial value(s), comma separated or JSON.
  // Async: data-source URL is called with the typed text appended; it must return a JSON array of options.
  // =========================================================================
  register('input[data-vx-combobox]', function (input) {
    var D = input.dataset;
    var multiple = input.hasAttribute('data-multiple');
    var create = input.hasAttribute('data-create');
    var source = D.source || null;
    var name = input.getAttribute('name') || '';
    var base = (json(D.options, []) || []).map(norm);
    var options = base.slice();
    var selected = [];           // [{value,label}]
    var active = -1, listId = uid('lb'), timer = 0, reqN = 0, popEl = null, shown = [];

    function norm(o) { return typeof o === 'object' ? { value: String(o.value), label: String(o.label !== undefined ? o.label : o.value), group: o.group } : { value: String(o), label: String(o) }; }
    function find(v) { for (var i = 0; i < options.length; i++) if (options[i].value === v) return options[i]; return null; }
    function isSel(v) { return selected.some(function (s) { return s.value === v; }); }

    var wrap = h('div', { class: 'vx-combobox' + (multiple ? ' is-multiple' : '') });
    var chips = h('span', { class: 'vx-combobox-chips' });
    var hiddenBox = h('span', { class: 'vx-combobox-values', hidden: true });
    var clearBtn = h('button', { type: 'button', class: 'vx-combobox-clear', 'aria-label': 'Clear', tabindex: '-1', html: icon('x'), hidden: true });
    var caret = h('span', { class: 'vx-combobox-caret', html: icon('down'), 'aria-hidden': 'true' });
    input.parentNode.insertBefore(wrap, input);
    input.removeAttribute('name');
    input.removeAttribute('data-options');
    input.classList.add('vx-combobox-input');
    wrap.appendChild(chips); wrap.appendChild(input); wrap.appendChild(clearBtn); wrap.appendChild(caret); wrap.appendChild(hiddenBox);
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', listId); input.setAttribute('autocomplete', 'off');

    function syncHidden() {
      hiddenBox.innerHTML = '';
      selected.forEach(function (s) { hiddenBox.appendChild(h('input', { type: 'hidden', name: name ? (multiple ? name + '[]' : name) : null, value: s.value })); });
      if (!selected.length && name && !multiple) hiddenBox.appendChild(h('input', { type: 'hidden', name: name, value: '' }));
      chips.innerHTML = '';
      if (multiple) selected.forEach(function (s) {
        chips.appendChild(h('span', { class: 'vx-chip' }, [s.label, h('button', { type: 'button', class: 'vx-chip-x', 'aria-label': 'Remove ' + s.label, 'data-remove': s.value, tabindex: '-1', html: icon('x') })]));
      });
      else input.value = selected.length ? selected[0].label : '';
      clearBtn.hidden = !selected.length;
      input.placeholder = multiple && selected.length ? '' : (D.placeholder || input.getAttribute('data-ph') || input.placeholder);
    }
    function setSelected(list, silent) {
      selected = list; syncHidden();
      if (!silent) { emit(input, 'vx:change', { value: multiple ? selected.map(function (s) { return s.value; }) : (selected[0] ? selected[0].value : null), items: selected.slice() }); }
    }
    if (!input.getAttribute('data-ph')) input.setAttribute('data-ph', input.placeholder || '');

    function filterLocal(q) {
      q = q.trim().toLowerCase();
      return options.filter(function (o) { return !q || o.label.toLowerCase().indexOf(q) >= 0; });
    }
    function renderList() {
      if (!popEl) return;
      popEl.innerHTML = '';
      var q = input.value.trim();
      var list = source ? options : filterLocal(multiple ? input.value : (selected.length && input.value === selected[0].label ? '' : input.value));
      shown = list.slice();
      var canCreate = create && q && !shown.some(function (o) { return o.label.toLowerCase() === q.toLowerCase(); });
      var lastGroup = null;
      if (canCreate) shown.push({ value: q, label: q, create: true });
      shown.forEach(function (o, i) {
        if (o.group && o.group !== lastGroup) { lastGroup = o.group; popEl.appendChild(h('div', { class: 'vx-option-group', role: 'presentation', text: o.group })); }
        popEl.appendChild(h('div', { class: 'vx-option' + (isSel(o.value) ? ' is-selected' : '') + (i === active ? ' is-active' : ''), role: 'option', id: listId + '-' + i, 'data-i': i, 'aria-selected': isSel(o.value) ? 'true' : 'false', text: o.create ? 'Add "' + o.label + '"' : o.label }));
      });
      if (!shown.length) popEl.appendChild(h('div', { class: 'vx-option-empty', text: input.__loading ? 'Searching…' : (D.empty || 'No results') }));
      input.setAttribute('aria-activedescendant', active >= 0 ? listId + '-' + active : '');
      if (popEl.parentNode) place(popEl, wrap);
    }
    function open() {
      if (popEl) return;
      popEl = h('div', { class: 'vx-popover vx-listbox', role: 'listbox', id: listId, 'aria-multiselectable': multiple ? 'true' : null });
      popEl.style.minWidth = wrap.offsetWidth + 'px';
      popEl.addEventListener('pointerdown', function (e) { e.preventDefault(); });
      popEl.addEventListener('click', function (e) { var o = e.target.closest('.vx-option'); if (o) choose(+o.dataset.i); });
      popEl.addEventListener('pointermove', function (e) { var o = e.target.closest('.vx-option'); if (o && +o.dataset.i !== active) { active = +o.dataset.i; $$('.vx-option', popEl).forEach(function (n) { n.classList.toggle('is-active', +n.dataset.i === active); }); } });
      showPop(popEl, wrap, { onClose: function () { popEl = null; active = -1; input.setAttribute('aria-expanded', 'false'); wrap.classList.remove('is-open'); } });
      input.setAttribute('aria-expanded', 'true'); wrap.classList.add('is-open');
      if (source) fetchOptions(multiple ? input.value : ''); else renderList();
    }
    function choose(i) {
      var o = shown[i]; if (!o) return;
      if (o.create && !find(o.value)) { options.push({ value: o.value, label: o.label }); }
      if (multiple) {
        if (isSel(o.value)) selected = selected.filter(function (s) { return s.value !== o.value; }); else selected = selected.concat([{ value: o.value, label: o.label }]);
        input.value = ''; setSelected(selected); active = Math.min(i, shown.length - 1); if (source) fetchOptions(''); else renderList();
      } else { setSelected([{ value: o.value, label: o.label }]); closePop(); }
    }
    function fetchOptions(q) {
      var n = ++reqN; input.__loading = true; renderList();
      fetch(source + encodeURIComponent(q), { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (data) { if (n !== reqN) return; options = (Array.isArray(data) ? data : []).map(norm); input.__loading = false; active = options.length ? 0 : -1; renderList(); })
        .catch(function () { if (n !== reqN) return; input.__loading = false; options = []; renderList(); });
    }
    input.addEventListener('focus', function () { if (!popEl) open(); });
    input.addEventListener('click', function () { if (!popEl) open(); });
    input.addEventListener('input', function () {
      if (!popEl) open();
      active = 0;
      if (source) { clearTimeout(timer); timer = setTimeout(function () { fetchOptions(input.value.trim()); }, +(D.debounce || 250)); } else renderList();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (!popEl) open(); active = Math.min(shown.length - 1, active + 1); renderList(); scrollActive(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); renderList(); scrollActive(); }
      else if (e.key === 'Home' && popEl) { active = 0; renderList(); }
      else if (e.key === 'End' && popEl) { active = shown.length - 1; renderList(); }
      else if (e.key === 'Enter') { if (popEl && active >= 0) { e.preventDefault(); choose(active); } }
      else if (e.key === 'Backspace' && multiple && !input.value && selected.length) { setSelected(selected.slice(0, -1)); renderList(); }
      else if (e.key === 'Tab' && popEl) closePop();
    });
    function scrollActive() { var a = popEl && $('.is-active', popEl); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' }); }
    input.addEventListener('blur', function () {
      setTimeout(function () { if (!multiple) { if (selected.length) input.value = selected[0].label; else if (!create) input.value = ''; } else input.value = ''; }, 120);
    });
    wrap.addEventListener('click', function (e) {
      var x = e.target.closest('[data-remove]');
      if (x) { setSelected(selected.filter(function (s) { return s.value !== x.dataset.remove; })); input.focus(); return; }
      if (e.target === wrap || e.target === chips || e.target === caret) input.focus();
    });
    clearBtn.addEventListener('click', function () { setSelected([]); input.value = ''; input.focus(); });

    var iv = D.value;
    if (iv) {
      var vals = iv.charAt(0) === '[' ? json(iv, []) : iv.split(',');
      selected = [];
      vals.forEach(function (v) { v = String(v).trim(); if (!v) return; var o = find(v) || { value: v, label: v }; selected.push({ value: o.value, label: o.label }); });
      if (!multiple) selected = selected.slice(0, 1);
    }
    syncHidden();
    input.__vxCombo = { get: function () { return selected.slice(); }, set: function (vals) { setSelected(vals.map(function (v) { var o = find(String(v)) || { value: String(v), label: String(v) }; return { value: o.value, label: o.label }; }), true); } };
  });

  // =========================================================================
  // DATA TABLE  <table class="vx-table" data-vx-datatable [data-page-size="10"] [data-selectable] [data-resizable] [data-search="#q"] [data-max-height="400px"]>
  // Sortable headers: <th data-sort> (add data-sort="number|text|date" to force a type; cells may carry data-sort-value).
  // Pinned first column: <th data-pin>.  Keyboard: arrows move between cells, Enter on a header sorts, Space toggles a row.
  // =========================================================================
  function num(s) { var n = parseFloat(String(s).replace(/[^0-9.\-]/g, '')); return isNaN(n) || !/\d/.test(s) ? null : n; }
  register('table[data-vx-datatable]', function (table) {
    var D = table.dataset;
    var pageSize = +(D.pageSize || 0);
    var selectable = table.hasAttribute('data-selectable');
    var resizable = table.hasAttribute('data-resizable');
    var thead = table.tHead, tbody = table.tBodies[0];
    if (!thead || !tbody) return;
    var rows = Array.prototype.slice.call(tbody.rows);
    var sel = new Set();
    var state = { col: -1, dir: 0, q: '', page: 1, filtered: rows.slice() };

    var wrap = h('div', { class: 'vx-datatable' });
    if (D.maxHeight) wrap.style.maxHeight = D.maxHeight;
    table.parentNode.insertBefore(wrap, table); wrap.appendChild(table);
    var outer = h('div', { class: 'vx-datatable-outer' });
    wrap.parentNode.insertBefore(outer, wrap); outer.appendChild(wrap);
    var footer = h('div', { class: 'vx-datatable-footer' });
    outer.appendChild(footer);
    table.classList.add('vx-table');

    var headRow = thead.rows[thead.rows.length - 1];
    if (selectable) {
      var allBox = h('input', { type: 'checkbox', class: 'vx-check-input', 'aria-label': 'Select all rows' });
      headRow.insertBefore(h('th', { class: 'vx-col-select', scope: 'col' }, allBox), headRow.firstChild);
      rows.forEach(function (r, i) { var cb = h('input', { type: 'checkbox', class: 'vx-check-input', 'aria-label': 'Select row ' + (i + 1) }); r.insertBefore(h('td', { class: 'vx-col-select' }, cb), r.firstChild); });
      allBox.addEventListener('change', function () { state.filtered.forEach(function (r) { if (allBox.checked) sel.add(r); else sel.delete(r); }); draw(); fireSelect(); });
    }
    var ths = Array.prototype.slice.call(headRow.cells);
    ths.forEach(function (th, i) {
      th.setAttribute('scope', 'col');
      if (th.hasAttribute('data-sort')) {
        var label = th.innerHTML;
        th.innerHTML = '';
        th.appendChild(h('button', { type: 'button', class: 'vx-sort-btn', html: label + '<span class="vx-sort-ind" aria-hidden="true"></span>' }));
        th.setAttribute('aria-sort', 'none');
        th.firstChild.addEventListener('click', function () { sortBy(i); });
      }
      if (th.hasAttribute('data-pin')) th.classList.add('is-pinned');
      if (resizable && !th.classList.contains('vx-col-select')) {
        var grip = h('span', { class: 'vx-col-resize', role: 'separator', 'aria-orientation': 'vertical', 'aria-label': 'Resize column' });
        th.appendChild(grip); th.style.position = th.classList.contains('is-pinned') ? '' : th.style.position;
        grip.addEventListener('pointerdown', function (e) {
          e.preventDefault(); e.stopPropagation(); grip.setPointerCapture(e.pointerId);
          if (!table.classList.contains('is-fixed')) { ths.forEach(function (t) { t.style.width = t.offsetWidth + 'px'; }); table.style.width = table.offsetWidth + 'px'; table.classList.add('is-fixed'); }
          var x0 = e.clientX, w0 = th.offsetWidth, t0 = table.offsetWidth;
          function mv(ev) { var w = Math.max(48, w0 + ev.clientX - x0); th.style.width = w + 'px'; table.style.width = (t0 + w - w0) + 'px'; }
          function up() { grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up); emit(table, 'vx:resize', { column: i, width: th.offsetWidth }); }
          grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up);
        });
        grip.addEventListener('click', function (e) { e.stopPropagation(); });
      }
    });
    var offset = selectable ? 1 : 0;

    function cellVal(r, ci) {
      var c = r.cells[ci]; if (!c) return '';
      return c.hasAttribute('data-sort-value') ? c.getAttribute('data-sort-value') : c.textContent.trim();
    }
    function sortBy(ci) {
      state.dir = state.col === ci ? (state.dir === 1 ? -1 : (state.dir === -1 ? 0 : 1)) : 1; state.col = state.dir ? ci : -1;
      ths.forEach(function (t, i) { if (t.hasAttribute('data-sort')) t.setAttribute('aria-sort', i === state.col ? (state.dir === 1 ? 'ascending' : 'descending') : 'none'); });
      apply(); emit(table, 'vx:sort', { column: ci, direction: state.dir });
    }
    function apply() {
      var q = state.q.toLowerCase();
      var list = rows.filter(function (r) { return !q || r.textContent.toLowerCase().indexOf(q) >= 0; });
      if (state.col >= 0 && state.dir) {
        var th = ths[state.col], type = th.getAttribute('data-sort');
        list = list.map(function (r, i) { return [r, i]; }).sort(function (a, b) {
          var x = cellVal(a[0], state.col), y = cellVal(b[0], state.col), r;
          var nx = type === 'text' ? null : num(x), ny = type === 'text' ? null : num(y);
          if (type === 'date') { nx = Date.parse(x); ny = Date.parse(y); if (isNaN(nx)) nx = null; if (isNaN(ny)) ny = null; }
          if (nx !== null && ny !== null) r = nx - ny; else r = String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' });
          return (r || a[1] - b[1]) * state.dir;
        }).map(function (p) { return p[0]; });
      }
      state.filtered = list;
      var pages = pageSize ? Math.max(1, Math.ceil(list.length / pageSize)) : 1;
      if (state.page > pages) state.page = pages;
      draw();
    }
    function draw() {
      var list = state.filtered, from = pageSize ? (state.page - 1) * pageSize : 0, to = pageSize ? Math.min(list.length, from + pageSize) : list.length;
      tbody.innerHTML = '';
      list.slice(from, to).forEach(function (r) {
        var on = sel.has(r); r.classList.toggle('is-selected', on); r.setAttribute('aria-selected', on ? 'true' : 'false');
        var cb = r.querySelector('.vx-col-select input'); if (cb) cb.checked = on;
        tbody.appendChild(r);
      });
      if (!list.length) tbody.appendChild(h('tr', { class: 'vx-empty-row' }, h('td', { colspan: ths.length, text: D.empty || 'No matching records' })));
      if (selectable) {
        var n = state.filtered.filter(function (r) { return sel.has(r); }).length;
        allBox.checked = n > 0 && n === state.filtered.length; allBox.indeterminate = n > 0 && n < state.filtered.length;
      }
      // pinned column offsets
      var left = 0; ths.forEach(function (th, i) { if (th.classList.contains('is-pinned') || th.classList.contains('vx-col-select') && th.hasAttribute('data-pin')) { th.style.left = left + 'px'; left += th.offsetWidth; } });
      var pinned = headRow.querySelector('.is-pinned');
      if (pinned) { var pi = ths.indexOf(pinned); Array.prototype.forEach.call(tbody.rows, function (r) { var c = r.cells[pi]; if (c && !r.classList.contains('vx-empty-row')) { c.classList.add('is-pinned'); c.style.left = pinned.style.left || '0px'; } }); }
      drawFooter(from, to);
    }
    function drawFooter(from, to) {
      footer.innerHTML = '';
      var total = state.filtered.length;
      footer.appendChild(h('span', { class: 'vx-datatable-info', 'aria-live': 'polite', text: total ? 'Showing ' + (from + 1) + '–' + to + ' of ' + total + (total !== rows.length ? ' (filtered from ' + rows.length + ')' : '') + (sel.size ? ' · ' + sel.size + ' selected' : '') : '0 results' }));
      if (pageSize && total > pageSize) {
        var pages = Math.ceil(total / pageSize), nav = h('nav', { class: 'vx-pagination', 'aria-label': 'Table pages' });
        nav.appendChild(h('button', { type: 'button', class: 'vx-page', 'data-page': state.page - 1, disabled: state.page === 1 ? true : null, 'aria-label': 'Previous page', html: icon('left') }));
        var shownP = {}; [1, pages, state.page - 1, state.page, state.page + 1].forEach(function (p) { if (p >= 1 && p <= pages) shownP[p] = 1; });
        var last = 0; Object.keys(shownP).map(Number).sort(function (a, b) { return a - b; }).forEach(function (p) {
          if (p - last > 1) nav.appendChild(h('span', { class: 'vx-page-gap', text: '…' }));
          nav.appendChild(h('button', { type: 'button', class: 'vx-page', 'data-page': p, 'aria-current': p === state.page ? 'page' : null, text: String(p) })); last = p;
        });
        nav.appendChild(h('button', { type: 'button', class: 'vx-page', 'data-page': state.page + 1, disabled: state.page === pages ? true : null, 'aria-label': 'Next page', html: icon('right') }));
        footer.appendChild(nav);
      }
    }
    function fireSelect() { drawFooter(pageSize ? (state.page - 1) * pageSize : 0, pageSize ? Math.min(state.filtered.length, state.page * pageSize) : state.filtered.length); emit(table, 'vx:select', { rows: Array.from(sel) }); }
    footer.addEventListener('click', function (e) { var b = e.target.closest('[data-page]'); if (b && !b.disabled) { state.page = +b.dataset.page; draw(); } });
    tbody.addEventListener('change', function (e) {
      var cb = e.target.closest('.vx-col-select input'); if (!cb) return;
      var r = cb.closest('tr'); if (cb.checked) sel.add(r); else sel.delete(r); r.classList.toggle('is-selected', cb.checked); draw(); fireSelect();
    });
    if (D.search) { var qi = $(D.search); if (qi) qi.addEventListener('input', function () { state.q = qi.value; state.page = 1; apply(); }); }

    // keyboard grid navigation (single tab stop)
    table.setAttribute('role', 'grid');
    table.addEventListener('keydown', function (e) {
      var c = e.target.closest('td,th'); if (!c || e.target.closest('input[type=text],input[type=search],textarea,select')) return;
      var tr = c.parentNode, ci = c.cellIndex, all = Array.prototype.slice.call(table.rows), ri = all.indexOf(tr), n = null;
      if (e.key === 'ArrowRight') n = tr.cells[ci + 1]; else if (e.key === 'ArrowLeft') n = tr.cells[ci - 1];
      else if (e.key === 'ArrowDown') n = all[ri + 1] && all[ri + 1].cells[ci]; else if (e.key === 'ArrowUp') n = all[ri - 1] && all[ri - 1].cells[ci];
      else if (e.key === 'Home') n = tr.cells[0]; else if (e.key === 'End') n = tr.cells[tr.cells.length - 1];
      else if (e.key === ' ' && selectable && tr.parentNode === tbody) { var cb = tr.querySelector('.vx-col-select input'); if (cb && e.target !== cb) { e.preventDefault(); cb.click(); } return; }
      if (n) { e.preventDefault(); focusCell(n); }
    });
    function focusCell(c) {
      Array.prototype.forEach.call(table.querySelectorAll('[tabindex="0"]'), function (x) { if (x.tagName === 'TD' || x.tagName === 'TH') x.setAttribute('tabindex', '-1'); });
      var target = c.querySelector('button,input,a') || c; if (target === c) c.setAttribute('tabindex', '0'); target.focus();
    }
    table.addEventListener('focusin', function (e) { var c = e.target.closest('td,th'); if (c && e.target === c) c.setAttribute('tabindex', '0'); });
    ths.forEach(function (th, i) { th.setAttribute('tabindex', i === 0 ? '0' : '-1'); });
    table.__vxTable = { rows: function () { return state.filtered.slice(); }, selected: function () { return Array.from(sel); }, search: function (q) { state.q = q; state.page = 1; apply(); }, refresh: function () { rows = Array.prototype.slice.call(tbody.rows); apply(); } };
    apply();
  });

  // =========================================================================
  // SORTABLE LISTS + KANBAN
  //   <ul data-vx-sortable data-group="tasks" [data-handle=".vx-handle"]> <li>…</li> </ul>
  // Lists that share a data-group accept items from each other. Mouse + touch (use a handle on touch screens) + keyboard:
  //   focus an item, Space/Enter to pick it up, arrows to move (left/right = other list), Space/Enter to drop, Esc to cancel.
  // Kanban: <div class="vx-kanban"><section class="vx-kanban-col"><header>…<span data-count></span></header><div class="vx-kanban-list" data-vx-sortable data-group="board"> cards … </div></section></div>
  // Event: vx:sort  detail {item, from, to, index}
  // =========================================================================
  function listItems(list) { return Array.prototype.slice.call(list.children).filter(function (c) { return !c.classList.contains('vx-sort-placeholder') && !c.classList.contains('vx-sort-ghost') && !c.hasAttribute('data-vx-fixed') && !c.classList.contains('vx-kanban-empty'); }); }
  function groupLists(list) { var g = list.dataset.group || 'default'; return $$('[data-vx-sortable]').filter(function (l) { return (l.dataset.group || 'default') === g; }); }
  function updateCounts() { $$('.vx-kanban-col').forEach(function (col) { var l = $('[data-vx-sortable]', col), c = $('[data-count]', col); if (c && l) c.textContent = listItems(l).length; }); }

  register('[data-vx-sortable]', function (list) {
    Array.prototype.forEach.call(list.children, prepItem);
    updateCounts();
  });
  function prepItem(it) { if (it.nodeType !== 1) return; it.setAttribute('tabindex', it.getAttribute('tabindex') || '0'); it.setAttribute('aria-roledescription', 'sortable item'); }

  var drag = null, kb = null;
  doc.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || drag) return;
    var item = e.target.closest('[data-vx-sortable] > *'); if (!item) return;
    var list = item.parentNode;
    if (item.hasAttribute('data-vx-fixed') || e.target.closest('input,textarea,select,a[href],[contenteditable],.vx-no-drag')) return;
    var handle = list.dataset.handle;
    if (handle && !e.target.closest(handle)) return;
    var r = item.getBoundingClientRect();
    drag = { item: item, from: list, fromIndex: listItems(list).indexOf(item), x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height, started: false, id: e.pointerId, touch: e.pointerType === 'touch', timer: 0 };
    if (drag.touch) drag.timer = setTimeout(function () { if (drag && !drag.started) startDrag(); }, 220);
  });
  function startDrag() {
    var d = drag; d.started = true;
    d.ph = h('div', { class: 'vx-sort-placeholder' }); d.ph.style.height = d.h + 'px';
    d.item.parentNode.insertBefore(d.ph, d.item);
    d.ghost = d.item.cloneNode(true); d.ghost.classList.add('vx-sort-ghost'); d.ghost.removeAttribute('id'); d.ghost.removeAttribute('tabindex');
    d.ghost.style.width = d.w + 'px'; d.ghost.style.height = d.h + 'px';
    doc.body.appendChild(d.ghost);
    d.item.hidden = true; doc.documentElement.classList.add('vx-dragging');
    try { d.item.setPointerCapture && 0; } catch (e) { /* noop */ }
  }
  doc.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    if (!d.started) {
      if (d.touch) { if (Math.abs(e.clientX - d.x) > 8 || Math.abs(e.clientY - d.y) > 8) { clearTimeout(d.timer); drag = null; } return; }
      if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 5) return;
      startDrag();
    }
    e.preventDefault();
    d.ghost.style.transform = 'translate(' + (e.clientX - d.dx) + 'px,' + (e.clientY - d.dy) + 'px) rotate(1.5deg)';
    d.ghost.style.pointerEvents = 'none';
    var under = doc.elementFromPoint(e.clientX, e.clientY);
    var list = under && under.closest('[data-vx-sortable]');
    if (!list || (list.dataset.group || 'default') !== (d.from.dataset.group || 'default')) return;
    var items = listItems(list).filter(function (i) { return i !== d.item; }), before = null;
    for (var i = 0; i < items.length; i++) { var b = items[i].getBoundingClientRect(); if (e.clientY < b.top + b.height / 2) { before = items[i]; break; } }
    if (before) list.insertBefore(d.ph, before); else list.appendChild(d.ph);
    var edge = 60; if (e.clientY < edge) root.scrollBy(0, -12); else if (e.clientY > root.innerHeight - edge) root.scrollBy(0, 12);
  }, { passive: false });
  function endDrag(cancel) {
    if (!drag) return; var d = drag; drag = null; clearTimeout(d.timer);
    if (!d.started) return;
    if (!cancel && d.ph.parentNode) { d.ph.parentNode.insertBefore(d.item, d.ph); }
    d.item.hidden = false; if (d.ph.parentNode) d.ph.parentNode.removeChild(d.ph); if (d.ghost.parentNode) d.ghost.parentNode.removeChild(d.ghost);
    doc.documentElement.classList.remove('vx-dragging');
    var to = d.item.parentNode, idx = listItems(to).indexOf(d.item);
    updateCounts();
    if (!cancel && (to !== d.from || idx !== d.fromIndex)) emit(to, 'vx:sort', { item: d.item, from: d.from, to: to, index: idx, fromIndex: d.fromIndex });
  }
  doc.addEventListener('pointerup', function (e) { if (drag && e.pointerId === drag.id) endDrag(false); });
  doc.addEventListener('pointercancel', function () { endDrag(true); });
  doc.addEventListener('click', function (e) { if (doc.documentElement.classList.contains('vx-dragging')) e.stopPropagation(); }, true);

  // keyboard sorting
  doc.addEventListener('keydown', function (e) {
    var item = e.target.closest && e.target.closest('[data-vx-sortable] > *');
    if (!item || e.target !== item) return;
    var list = item.parentNode;
    if (!kb) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault(); kb = { item: item, from: list, fromIndex: listItems(list).indexOf(item), prevParent: list, prevNext: item.nextSibling };
        item.classList.add('is-grabbed'); item.setAttribute('aria-grabbed', 'true');
        announce('Picked up item ' + (kb.fromIndex + 1) + '. Use arrow keys to move, space to drop, escape to cancel.');
      }
      return;
    }
    if (item !== kb.item) return;
    var l = item.parentNode, items = listItems(l), i = items.indexOf(item), lists = groupLists(l), li = lists.indexOf(l);
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (e.key === 'ArrowUp' && i > 0) l.insertBefore(item, items[i - 1]);
      else if (e.key === 'ArrowDown' && i < items.length - 1) l.insertBefore(item, items[i + 1].nextSibling);
      item.focus(); announce('Position ' + (listItems(l).indexOf(item) + 1) + ' of ' + listItems(l).length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      var t = lists[li + (e.key === 'ArrowRight' ? 1 : -1)];
      if (t) { e.preventDefault(); var ti = listItems(t); var ref = ti[Math.min(i, ti.length)] || null; t.insertBefore(item, ref); item.focus(); updateCounts(); announce('Moved to list ' + (lists.indexOf(t) + 1) + ', position ' + (listItems(t).indexOf(item) + 1)); }
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault(); var to = item.parentNode, idx = listItems(to).indexOf(item);
      item.classList.remove('is-grabbed'); item.removeAttribute('aria-grabbed'); var k = kb; kb = null; updateCounts(); announce('Dropped at position ' + (idx + 1));
      if (to !== k.from || idx !== k.fromIndex) emit(to, 'vx:sort', { item: item, from: k.from, to: to, index: idx, fromIndex: k.fromIndex });
    } else if (e.key === 'Escape') {
      e.preventDefault(); kb.prevParent.insertBefore(item, kb.prevNext); item.classList.remove('is-grabbed'); item.removeAttribute('aria-grabbed'); kb = null; item.focus(); updateCounts(); announce('Cancelled');
    }
  });
  doc.addEventListener('focusout', function (e) { if (kb && e.target === kb.item && !(e.relatedTarget && kb.item.contains(e.relatedTarget))) { setTimeout(function () { if (kb && doc.activeElement !== kb.item) { kb.item.classList.remove('is-grabbed'); kb = null; } }, 50); } });
  // =========================================================================
  // DRAG & DROP  (free-form: any element -> any zone; plus movable items and a file drop zone)
  //
  //   <div data-vx-draggable data-drag-group="cards" data-drag-data='{"id":7}'>…</div>
  //   <div data-vx-drop data-accept="cards" data-drop-mode="append|copy|swap|free|remove|none" data-max="3">…</div>
  //
  // Draggable options: data-handle=".grip", data-drag-mode="ghost|move" (ghost: a copy follows the pointer),
  //   data-drag-free (no zones: the item just moves, inside data-bounds="parent|<selector>"), data-drag-fixed,
  //   data-drag-clone (a copy is dropped, the original stays: palettes and toolboxes).
  // Drop-zone options: data-accept="group1 group2" (default: any), data-drop-mode (default append), data-max,
  //   data-drop-axis="y|x" (insert position when appending), data-drop-place="top|bottom" for empty-order.
  // Works with mouse, touch (press and hold ~0.2 s), and keyboard: focus an item, Space picks it up,
  //   arrows (or Tab) choose a zone, Enter/Space drops, Esc cancels. Screen readers get live announcements.
  // Events (bubble from the element):
  //   vx:dragstart {item,data}        vx:dragend {item,dropped}
  //   vx:dragenter / vx:dragleave {item,zone}
  //   vx:beforedrop {item,zone,data}  (cancelable: preventDefault() to refuse)
  //   vx:drop {item,zone,data,from,mode,index,x,y}      vx:dropreject {item,zone,reason}
  //   vx:move {item,x,y}  (data-drag-free items)
  //
  // FILE DROP ZONE
  //   <div data-vx-dropfiles data-accept="image/*,.pdf" data-max-size="5" data-max-files="4" [data-upload-url="/up"]
  //        [data-preview] [data-name="files[]"] [data-paste]>Drop files here</div>
  //   Events: vx:files {files,rejected}  vx:filesremove {file}  vx:upload {file,status,progress,response}
  //   API: el.__vxFiles = {files(), add(list), clear()}. The files are also placed in a real <input type=file>,
  //   so a normal <form> submit uploads them without any JavaScript.
  // =========================================================================
  var dd = null, ddKb = null, ddDragging = false;
  function ddGroups(el, attr) { return String(el.getAttribute(attr) || '').split(/[\s,]+/).filter(Boolean); }
  function ddAccepts(zone, item) {
    var acc = ddGroups(zone, 'data-accept'); if (!acc.length) return true;
    var g = ddGroups(item, 'data-drag-group'); if (!g.length) g = ['default'];
    return g.some(function (x) { return acc.indexOf(x) > -1; });
  }
  function ddFull(zone, item) {
    var max = parseInt(zone.getAttribute('data-max'), 10); if (!max) return false;
    var mode = zone.getAttribute('data-drop-mode') || 'append'; if (mode === 'swap' || mode === 'none' || mode === 'remove') return false;
    var n = Array.prototype.filter.call(zone.children, function (c) { return c !== item && c.hasAttribute('data-vx-draggable'); }).length;
    return n >= max;
  }
  function ddPayload(item) { var d = item.getAttribute('data-drag-data'); if (d == null) return null; try { return JSON.parse(d); } catch (e) { return d; } }
  function ddZones(item) { return $$('[data-vx-drop]').filter(function (z) { return !item.contains(z) && ddAccepts(z, item); }); }
  function ddMarkZones(item, on) { $$('[data-vx-drop]').forEach(function (z) { z.classList.remove('vx-drop-ready', 'vx-drop-over', 'vx-drop-reject'); if (on && ddAccepts(z, item) && !item.contains(z)) z.classList.add('vx-drop-ready'); }); }

  register('[data-vx-draggable]', function (it) {
    if (!it.hasAttribute('tabindex')) it.setAttribute('tabindex', '0');
    it.setAttribute('aria-roledescription', 'draggable item');
    if (it.hasAttribute('data-drag-free') && !it.style.position) { var cs = getComputedStyle(it); if (cs.position === 'static') it.style.position = 'relative'; }
  });
  register('[data-vx-drop]', function (z) { if (!z.hasAttribute('aria-dropeffect')) z.setAttribute('aria-dropeffect', 'move'); if (z.getAttribute('data-drop-mode') === 'free' && getComputedStyle(z).position === 'static') z.style.position = 'relative'; });

  doc.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || dd) return;
    var item = e.target.closest('[data-vx-draggable]'); if (!item || item.hasAttribute('data-drag-fixed')) return;
    if (e.target.closest('input,textarea,select,[contenteditable="true"],.vx-no-drag') && !e.target.closest('[data-handle-grip]')) return;
    var handle = item.getAttribute('data-handle');
    if (handle && !e.target.closest(handle)) return;
    var r = item.getBoundingClientRect();
    dd = { item: item, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height, started: false, id: e.pointerId, touch: e.pointerType === 'touch' || e.pointerType === 'pen', free: item.hasAttribute('data-drag-free'), zone: null };
    if (dd.free) { dd.ox = parseFloat(item.getAttribute('data-dx')) || 0; dd.oy = parseFloat(item.getAttribute('data-dy')) || 0; }
    if (dd.touch) dd.timer = setTimeout(function () { if (dd && !dd.started) ddStart(); }, 220);
  });
  function ddStart() {
    var d = dd, it = d.item; d.started = true; ddDragging = true;
    if (!d.free) {
      var mode = it.getAttribute('data-drag-mode') || 'ghost';
      d.ghost = it.cloneNode(true); d.ghost.removeAttribute('id'); d.ghost.removeAttribute('tabindex'); d.ghost.removeAttribute('data-vx-draggable');
      d.ghost.classList.add('vx-drag-ghost'); d.ghost.style.width = d.w + 'px'; d.ghost.style.height = d.h + 'px'; doc.body.appendChild(d.ghost);
      it.classList.add(mode === 'move' ? 'vx-drag-hidden' : 'vx-drag-origin');
      ddMarkZones(it, true);
    } else {
      it.classList.add('vx-drag-moving');
      var b = it.getAttribute('data-bounds'), bn = b === 'parent' || !b ? it.parentNode : $(b) || it.parentNode; d.bounds = bn; d.start = it.getBoundingClientRect();
    }
    doc.documentElement.classList.add('vx-dragging');
    emit(it, 'vx:dragstart', { item: it, data: ddPayload(it) });
    announce('Picked up item');
  }
  function ddHit(x, y, item) {
    var u = doc.elementFromPoint(x, y); var z = u && u.closest('[data-vx-drop]');
    while (z && (item.contains(z) || !ddAccepts(z, item)) && z.parentNode) { var up = z.parentNode.closest ? z.parentNode.closest('[data-vx-drop]') : null; if (!up) { z = ddAccepts(z, item) && !item.contains(z) ? z : null; break; } z = up; }
    return z;
  }
  function ddSetOver(d, z, item) {
    if (d.zone === z) return;
    if (d.zone) { d.zone.classList.remove('vx-drop-over', 'vx-drop-reject'); emit(d.zone, 'vx:dragleave', { item: item, zone: d.zone }); }
    d.zone = z;
    if (z) { var full = ddFull(z, item); z.classList.add(full ? 'vx-drop-reject' : 'vx-drop-over'); emit(z, 'vx:dragenter', { item: item, zone: z }); }
  }
  doc.addEventListener('pointermove', function (e) {
    if (!dd || e.pointerId !== dd.id) return;
    var d = dd;
    if (!d.started) {
      if (d.touch) { if (Math.abs(e.clientX - d.x) > 8 || Math.abs(e.clientY - d.y) > 8) { clearTimeout(d.timer); dd = null; } return; }
      if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 5) return;
      ddStart();
    }
    e.preventDefault();
    if (d.free) {
      var nx = d.ox + (e.clientX - d.x), ny = d.oy + (e.clientY - d.y);
      if (d.bounds) { var bb = d.bounds.getBoundingClientRect(), s = d.start; nx = Math.max(d.ox + bb.left - s.left, Math.min(nx, d.ox + bb.right - s.right)); ny = Math.max(d.oy + bb.top - s.top, Math.min(ny, d.oy + bb.bottom - s.bottom)); }
      d.item.style.transform = 'translate(' + nx + 'px,' + ny + 'px)'; d.nx = nx; d.ny = ny; return;
    }
    d.ghost.style.transform = 'translate(' + (e.clientX - d.dx) + 'px,' + (e.clientY - d.dy) + 'px) rotate(1.2deg)';
    ddSetOver(d, ddHit(e.clientX, e.clientY, d.item), d.item);
    d.px = e.clientX; d.py = e.clientY;
    var edge = 60; if (e.clientY < edge) root.scrollBy(0, -12); else if (e.clientY > root.innerHeight - edge) root.scrollBy(0, 12);
  }, { passive: false });
  doc.addEventListener('touchmove', function (e) { if (dd && dd.started) e.preventDefault(); }, { passive: false });

  function ddPlace(zone, item, mode, x, y, grabX, grabY) {
    var idx = -1;
    if (mode === 'free') {
      var zr = zone.getBoundingClientRect(), ir = item.getBoundingClientRect();
      var w = ir.width || 0, hgt = ir.height || 0;
      var left = Math.max(0, Math.min(x - zr.left - grabX + zone.scrollLeft, Math.max(0, zr.width - w))), top = Math.max(0, Math.min(y - zr.top - grabY + zone.scrollTop, Math.max(0, zr.height - hgt)));
      item.style.position = 'absolute'; item.style.left = Math.round(left) + 'px'; item.style.top = Math.round(top) + 'px'; item.style.margin = '0'; item.style.transform = '';
      zone.appendChild(item); return Array.prototype.indexOf.call(zone.children, item);
    }
    var kids = Array.prototype.filter.call(zone.children, function (c) { return c !== item && c.hasAttribute('data-vx-draggable'); }), before = null, axis = zone.getAttribute('data-drop-axis') || 'y';
    for (var i = 0; i < kids.length; i++) { var b = kids[i].getBoundingClientRect(); if (axis === 'x' ? x < b.left + b.width / 2 : y < b.top + b.height / 2) { before = kids[i]; break; } }
    if (before) zone.insertBefore(item, before); else zone.appendChild(item);
    return Array.prototype.indexOf.call(zone.children, item);
  }
  function ddDrop(item, zone, x, y, grabX, grabY) {
    var mode = zone.getAttribute('data-drop-mode') || 'append', data = ddPayload(item), from = item.parentNode;
    if (ddFull(zone, item)) { emit(zone, 'vx:dropreject', { item: item, zone: zone, reason: 'full' }); announce('Drop zone is full'); return false; }
    var be = emit(zone, 'vx:beforedrop', { item: item, zone: zone, data: data }); if (be === false || (be && be.defaultPrevented)) { emit(zone, 'vx:dropreject', { item: item, zone: zone, reason: 'vetoed' }); return false; }
    var node = item, idx = -1;
    if (mode === 'none') { /* the app handles it */ }
    else if (mode === 'remove') { item.parentNode && item.parentNode.removeChild(item); }
    else if (mode === 'copy') { node = item.cloneNode(true); node.removeAttribute('id'); node.classList.remove('vx-drag-origin', 'vx-drag-hidden'); idx = ddPlace(zone, node, 'append', x, y, grabX, grabY); register_init(node); }
    else if (mode === 'swap') {
      var other = Array.prototype.filter.call(zone.children, function (c) { return c !== item && c.hasAttribute('data-vx-draggable'); })[0];
      if (other && from) from.appendChild(other);
      zone.appendChild(item); idx = Array.prototype.indexOf.call(zone.children, item);
    } else if (item.hasAttribute('data-drag-clone')) { node = item.cloneNode(true); node.removeAttribute('id'); node.removeAttribute('data-drag-clone'); node.classList.remove('vx-drag-origin', 'vx-drag-hidden', 'vx-drag-picked'); idx = ddPlace(zone, node, mode, x, y, grabX, grabY); register_init(node); }
    else idx = ddPlace(zone, item, mode, x, y, grabX, grabY);
    emit(zone, 'vx:drop', { item: node, source: item, zone: zone, data: data, from: from, mode: mode, index: idx, x: x, y: y });
    announce('Dropped' + (mode === 'remove' ? ' and removed' : ''));
    return true;
  }
  function register_init(node) { if (root.VXPro && root.VXPro.init) root.VXPro.init(node); }
  function ddEnd(cancel, e) {
    if (!dd) return; var d = dd; dd = null; clearTimeout(d.timer);
    if (!d.started) return;
    var it = d.item, dropped = false, zone = d.zone;
    ddDragging = false; doc.documentElement.classList.remove('vx-dragging');
    if (d.free) {
      it.classList.remove('vx-drag-moving');
      if (cancel) { it.style.transform = d.ox || d.oy ? 'translate(' + d.ox + 'px,' + d.oy + 'px)' : ''; }
      else if (d.nx !== undefined) { it.setAttribute('data-dx', d.nx); it.setAttribute('data-dy', d.ny); emit(it, 'vx:move', { item: it, x: d.nx, y: d.ny }); }
      emit(it, 'vx:dragend', { item: it, dropped: false }); return;
    }
    if (d.ghost && d.ghost.parentNode) d.ghost.parentNode.removeChild(d.ghost);
    ddSetOver(d, null, it);
    ddMarkZones(it, false);
    if (!cancel && zone && !ddFull(zone, it)) dropped = ddDrop(it, zone, d.px || d.x, d.py || d.y, d.dx, d.dy);
    else if (!cancel && zone) emit(zone, 'vx:dropreject', { item: it, zone: zone, reason: 'full' });
    it.classList.remove('vx-drag-origin', 'vx-drag-hidden');
    emit(it, 'vx:dragend', { item: it, dropped: dropped });
    if (!dropped) announce('Drag cancelled');
  }
  doc.addEventListener('pointerup', function (e) { if (dd && e.pointerId === dd.id) ddEnd(false, e); });
  doc.addEventListener('pointercancel', function () { ddEnd(true); });
  doc.addEventListener('click', function (e) { if (ddDragging) { e.stopPropagation(); e.preventDefault(); } }, true);
  doc.addEventListener('keydown', function (e) { if (dd && dd.started && e.key === 'Escape') ddEnd(true); });

  // keyboard
  doc.addEventListener('keydown', function (e) {
    var item = e.target.closest && e.target.closest('[data-vx-draggable]');
    if (!ddKb) {
      if (!item || e.target !== item || (e.key !== ' ' && e.key !== 'Enter') || item.hasAttribute('data-drag-fixed')) return;
      var zs = ddZones(item); if (item.hasAttribute('data-drag-free')) { if (e.key !== ' ') return; }
      else if (!zs.length) return;
      e.preventDefault(); ddKb = { item: item, zones: zs, i: -1, free: item.hasAttribute('data-drag-free') };
      item.classList.add('vx-drag-picked'); if (!ddKb.free) ddMarkZones(item, true);
      announce('Picked up. ' + (ddKb.free ? 'Use arrow keys to move, Space to drop.' : 'Use arrow keys to choose a drop zone, Enter to drop, Escape to cancel.')); emit(item, 'vx:dragstart', { item: item, data: ddPayload(item) });
      return;
    }
    var k = ddKb; if (e.target !== k.item) return;
    if (e.key === 'Escape') { e.preventDefault(); ddKbEnd(true); return; }
    if (k.free) {
      var step = e.shiftKey ? 20 : 5, mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (mv) { e.preventDefault(); var ox = (parseFloat(k.item.getAttribute('data-dx')) || 0) + mv[0], oy = (parseFloat(k.item.getAttribute('data-dy')) || 0) + mv[1]; k.item.setAttribute('data-dx', ox); k.item.setAttribute('data-dy', oy); k.item.style.transform = 'translate(' + ox + 'px,' + oy + 'px)'; }
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); emit(k.item, 'vx:move', { item: k.item, x: parseFloat(k.item.getAttribute('data-dx')) || 0, y: parseFloat(k.item.getAttribute('data-dy')) || 0 }); ddKbEnd(true, true); }
      return;
    }
    if (/^Arrow(Right|Down)$/.test(e.key) || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); k.i = (k.i + 1) % k.zones.length; ddKbZone(k); }
    else if (/^Arrow(Left|Up)$/.test(e.key) || (e.key === 'Tab' && e.shiftKey)) { e.preventDefault(); k.i = (k.i - 1 + k.zones.length) % k.zones.length; ddKbZone(k); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (k.i < 0) return; var z = k.zones[k.i], zr = z.getBoundingClientRect(), ok = ddDrop(k.item, z, zr.left + zr.width / 2, zr.bottom, 0, 0); ddKbEnd(!ok, ok); if (ok) k.item.focus(); }
  });
  function ddKbZone(k) {
    k.zones.forEach(function (z) { z.classList.remove('vx-drop-over'); }); var z = k.zones[k.i]; z.classList.add('vx-drop-over');
    z.scrollIntoView({ block: 'nearest' }); announce('Drop zone ' + (k.i + 1) + ' of ' + k.zones.length + (z.getAttribute('aria-label') ? ': ' + z.getAttribute('aria-label') : '') + (ddFull(z, k.item) ? ', full' : ''));
  }
  function ddKbEnd(cancel, dropped) { var k = ddKb; ddKb = null; if (!k) return; k.item.classList.remove('vx-drag-picked'); ddMarkZones(k.item, false); emit(k.item, 'vx:dragend', { item: k.item, dropped: !!dropped }); if (cancel && !dropped) announce('Drag cancelled'); }

  // ---------------------------------------------------------------- file drop zone
  function fmtSize(b) { return b < 1024 ? b + ' B' : b < 1048576 ? Math.round(b / 102.4) / 10 + ' KB' : Math.round(b / 104857.6) / 10 + ' MB'; }
  function matchAccept(file, accept) {
    if (!accept) return true;
    return accept.split(',').some(function (a) {
      a = a.trim().toLowerCase(); if (!a) return false;
      if (a.charAt(0) === '.') return file.name.toLowerCase().slice(-a.length) === a;
      if (a.slice(-2) === '/*') return (file.type || '').toLowerCase().indexOf(a.slice(0, -1)) === 0;
      return (file.type || '').toLowerCase() === a;
    });
  }
  register('[data-vx-dropfiles]', function (zone) {
    var ds = zone.dataset, accept = ds.accept || '', maxSize = (parseFloat(ds.maxSize) || 0) * 1048576, maxFiles = parseInt(ds.maxFiles, 10) || (ds.multiple === 'false' ? 1 : 0), url = ds.uploadUrl;
    var files = [], list = null, msg = null;
    var input = $('input[type=file]', zone) || h('input', { type: 'file', class: 'vx-sr-only', tabindex: '-1', 'aria-hidden': 'true' });
    if (ds.name) input.name = ds.name; if (accept) input.accept = accept; if (maxFiles !== 1) input.multiple = true;
    if (!input.parentNode) zone.appendChild(input);
    zone.setAttribute('role', 'button'); if (!zone.hasAttribute('tabindex')) zone.setAttribute('tabindex', '0');
    if (!zone.getAttribute('aria-label')) zone.setAttribute('aria-label', 'Add files. Drop here or press Enter to browse');
    msg = h('div', { class: 'vx-dropfiles-msg', role: 'status', 'aria-live': 'polite' }); zone.appendChild(msg);
    if (ds.preview !== undefined) { list = h('ul', { class: 'vx-dropfiles-list' }); zone.appendChild(list); list.addEventListener('click', function (e) { e.stopPropagation(); }); }
    function sync() {
      try { var dt = new DataTransfer(); files.forEach(function (f) { dt.items.add(f); }); input.files = dt.files; } catch (er) { /* old browsers */ }
      if (list) draw();
    }
    function draw() {
      list.innerHTML = '';
      files.forEach(function (f) {
        var thumb = h('span', { class: 'vx-dropfiles-thumb' });
        if (/^image\//.test(f.type)) { var img = h('img', { alt: '' }); try { img.src = URL.createObjectURL(f); img.onload = function () { URL.revokeObjectURL(img.src); }; } catch (er) { /* ignore */ } thumb.appendChild(img); } else thumb.textContent = (f.name.split('.').pop() || 'file').slice(0, 4).toUpperCase();
        var bar = h('span', { class: 'vx-dropfiles-bar', hidden: true }, [h('i')]); f.__bar = bar;
        var rm = h('button', { type: 'button', class: 'vx-dropfiles-rm', 'aria-label': 'Remove ' + f.name, text: '×' });
        rm.addEventListener('click', function (e) { e.stopPropagation(); remove(f); });
        var li = h('li', { class: 'vx-dropfiles-item' }, [thumb, h('span', { class: 'vx-dropfiles-info' }, [h('span', { class: 'vx-dropfiles-name', text: f.name }), h('span', { class: 'vx-dropfiles-size', text: fmtSize(f.size) }), bar]), rm]);
        f.__li = li; list.appendChild(li);
      });
    }
    function remove(f) { var i = files.indexOf(f); if (i < 0) return; files.splice(i, 1); sync(); emit(zone, 'vx:filesremove', { file: f }); announce('Removed ' + f.name); }
    function upload(f) {
      var xhr = new XMLHttpRequest(), fd = new FormData(); fd.append('file', f, f.name);
      xhr.open('POST', url); xhr.upload.onprogress = function (e) { if (e.lengthComputable && f.__bar) { f.__bar.hidden = false; f.__bar.firstChild.style.width = Math.round(e.loaded / e.total * 100) + '%'; emit(zone, 'vx:upload', { file: f, status: 'progress', progress: e.loaded / e.total }); } };
      xhr.onload = function () { var ok = xhr.status >= 200 && xhr.status < 300; if (f.__li) f.__li.classList.add(ok ? 'is-done' : 'is-error'); emit(zone, 'vx:upload', { file: f, status: ok ? 'done' : 'error', progress: 1, response: xhr.responseText }); };
      xhr.onerror = function () { if (f.__li) f.__li.classList.add('is-error'); emit(zone, 'vx:upload', { file: f, status: 'error', progress: 0 }); };
      xhr.send(fd);
    }
    function add(list2) {
      var rejected = [], added = [];
      Array.prototype.slice.call(list2 || []).forEach(function (f) {
        if (!matchAccept(f, accept)) { rejected.push({ file: f, reason: 'type' }); return; }
        if (maxSize && f.size > maxSize) { rejected.push({ file: f, reason: 'size' }); return; }
        if (files.some(function (x) { return x.name === f.name && x.size === f.size && x.lastModified === f.lastModified; })) return;
        if (maxFiles === 1) { files = []; }
        else if (maxFiles && files.length >= maxFiles) { rejected.push({ file: f, reason: 'count' }); return; }
        files.push(f); added.push(f);
      });
      sync();
      var parts = []; if (added.length) parts.push(added.length + (added.length === 1 ? ' file added' : ' files added'));
      rejected.forEach(function (r) { parts.push(r.file.name + ': ' + (r.reason === 'type' ? 'type not allowed' : r.reason === 'size' ? 'larger than ' + ds.maxSize + ' MB' : 'too many files')); });
      msg.textContent = parts.join('. '); msg.classList.toggle('is-error', !!rejected.length); announce(msg.textContent);
      if (added.length || rejected.length) emit(zone, 'vx:files', { files: files.slice(), added: added, rejected: rejected });
      if (url) added.forEach(upload);
    }
    zone.__vxFiles = { files: function () { return files.slice(); }, add: add, clear: function () { files = []; sync(); } };
    input.addEventListener('change', function () { add(Array.prototype.slice.call(input.files)); });
    zone.addEventListener('click', function (e) { if (e.target.closest('button,a,input')) return; input.click(); });
    zone.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === zone) { e.preventDefault(); input.click(); } });
    var depth = 0;
    function hasFiles(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') > -1; }
    zone.addEventListener('dragenter', function (e) { if (!hasFiles(e)) return; e.preventDefault(); depth++; zone.classList.add('vx-drop-over'); });
    zone.addEventListener('dragover', function (e) { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
    zone.addEventListener('dragleave', function () { depth = Math.max(0, depth - 1); if (!depth) zone.classList.remove('vx-drop-over'); });
    zone.addEventListener('drop', function (e) { if (!hasFiles(e)) return; e.preventDefault(); depth = 0; zone.classList.remove('vx-drop-over'); add(e.dataTransfer.files); });
    if (ds.paste !== undefined) zone.addEventListener('paste', function (e) { var fl = e.clipboardData && e.clipboardData.files; if (fl && fl.length) { e.preventDefault(); add(fl); } });
  });
  // stop the browser opening a file that is dropped outside a zone
  ['dragover', 'drop'].forEach(function (n) { doc.addEventListener(n, function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') > -1 && !e.target.closest('[data-vx-dropfiles],.vx-editor-body,.vx-fm')) e.preventDefault(); }); });
  // =========================================================================
  // 3D, CSS layer: tilt, orbit (drag to rotate), ring carousel, scroll-scrub.  (No WebGL here.)
  //
  //   data-vx-tilt [data-tilt-max=12] [data-tilt-scale=1.02] [data-tilt-glare]   pointer-tilt for any element
  //   data-vx-orbit [data-orbit-target=sel] [data-orbit-auto=18] [data-orbit-pitch=-18]   drag/keys rotate a CSS 3D object
  //   data-vx-ring [data-ring-gap=24] [data-autoplay=3000] [data-controls]       3D carousel from the children
  //   data-scroll-scrub="rotateY:0deg>360deg translateZ:0px>120px opacity:0>1"  map scroll to CSS (or to a WebGL model)
  //        data-scrub-range="cover|enter|sticky"  data-scrub-each (children get i * value)  data-scrub-ease=0.12
  //   Everything honours prefers-reduced-motion.   The classes (vx-3d-*) are in pro.css.
  // =========================================================================
  var RM = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ---- tilt
  register('[data-vx-tilt]', function (el) {
    var max = num(el.getAttribute('data-tilt-max'), 12), sc = num(el.getAttribute('data-tilt-scale'), 1.02), glare = null, raf = 0, tx = 0, ty = 0, act = false;
    el.classList.add('vx-3d-tilt');
    if (el.hasAttribute('data-tilt-glare')) { glare = h('span', { class: 'vx-3d-glare vx-ui', 'aria-hidden': 'true' }); el.appendChild(glare); }
    function apply() { raf = 0; el.style.transform = act ? 'perspective(1000px) rotateX(' + ty.toFixed(2) + 'deg) rotateY(' + tx.toFixed(2) + 'deg) scale(' + sc + ')' : ''; }
    el.addEventListener('pointermove', function (e) {
      if (RM.matches || e.pointerType === 'touch' && !el.hasAttribute('data-tilt-touch')) return;
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      act = true; tx = (x - .5) * max * 2; ty = (.5 - y) * max * 2;
      if (glare) { glare.style.setProperty('--gx', (x * 100) + '%'); glare.style.setProperty('--gy', (y * 100) + '%'); }
      if (!raf) raf = requestAnimationFrame(apply);
    });
    el.addEventListener('pointerleave', function () { act = false; if (!raf) raf = requestAnimationFrame(apply); });
  });

  // ---- orbit: drag / keys rotate a CSS 3D object (or just the element's first child)
  register('[data-vx-orbit]', function (el) {
    var tgt = el.getAttribute('data-orbit-target') ? $(el.getAttribute('data-orbit-target'), el) : el.firstElementChild;
    if (!tgt) return;
    var ry = num(el.getAttribute('data-orbit-yaw'), 25), rx = num(el.getAttribute('data-orbit-pitch'), -18), auto = RM.matches ? 0 : num(el.getAttribute('data-orbit-auto'), 0), vy = 0, vx = 0, drag = null, last = 0, run = false, visible = true;
    tgt.classList.add('vx-3d-orbit-target'); el.classList.add('vx-3d-orbit');
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    function draw() { tgt.style.transform = 'rotateX(' + rx.toFixed(1) + 'deg) rotateY(' + ry.toFixed(1) + 'deg)'; }
    function loop(t) {
      var dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
      if (!drag) { ry += (auto + vy) * dt; rx = clamp(rx + vx * dt, -85, 85); vy *= .94; vx *= .94; if (Math.abs(vy) < .05) vy = 0; if (Math.abs(vx) < .05) vx = 0; }
      draw();
      if ((auto || vy || vx || drag) && visible && !doc.hidden) requestAnimationFrame(loop); else run = false;
    }
    function kick() { if (!run) { run = true; last = performance.now(); requestAnimationFrame(loop); } }
    el.addEventListener('pointerdown', function (e) { if (e.button > 0) return; drag = { x: e.clientX, y: e.clientY, t: e.timeStamp }; try { el.setPointerCapture(e.pointerId); } catch (er) { /* ok */ } el.classList.add('is-dragging'); kick(); });
    el.addEventListener('pointermove', function (e) {
      if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = Math.max(1, e.timeStamp - drag.t);
      ry += dx * .6; rx = clamp(rx - dy * .4, -85, 85); vy = dx * .6 / dt * 1000; vx = -dy * .4 / dt * 1000; drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp; draw(); e.preventDefault();
    });
    function up() { drag = null; el.classList.remove('is-dragging'); kick(); }
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('keydown', function (e) {
      var k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!k) return;
      e.preventDefault(); ry += k[0] * 12; rx = clamp(rx + k[1] * 8, -85, 85); draw();
    });
    if ('IntersectionObserver' in root) new IntersectionObserver(function (en) { visible = en[en.length - 1].isIntersecting; if (visible) kick(); }).observe(el);
    draw(); kick();
    el.__vxOrbit = { set: function (y, x) { ry = y; if (x != null) rx = x; draw(); } };
  });

  // ---- ring carousel
  register('[data-vx-ring]', function (el) {
    var items = Array.prototype.slice.call(el.children).filter(function (c) { return !c.classList.contains('vx-ui'); }), n = items.length, idx = 0, timer = 0;
    if (n < 2) return;
    el.classList.add('vx-3d-ring');
    var gap = num(el.getAttribute('data-ring-gap'), 24), stage = h('div', { class: 'vx-3d-ring-stage' });
    items.forEach(function (i) { stage.appendChild(i); i.classList.add('vx-3d-ring-item'); });
    el.insertBefore(stage, el.firstChild);
    function layout() {
      var w = items[0].offsetWidth || 160, r = Math.round((w + gap) / 2 / Math.tan(Math.PI / n));
      items.forEach(function (it, i) { it.style.transform = 'rotateY(' + (i * 360 / n) + 'deg) translateZ(' + r + 'px)'; it.setAttribute('aria-hidden', 'true'); it.setAttribute('inert', ''); });
      stage.dataset.r = r; go(idx, true);
    }
    function go(i, quiet) {
      idx = ((i % n) + n) % n; var r = parseFloat(stage.dataset.r) || 0;
      stage.style.transform = 'translateZ(' + (-r) + 'px) rotateY(' + (-(i) * 360 / n) + 'deg)'; stage.dataset.i = i;
      items.forEach(function (it, k) { var on = k === idx; it.classList.toggle('is-front', on); if (on) { it.removeAttribute('aria-hidden'); it.removeAttribute('inert'); } else { it.setAttribute('aria-hidden', 'true'); it.setAttribute('inert', ''); } });
      if (!quiet) { emit(el, 'vx:ring', { index: idx, item: items[idx] }); announce('Item ' + (idx + 1) + ' of ' + n); }
    }
    var cur = 0;
    function step(d) { cur += d; go(cur); }
    if (el.hasAttribute('data-controls')) {
      var bar = h('div', { class: 'vx-3d-ring-controls vx-ui' }, [h('button', { type: 'button', class: 'vx-btn', 'aria-label': 'Previous', text: '‹' }), h('button', { type: 'button', class: 'vx-btn', 'aria-label': 'Next', text: '›' })]);
      bar.children[0].addEventListener('click', function () { step(-1); }); bar.children[1].addEventListener('click', function () { step(1); }); el.appendChild(bar);
    }
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'group'); el.setAttribute('aria-roledescription', 'carousel');
    el.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
    var sx = null; el.addEventListener('pointerdown', function (e) { sx = e.clientX; }); el.addEventListener('pointerup', function (e) { if (sx != null && Math.abs(e.clientX - sx) > 40) step(e.clientX < sx ? 1 : -1); sx = null; });
    var ap = num(el.getAttribute('data-autoplay'), 0);
    if (ap && !RM.matches) { var tick = function () { if (!el.matches(':hover,:focus-within')) step(1); }; timer = setInterval(tick, ap); }
    el.__vxRing = { go: function (i) { cur = i; go(i); }, next: function () { step(1); }, prev: function () { step(-1); }, index: function () { return idx; } };
    layout(); if ('ResizeObserver' in root) new ResizeObserver(layout).observe(items[0]);
  });

  // ---- scroll scrub
  var scrubs = [], scrubRaf = 0;
  function parseScrub(spec) {
    return String(spec || '').trim().split(/\s+/).map(function (tok) {
      var m = /^([\w-]+):(-?[\d.]+)([a-z%]*)>(-?[\d.]+)([a-z%]*)$/i.exec(tok); if (!m) return null;
      return { prop: m[1], from: parseFloat(m[2]), to: parseFloat(m[4]), unit: m[3] || m[5] || '' };
    }).filter(Boolean);
  }
  var TFN = { rotate: 1, rotatex: 1, rotatey: 1, rotatez: 1, translatex: 1, translatey: 1, translatez: 1, scale: 1, scalex: 1, scaley: 1, skewx: 1, skewy: 1, perspective: 1 };
  function scrubProgress(el, mode) {
    var r = el.getBoundingClientRect(), vh = root.innerHeight;
    if (mode === 'sticky') { var p = el.parentElement ? el.parentElement.getBoundingClientRect() : r; return clamp(-p.top / Math.max(1, p.height - vh), 0, 1); }
    if (mode === 'enter') return clamp((vh - r.top) / (vh / 2 + r.height / 2), 0, 1);
    return clamp((vh - r.top) / (vh + r.height), 0, 1);
  }
  function scrubApply(s, p) {
    var el = s.el, scene = el.__vx3d;
    el.style.setProperty('--vx-p', p.toFixed(4));
    var targets = s.each ? Array.prototype.slice.call(el.children) : [el];
    if (scene) { var vals = {}; s.props.forEach(function (d) { vals[d.prop] = d.from + (d.to - d.from) * p; }); scene.scrub(vals); return; }
    targets.forEach(function (t, i) {
      var k = s.each ? (i + 1) / targets.length : 1, tr = [], base = t.getAttribute('data-scrub-base') || '';
      s.props.forEach(function (d) {
        var v = d.from + (d.to - d.from) * p * (s.each ? i / Math.max(1, targets.length - 1) : 1) + (s.each ? 0 : 0);
        var low = d.prop.toLowerCase();
        if (TFN[low]) tr.push(d.prop.replace(/[xyz]$/i, function (c) { return c.toUpperCase(); }) + '(' + v.toFixed(3) + (d.unit || (/rotate|skew/.test(low) ? 'deg' : /translate|perspective/.test(low) ? 'px' : '')) + ')');
        else if (d.prop.indexOf('--') === 0) t.style.setProperty(d.prop, v.toFixed(3) + d.unit); else t.style[d.prop] = v.toFixed(3) + d.unit;
      });
      t.style.transform = (base + ' ' + tr.join(' ')).trim();
    });
  }
  function scrubFrame() {
    scrubRaf = 0; var more = false;
    scrubs.forEach(function (s) {
      if (!s.visible && s.p !== undefined) return;
      var target = RM.matches ? 1 : scrubProgress(s.el, s.range);
      if (s.p === undefined || s.ease >= 1) s.p = target; else { s.p += (target - s.p) * s.ease; if (Math.abs(target - s.p) > .0005) more = true; else s.p = target; }
      scrubApply(s, s.p);
    });
    if (more) scrubRaf = requestAnimationFrame(scrubFrame);
  }
  function scrubKick() { if (!scrubRaf) scrubRaf = requestAnimationFrame(scrubFrame); }
  root.addEventListener('scroll', scrubKick, { passive: true }); root.addEventListener('resize', scrubKick);
  register('[data-scroll-scrub]', function (el) {
    var props = parseScrub(el.getAttribute('data-scroll-scrub')); if (!props.length) return;
    var s = { el: el, props: props, range: el.getAttribute('data-scrub-range') || 'cover', each: el.hasAttribute('data-scrub-each'), ease: clamp(num(el.getAttribute('data-scrub-ease'), 1), .02, 1), visible: true };
    if (el.hasAttribute('data-scrub-each')) Array.prototype.forEach.call(el.children, function (c) { c.style.transformStyle = 'preserve-3d'; });
    scrubs.push(s);
    if ('IntersectionObserver' in root) new IntersectionObserver(function (en) { s.visible = en[en.length - 1].isIntersecting; if (s.visible) scrubKick(); }, { rootMargin: '200px' }).observe(el);
    scrubKick();
  });
  // click / keyboard flip:  <div class="vx-3d-flip vx-3d-flip-click"> ... </div>
  register('.vx-3d-flip-click', function (el) {
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); el.setAttribute('aria-pressed', 'false');
    function toggle() { var on = el.classList.toggle('is-flipped'); el.setAttribute('aria-pressed', on ? 'true' : 'false'); emit(el, 'vx:flip', { flipped: on }); }
    el.addEventListener('click', function (e) { if (e.target.closest('a,button,input,select,textarea')) return; toggle(); });
    el.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); toggle(); } });
  });
  // =========================================================================
  // 3D, WebGL engine part 1: math, primitives, shaders, glTF/GLB loader.
  // A small dependency-free renderer. It draws lit meshes with colours, textures,
  // metal/rough shading, transparency and a soft ground shadow. NOT supported: skinning, animations, morph
  // targets, Draco/Meshopt-compressed files, PBR texture maps other than base colour, shadows from lights.
  // =========================================================================
  var M4 = {
    id: function () { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
    mul: function (a, b) {
      var o = new Float32Array(16);
      for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      return o;
    },
    persp: function (fov, asp, n, f) { var t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
    look: function (e, t, up) {
      var zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2], zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
      var xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx, xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
      var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
    },
    // translate * rotate(euler deg, order Y X Z) * scale
    trs: function (p, r, s) {
      var d = Math.PI / 180, cx = Math.cos(r[0] * d), sx = Math.sin(r[0] * d), cy = Math.cos(r[1] * d), sy = Math.sin(r[1] * d), cz = Math.cos(r[2] * d), sz = Math.sin(r[2] * d);
      var r00 = cy * cz + sy * sx * sz, r01 = cx * sz, r02 = -sy * cz + cy * sx * sz, r10 = -cy * sz + sy * sx * cz, r11 = cx * cz, r12 = sy * sz + cy * sx * cz, r20 = sy * cx, r21 = -sx, r22 = cy * cx;
      return new Float32Array([r00 * s[0], r01 * s[0], r02 * s[0], 0, r10 * s[1], r11 * s[1], r12 * s[1], 0, r20 * s[2], r21 * s[2], r22 * s[2], 0, p[0], p[1], p[2], 1]);
    },
    quat: function (p, q, s) {
      var x = q[0], y = q[1], z = q[2], w = q[3], x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
      return new Float32Array([(1 - (yy + zz)) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0, (xy - wz) * s[1], (1 - (xx + zz)) * s[1], (yz + wx) * s[1], 0, (xz + wy) * s[2], (yz - wx) * s[2], (1 - (xx + yy)) * s[2], 0, p[0], p[1], p[2], 1]);
    },
    normal: function (m) { // inverse transpose of the upper 3x3 -> mat3
      var a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], hh = m[9], i = m[10];
      var A = e * i - f * hh, B = f * g - d * i, C = d * hh - e * g, det = a * A + b * B + c * C; if (!det) return new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]); det = 1 / det;
      return new Float32Array([A * det, B * det, C * det, (c * hh - b * i) * det, (a * i - c * g) * det, (b * g - a * hh) * det, (b * f - c * e) * det, (c * d - a * f) * det, (a * e - b * d) * det]);
    },
    pt: function (m, x, y, z) { return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; }
  };
  function hexToRgb(c, lin) {
    var m, r = .8, g = .8, b = .8; c = String(c || '').trim();
    if ((m = /^#([\da-f]{3})$/i.exec(c))) { r = parseInt(m[1][0] + m[1][0], 16) / 255; g = parseInt(m[1][1] + m[1][1], 16) / 255; b = parseInt(m[1][2] + m[1][2], 16) / 255; }
    else if ((m = /^#([\da-f]{6})/i.exec(c))) { r = parseInt(m[1].slice(0, 2), 16) / 255; g = parseInt(m[1].slice(2, 4), 16) / 255; b = parseInt(m[1].slice(4, 6), 16) / 255; }
    else if ((m = /^rgba?\(([^)]+)\)/i.exec(c))) { var q = m[1].split(','); r = parseFloat(q[0]) / 255; g = parseFloat(q[1]) / 255; b = parseFloat(q[2]) / 255; }
    return lin === false ? [r, g, b] : [Math.pow(r, 2.2), Math.pow(g, 2.2), Math.pow(b, 2.2)];
  }

  // ---- primitives -> {pos, nor, uv, idx}
  var PRIM = {
    box: function (w, hh, d) {
      var p = [], n = [], u = [], ix = [], faces = [[0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1]];
      faces.forEach(function (f, k) {
        var nx = f[0], ny = f[1], nz = f[2], ux = f[3], uy = f[4], uz = f[5], vx = f[6], vy = f[7], vz = f[8];
        [[-1, -1, 0, 1], [1, -1, 1, 1], [1, 1, 1, 0], [-1, 1, 0, 0]].forEach(function (c) {
          p.push((nx + ux * c[0] + vx * c[1]) * w / 2, (ny + uy * c[0] + vy * c[1]) * hh / 2, (nz + uz * c[0] + vz * c[1]) * d / 2); n.push(nx, ny, nz); u.push(c[2], c[3]);
        });
        ix.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
      });
      return { pos: p, nor: n, uv: u, idx: ix };
    },
    sphere: function (r, seg) {
      seg = seg || 36; var rings = Math.round(seg * .6), p = [], n = [], u = [], ix = [];
      for (var y = 0; y <= rings; y++) for (var x = 0; x <= seg; x++) {
        var v = y / rings, t = x / seg, th = v * Math.PI, ph = t * Math.PI * 2, nx = -Math.cos(ph) * Math.sin(th), ny = Math.cos(th), nz = Math.sin(ph) * Math.sin(th);
        p.push(nx * r, ny * r, nz * r); n.push(nx, ny, nz); u.push(t, v);
      }
      for (var y2 = 0; y2 < rings; y2++) for (var x2 = 0; x2 < seg; x2++) { var a = y2 * (seg + 1) + x2, b = a + seg + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
      return { pos: p, nor: n, uv: u, idx: ix };
    },
    plane: function (w, hh) { return { pos: [-w / 2, -hh / 2, 0, w / 2, -hh / 2, 0, w / 2, hh / 2, 0, -w / 2, hh / 2, 0], nor: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], uv: [0, 1, 1, 1, 1, 0, 0, 0], idx: [0, 1, 2, 0, 2, 3] }; },
    cylinder: function (rt, rb, hh, seg) {
      seg = seg || 40; var p = [], n = [], u = [], ix = [], slope = (rb - rt) / hh;
      for (var i = 0; i <= seg; i++) {
        var t = i / seg, a = t * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(1, slope);
        p.push(c * rt, hh / 2, s * rt, c * rb, -hh / 2, s * rb); n.push(c / l, slope / l, s / l, c / l, slope / l, s / l); u.push(t, 0, t, 1);
      }
      for (var k = 0; k < seg; k++) { var a0 = k * 2; ix.push(a0, a0 + 1, a0 + 2, a0 + 2, a0 + 1, a0 + 3); }
      [[rt, hh / 2, 1], [rb, -hh / 2, -1]].forEach(function (cap) {
        if (cap[0] <= 0) return; var base = p.length / 3; p.push(0, cap[1], 0); n.push(0, cap[2], 0); u.push(.5, .5);
        for (var j = 0; j <= seg; j++) { var aa = j / seg * Math.PI * 2; p.push(Math.cos(aa) * cap[0], cap[1], Math.sin(aa) * cap[0]); n.push(0, cap[2], 0); u.push(.5 + Math.cos(aa) / 2, .5 + Math.sin(aa) / 2); }
        for (var j2 = 0; j2 < seg; j2++) { if (cap[2] > 0) ix.push(base, base + j2 + 2, base + j2 + 1); else ix.push(base, base + j2 + 1, base + j2 + 2); }
      });
      return { pos: p, nor: n, uv: u, idx: ix };
    },
    torus: function (R, r, seg, tub) {
      seg = seg || 48; tub = tub || 20; var p = [], n = [], u = [], ix = [];
      for (var j = 0; j <= tub; j++) for (var i = 0; i <= seg; i++) {
        var a = i / seg * Math.PI * 2, b = j / tub * Math.PI * 2, cx = Math.cos(a) * R, cz = Math.sin(a) * R;
        var x = (R + r * Math.cos(b)) * Math.cos(a), y = r * Math.sin(b), z = (R + r * Math.cos(b)) * Math.sin(a);
        p.push(x, y, z); n.push((x - cx) / r, y / r, (z - cz) / r); u.push(i / seg, j / tub);
      }
      for (var j2 = 0; j2 < tub; j2++) for (var i2 = 0; i2 < seg; i2++) { var q = j2 * (seg + 1) + i2, w = q + seg + 1; ix.push(q, q + 1, w, w, q + 1, w + 1); }
      return { pos: p, nor: n, uv: u, idx: ix };
    }
  };
  function makePrim(type, a) {
    a = a || []; var s = function (i, d) { return a[i] != null && !isNaN(a[i]) ? a[i] : d; };
    switch (type) {
      case 'box': case 'cube': return PRIM.box(s(0, 1), s(1, s(0, 1)), s(2, s(0, 1)));
      case 'sphere': return PRIM.sphere(s(0, .5));
      case 'plane': return PRIM.plane(s(0, 1), s(1, s(0, 1)));
      case 'cylinder': return PRIM.cylinder(s(0, .5), s(0, .5), s(1, 1));
      case 'cone': return PRIM.cylinder(0, s(0, .5), s(1, 1));
      case 'torus': return PRIM.torus(s(0, .5), s(1, .18));
      default: return PRIM.box(1, 1, 1);
    }
  }
  function bounds(g, m) {
    var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], p = g.pos;
    for (var i = 0; i < p.length; i += 3) { var v = m ? M4.pt(m, p[i], p[i + 1], p[i + 2]) : [p[i], p[i + 1], p[i + 2]]; for (var k = 0; k < 3; k++) { if (v[k] < mn[k]) mn[k] = v[k]; if (v[k] > mx[k]) mx[k] = v[k]; } }
    return { min: mn, max: mx };
  }

  // ---- shaders
  var VS = 'attribute vec3 aPos;attribute vec3 aNor;attribute vec2 aUv;uniform mat4 uVP;uniform mat4 uModel;uniform mat3 uNM;varying vec3 vN;varying vec3 vW;varying vec2 vUv;void main(){vec4 w=uModel*vec4(aPos,1.);vW=w.xyz;vN=uNM*aNor;vUv=aUv;gl_Position=uVP*w;}';
  var FS = 'precision mediump float;uniform vec3 uCam;uniform vec3 uColor;uniform vec3 uEmis;uniform vec3 uSky;uniform vec3 uGround;uniform vec3 uD0;uniform vec3 uC0;uniform vec3 uD1;uniform vec3 uC1;uniform vec3 uP0;uniform vec3 uPC;uniform float uAlpha;uniform float uMetal;uniform float uRough;uniform float uUseTex;uniform float uUnlit;uniform float uExp;uniform sampler2D uTex;varying vec3 vN;varying vec3 vW;varying vec2 vUv;' +
    'vec3 lin(vec3 c){return pow(c,vec3(2.2));}' +
    'void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec4 base=vec4(uColor,uAlpha);if(uUseTex>.5){vec4 t=texture2D(uTex,vUv);base.rgb*=lin(t.rgb);base.a*=t.a;}' +
    'vec3 col;if(uUnlit>.5){col=base.rgb;}else{vec3 V=normalize(uCam-vW);vec3 amb=mix(uGround,uSky,N.y*.5+.5);vec3 diffC=base.rgb*(1.-uMetal);vec3 spC=mix(vec3(.04),base.rgb,uMetal);' +
    'float sh=mix(220.,6.,uRough);vec3 d=amb*diffC;vec3 s=vec3(0.);' +
    'vec3 L=normalize(uD0);float nl=max(dot(N,L),0.);d+=diffC*uC0*nl;vec3 H=normalize(L+V);s+=spC*uC0*pow(max(dot(N,H),0.),sh)*nl*(sh+8.)/50.;' +
    'L=normalize(uD1);nl=max(dot(N,L),0.);d+=diffC*uC1*nl;H=normalize(L+V);s+=spC*uC1*pow(max(dot(N,H),0.),sh)*nl*(sh+8.)/50.;' +
    'vec3 PL=uP0-vW;float pd=length(PL);L=PL/max(pd,.001);nl=max(dot(N,L),0.);float att=1./(1.+.08*pd*pd);d+=diffC*uPC*nl*att;H=normalize(L+V);s+=spC*uPC*pow(max(dot(N,H),0.),sh)*nl*att;' +
    'vec3 R=reflect(-V,N);vec3 env=mix(uGround,uSky,R.y*.5+.5);float fr=pow(1.-max(dot(N,V),0.),4.);s+=env*spC*(1.-uRough*.85)*(.35+fr*.65);' +
    'col=d+s+uEmis;}' +
    'col*=uExp;col=col/(1.+col*.18);gl_FragColor=vec4(pow(col,vec3(1./2.2)),base.a);}';
  var SVS = 'attribute vec3 aPos;attribute vec2 aUv;uniform mat4 uVP;uniform mat4 uModel;varying vec2 vUv;void main(){vUv=aUv;gl_Position=uVP*uModel*vec4(aPos,1.);}';
  var SFS = 'precision mediump float;uniform float uOp;varying vec2 vUv;void main(){float d=length(vUv-.5)*2.;float a=smoothstep(1.,.05,d);gl_FragColor=vec4(0.,0.,0.,a*a*uOp);}';
  function compile(gl, vs, fs) {
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(o)); return o; }
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
    return { p: p, u: u, aPos: gl.getAttribLocation(p, 'aPos'), aNor: gl.getAttribLocation(p, 'aNor'), aUv: gl.getAttribLocation(p, 'aUv') };
  }

  // ---- glTF / GLB
  var CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
  function fetchBuf(url, onProgress) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var len = +r.headers.get('content-length') || 0;
      if (!r.body || !r.body.getReader || !len || !onProgress) return r.arrayBuffer();
      var rd = r.body.getReader(), got = 0, parts = [];
      return (function pump() { return rd.read().then(function (x) { if (x.done) { var out = new Uint8Array(got), o = 0; parts.forEach(function (c) { out.set(c, o); o += c.length; }); return out.buffer; } parts.push(x.value); got += x.value.length; onProgress(got / len); return pump(); }); })();
    });
  }
  function absUrl(base, rel) { try { return new URL(rel, base).href; } catch (e) { return rel; } }
  function loadGLTF(url, onProgress) {
    var base = absUrl(location.href, url);
    return fetchBuf(base, onProgress).then(function (buf) {
      var json, bin = null, head = new DataView(buf);
      if (head.getUint32(0, true) === 0x46546C67) { // 'glTF'
        var off = 12;
        while (off < buf.byteLength) { var len = head.getUint32(off, true), type = head.getUint32(off + 4, true); if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len))); else if (type === 0x004E4942 && !bin) bin = buf.slice(off + 8, off + 8 + len); off += 8 + len + (len % 4 ? 4 - len % 4 : 0); }
      } else json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf)));
      if (!json || !json.asset) throw new Error('Not a glTF file');
      (json.extensionsRequired || []).forEach(function (x) { if (/draco|meshopt|basisu/i.test(x)) throw new Error('Unsupported compression (' + x + '). Export an uncompressed .glb.'); });
      var bufs = (json.buffers || []).map(function (b, i) {
        if (!b.uri) return Promise.resolve(bin);
        if (/^data:/.test(b.uri)) return fetch(b.uri).then(function (r) { return r.arrayBuffer(); });
        return fetchBuf(absUrl(base, b.uri));
      });
      return Promise.all(bufs).then(function (B) { return buildGLTF(json, B, base); });
    });
  }
  function accessor(j, B, idx) {
    var a = j.accessors[idx], bv = j.bufferViews[a.bufferView || 0], T = CT[a.componentType], nc = NC[a.type], n = a.count, esz = T.BYTES_PER_ELEMENT * nc;
    var isIdx = a.type === 'SCALAR' && (a.componentType === 5121 || a.componentType === 5123 || a.componentType === 5125), out = new (isIdx ? Uint32Array : Float32Array)(n * nc), buf = B[bv.buffer], start = (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || esz;
    var dv = new DataView(buf), g = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType], sz = T.BYTES_PER_ELEMENT, norm = a.normalized, mx = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType];
    for (var i = 0; i < n; i++) for (var k = 0; k < nc; k++) { var v = dv[g](start + i * stride + k * sz, true); if (norm && mx) v = Math.max(v / mx, -1); out[i * nc + k] = v; }
    return out;
  }
  function buildGLTF(j, B, base) {
    var imgCache = {}, texCache = {};
    function imageFor(i) {
      if (imgCache[i]) return imgCache[i]; var im = j.images[i], p;
      if (im.bufferView != null) { var bv = j.bufferViews[im.bufferView]; p = Promise.resolve(new Blob([new Uint8Array(B[bv.buffer], bv.byteOffset || 0, bv.byteLength)], { type: im.mimeType || 'image/png' })); }
      else p = fetch(/^data:/.test(im.uri) ? im.uri : absUrl(base, im.uri)).then(function (r) { return r.blob(); });
      return (imgCache[i] = p.then(function (bl) { return createImageBitmap(bl, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(function () { return createImageBitmap(bl); }); }));
    }
    var mats = (j.materials || []).map(function (m) {
      var pbr = m.pbrMetallicRoughness || {}, bc = pbr.baseColorFactor || [1, 1, 1, 1], ex = m.extensions || {};
      var o = { color: [bc[0], bc[1], bc[2]], alpha: bc[3], metal: pbr.metallicFactor != null ? pbr.metallicFactor : 1, rough: pbr.roughnessFactor != null ? pbr.roughnessFactor : 1, emis: m.emissiveFactor || [0, 0, 0], double: !!m.doubleSided, blend: m.alphaMode === 'BLEND', unlit: !!ex.KHR_materials_unlit, tex: null, name: m.name };
      var es = ex.KHR_materials_emissive_strength; if (es) o.emis = o.emis.map(function (v) { return v * es.emissiveStrength; });
      if (pbr.baseColorTexture) { var ti = pbr.baseColorTexture.index, t = j.textures[ti]; if (t && t.source != null) o.tex = { src: t.source, wrap: (t.sampler != null && j.samplers && j.samplers[t.sampler] && j.samplers[t.sampler].wrapS === 33071) ? 'clamp' : 'repeat' }; }
      return o;
    });
    var meshes = (j.meshes || []).map(function (m) {
      return m.primitives.filter(function (p) { return (p.mode == null || p.mode === 4) && p.attributes.POSITION != null; }).map(function (p) {
        var pos = accessor(j, B, p.attributes.POSITION), nor = p.attributes.NORMAL != null ? accessor(j, B, p.attributes.NORMAL) : null, uv = p.attributes.TEXCOORD_0 != null ? accessor(j, B, p.attributes.TEXCOORD_0) : null;
        var idx = p.indices != null ? accessor(j, B, p.indices) : null; if (!idx) { idx = new Uint32Array(pos.length / 3); for (var i = 0; i < idx.length; i++) idx[i] = i; }
        if (!nor) nor = flatNormals(pos, idx);
        if (!uv) uv = new Float32Array(pos.length / 3 * 2);
        return { geo: { pos: pos, nor: nor, uv: uv, idx: idx }, mat: p.material != null ? mats[p.material] : { color: [.8, .8, .8], alpha: 1, metal: 0, rough: .6, emis: [0, 0, 0], double: false }, matIndex: p.material };
      });
    });
    var drawables = [], sc = j.scenes && j.scenes[j.scene || 0], roots = sc ? sc.nodes : (j.nodes || []).map(function (n, i) { return i; });
    function walk(ni, parent) {
      var n = j.nodes[ni], local = n.matrix ? new Float32Array(n.matrix) : M4.quat(n.translation || [0, 0, 0], n.rotation || [0, 0, 0, 1], n.scale || [1, 1, 1]), world = parent ? M4.mul(parent, local) : local;
      if (n.mesh != null && meshes[n.mesh]) meshes[n.mesh].forEach(function (pr) { drawables.push({ geo: pr.geo, mat: pr.mat, matrix: world }); });
      (n.children || []).forEach(function (c) { walk(c, world); });
    }
    roots.forEach(function (r) { walk(r, null); });
    var texJobs = [], seen = {};
    mats.forEach(function (m) { if (m.tex && !seen[m.tex.src]) { seen[m.tex.src] = 1; texJobs.push(imageFor(m.tex.src).then(function (bmp) { m.tex.bitmap = bmp; }).catch(function () { /* missing texture: ignore */ })); } else if (m.tex) texJobs.push(imageFor(m.tex.src).then(function (bmp) { m.tex.bitmap = bmp; }).catch(function () { })); });
    return Promise.all(texJobs).then(function () { return { drawables: drawables, asset: j.asset }; });
  }
  function flatNormals(pos, idx) {
    var nor = new Float32Array(pos.length), c = 0;
    for (var i = 0; i < idx.length; i += 3) {
      var a = idx[i] * 3, b = idx[i + 1] * 3, cc = idx[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[cc] - pos[a], vy = pos[cc + 1] - pos[a + 1], vz = pos[cc + 2] - pos[a + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      [a, b, cc].forEach(function (k) { nor[k] += nx; nor[k + 1] += ny; nor[k + 2] += nz; });
    }
    for (var k = 0; k < nor.length; k += 3) { var l = Math.hypot(nor[k], nor[k + 1], nor[k + 2]) || 1; nor[k] /= l; nor[k + 1] /= l; nor[k + 2] /= l; c++; }
    return nor;
  }
  // =========================================================================
  // 3D, WebGL engine part 2: the viewer ( <div data-vx-model> and <div data-vx-scene> ).
  //
  //   <div data-vx-model src="chair.glb" data-poster="chair.jpg" data-alt="Oak chair" class="h-96"
  //        data-controls data-auto-rotate="18" data-color="#6d5dfc" data-color-material="Body"></div>
  //   <div data-vx-model data-shape="torus" data-color="#ec4899" data-metal="0.8" data-rough="0.25"></div>
  //   <div data-vx-scene data-camera="30 -12" data-controls data-env="studio">
  //     <i data-3d="box" data-size="1 1 1" data-pos="-1.2 0 0" data-color="#6d5dfc" data-spin="y 30"></i>
  //     <i data-3d="sphere" data-size="0.6" data-pos="1.2 0 0" data-color="#ec4899" data-float="0.1 1.4"></i>
  //     <i data-3d="model" src="part.glb" data-pos="0 0 -1"></i>
  //     <i data-light="point" data-pos="2 2 2" data-intensity="1.5"></i>
  //   </div>
  //
  // Container options: src, data-shape, data-poster, data-alt, data-controls (orbit by drag; Ctrl+wheel or pinch zooms;
  //   arrows rotate; +/- zoom; Home resets), data-auto-rotate[=deg/s], data-fov, data-camera="yaw pitch", data-zoom-range="0.5 3",
  //   data-env="studio|sunset|night", data-exposure, data-background, data-shadow="off", data-fit, data-eager, data-max-dpr.
  // Item options: data-3d (box|sphere|plane|cylinder|cone|torus|model), data-pos, data-rot, data-scale, data-size, data-color,
  //   data-metal, data-rough, data-opacity, data-emissive, data-unlit, data-spin="axis deg/s", data-float="amplitude speed".
  // Children with data-hotspot="x y z" become labels pinned to the model (the model fits in a -1..1 box).
  // Children with data-fallback show until the 3D is ready (and stay if WebGL or the file fails).
  // Events: vx:3dprogress {progress}, vx:3dready, vx:3derror {error}.   API: el.__vx3d = {sync, reset, setColor, scrub, screenshot, destroy}
  // =========================================================================
  var G3_MODELS = {};
  var G3_ENV = {
    studio: { sky: '#cfd8ff', ground: '#3a3a48', skyK: .62, groundK: .3, key: [.55, .9, .65], keyC: 1.15, fill: [-.7, .2, -.4], fillC: .35 },
    sunset: { sky: '#ffb18a', ground: '#2b1d3a', skyK: .6, groundK: .35, key: [.8, .35, .5], keyC: 1.3, fill: [-.6, .3, -.5], fillC: .45 },
    night: { sky: '#5d6cff', ground: '#080a18', skyK: .45, groundK: .2, key: [-.4, .8, .6], keyC: .8, fill: [.7, .2, -.2], fillC: .5 }
  };
  function vecAttr(el, name, def, n) {
    var v = el.getAttribute(name); if (v == null || v === '') return def.slice();
    var a = String(v).trim().split(/[\s,]+/).map(parseFloat).filter(function (x) { return !isNaN(x); });
    if (!a.length) return def.slice(); if (n && a.length === 1) { while (a.length < n) a.push(a[0]); } while (a.length < (n || 0)) a.push(def[a.length] || 0); return a;
  }
  function glSupported() { try { var c = doc.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; } }
  function pow2(n) { return n > 0 && (n & (n - 1)) === 0; }
  function nextPow2(n) { var p = 1; while (p < n) p <<= 1; return p; }

  function Viewer(el) {
    var cfg = {}, canvas, gl, progs = null, objs = [], lights = { point: null, amb: null }, raf = 0, running = false, visible = false, started = false, destroyed = false, ready = false;
    var st = { yaw: 25, pitch: -12, dist: 4, zoom: 1, vy: 0, vp: 0, scrubYaw: 0, scrubPitch: 0, scrubZoom: 1, scrubY: 0, idleAt: 0, drag: null, pointers: {}, pinch: 0, frames: 0, ft: 0, dpr: 1, dirty: true };
    var center = [0, 0, 0], radius = 1.5, floorY = -1, shadowW = 2.5, hotspots = [], fitM = null, skeleton = null, poster = null, mo = null;
    var t0 = performance.now(), last = t0;

    function read() {
      cfg.fov = num(el.getAttribute('data-fov'), 35); cfg.controls = el.hasAttribute('data-controls'); cfg.env = G3_ENV[el.getAttribute('data-env')] || G3_ENV.studio;
      cfg.auto = el.hasAttribute('data-auto-rotate') ? num(el.getAttribute('data-auto-rotate'), 18) || 18 : 0; if (RM.matches) cfg.auto = 0;
      cfg.exposure = num(el.getAttribute('data-exposure'), 1); cfg.bg = el.getAttribute('data-background'); cfg.shadow = el.getAttribute('data-shadow') !== 'off';
      cfg.zr = vecAttr(el, 'data-zoom-range', [.5, 3], 2); cfg.maxDpr = num(el.getAttribute('data-max-dpr'), 2);
      var cam = vecAttr(el, 'data-camera', [25, -12], 2); st.yaw = cam[0]; st.pitch = cam[1]; cfg.camDefault = cam;
    }
    function itemElements() {
      var list = Array.prototype.filter.call(el.querySelectorAll('[data-3d]'), function (n) { return n.closest('[data-vx-model],[data-vx-scene]') === el; });
      if (!list.length && (el.hasAttribute('data-vx-model') || el.hasAttribute('src'))) {
        var shape = el.getAttribute('data-shape'), src = el.getAttribute('src') || el.getAttribute('data-src');
        list = [{ __virtual: true, getAttribute: function (n) { if (n === 'data-3d') return src ? 'model' : (shape || 'box'); if (n === 'src') return src; return n.indexOf('data-pos') === 0 || n === 'data-rot' || n === 'data-scale' || n === 'data-size' || n === 'data-spin' || n === 'data-float' ? null : el.getAttribute(n); }, hasAttribute: function (n) { return el.hasAttribute(n); } }];
      }
      return list;
    }
    function lightsFrom() {
      var L = { pointPos: [2.5, 2.2, 2.5], pointC: [0, 0, 0], sky: hexToRgb(cfg.env.sky), ground: hexToRgb(cfg.env.ground), d0: cfg.env.key, c0: [1, 1, 1].map(function (v) { return v * cfg.env.keyC; }), d1: cfg.env.fill, c1: [1, 1, 1].map(function (v) { return v * cfg.env.fillC; }) };
      L.sky = L.sky.map(function (v) { return v * cfg.env.skyK * 1.8; }); L.ground = L.ground.map(function (v) { return v * cfg.env.groundK * 1.6; });
      var dirs = 0;
      Array.prototype.forEach.call(el.querySelectorAll('[data-light]'), function (n) {
        var type = n.getAttribute('data-light'), c = hexToRgb(n.getAttribute('data-color') || '#ffffff'), k = num(n.getAttribute('data-intensity'), 1), p = vecAttr(n, 'data-pos', [1, 1, 1], 3);
        if (type === 'point') { L.pointPos = p; L.pointC = c.map(function (v) { return v * k; }); }
        else if (type === 'ambient' || type === 'hemi') { L.sky = c.map(function (v) { return v * k; }); L.ground = c.map(function (v) { return v * k * .5; }); }
        else { if (dirs === 0) { L.d0 = p; L.c0 = c.map(function (v) { return v * k; }); } else { L.d1 = p; L.c1 = c.map(function (v) { return v * k; }); } dirs++; }
      });
      return L;
    }
    function makeObj(n) {
      var type = n.getAttribute('data-3d'), o = { type: type, drawables: [], t: vecAttr(n, 'data-pos', [0, 0, 0], 3), r: vecAttr(n, 'data-rot', [0, 0, 0], 3), s: vecAttr(n, 'data-scale', [1, 1, 1], 3), spin: null, flo: null, opacity: num(n.getAttribute('data-opacity'), 1), node: n, loaded: true, sig: '' };
      var sp = (n.getAttribute('data-spin') || '').trim().split(/\s+/); if (sp[0] && /^[xyz]$/i.test(sp[0])) o.spin = { axis: 'xyz'.indexOf(sp[0].toLowerCase()), dps: num(sp[1], 30) };
      var fl = vecAttr(n, 'data-float', [0, 0], 2); if (fl[0]) o.flo = { amp: fl[0], speed: fl[1] || 1 };
      if (RM.matches) { o.spin = null; o.flo = null; }
      var mat = { color: hexToRgb(n.getAttribute('data-color') || '#9aa3b8'), alpha: o.opacity, metal: num(n.getAttribute('data-metal'), type === 'model' ? 0 : .1), rough: num(n.getAttribute('data-rough'), .45), emis: hexToRgb(n.getAttribute('data-emissive') || '#000000').map(function (v) { return n.getAttribute('data-emissive') ? v : 0; }), double: false, blend: o.opacity < 1, unlit: n.hasAttribute('data-unlit') };
      if (type === 'model') {
        var src = n.getAttribute('src') || n.getAttribute('data-src'); o.loaded = false; o.src = src; o.sig = 'model:' + src; o.userMat = mat; o.recolor = n.getAttribute('data-color') ? hexToRgb(n.getAttribute('data-color')) : null; o.recolorNames = (el.getAttribute('data-color-material') || n.getAttribute('data-color-material') || '').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean);
      } else {
        var size = vecAttr(n, 'data-size', type === 'sphere' ? [.5] : type === 'torus' ? [.5, .18] : type === 'cylinder' || type === 'cone' ? [.5, 1] : [1, 1, 1]);
        o.sig = type + ':' + size.join(','); o.drawables = [{ geo: makePrim(type, size), mat: mat, matrix: M4.id() }];
      }
      return o;
    }
    function loadModel(o) {
      var src = o.src; if (!src) { o.loaded = true; return; }
      var p = G3_MODELS[src] || (G3_MODELS[src] = loadGLTF(src, function (f) { emit(el, 'vx:3dprogress', { progress: f }); if (skeleton) skeleton.style.setProperty('--vx-p', f.toFixed(2)); }));
      return p.then(function (m) {
        if (destroyed) return;
        o.drawables = m.drawables.map(function (d) {
          var mt = Object.assign({}, d.mat); mt.color = d.mat.color.slice();
          if (o.recolor && (!o.recolorNames.length || o.recolorNames.indexOf(String(d.mat.name || '').toLowerCase()) > -1)) mt.color = o.recolor.slice();
          return { geo: d.geo, mat: mt, matrix: d.matrix, base: d.mat };
        }); o.loaded = true; fitModel(o);
      });
    }
    function fitModel(o) {
      var b = { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] };
      o.drawables.forEach(function (d) { var bb = bounds(d.geo, d.matrix); for (var k = 0; k < 3; k++) { b.min[k] = Math.min(b.min[k], bb.min[k]); b.max[k] = Math.max(b.max[k], bb.max[k]); } });
      var ext = Math.max(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]) || 1, k = 2 / ext, c = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
      o.fit = M4.trs([-c[0] * k, -c[1] * k, -c[2] * k], [0, 0, 0], [k, k, k]);
    }
    function sync() {
      if (destroyed) return; read(); var items = itemElements(), old = objs, next = [], jobs = [];
      items.forEach(function (n, i) {
        var o = makeObj(n), prev = old.filter(function (x) { return x.node === n || (n.__virtual && x.node.__virtual); })[0];
        if (prev && prev.sig === o.sig && (o.type !== 'model' || prev.loaded)) { prev.t = o.t; prev.r = o.r; prev.s = o.s; prev.spin = o.spin; prev.flo = o.flo; prev.opacity = o.opacity; prev.node = n; var um = o.type === 'model' ? o.userMat : o.drawables[0].mat; prev.drawables.forEach(function (d) { if (o.type === 'model') { if (o.recolor && (!o.recolorNames.length || o.recolorNames.indexOf(String(d.base.name || '').toLowerCase()) > -1)) d.mat.color = o.recolor.slice(); else if (!o.recolor) d.mat.color = d.base.color.slice(); d.mat.alpha = d.base.alpha * o.opacity; } else { d.mat.color = um.color; d.mat.metal = um.metal; d.mat.rough = um.rough; d.mat.alpha = um.alpha; d.mat.blend = um.blend; d.mat.emis = um.emis; d.mat.unlit = um.unlit; } }); next.push(prev); }
        else { next.push(o); if (o.type === 'model') jobs.push(loadModel(o).catch(function (e) { o.failed = e; throw e; })); }
      });
      objs = next; lights = lightsFrom(); hotspots = Array.prototype.slice.call(el.querySelectorAll('[data-hotspot]')); frame();
      return Promise.all(jobs);
    }
    // -------- GPU
    function gpuInit() {
      var attrs = { alpha: true, antialias: true, premultipliedAlpha: false, powerPreference: 'default', preserveDrawingBuffer: el.hasAttribute('data-preserve') };
      gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs); if (!gl) throw new Error('WebGL is not available');
      gl.getExtension('OES_element_index_uint');
      progs = { main: compile(gl, VS, FS), shadow: compile(gl, SVS, SFS) };
      objs.forEach(function (o) { o.drawables.forEach(function (d) { d.gpu = null; if (d.mat.tex) d.mat.tex.gl = null; }); });
      shadowGeo = null; ready = true;
    }
    var shadowGeo = null;
    function upload(d) {
      var g = d.geo, n = g.pos.length / 3, v = new Float32Array(n * 8);
      for (var i = 0; i < n; i++) { v[i * 8] = g.pos[i * 3]; v[i * 8 + 1] = g.pos[i * 3 + 1]; v[i * 8 + 2] = g.pos[i * 3 + 2]; v[i * 8 + 3] = g.nor[i * 3]; v[i * 8 + 4] = g.nor[i * 3 + 1]; v[i * 8 + 5] = g.nor[i * 3 + 2]; v[i * 8 + 6] = g.uv[i * 2]; v[i * 8 + 7] = g.uv[i * 2 + 1]; }
      var vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      var big = n > 65535 && gl.getExtension('OES_element_index_uint'), idx = big ? new Uint32Array(g.idx) : new Uint16Array(g.idx), ibo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      d.gpu = { vbo: vbo, ibo: ibo, n: g.idx.length, type: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
    }
    function texture(t) {
      if (t.gl) return t.gl; if (!t.bitmap) return null;
      var bmp = t.bitmap, w = bmp.width, hh = bmp.height, src = bmp;
      var maxT = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)); var tw = Math.min(maxT, nextPow2(w)), th = Math.min(maxT, nextPow2(hh));
      if (tw !== w || th !== hh) { var c = doc.createElement('canvas'); c.width = tw; c.height = th; c.getContext('2d').drawImage(bmp, 0, 0, tw, th); src = c; }
      var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      var wr = t.wrap === 'clamp' ? gl.CLAMP_TO_EDGE : gl.REPEAT; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
      var ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      return (t.gl = tex);
    }
    // -------- scene math
    function objMatrix(o, time) {
      var r = o.r.slice(), p = o.t.slice();
      if (o.spin) r[o.spin.axis] += o.spin.dps * time; if (o.flo) p[1] += Math.sin(time * o.flo.speed * Math.PI) * o.flo.amp;
      var m = M4.trs(p, r, o.s); return o.fit ? M4.mul(m, o.fit) : m;
    }
    function computeBounds() {
      var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], any = false;
      objs.forEach(function (o) { if (!o.loaded) return; var m = objMatrix(o, 0); o.drawables.forEach(function (d) { var bb = bounds(d.geo, M4.mul(m, d.matrix)); any = true; for (var k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], bb.min[k]); mx[k] = Math.max(mx[k], bb.max[k]); } }); });
      if (!any) { center = [0, 0, 0]; radius = 1.5; floorY = -1; shadowW = 2.5; return; }
      center = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2]; radius = Math.max(.3, Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2); floorY = mn[1] - .02; shadowW = Math.max(mx[0] - mn[0], mx[2] - mn[2]) * 1.5;
    }
    function resize() {
      var r = el.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), hh = Math.max(1, Math.round(r.height));
      var dpr = Math.min(root.devicePixelRatio || 1, cfg.maxDpr, st.dpr || 9); canvas.width = Math.round(w * dpr); canvas.height = Math.round(hh * dpr); st.dirty = true;
    }
    function draw(time) {
      if (!ready || !gl || gl.isContextLost()) return;
      var W = canvas.width, H = canvas.height; gl.viewport(0, 0, W, H);
      if (cfg.bg && cfg.bg !== 'transparent') { var bg = hexToRgb(cfg.bg, false); gl.clearColor(bg[0], bg[1], bg[2], 1); } else gl.clearColor(0, 0, 0, 0);
      gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var yaw = (st.yaw + st.scrubYaw) * Math.PI / 180, pit = clamp(st.pitch + st.scrubPitch, -85, 85) * Math.PI / 180, fov = cfg.fov * Math.PI / 180;
      var dist = radius / Math.sin(fov / 2) * 1.12 / clamp(st.zoom * st.scrubZoom, cfg.zr[0], cfg.zr[1]);
      var tgt = [center[0], center[1] + st.scrubY, center[2]], eye = [tgt[0] + dist * Math.cos(pit) * Math.sin(yaw), tgt[1] - dist * Math.sin(pit), tgt[2] + dist * Math.cos(pit) * Math.cos(yaw)];
      var view = M4.look(eye, tgt, [0, 1, 0]), proj = M4.persp(fov, W / H, Math.max(.05, dist - radius * 2), dist + radius * 3), vp = M4.mul(proj, view); st.vp_ = vp; st.eye = eye;
      var P = progs.main; gl.useProgram(P.p); var U = P.u;
      gl.uniform3fv(U.uCam, eye); gl.uniform3fv(U.uSky, lights.sky); gl.uniform3fv(U.uGround, lights.ground); gl.uniform3fv(U.uD0, lights.d0); gl.uniform3fv(U.uC0, lights.c0); gl.uniform3fv(U.uD1, lights.d1); gl.uniform3fv(U.uC1, lights.c1); gl.uniform3fv(U.uP0, lights.pointPos); gl.uniform3fv(U.uPC, lights.pointC); gl.uniform1f(U.uExp, cfg.exposure); gl.uniformMatrix4fv(U.uVP, false, vp); gl.uniform1i(U.uTex, 0);
      var passes = [false, true];
      gl.disable(gl.BLEND);
      // contact shadow first (under everything)
      if (cfg.shadow && objs.length) {
        if (!shadowGeo) { var sg = PRIM.plane(1, 1); shadowGeo = { geo: { pos: sg.pos, nor: sg.nor, uv: sg.uv, idx: sg.idx } }; upload(shadowGeo); }
        var S = progs.shadow; gl.useProgram(S.p); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        gl.uniformMatrix4fv(S.u.uVP, false, vp); gl.uniformMatrix4fv(S.u.uModel, false, M4.trs([center[0], floorY, center[2]], [-90, 0, 0], [shadowW, shadowW, 1])); gl.uniform1f(S.u.uOp, .42);
        bindGeo(S, shadowGeo); gl.drawElements(gl.TRIANGLES, shadowGeo.gpu.n, shadowGeo.gpu.type, 0); gl.depthMask(true); gl.disable(gl.BLEND); gl.useProgram(P.p);
      }
      passes.forEach(function (blendPass) {
        if (blendPass) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
        objs.forEach(function (o) {
          if (!o.loaded) return; var om = objMatrix(o, time);
          o.drawables.forEach(function (d) {
            var m = d.mat, isBlend = m.blend || m.alpha < 1; if (isBlend !== blendPass) return;
            if (!d.gpu) upload(d);
            var model = M4.mul(om, d.matrix); gl.uniformMatrix4fv(U.uModel, false, model); gl.uniformMatrix3fv(U.uNM, false, M4.normal(model));
            gl.uniform3fv(U.uColor, m.color); gl.uniform1f(U.uAlpha, m.alpha); gl.uniform1f(U.uMetal, m.metal); gl.uniform1f(U.uRough, m.rough); gl.uniform3fv(U.uEmis, m.emis || [0, 0, 0]); gl.uniform1f(U.uUnlit, m.unlit ? 1 : 0);
            var tx = m.tex && texture(m.tex); gl.uniform1f(U.uUseTex, tx ? 1 : 0); if (tx) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); }
            if (m.double) gl.disable(gl.CULL_FACE); else { gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); }
            bindGeo(P, d); gl.drawElements(gl.TRIANGLES, d.gpu.n, d.gpu.type, 0);
          });
        });
        if (blendPass) { gl.depthMask(true); gl.disable(gl.BLEND); }
      });
      placeHotspots(vp, eye);
    }
    function bindGeo(P, d) {
      var g = d.gpu; gl.bindBuffer(gl.ARRAY_BUFFER, g.vbo); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ibo);
      gl.enableVertexAttribArray(P.aPos); gl.vertexAttribPointer(P.aPos, 3, gl.FLOAT, false, 32, 0);
      if (P.aNor >= 0) { gl.enableVertexAttribArray(P.aNor); gl.vertexAttribPointer(P.aNor, 3, gl.FLOAT, false, 32, 12); }
      if (P.aUv >= 0) { gl.enableVertexAttribArray(P.aUv); gl.vertexAttribPointer(P.aUv, 2, gl.FLOAT, false, 32, 24); }
    }
    function placeHotspots(vp, eye) {
      if (!hotspots.length) return; var r = el.getBoundingClientRect();
      hotspots.forEach(function (n) {
        var p = vecAttr(n, 'data-hotspot', [0, 0, 0], 3), c = vp, w = c[3] * p[0] + c[7] * p[1] + c[11] * p[2] + c[15]; if (w <= 0) { n.style.visibility = 'hidden'; return; }
        var x = (c[0] * p[0] + c[4] * p[1] + c[8] * p[2] + c[12]) / w, y = (c[1] * p[0] + c[5] * p[1] + c[9] * p[2] + c[13]) / w;
        // facing test: hidden when the point is on the far side of the model centre
        var vx = eye[0] - center[0], vy = eye[1] - center[1], vz = eye[2] - center[2], dot = (p[0] - center[0]) * vx + (p[1] - center[1]) * vy + (p[2] - center[2]) * vz, back = dot < -.05 * Math.hypot(vx, vy, vz);
        n.style.position = 'absolute'; n.style.left = '0'; n.style.top = '0'; n.style.transform = 'translate(' + ((x * .5 + .5) * r.width).toFixed(1) + 'px,' + ((1 - (y * .5 + .5)) * r.height).toFixed(1) + 'px) translate(-50%,-50%)';
        n.style.visibility = back ? 'hidden' : 'visible'; n.classList.add('vx-3d-hotspot');
      });
    }
    // -------- loop
    function frame() { st.dirty = true; kick(); }
    function kick() { if (!running && ready && visible && !destroyed && !doc.hidden) { running = true; last = performance.now(); raf = requestAnimationFrame(tick); } }
    function needsContinuous() { return cfg.auto || st.drag || Math.abs(st.vy) > .02 || Math.abs(st.vp) > .02 || objs.some(function (o) { return o.spin || o.flo || !o.loaded; }); }
    function tick(now) {
      raf = 0; if (destroyed) return; var dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!st.drag && !Object.keys(st.pointers).length) {
        if (Math.abs(st.vy) > .02 || Math.abs(st.vp) > .02) { st.yaw += st.vy * dt; st.pitch = clamp(st.pitch + st.vp * dt, -85, 85); st.vy *= Math.pow(.04, dt); st.vp *= Math.pow(.04, dt); }
        else if (cfg.auto && now > st.idleAt) st.yaw += cfg.auto * dt;
      }
      draw((now - t0) / 1000); st.dirty = false;
      // adaptive resolution
      st.frames++; st.ft += dt; if (st.frames === 40) { var avg = st.ft / 40 * 1000; if (avg > 26 && (st.dpr || 9) > 1) { st.dpr = Math.max(1, Math.min(root.devicePixelRatio || 1, cfg.maxDpr) * .7); resize(); } st.frames = 0; st.ft = 0; }
      if (needsContinuous() || st.dirty) raf = requestAnimationFrame(tick); else running = false;
    }
    // -------- controls
    function bindControls() {
      if (!cfg.controls) return; el.classList.add('vx-3d-controls'); if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
      el.setAttribute('aria-roledescription', '3D viewer'); if (!el.getAttribute('aria-describedby')) el.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight ArrowUp ArrowDown + - Home');
      var lx = 0, ly = 0, lt = 0;
      el.addEventListener('pointerdown', function (e) {
        if (e.target.closest('[data-hotspot],button,a')) return; st.pointers[e.pointerId] = { x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
        var n = Object.keys(st.pointers).length; if (n === 1) { st.drag = true; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; st.vy = st.vp = 0; el.classList.add('is-dragging'); } else if (n === 2) { var ps = Object.keys(st.pointers).map(function (k) { return st.pointers[k]; }); st.pinch = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y); }
        frame();
      });
      el.addEventListener('pointermove', function (e) {
        var p = st.pointers[e.pointerId]; if (!p) return; p.x = e.clientX; p.y = e.clientY; var ks = Object.keys(st.pointers);
        if (ks.length === 2) { var a = st.pointers[ks[0]], b = st.pointers[ks[1]], d = Math.hypot(a.x - b.x, a.y - b.y); if (st.pinch) st.zoom = clamp(st.zoom * d / st.pinch, cfg.zr[0], cfg.zr[1]); st.pinch = d; e.preventDefault(); frame(); return; }
        var dx = e.clientX - lx, dy = e.clientY - ly, dt = Math.max(1, e.timeStamp - lt); st.yaw -= dx * .45; st.pitch = clamp(st.pitch - dy * .3, -85, 85); st.vy = -dx * .45 / dt * 1000; st.vp = -dy * .3 / dt * 1000; lx = e.clientX; ly = e.clientY; lt = e.timeStamp;
        if (Math.abs(dx) > Math.abs(dy)) e.preventDefault(); frame();
      });
      function up(e) { delete st.pointers[e.pointerId]; if (!Object.keys(st.pointers).length) { st.drag = false; st.pinch = 0; el.classList.remove('is-dragging'); st.idleAt = performance.now() + 2500; if (e.timeStamp - lt > 90) { st.vy = st.vp = 0; } kick(); } }
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.addEventListener('wheel', function (e) { if (!(e.ctrlKey || e.metaKey) && el.getAttribute('data-zoom') !== 'wheel') return; e.preventDefault(); st.zoom = clamp(st.zoom * Math.exp(-e.deltaY * .0015), cfg.zr[0], cfg.zr[1]); frame(); }, { passive: false });
      el.addEventListener('keydown', function (e) {
        var k = e.key, ch = true;
        if (k === 'ArrowLeft') st.yaw += 12; else if (k === 'ArrowRight') st.yaw -= 12; else if (k === 'ArrowUp') st.pitch = clamp(st.pitch + 8, -85, 85); else if (k === 'ArrowDown') st.pitch = clamp(st.pitch - 8, -85, 85);
        else if (k === '+' || k === '=') st.zoom = clamp(st.zoom * 1.15, cfg.zr[0], cfg.zr[1]); else if (k === '-') st.zoom = clamp(st.zoom / 1.15, cfg.zr[0], cfg.zr[1]); else if (k === 'Home') reset(); else ch = false;
        if (ch) { e.preventDefault(); st.idleAt = performance.now() + 3000; frame(); }
      });
      el.addEventListener('dblclick', reset);
    }
    function reset() { st.yaw = cfg.camDefault[0]; st.pitch = cfg.camDefault[1]; st.zoom = 1; st.vy = st.vp = 0; frame(); }
    // -------- lifecycle
    function showFailure(err) {
      el.classList.remove('vx-3d-loading'); el.classList.add('vx-3d-failed'); if (skeleton) skeleton.remove(); emit(el, 'vx:3derror', { error: err && err.message || String(err) }); announce('3D view unavailable');
      if (poster) poster.hidden = false;
    }
    function start() {
      if (started || destroyed) return; started = true; el.classList.add('vx-3d-loading');
      var ldBtn = el.querySelector('.vx-3d-loadbtn'); if (ldBtn) ldBtn.remove();
      if (!skeleton) { skeleton = h('div', { class: 'vx-3d-skeleton vx-ui', 'aria-hidden': 'true' }); el.appendChild(skeleton); }
      try { gpuInit(); } catch (e) { showFailure(e); return; }
      canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); ready = false; running = false; });
      canvas.addEventListener('webglcontextrestored', function () { try { gpuInit(); frame(); } catch (er) { showFailure(er); } });
      sync().then(function () {
        if (destroyed) return; computeBounds(); resize(); el.classList.remove('vx-3d-loading'); el.classList.add('vx-3d-ready'); if (skeleton) { skeleton.remove(); skeleton = null; }
        if (poster) poster.hidden = true; emit(el, 'vx:3dready', { el: el }); st.dirty = true; kick();
      }).catch(function (e) { showFailure(e); });
    }
    function init() {
      read(); var label = el.getAttribute('data-alt') || el.getAttribute('aria-label') || el.getAttribute('title') || '3D model';
      if (!el.hasAttribute('role')) el.setAttribute('role', 'img'); if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', label);
      el.classList.add('vx-3d-viewer'); if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      if (!el.style.minHeight && el.getBoundingClientRect().height < 40) el.style.minHeight = '16rem';
      canvas = h('canvas', { class: 'vx-3d-canvas vx-ui', 'aria-hidden': 'true' }); el.insertBefore(canvas, el.firstChild);
      var pu = el.getAttribute('data-poster'); if (pu && !el.querySelector('[data-fallback]')) { poster = h('img', { class: 'vx-3d-poster vx-ui', src: pu, alt: '', 'data-fallback': '' }); el.insertBefore(poster, canvas); }
      if (!glSupported()) { showFailure(new Error('WebGL is not available')); return; }
      Array.prototype.forEach.call(el.querySelectorAll('[data-3d],[data-light]'), function (n) { n.hidden = true; });
      bindControls(); canvas.style.touchAction = cfg.controls ? 'pan-y' : 'auto';
      if (!root.IntersectionObserver) { visible = true; start(); }
      else {
        var saver = navigator.connection && (navigator.connection.saveData || /(^|-)2g$/.test(navigator.connection.effectiveType || '')), manual = saver && !el.hasAttribute('data-eager');
        new IntersectionObserver(function (en) {
          visible = en[en.length - 1].isIntersecting;
          if (visible && !started) { if (manual) { if (!el.querySelector('.vx-3d-loadbtn')) { var b = h('button', { type: 'button', class: 'vx-btn vx-3d-loadbtn vx-ui', text: el.getAttribute('data-load-label') || 'Load 3D view' }); b.addEventListener('click', start); el.appendChild(b); } } else start(); }
          if (visible) kick(); else running = false;
        }, { rootMargin: '250px' }).observe(el);
      }
      if ('ResizeObserver' in root) new ResizeObserver(function () { if (canvas.width) { resize(); frame(); } }).observe(el);
      doc.addEventListener('visibilitychange', function () { if (!doc.hidden) kick(); });
      mo = new MutationObserver(function () { if (started && ready) { clearTimeout(mo.t); mo.t = setTimeout(function () { sync().then(function () { computeBounds(); frame(); }).catch(function () { }); }, 30); } });
      mo.observe(el, { attributes: true, subtree: true, attributeFilter: ['data-pos', 'data-rot', 'data-scale', 'data-size', 'data-color', 'data-metal', 'data-rough', 'data-opacity', 'data-spin', 'data-float', 'data-env', 'data-intensity', 'data-exposure', 'data-3d', 'src', 'data-emissive'] });
    }
    el.__vx3d = {
      sync: function () { return sync().then(function () { computeBounds(); frame(); }); }, reset: reset,
      setColor: function (c, material) { if (material != null) el.setAttribute('data-color-material', material); el.setAttribute('data-color', c); var n = el.querySelector('[data-3d]'); if (n) n.setAttribute('data-color', c); },
      scrub: function (v) { if (v.rotY != null) st.scrubYaw = v.rotY; if (v.rotX != null) st.scrubPitch = v.rotX; if (v.zoom != null) st.scrubZoom = v.zoom; if (v.y != null) st.scrubY = v.y; frame(); },
      screenshot: function () { draw((performance.now() - t0) / 1000); return canvas.toDataURL('image/png'); },
      destroy: function () { destroyed = true; ready = false; if (raf) cancelAnimationFrame(raf); if (mo) mo.disconnect(); try { var lc = gl && gl.getExtension('WEBGL_lose_context'); if (lc) lc.loseContext(); } catch (er) { /* ok */ } if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas); el.classList.remove('vx-3d-ready', 'vx-3d-loading', 'vx-3d-failed', 'vx-3d-viewer'); el.__vx3d = null; }
    };
    init();
  }
  register('[data-vx-model],[data-vx-scene]', function (el) { if (!el.__vx3d) Viewer(el); return function () { if (el.__vx3d) { el.__vx3d.destroy(); } }; });
  // colour swatches / actions for a viewer:  <button data-model-color="#ec4899" data-for="#chair" [data-model-material="Body"]>
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-model-color],[data-model-action]'); if (!b) return; var t = $(b.getAttribute('data-for') || ''); if (!t || !t.__vx3d) return;
    if (b.hasAttribute('data-model-color')) { t.__vx3d.setColor(b.getAttribute('data-model-color'), b.getAttribute('data-model-material')); $$('[data-model-color][data-for="' + b.getAttribute('data-for') + '"]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); }
    else { var a = b.getAttribute('data-model-action'); if (a === 'reset') t.__vx3d.reset(); }
  });
  // mount viewers from editor-saved markup:  <figure class="vx-model" data-model-src=... data-model-shape=... data-model-color=... data-model-height=...>
  function mountModels(rootEl) {
    $$('figure.vx-model', rootEl || doc).forEach(function (f) {
      if (f.__mounted) return; f.__mounted = true; var d = h('div', { 'data-vx-model': '', 'data-controls': '', 'data-auto-rotate': f.getAttribute('data-model-spin') === 'off' ? null : '16', class: 'vx-3d-embed' });
      if (f.getAttribute('data-model-src')) d.setAttribute('src', f.getAttribute('data-model-src')); if (f.getAttribute('data-model-shape')) d.setAttribute('data-shape', f.getAttribute('data-model-shape'));
      if (f.getAttribute('data-model-color')) d.setAttribute('data-color', f.getAttribute('data-model-color')); if (f.getAttribute('data-model-poster')) d.setAttribute('data-poster', f.getAttribute('data-model-poster'));
      d.setAttribute('data-alt', (f.querySelector('figcaption') || {}).textContent || '3D model'); d.style.height = (num(f.getAttribute('data-model-height'), 320)) + 'px';
      var cap = f.querySelector('figcaption'); f.innerHTML = ''; f.appendChild(d); if (cap) f.appendChild(cap); if (root.VXPro && root.VXPro.init) root.VXPro.init(f);
    });
  }
  // =========================================================================
  // FORM KIT
  //   form[data-vx-validate]       inline validation from native attributes + data-rule, messages next to the field
  //   input[data-vx-mask]          input masks:  data-vx-mask="0000 0000 0000 0000"  (0 digit, A letter, * any)
  //   [data-vx-otp]                one-time code boxes:  <div data-vx-otp data-length="6" data-name="code">
  //   input[data-vx-tags]          tags input:  <input data-vx-tags value="a,b" data-max="5" data-unique>
  //   input[data-vx-strength]      password strength meter + show/hide
  //   [data-vx-rating]             star rating:  <div data-vx-rating data-name="stars" data-value="3">
  //   input[type=range][data-vx-slider]   slider with filled track and value bubble
  //   [data-vx-range]              two-handle range:  <div data-vx-range data-min="0" data-max="100" data-from="20" data-to="80" data-name="price">
  //   form[data-vx-autosave="key"] saves drafts in localStorage and restores them
  // =========================================================================

  // ---------------- validation ----------------
  var VALIDATORS = {
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); },
    url: function (v) { try { var u = new URL(v); return /^https?:$/.test(u.protocol); } catch (e) { return false; } },
    phone: function (v) { return /^\+?\(?[0-9][0-9\s().-]{6,18}$/.test(v); },
    int: function (v) { return /^-?\d+$/.test(v); },
    number: function (v) { return v !== '' && isFinite(Number(v)); },
    alpha: function (v) { return /^[A-Za-zÀ-ɏ\s'-]+$/.test(v); },
    alnum: function (v) { return /^[A-Za-z0-9]+$/.test(v); },
    slug: function (v) { return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v); },
    password: function (v) { return v.length >= 8 && /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v); },
    date: function (v) { return !isNaN(Date.parse(v)); }
  };
  var MESSAGES = {
    required: 'This field is required.', email: 'Enter a valid email address.', url: 'Enter a valid web address (https://…).', phone: 'Enter a valid phone number.',
    int: 'Enter a whole number.', number: 'Enter a number.', alpha: 'Use letters only.', alnum: 'Use letters and numbers only.', slug: 'Use lowercase letters, numbers and dashes.',
    password: 'Use 8+ characters with upper case, lower case and a number.', date: 'Enter a valid date.', minlength: 'Use at least {n} characters.', maxlength: 'Use at most {n} characters.',
    min: 'Must be at least {n}.', max: 'Must be at most {n}.', pattern: 'This does not match the expected format.', match: 'Values do not match.', type: 'This value is not valid.',
    checkbox: 'Please tick this box to continue.', group: 'Choose at least one option.'
  };
  function fieldOf(el) { return el.closest('.vx-field, .vx-form-group, [data-vx-field]') || el.parentNode; }
  function errNode(el) {
    var f = fieldOf(el), id = el.id ? el.id + '-error' : null, e = id ? doc.getElementById(id) : null;
    if (!e) { e = f.querySelector('.vx-field-error[data-for="' + (el.name || '') + '"]'); }
    if (!e) {
      e = h('div', { class: 'vx-field-error', role: 'alert', 'data-for': el.name || '', id: id || uid('err'), hidden: true });
      var anchor = el.closest('.vx-input-group, .vx-tags, .vx-otp, .vx-rating, .vx-range') || el; anchor.parentNode.insertBefore(e, anchor.nextSibling);
    }
    return e;
  }
  function message(el, key, n) {
    var m = el.getAttribute('data-msg-' + key) || el.getAttribute('data-msg') || (el.form && el.form.getAttribute('data-msg-' + key)) || MESSAGES[key] || MESSAGES.type;
    return m.replace('{n}', n);
  }
  function checkField(el) {
    if (el.disabled || el.type === 'hidden' || el.type === 'submit' || el.type === 'button' || el.type === 'reset' || el.type === 'file' && !el.hasAttribute('required') && !el.files.length) return null;
    var v = el.type === 'checkbox' || el.type === 'radio' ? '' : (el.value || '').trim(), key = null, n = '';
    if (el.type === 'checkbox') { if (el.required && !el.checked) return message(el, 'checkbox'); return null; }
    if (el.type === 'radio') {
      if (el.required && el.name && !el.form.querySelector('input[type=radio][name="' + el.name + '"]:checked')) return message(el, 'group');
      return null;
    }
    if (el.required && v === '') return message(el, 'required');
    if (v === '') return null;
    var type = el.getAttribute('type');
    if (type === 'email' && !VALIDATORS.email(v)) return message(el, 'email');
    if (type === 'url' && !VALIDATORS.url(v)) return message(el, 'url');
    if (el.minLength > 0 && v.length < el.minLength) return message(el, 'minlength', el.minLength);
    if (el.maxLength > 0 && v.length > el.maxLength) return message(el, 'maxlength', el.maxLength);
    if ((type === 'number' || type === 'range') && v !== '') {
      if (el.min !== '' && +v < +el.min) return message(el, 'min', el.min);
      if (el.max !== '' && +v > +el.max) return message(el, 'max', el.max);
    }
    var pat = el.getAttribute('pattern');
    if (pat) { try { if (!new RegExp('^(?:' + pat + ')$').test(v)) return message(el, 'pattern'); } catch (e) { /* bad pattern */ } }
    var rules = (el.getAttribute('data-rule') || '').split('|').filter(Boolean);
    for (var i = 0; i < rules.length; i++) {
      var parts = rules[i].split(':'), name = parts[0], arg = parts.slice(1).join(':');
      if (name === 'match') { var other = $(arg); if (other && other.value !== el.value) return message(el, 'match'); }
      else if (name === 'min' || name === 'max') { if (name === 'min' ? +v < +arg : +v > +arg) return message(el, name, arg); }
      else if (name === 'minlength' && v.length < +arg) return message(el, 'minlength', arg);
      else if (name === 'maxlength' && v.length > +arg) return message(el, 'maxlength', arg);
      else if (VALIDATORS[name] && !VALIDATORS[name](v, arg)) return message(el, name, arg);
    }
    return null;
  }
  function showError(el, msg) {
    var e = errNode(el);
    if (msg) {
      e.textContent = msg; e.hidden = false; el.setAttribute('aria-invalid', 'true');
      var d = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean); if (d.indexOf(e.id) < 0) { d.push(e.id); el.setAttribute('aria-describedby', d.join(' ')); }
      fieldOf(el).classList.add('has-error');
    } else {
      e.textContent = ''; e.hidden = true; el.removeAttribute('aria-invalid'); fieldOf(el).classList.remove('has-error');
      if (!el.getAttribute('aria-describedby')) return;
      var d2 = el.getAttribute('aria-describedby').split(/\s+/).filter(function (x) { return x !== e.id; }); if (d2.length) el.setAttribute('aria-describedby', d2.join(' ')); else el.removeAttribute('aria-describedby');
    }
  }
  function fields(form) { return Array.prototype.slice.call(form.elements).filter(function (el) { return el.name || el.id; }); }
  function validateForm(form, focusFirst) {
    var bad = []; var seen = {};
    fields(form).forEach(function (el) {
      if (el.type === 'radio') { if (seen[el.name]) return; seen[el.name] = 1; }
      var m = checkField(el); showError(el, m); if (m) bad.push({ el: el, message: m });
    });
    if (bad.length && focusFirst !== false) { bad[0].el.focus(); announce(bad.length + (bad.length === 1 ? ' field needs attention. ' : ' fields need attention. ') + bad[0].message); }
    return bad;
  }
  register('form[data-vx-validate]', function (form) {
    form.noValidate = true; var touched = new WeakSet();
    function one(el, force) {
      if (!el.name && !el.id) return;
      if (!force && !touched.has(el)) return;
      var m = checkField(el); showError(el, m);
      emit(el, m ? 'vx:invalid' : 'vx:valid', { field: el, message: m });
    }
    var pressing = false;
    form.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('button,[type=submit],[type=reset]')) pressing = true; }, true);
    doc.addEventListener('pointerup', function () { setTimeout(function () { pressing = false; }, 0); }, true); doc.addEventListener('pointercancel', function () { pressing = false; }, true);
    form.addEventListener('focusout', function (e) { var rt = e.relatedTarget; if (rt && rt.form === form && (rt.type === 'submit' || rt.type === 'reset' || rt.tagName === 'BUTTON')) return; /* the click will validate; moving the layout now would swallow it */ if (e.target.form === form) { touched.add(e.target); if (!pressing) one(e.target, true); } });
    form.addEventListener('input', function (e) { if (e.target.form === form && touched.has(e.target)) one(e.target, true); });
    form.addEventListener('change', function (e) { if (e.target.form === form) { touched.add(e.target); if (!pressing) one(e.target, true); } });
    form.addEventListener('submit', function (e) {
      var bad = validateForm(form);
      var ev = emit(form, 'vx:validate', { errors: bad });
      if (bad.length || ev.defaultPrevented) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    form.addEventListener('reset', function () { setTimeout(function () { fields(form).forEach(function (el) { showError(el, null); }); }, 0); });
    form.__vxValidate = { validate: function () { return validateForm(form); }, clear: function () { fields(form).forEach(function (el) { showError(el, null); }); } };
  });

  // ---------------- masks ----------------
  function applyMask(value, mask) {
    var out = '', vi = 0, raw = '';
    for (var mi = 0; mi < mask.length; mi++) {
      var mc = mask[mi];
      if (mc === '0' || mc === 'A' || mc === '*') {
        var found = false;
        while (vi < value.length) {
          var c = value[vi++];
          if ((mc === '0' && /\d/.test(c)) || (mc === 'A' && /[A-Za-z]/.test(c)) || (mc === '*' && /[A-Za-z0-9]/.test(c))) { out += mc === 'A' ? c.toUpperCase() : c; raw += c; found = true; break; }
        }
        if (!found) return { text: out, raw: raw };
      } else {
        if (vi >= value.length && out.length && mi >= 0 && value.length === 0) break;
        out += mc; if (value[vi] === mc) vi++;
      }
    }
    return { text: out, raw: raw };
  }
  register('input[data-vx-mask]', function (el) {
    var mask = el.getAttribute('data-vx-mask'), kind = el.getAttribute('data-mask-type');
    if (!el.getAttribute('placeholder') && mask && !kind) el.setAttribute('placeholder', mask.replace(/[0]/g, '0').replace(/A/g, 'A'));
    el.setAttribute('inputmode', kind === 'currency' || /^[0\s()+\-./:]+$/.test(mask || '') ? 'numeric' : 'text'); el.setAttribute('autocomplete', el.getAttribute('autocomplete') || 'off');
    function format() {
      var start = el.selectionStart, before = el.value.length, res;
      if (kind === 'currency') {
        var dec = parseInt(el.getAttribute('data-decimals') || '2', 10), s = el.value.replace(/[^\d.]/g, ''), p = s.split('.'), ip = p[0].replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        res = { text: (el.getAttribute('data-prefix') || '') + ip + (p.length > 1 && dec ? '.' + p.slice(1).join('').slice(0, dec) : ''), raw: p[0] + (p.length > 1 ? '.' + p.slice(1).join('').slice(0, dec) : '') };
        if (!ip) res.text = '';
      } else res = applyMask(el.value, mask);
      if (el.value !== res.text) { el.value = res.text; var d = res.text.length - before; try { if (document.activeElement === el && start !== null) el.setSelectionRange(Math.max(0, start + d), Math.max(0, start + d)); } catch (e) { /* ok */ } }
      el.setAttribute('data-raw', res.raw); emit(el, 'vx:mask', { value: res.text, raw: res.raw });
    }
    el.addEventListener('input', function (e) { if (e.inputType && /delete/.test(e.inputType) && kind !== 'currency') { var r = applyMask(el.value, mask); if (r.text.length < el.value.length) { el.value = r.text; } el.setAttribute('data-raw', r.raw); return; } format(); });
    el.addEventListener('paste', function () { setTimeout(format, 0); });
    if (el.value) format();
    if (el.form && el.hasAttribute('data-mask-raw')) el.form.addEventListener('submit', function () { el.value = el.getAttribute('data-raw') || ''; }, true);
  });

  // ---------------- OTP ----------------
  register('[data-vx-otp]', function (wrap) {
    var n = parseInt(wrap.getAttribute('data-length') || '6', 10), name = wrap.getAttribute('data-name') || 'code', numeric = wrap.getAttribute('data-type') !== 'text';
    wrap.classList.add('vx-otp'); wrap.setAttribute('role', 'group'); if (!wrap.getAttribute('aria-label')) wrap.setAttribute('aria-label', 'Verification code');
    var hidden = h('input', { type: 'hidden', name: name }), boxes = [];
    for (var i = 0; i < n; i++) {
      var b = h('input', { class: 'vx-otp-box', type: 'text', inputmode: numeric ? 'numeric' : 'text', maxlength: '1', autocomplete: i === 0 ? 'one-time-code' : 'off', 'aria-label': 'Digit ' + (i + 1) + ' of ' + n, 'data-i': i });
      boxes.push(b); wrap.appendChild(b);
    }
    wrap.appendChild(hidden);
    function value() { return boxes.map(function (b) { return b.value; }).join(''); }
    function sync() { var v = value(); hidden.value = v; emit(wrap, 'vx:otp', { value: v, complete: v.length === n }); if (v.length === n) emit(wrap, 'vx:otpcomplete', { value: v }); }
    function ok(c) { return numeric ? /\d/.test(c) : /[A-Za-z0-9]/.test(c); }
    function fill(from, text) {
      var chars = text.split('').filter(ok), k = from;
      chars.forEach(function (c) { if (k < n) boxes[k++].value = c; }); boxes[Math.min(k, n - 1)].focus(); sync();
    }
    boxes.forEach(function (b, i) {
      b.addEventListener('input', function () { var v = b.value; if (v.length > 1) { b.value = ''; fill(i, v); return; } if (v && !ok(v)) { b.value = ''; return; } if (v && i < n - 1) boxes[i + 1].focus(); sync(); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !b.value && i > 0) { boxes[i - 1].value = ''; boxes[i - 1].focus(); sync(); e.preventDefault(); }
        else if (e.key === 'ArrowLeft' && i > 0) { boxes[i - 1].focus(); e.preventDefault(); } else if (e.key === 'ArrowRight' && i < n - 1) { boxes[i + 1].focus(); e.preventDefault(); }
      });
      b.addEventListener('paste', function (e) { e.preventDefault(); fill(i, (e.clipboardData || root.clipboardData).getData('text') || ''); });
      b.addEventListener('focus', function () { b.select(); });
    });
    wrap.__vxOtp = { value: value, clear: function () { boxes.forEach(function (b) { b.value = ''; }); sync(); boxes[0].focus(); }, set: function (v) { fill(0, String(v)); } };
  });

  // ---------------- tags ----------------
  register('input[data-vx-tags]', function (input) {
    var max = parseInt(input.getAttribute('data-max') || '0', 10), unique = input.hasAttribute('data-unique') || !input.hasAttribute('data-duplicates'), tags = [];
    var wrap = h('div', { class: 'vx-tags', role: 'group', 'aria-label': input.getAttribute('aria-label') || input.getAttribute('placeholder') || 'Tags' });
    var list = h('ul', { class: 'vx-tags-list', 'aria-live': 'polite' }), field = h('input', { type: 'text', class: 'vx-tags-input', placeholder: input.getAttribute('placeholder') || 'Add…', 'aria-label': 'Add a tag' });
    input.type = 'hidden'; input.parentNode.insertBefore(wrap, input); wrap.appendChild(list); wrap.appendChild(field); wrap.appendChild(input);
    function render() {
      list.innerHTML = '';
      tags.forEach(function (t, i) {
        var li = h('li', { class: 'vx-tag' }, [h('span', { text: t }), h('button', { type: 'button', class: 'vx-tag-x', 'aria-label': 'Remove ' + t, text: '×' })]);
        li.querySelector('button').addEventListener('click', function () { remove(i); field.focus(); }); list.appendChild(li);
      });
      input.value = tags.join(','); field.disabled = max > 0 && tags.length >= max; emit(input, 'vx:tags', { tags: tags.slice() }); emit(input, 'input'); input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function add(t) { t = t.trim().replace(/,+$/, ''); if (!t) return false; if (unique && tags.indexOf(t) > -1) return false; if (max > 0 && tags.length >= max) return false; tags.push(t); render(); return true; }
    function remove(i) { var t = tags.splice(i, 1)[0]; announce('Removed ' + t); render(); }
    field.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); if (add(field.value)) field.value = ''; }
      else if (e.key === 'Backspace' && !field.value && tags.length) remove(tags.length - 1);
    });
    field.addEventListener('blur', function () { if (field.value.trim() && add(field.value)) field.value = ''; });
    field.addEventListener('paste', function (e) { var t = (e.clipboardData || root.clipboardData).getData('text'); if (/[,\n]/.test(t)) { e.preventDefault(); t.split(/[,\n]/).forEach(add); } });
    wrap.addEventListener('click', function (e) { if (e.target === wrap) field.focus(); });
    (input.getAttribute('value') || '').split(',').forEach(function (t) { t = t.trim(); if (t && (!unique || tags.indexOf(t) < 0)) tags.push(t); }); render();
    input.__vxTags = { get: function () { return tags.slice(); }, set: function (a) { tags = a.slice(); render(); }, add: add };
  });

  // ---------------- password strength ----------------
  function strength(pw) {
    var s = 0; if (pw.length >= 8) s++; if (pw.length >= 12) s++; if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++; if (/\d/.test(pw)) s++; if (/[^A-Za-z0-9]/.test(pw)) s++;
    if (/^(.)\1+$/.test(pw) || /^(password|12345678|qwertyui|letmein)/i.test(pw)) s = Math.min(s, 1);
    return Math.min(4, Math.max(0, s - (pw.length ? 0 : 0))) * (pw ? 1 : 0);
  }
  register('input[data-vx-strength]', function (input) {
    var labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'], meter = h('div', { class: 'vx-strength', 'aria-hidden': 'true' }, [h('span'), h('span'), h('span'), h('span')]), txt = h('div', { class: 'vx-strength-text', 'aria-live': 'polite' });
    var toggle = h('button', { type: 'button', class: 'vx-pw-toggle', 'aria-label': 'Show password', 'aria-pressed': 'false', text: 'Show' });
    var wrap = h('div', { class: 'vx-pw' }); input.parentNode.insertBefore(wrap, input); wrap.appendChild(input); wrap.appendChild(toggle);
    var after = wrap.nextSibling; wrap.parentNode.insertBefore(meter, after); wrap.parentNode.insertBefore(txt, meter.nextSibling);
    function upd() { var s = strength(input.value); meter.setAttribute('data-level', s); txt.textContent = input.value ? labels[s] : ''; emit(input, 'vx:strength', { score: s, label: labels[s] }); }
    input.addEventListener('input', upd);
    toggle.addEventListener('click', function () { var show = input.type === 'password'; input.type = show ? 'text' : 'password'; toggle.textContent = show ? 'Hide' : 'Show'; toggle.setAttribute('aria-pressed', String(show)); toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); });
    upd();
  });

  // ---------------- rating ----------------
  register('[data-vx-rating]', function (el) {
    var max = parseInt(el.getAttribute('data-max') || '5', 10), val = parseFloat(el.getAttribute('data-value') || '0'), ro = el.hasAttribute('data-readonly'), name = el.getAttribute('data-name');
    el.classList.add('vx-rating'); el.setAttribute('role', ro ? 'img' : 'radiogroup'); if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', ro ? 'Rated ' + val + ' out of ' + max : 'Rating');
    var hidden = name ? h('input', { type: 'hidden', name: name, value: val || '' }) : null, stars = [];
    for (var i = 1; i <= max; i++) {
      var s = h('span', { class: 'vx-star', 'data-v': i, text: '★' }); if (!ro) { s.setAttribute('role', 'radio'); s.setAttribute('tabindex', '-1'); s.setAttribute('aria-label', i + (i === 1 ? ' star' : ' stars')); }
      stars.push(s); el.appendChild(s);
    }
    if (hidden) el.appendChild(hidden);
    function paint(v) { stars.forEach(function (s, k) { var f = Math.max(0, Math.min(1, v - k)); s.style.setProperty('--fill', (f * 100) + '%'); s.classList.toggle('is-on', f > 0); if (!ro) s.setAttribute('aria-checked', String(Math.round(val) === k + 1)); }); }
    function set(v) { val = v; if (hidden) hidden.value = v || ''; paint(v); stars.forEach(function (s, k) { s.setAttribute('tabindex', (Math.round(val) === k + 1 || (!val && k === 0)) ? '0' : '-1'); }); emit(el, 'vx:rating', { value: v }); if (hidden) { emit(hidden, 'input'); } }
    paint(val);
    if (ro) return;
    stars.forEach(function (s) {
      s.addEventListener('mouseenter', function () { paint(+s.getAttribute('data-v')); }); s.addEventListener('click', function () { var v = +s.getAttribute('data-v'); set(v === val && el.hasAttribute('data-clearable') ? 0 : v); });
    });
    el.addEventListener('mouseleave', function () { paint(val); });
    el.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
      if (e.key === 'Home') { set(1); } else if (e.key === 'End') { set(max); } else if (d) { set(Math.max(1, Math.min(max, (val || 0) + d))); } else return;
      e.preventDefault(); var f = stars[Math.round(val) - 1]; if (f) f.focus();
    });
    set(val);
    el.__vxRating = { get: function () { return val; }, set: set };
  });

  // ---------------- sliders ----------------
  register('input[type=range][data-vx-slider]', function (input) {
    var wrap = h('div', { class: 'vx-slider' }), bubble = h('output', { class: 'vx-slider-val', 'aria-hidden': 'true' });
    input.parentNode.insertBefore(wrap, input); wrap.appendChild(input); wrap.appendChild(bubble);
    function upd() { var min = +input.min || 0, max = +input.max || 100, p = (input.value - min) / (max - min) * 100; wrap.style.setProperty('--p', p + '%'); bubble.textContent = (input.getAttribute('data-prefix') || '') + input.value + (input.getAttribute('data-suffix') || ''); bubble.style.left = 'calc(' + p + '% + ' + (8 - p * 0.16) + 'px)'; }
    input.addEventListener('input', upd); upd();
  });
  register('[data-vx-range]', function (el) {
    var min = +el.getAttribute('data-min') || 0, max = el.hasAttribute('data-max') ? +el.getAttribute('data-max') : 100, step = +el.getAttribute('data-step') || 1, name = el.getAttribute('data-name') || 'range';
    var from = el.hasAttribute('data-from') ? +el.getAttribute('data-from') : min, to = el.hasAttribute('data-to') ? +el.getAttribute('data-to') : max, pre = el.getAttribute('data-prefix') || '', suf = el.getAttribute('data-suffix') || '';
    el.classList.add('vx-range'); var a = h('input', { type: 'range', min: min, max: max, step: step, value: from, name: name + '_min', 'aria-label': 'Minimum' }), b = h('input', { type: 'range', min: min, max: max, step: step, value: to, name: name + '_max', 'aria-label': 'Maximum' });
    var track = h('div', { class: 'vx-range-track' }), label = h('div', { class: 'vx-range-label', 'aria-live': 'polite' });
    el.appendChild(track); el.appendChild(a); el.appendChild(b); el.appendChild(label);
    function upd(src) {
      var x = +a.value, y = +b.value; if (x > y) { if (src === a) { a.value = y; x = y; } else { b.value = x; y = x; } }
      el.style.setProperty('--a', ((x - min) / (max - min) * 100) + '%'); el.style.setProperty('--b', ((y - min) / (max - min) * 100) + '%');
      label.textContent = pre + x + suf + ' – ' + pre + y + suf; a.style.zIndex = x > min + (max - min) / 2 ? 3 : 2; emit(el, 'vx:range', { from: x, to: y });
    }
    a.addEventListener('input', function () { upd(a); }); b.addEventListener('input', function () { upd(b); }); upd();
    el.__vxRange = { get: function () { return { from: +a.value, to: +b.value }; }, set: function (f, t) { a.value = f; b.value = t; upd(); } };
  });

  // ---------------- autosave ----------------
  register('form[data-vx-autosave]', function (form) {
    var key = 'vx-draft:' + form.getAttribute('data-vx-autosave'), badge = h('span', { class: 'vx-autosave', 'aria-live': 'polite' }), timer = 0;
    var skip = /password|file|hidden|submit|button|reset/; var anchor = $('[type=submit]', form); if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(badge, anchor.nextSibling); else form.appendChild(badge);
    function read() { var d = {}; fields(form).forEach(function (el) { if (!el.name || skip.test(el.type)) return; if (el.type === 'checkbox') { (d[el.name] = d[el.name] || []); if (el.checked) d[el.name].push(el.value); } else if (el.type === 'radio') { if (el.checked) d[el.name] = el.value; } else d[el.name] = el.value; }); return d; }
    function write(d) {
      fields(form).forEach(function (el) {
        if (!el.name || skip.test(el.type) || !(el.name in d)) return;
        if (el.type === 'checkbox') el.checked = (d[el.name] || []).indexOf(el.value) > -1; else if (el.type === 'radio') el.checked = d[el.name] === el.value; else { el.value = d[el.name]; el.dispatchEvent(new Event('input', { bubbles: true })); }
      });
    }
    try { var saved = localStorage.getItem(key); if (saved) { write(JSON.parse(saved).data || {}); badge.textContent = 'Draft restored'; } } catch (e) { /* storage blocked */ }
    function save() { clearTimeout(timer); timer = setTimeout(function () { try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data: read() })); badge.textContent = 'Draft saved'; emit(form, 'vx:autosave', { key: key }); } catch (e) { badge.textContent = ''; } }, 600); }
    form.addEventListener('input', save); form.addEventListener('change', save);
    form.addEventListener('submit', function () { setTimeout(function () { if (!form.querySelector('[aria-invalid=true]')) try { localStorage.removeItem(key); } catch (e) { /* ok */ } }, 0); });
    form.addEventListener('reset', function () { try { localStorage.removeItem(key); } catch (e) { /* ok */ } badge.textContent = ''; });
    form.__vxAutosave = { clear: function () { try { localStorage.removeItem(key); } catch (e) { /* ok */ } badge.textContent = ''; } };
  });
  var FORMKIT = {showError: showError,  validators: VALIDATORS, messages: MESSAGES, validate: function (form) { return validateForm(form); } };
  // =========================================================================
  // LAYOUT + NAVIGATION COMPONENTS
  //   dialog.vx-drawer[data-side]   side drawer:  <button data-vx-drawer-open="#d">  <dialog id="d" class="vx-drawer" data-side="right|left|top|bottom">
  //   [data-vx-stepper]             wizard steps with per-step validation
  //   [data-vx-split]               resizable panes (drag or arrow keys)
  //   [data-vx-tree]                tree view from nested lists or JSON, keyboard, selection, tri-state checkboxes
  //   [data-vx-virtual]             virtual list for very large data
  // =========================================================================

  // ---------------- drawer (native <dialog>, so focus trap + Esc come free) ----------------
  function openDrawer(d) {
    if (!d || d.open) return; if (!d.getAttribute('data-side')) d.setAttribute('data-side', 'right');
    d.__opener = doc.activeElement; d.showModal(); d.classList.add('is-open'); emit(d, 'vx:drawer', { open: true });
  }
  function closeDrawer(d) {
    if (!d || !d.open) return; d.classList.remove('is-open'); var done = function () { if (d.open) d.close(); };
    if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) done(); else setTimeout(done, 220);
  }
  doc.addEventListener('click', function (e) {
    var o = e.target.closest('[data-vx-drawer-open]');
    if (o) { e.preventDefault(); openDrawer($(o.getAttribute('data-vx-drawer-open'))); return; }
    var c = e.target.closest('[data-vx-drawer-close]'); if (c) { closeDrawer(c.closest('dialog')); return; }
    if (e.target.matches && e.target.matches('dialog.vx-drawer') && e.target.open) {
      var r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDrawer(e.target);
    }
  });
  register('dialog.vx-drawer', function (d) {
    d.addEventListener('cancel', function (e) { e.preventDefault(); closeDrawer(d); });
    d.addEventListener('close', function () { d.classList.remove('is-open'); emit(d, 'vx:drawer', { open: false }); var o = d.__opener; if (o && o.focus) { try { o.focus(); } catch (er) { /* gone */ } } });
    if (!d.hasAttribute('aria-labelledby') && !d.getAttribute('aria-label')) { var hd = $('h1,h2,h3', d); if (hd) { hd.id = hd.id || uid('dh'); d.setAttribute('aria-labelledby', hd.id); } }
  });

  // ---------------- stepper ----------------
  register('[data-vx-stepper]', function (el) {
    var panels = $$('[data-step]', el).filter(function (p) { return p.closest('[data-vx-stepper]') === el; }), linear = !el.hasAttribute('data-free'), cur = 0, done = {};
    el.classList.add('vx-stepper');
    var nav = h('ol', { class: 'vx-stepper-nav', 'aria-label': 'Progress' }), btns = [];
    panels.forEach(function (p, i) {
      p.classList.add('vx-step-panel'); p.id = p.id || uid('step'); p.setAttribute('role', 'group');
      var title = p.getAttribute('data-step') || 'Step ' + (i + 1);
      var b = h('button', { type: 'button', class: 'vx-step-btn' }, [h('span', { class: 'vx-step-dot', text: String(i + 1) }), h('span', { class: 'vx-step-title', text: title })]);
      b.addEventListener('click', function () { go(i); }); btns.push(b); nav.appendChild(h('li', { class: 'vx-step-item' }, b));
    });
    el.insertBefore(nav, el.firstChild);
    function stepBad(i) {
      var bad = []; $$('input,select,textarea', panels[i]).forEach(function (f) {
        if (!f.name && !f.id) return; var m = checkField(f); showError(f, m); if (m) bad.push(f);
      });
      if (bad.length) { bad[0].focus(); announce('Please fix ' + bad.length + (bad.length === 1 ? ' field' : ' fields') + ' to continue.'); } return bad;
    }
    function paint() {
      panels.forEach(function (p, i) { p.hidden = i !== cur; });
      btns.forEach(function (b, i) { var li = b.parentNode; li.classList.toggle('is-current', i === cur); li.classList.toggle('is-done', !!done[i] && i !== cur); if (i === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.disabled = linear && i > cur && !done[i - 1] && i !== cur + 1 && !done[cur]; });
      $$('[data-step-prev]', el).forEach(function (b) { b.disabled = cur === 0; });
      $$('[data-step-next]', el).forEach(function (b) { b.hidden = cur === panels.length - 1; });
      $$('[data-step-finish]', el).forEach(function (b) { b.hidden = cur !== panels.length - 1; });
      el.style.setProperty('--progress', ((cur + 1) / panels.length * 100) + '%');
    }
    function go(i) {
      if (i < 0 || i >= panels.length || i === cur) return;
      if (linear && i > cur) { for (var k = cur; k < i; k++) { if (stepBad(k).length) { if (k !== cur) cur = k; paint(); return; } done[k] = true; } }
      var ev = emit(el, 'vx:stepchange', { from: cur, to: i }); if (ev.defaultPrevented) return;
      cur = i; paint(); announce('Step ' + (cur + 1) + ' of ' + panels.length + ': ' + (panels[cur].getAttribute('data-step') || '')); var f = $('input,select,textarea,button', panels[cur]); if (f && el.hasAttribute('data-autofocus')) f.focus(); else panels[cur].setAttribute('tabindex', '-1'), panels[cur].focus({ preventScroll: false });
      emit(el, 'vx:step', { index: cur, last: cur === panels.length - 1 });
    }
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-step-next]')) { e.preventDefault(); go(cur + 1); } else if (e.target.closest('[data-step-prev]')) { e.preventDefault(); go(cur - 1); }
    });
    var form = el.closest('form') || (el.tagName === 'FORM' ? el : null);
    if (form) form.addEventListener('submit', function (e) { for (var k = 0; k < panels.length; k++) { if (stepBad(k).length) { e.preventDefault(); e.stopImmediatePropagation(); cur = k; paint(); return; } } }, true);
    paint(); el.__vxStepper = { go: go, index: function () { return cur; } };
  });

  // ---------------- splitter ----------------
  register('[data-vx-split]', function (el) {
    var vertical = el.getAttribute('data-vx-split') === 'vertical', panes = Array.prototype.slice.call(el.children).filter(function (c) { return !c.classList.contains('vx-split-handle'); });
    if (panes.length < 2) return; el.classList.add('vx-split'); el.classList.toggle('is-vertical', vertical);
    var key = el.getAttribute('data-persist') ? 'vx-split:' + el.getAttribute('data-persist') : null, min = parseFloat(el.getAttribute('data-min') || '10');
    var sizes = panes.map(function (p) { var s = parseFloat(p.getAttribute('data-size')); return isNaN(s) ? 100 / panes.length : s; });
    if (key) { try { var sv = JSON.parse(localStorage.getItem(key) || 'null'); if (sv && sv.length === sizes.length) sizes = sv; } catch (e) { /* ignore */ } }
    var handles = [];
    function apply() { panes.forEach(function (p, i) { p.style.flex = '0 0 calc(' + sizes[i] + '% - ' + ((panes.length - 1) * 6 / panes.length) + 'px)'; }); handles.forEach(function (hd, i) { hd.setAttribute('aria-valuenow', Math.round(sizes[i])); }); if (key) try { localStorage.setItem(key, JSON.stringify(sizes)); } catch (e) { /* ignore */ } emit(el, 'vx:split', { sizes: sizes.slice() }); }
    for (var i = 0; i < panes.length - 1; i++) (function (i) {
      var hd = h('div', { class: 'vx-split-handle', role: 'separator', tabindex: '0', 'aria-orientation': vertical ? 'horizontal' : 'vertical', 'aria-valuemin': Math.round(min), 'aria-valuemax': Math.round(100 - min), 'aria-label': 'Resize panels' });
      el.insertBefore(hd, panes[i + 1]); handles.push(hd);
      function move(delta) { var a = sizes[i] + delta, b = sizes[i + 1] - delta; if (a < min || b < min) { delta = a < min ? min - sizes[i] : sizes[i + 1] - min; a = sizes[i] + delta; b = sizes[i + 1] - delta; } sizes[i] = a; sizes[i + 1] = b; apply(); }
      hd.addEventListener('pointerdown', function (e) {
        e.preventDefault(); hd.setPointerCapture(e.pointerId); el.classList.add('is-dragging'); var rect = el.getBoundingClientRect(), total = vertical ? rect.height : rect.width, last = vertical ? e.clientY : e.clientX;
        function mv(ev) { var pos = vertical ? ev.clientY : ev.clientX; move((pos - last) / total * 100); last = pos; }
        function up() { hd.removeEventListener('pointermove', mv); hd.removeEventListener('pointerup', up); hd.removeEventListener('pointercancel', up); el.classList.remove('is-dragging'); }
        hd.addEventListener('pointermove', mv); hd.addEventListener('pointerup', up); hd.addEventListener('pointercancel', up);
      });
      hd.addEventListener('keydown', function (e) {
        var d = vertical ? (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0) : (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0), step = e.shiftKey ? 10 : 2;
        if (d) { e.preventDefault(); move(d * step); } else if (e.key === 'Home') { e.preventDefault(); move(min - sizes[i]); } else if (e.key === 'End') { e.preventDefault(); move(sizes[i + 1] - min); } else if (e.key === 'Enter') { e.preventDefault(); var t = sizes[i] + sizes[i + 1]; move(t / 2 - sizes[i]); }
      });
      hd.addEventListener('dblclick', function () { var t = sizes[i] + sizes[i + 1]; move(t / 2 - sizes[i]); });
    })(i);
    apply();
  });

  // ---------------- tree ----------------
  register('[data-vx-tree]', function (el) {
    var selectable = el.getAttribute('data-select') || 'single', checkboxes = el.hasAttribute('data-checkbox'), data = el.getAttribute('data-nodes');
    function build(nodes) { return '<ul>' + nodes.map(function (n) { return '<li' + (n.open ? ' data-open' : '') + (n.id !== undefined ? ' data-id="' + escapeAttr(n.id) + '"' : '') + (n.checked ? ' data-checked' : '') + '><span>' + escapeText(n.label) + '</span>' + (n.children && n.children.length ? build(n.children) : '') + '</li>'; }).join('') + '</ul>'; }
    function escapeAttr(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
    function escapeText(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
    if (data) { try { el.innerHTML = build(JSON.parse(data)); } catch (e) { /* bad json */ } }
    el.classList.add('vx-tree'); var top = el.tagName === 'UL' ? el : el.querySelector('ul'); if (!top) return; top.setAttribute('role', 'tree'); if (selectable === 'multi' && !checkboxes) top.setAttribute('aria-multiselectable', 'true');
    var items = [];
    function prep(ul, level) {
      Array.prototype.forEach.call(ul.children, function (li) {
        if (li.tagName !== 'LI') return; li.setAttribute('role', 'treeitem'); li.setAttribute('aria-level', level); items.push(li);
        var label = Array.prototype.find.call(li.childNodes, function (n) { return n.nodeType === 1 && n.tagName !== 'UL'; }), sub = li.querySelector(':scope > ul');
        if (!label) { var txt = Array.prototype.filter.call(li.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); }); label = h('span', { text: txt.map(function (t) { return t.textContent.trim(); }).join(' ') }); txt.forEach(function (t) { li.removeChild(t); }); li.insertBefore(label, sub); }
        label.classList.add('vx-tree-label');
        if (sub) {
          sub.setAttribute('role', 'group'); li.classList.add('has-children'); var open = li.hasAttribute('data-open'); li.setAttribute('aria-expanded', String(open)); sub.hidden = !open;
          var tg = h('button', { type: 'button', class: 'vx-tree-toggle', tabindex: '-1', 'aria-hidden': 'true' }); li.insertBefore(tg, li.firstChild);
          tg.addEventListener('click', function (e) { e.stopPropagation(); toggle(li); }); prep(sub, level + 1);
        }
        if (checkboxes) { var cb = h('input', { type: 'checkbox', class: 'vx-tree-check', tabindex: '-1', 'aria-label': label.textContent }); cb.checked = li.hasAttribute('data-checked'); label.parentNode.insertBefore(cb, label); cb.addEventListener('click', function (e) { e.stopPropagation(); cascade(li, cb.checked); }); }
        li.setAttribute('tabindex', '-1');
      });
    }
    prep(top, 1); items[0] && items[0].setAttribute('tabindex', '0');
    function visible() { return items.filter(function (li) { var p = li.parentNode.closest('li'); while (p) { if (p.getAttribute('aria-expanded') === 'false') return false; p = p.parentNode.closest('li'); } return true; }); }
    function toggle(li, force) { if (!li.classList.contains('has-children')) return; var open = force === undefined ? li.getAttribute('aria-expanded') !== 'true' : force; li.setAttribute('aria-expanded', String(open)); li.querySelector(':scope > ul').hidden = !open; emit(el, 'vx:treetoggle', { id: li.getAttribute('data-id'), open: open, item: li }); }
    function focusItem(li) { items.forEach(function (x) { x.setAttribute('tabindex', '-1'); }); li.setAttribute('tabindex', '0'); li.focus(); }
    function select(li, add) {
      if (selectable === 'none' || checkboxes) return;
      if (selectable === 'multi' && add) li.setAttribute('aria-selected', li.getAttribute('aria-selected') === 'true' ? 'false' : 'true'); else { items.forEach(function (x) { x.removeAttribute('aria-selected'); }); li.setAttribute('aria-selected', 'true'); }
      emit(el, 'vx:treeselect', { ids: selected(), items: items.filter(function (x) { return x.getAttribute('aria-selected') === 'true'; }) });
    }
    function selected() { return items.filter(function (x) { return x.getAttribute('aria-selected') === 'true'; }).map(function (x) { return x.getAttribute('data-id') || x.querySelector('.vx-tree-label').textContent; }); }
    function checkedIds() { return items.filter(function (x) { var c = x.querySelector(':scope > .vx-tree-check, :scope > label > .vx-tree-check'); return c && c.checked && !x.classList.contains('has-children'); }).map(function (x) { return x.getAttribute('data-id') || x.querySelector('.vx-tree-label').textContent; }); }
    function cascade(li, on) {
      $$('.vx-tree-check', li).forEach(function (c) { c.checked = on; c.indeterminate = false; });
      var p = li.parentNode.closest('li');
      while (p) { var kids = $$('li:not(.has-children) > .vx-tree-check', p), n = kids.filter(function (c) { return c.checked; }).length, pc = p.querySelector(':scope > .vx-tree-check'); if (pc) { pc.checked = n === kids.length && kids.length > 0; pc.indeterminate = n > 0 && n < kids.length; } p = p.parentNode.closest('li'); }
      emit(el, 'vx:treecheck', { ids: checkedIds() });
    }
    el.addEventListener('click', function (e) { var li = e.target.closest('li[role=treeitem]'); if (!li || !el.contains(li) || e.target.closest('.vx-tree-toggle,.vx-tree-check')) return; focusItem(li); select(li, e.ctrlKey || e.metaKey); if (li.classList.contains('has-children') && el.hasAttribute('data-click-toggle')) toggle(li); });
    el.addEventListener('dblclick', function (e) { var li = e.target.closest('li.has-children'); if (li) toggle(li); });
    el.addEventListener('keydown', function (e) {
      var li = e.target.closest('li[role=treeitem]'); if (!li || e.target.matches('input[type=text]')) return; var vis = visible(), i = vis.indexOf(li), k = e.key;
      if (k === 'ArrowDown') { if (vis[i + 1]) focusItem(vis[i + 1]); } else if (k === 'ArrowUp') { if (vis[i - 1]) focusItem(vis[i - 1]); }
      else if (k === 'ArrowRight') { if (li.classList.contains('has-children')) { if (li.getAttribute('aria-expanded') === 'false') toggle(li, true); else focusItem(vis[i + 1]); } }
      else if (k === 'ArrowLeft') { if (li.getAttribute('aria-expanded') === 'true') toggle(li, false); else { var p = li.parentNode.closest('li'); if (p) focusItem(p); } }
      else if (k === 'Home') focusItem(vis[0]); else if (k === 'End') focusItem(vis[vis.length - 1]);
      else if (k === 'Enter' || k === ' ') { if (checkboxes) { var c = li.querySelector('.vx-tree-check'); if (c) { c.checked = !c.checked; cascade(li, c.checked); } } else select(li, e.ctrlKey || e.metaKey || (k === ' ' && selectable === 'multi')); }
      else if (k === '*') { $$('li.has-children', li.parentNode).forEach(function (x) { toggle(x, true); }); }
      else if (k.length === 1 && /\S/.test(k)) { var t = vis.slice(i + 1).concat(vis.slice(0, i + 1)).filter(function (x) { return x.querySelector('.vx-tree-label').textContent.trim().toLowerCase().indexOf(k.toLowerCase()) === 0; })[0]; if (t) focusItem(t); return; }
      else return; e.preventDefault();
    });
    el.__vxTree = { selected: selected, checked: checkedIds, expandAll: function () { items.forEach(function (x) { toggle(x, true); }); }, collapseAll: function () { items.forEach(function (x) { toggle(x, false); }); } };
  });

  // ---------------- virtual list ----------------
  // <div data-vx-virtual data-count="100000" data-row-height="36" style="height:360px"></div>  + VXPro.virtual(el, { count, rowHeight, render(i,node) })
  // or from JSON:  <div data-vx-virtual data-items='["a","b",...]'>
  function virtual(el, o) {
    var rowH = o.rowHeight || 36, count = o.count || 0, over = o.overscan || 6, nodes = [], first = -1;
    el.classList.add('vx-virtual'); if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0'); el.setAttribute('role', 'list');
    var spacer = h('div', { class: 'vx-virtual-spacer' }), win = h('div', { class: 'vx-virtual-window' }); el.innerHTML = ''; el.appendChild(spacer); el.appendChild(win);
    function size() { spacer.style.height = (count * rowH) + 'px'; }
    function paint() {
      var vh = el.clientHeight || 300, top = el.scrollTop, start = Math.max(0, Math.floor(top / rowH) - over), end = Math.min(count, Math.ceil((top + vh) / rowH) + over);
      if (start === first && nodes.length === end - start) return; first = start; win.style.transform = 'translateY(' + (start * rowH) + 'px)';
      while (nodes.length < end - start) { var n = h('div', { class: 'vx-virtual-row', role: 'listitem' }); n.style.height = rowH + 'px'; win.appendChild(n); nodes.push(n); }
      while (nodes.length > end - start) win.removeChild(nodes.pop());
      for (var i = start; i < end; i++) { var nd = nodes[i - start]; nd.setAttribute('aria-posinset', i + 1); nd.setAttribute('aria-setsize', count); o.render(i, nd); }
    }
    var ticking = false; el.addEventListener('scroll', function () { if (ticking) return; ticking = true; (root.requestAnimationFrame || setTimeout)(function () { ticking = false; paint(); }); });
    el.addEventListener('keydown', function (e) { var page = Math.max(1, Math.floor(el.clientHeight / rowH) - 1), m = { ArrowDown: rowH, ArrowUp: -rowH, PageDown: page * rowH, PageUp: -page * rowH }[e.key]; if (m !== undefined) { e.preventDefault(); el.scrollTop += m; } else if (e.key === 'Home') { e.preventDefault(); el.scrollTop = 0; } else if (e.key === 'End') { e.preventDefault(); el.scrollTop = count * rowH; } });
    size(); paint();
    var api = { refresh: function (c) { if (c !== undefined) count = c; size(); first = -1; paint(); }, scrollTo: function (i) { el.scrollTop = i * rowH; }, count: function () { return count; } };
    el.__vxVirtual = api; return api;
  }
  register('[data-vx-virtual]', function (el) {
    if (el.__vxVirtual) return; var items = null, rowH = parseInt(el.getAttribute('data-row-height') || '36', 10);
    var src = el.getAttribute('data-items'); if (src) { try { items = JSON.parse(src); } catch (e) { items = null; } }
    var count = items ? items.length : parseInt(el.getAttribute('data-count') || '0', 10), tpl = el.getAttribute('data-template');
    virtual(el, { count: count, rowHeight: rowH, render: function (i, node) { var it = items ? items[i] : { index: i + 1 }, txt = typeof it === 'object' && it !== null ? (it.label || it.name || it.title || ('Item ' + (i + 1))) : String(it); node.textContent = tpl ? tpl.replace('{i}', i + 1).replace('{v}', txt) : (items ? txt : 'Row ' + (i + 1)); } });
  });
  // =========================================================================
  // MEDIA + UTILITY COMPONENTS
  //   [data-vx-carousel]   slider: swipe, keys, autoplay, loop, several per view, breakpoints, fade/coverflow/cards, vertical, thumbs, lazy
  //   [data-vx-lightbox]   click images to open a gallery viewer
  //   [data-vx-compare]    before/after image slider
  //   canvas[data-vx-signature]  signature pad -> PNG data URL
  //   [data-vx-copy]       copy text to clipboard
  //   [data-vx-countdown]  countdown / count-up
  //   [data-vx-json]       collapsible JSON viewer
  //   [data-vx-tip]        tooltip      [data-vx-popover="#id"]  popover
  //   input[data-vx-color] colour picker with swatches
  //   input[data-vx-time]  time picker
  //   [data-vx-counter]    animated number
  //   [data-vx-marquee]    scrolling ticker
  // =========================================================================
  var reduced = function () { return root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  // ---------------- carousel / slider ----------------
  //   data-loop            wrap around (with several slides per view it rewinds to the start)
  //   data-autoplay=ms     data-speed=ms (450)   data-start=n   data-gap=px
  //   data-per-view=n|auto data-breakpoints="640:2,1024:3"   (slides per view, from that window width up)
  //   data-effect=slide|fade|coverflow|cards    data-direction=vertical (give the element a height)   data-center
  //   data-pagination=dots|fraction|progress|none    data-arrows=false    data-thumbs="#selector"
  //   data-autoheight      data-lazy (img[data-src] loads when the slide is near)
  register('[data-vx-carousel]', function (el) {
    var track = $('.vx-carousel-track', el) || (function () {
      var t = h('div', { class: 'vx-carousel-track' }); while (el.firstChild) t.appendChild(el.firstChild); el.appendChild(t); return t;
    })();
    var slides = Array.prototype.slice.call(track.children), n = slides.length, cur = 0, timer = null, maxI = 0, pv = 1, pages = 1;
    function num(a, d) { var v = parseFloat(el.getAttribute(a)); return isNaN(v) ? d : v; }
    var loop = el.hasAttribute('data-loop'), delay = num('data-autoplay', 0), gap = num('data-gap', 0);
    var speed = reduced() ? 0 : num('data-speed', 450);
    var effect = el.getAttribute('data-effect') || 'slide'; if (['fade', 'coverflow', 'cards'].indexOf(effect) < 0) effect = 'slide';
    var vertical = el.getAttribute('data-direction') === 'vertical', center = el.hasAttribute('data-center') || effect === 'coverflow';
    var pagMode = el.getAttribute('data-pagination') || 'dots', arrows = el.getAttribute('data-arrows') !== 'false';
    var autoH = el.hasAttribute('data-autoheight') && !vertical, lazy = el.hasAttribute('data-lazy');
    var pvAttr = el.getAttribute('data-per-view') || '1';
    var bps = (el.getAttribute('data-breakpoints') || '').split(',').map(function (s) { var p = s.split(':'); return [parseFloat(p[0]), p[1] && p[1].trim() === 'auto' ? 'auto' : parseFloat(p[1])]; })
      .filter(function (b) { return !isNaN(b[0]) && (b[1] === 'auto' || !isNaN(b[1])); }).sort(function (a, b) { return a[0] - b[0]; });
    var thumbs = null; try { thumbs = el.getAttribute('data-thumbs') ? doc.querySelector(el.getAttribute('data-thumbs')) : null; } catch (e) { thumbs = null; }
    el.classList.add('vx-carousel'); el.setAttribute('role', 'region'); el.setAttribute('aria-roledescription', 'carousel');
    if (effect !== 'slide') el.classList.add('vx-carousel-' + effect);
    if (vertical) el.classList.add('vx-carousel-v');
    el.style.setProperty('--vx-speed', speed + 'ms'); el.style.setProperty('--vx-gap', gap + 'px');
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', 'Carousel');
    slides.forEach(function (s, i) { s.classList.add('vx-slide'); s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'slide'); s.setAttribute('aria-label', (i + 1) + ' of ' + n); });
    $$('img', track).forEach(function (im) { im.draggable = false; });
    var prev = h('button', { type: 'button', class: 'vx-carousel-btn is-prev', 'aria-label': 'Previous slide', html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' }),
      next = h('button', { type: 'button', class: 'vx-carousel-btn is-next', 'aria-label': 'Next slide', html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' }),
      dots = h('div', { class: 'vx-carousel-dots', role: 'tablist' }),
      frac = h('div', { class: 'vx-carousel-fraction', 'aria-hidden': 'true' }),
      prog = h('div', { class: 'vx-carousel-progress', 'aria-hidden': 'true' }), progBar = h('span', {});
    prog.appendChild(progBar);
    if (arrows) { el.appendChild(prev); el.appendChild(next); }
    if (pagMode === 'dots') el.appendChild(dots); else if (pagMode === 'fraction') el.appendChild(frac); else if (pagMode === 'progress') el.appendChild(prog);
    var dotEls = [];

    function pos(i) {
      var s = slides[i]; if (!s) return 0;
      var p = vertical ? s.offsetTop : s.offsetLeft, size = vertical ? s.offsetHeight : s.offsetWidth;
      var view = vertical ? el.clientHeight : el.clientWidth, total = vertical ? track.scrollHeight : track.scrollWidth;
      if (center) return p - (view - size) / 2;
      return Math.max(0, Math.min(p, total - view));
    }
    function setT(px, anim) {
      track.style.transition = anim ? '' : 'none';
      track.style.transform = vertical ? 'translateY(' + (-px) + 'px)' : 'translateX(' + (-px) + 'px)';
    }
    function visibleRange() {
      if (effect !== 'slide') return [cur, cur];
      return [cur, Math.min(n - 1, cur + Math.max(1, Math.ceil(pv === 'auto' ? 1 : pv)) - 1)];
    }
    function render(instant) {
      if (effect === 'slide') { setT(pos(cur), !instant && speed > 0); }
      else if (effect === 'coverflow') {
        setT(pos(cur), !instant && speed > 0);
        slides.forEach(function (s, k) {
          var d = k - cur, a = Math.abs(d);
          s.style.transform = 'rotateY(' + Math.max(-60, Math.min(60, -d * 38)) + 'deg) scale(' + (1 - Math.min(a, 3) * 0.12) + ')';
          s.style.zIndex = String(100 - a); s.style.opacity = a > 3 ? '0' : String(1 - a * 0.18);
        });
      } else if (effect === 'cards') {
        slides.forEach(function (s, k) {
          var d = k - cur;
          if (d < 0) { s.style.transform = 'translateX(-115%) rotate(-8deg)'; s.style.opacity = '0'; s.style.zIndex = '0'; }
          else { s.style.transform = 'translateX(' + (d * 8) + '%) scale(' + (1 - d * 0.06) + ')'; s.style.opacity = d > 3 ? '0' : String(1 - d * 0.15); s.style.zIndex = String(n - d); }
        });
      }
      var vr = visibleRange();
      slides.forEach(function (s, k) {
        var on = k >= vr[0] && k <= vr[1];
        s.classList.toggle('is-active', k === cur); s.setAttribute('aria-hidden', on ? 'false' : 'true'); if ('inert' in s) s.inert = !on;
      });
    }
    function buildDots() {
      dots.textContent = ''; dotEls = [];
      if (pagMode !== 'dots') return;
      for (var i = 0; i < pages; i++) (function (i) {
        var d = h('button', { type: 'button', role: 'tab', 'aria-label': 'Go to slide ' + (i + 1), onclick: function () { go(i, true); } }); dots.appendChild(d); dotEls.push(d);
      })(i);
    }
    function sync() {
      dotEls.forEach(function (d, k) { d.setAttribute('aria-selected', k === cur ? 'true' : 'false'); });
      if (pagMode === 'fraction') frac.textContent = (cur + 1) + ' / ' + pages;
      if (pagMode === 'progress') progBar.style.width = (pages > 1 ? (cur / (pages - 1)) * 100 : 100) + '%';
      prev.disabled = !loop && cur === 0; next.disabled = !loop && cur >= maxI;
      if (thumbs) {
        var kids = Array.prototype.slice.call(thumbs.children);
        kids.forEach(function (t, k) { t.classList.toggle('is-active', k === cur); if (k === cur) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
        var t = kids[cur]; if (t && thumbs.scrollWidth > thumbs.clientWidth) thumbs.scrollTo ? thumbs.scrollTo({ left: t.offsetLeft - (thumbs.clientWidth - t.offsetWidth) / 2, behavior: speed ? 'smooth' : 'auto' }) : (thumbs.scrollLeft = t.offsetLeft - (thumbs.clientWidth - t.offsetWidth) / 2);
      }
      if (lazy) for (var k = Math.max(0, cur - 1); k <= Math.min(n - 1, cur + Math.ceil(pv === 'auto' ? 2 : pv)); k++) $$('img[data-src]', slides[k]).forEach(function (im) { im.src = im.getAttribute('data-src'); if (im.getAttribute('data-srcset')) im.srcset = im.getAttribute('data-srcset'); im.removeAttribute('data-src'); });
      if (autoH && slides[cur]) el.style.height = slides[cur].offsetHeight + 'px';
    }
    function go(i, user, instant) {
      if (!n) return;
      if (i < 0) i = loop ? maxI : 0; else if (i > maxI) i = loop ? 0 : maxI;
      var changed = i !== cur; cur = i; render(instant); sync();
      if (changed || instant === 'init') emit(el, 'vx:slide', { index: cur, pages: pages });
      if (user) stop();
    }
    function layout() {
      var w = root.innerWidth, v = pvAttr === 'auto' ? 'auto' : (parseFloat(pvAttr) || 1);
      bps.forEach(function (b) { if (w >= b[0]) v = b[1]; });
      if (effect === 'fade' || effect === 'cards') v = 1;
      pv = v; el.style.setProperty('--vx-pv', String(v === 'auto' ? 1 : v)); el.classList.toggle('vx-carousel-auto', v === 'auto');
      maxI = (center || v === 'auto' || effect !== 'slide') ? Math.max(0, n - 1) : Math.max(0, n - Math.ceil(v));
      pages = maxI + 1; if (cur > maxI) cur = maxI; buildDots(); render(true); sync();
    }
    function play() { if (delay > 0 && !reduced() && !timer && !doc.hidden) timer = setInterval(function () { go(cur >= maxI && !loop ? 0 : cur + 1); }, delay); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    prev.addEventListener('click', function () { go(cur - 1, true); }); next.addEventListener('click', function () { go(cur + 1, true); });
    if (thumbs) Array.prototype.slice.call(thumbs.children).forEach(function (t, k) { t.addEventListener('click', function () { go(k, true); }); thumbs.classList.add('vx-carousel-thumbs'); });
    el.tabIndex = 0;
    el.addEventListener('keydown', function (e) {
      var back = e.key === 'ArrowLeft' || e.key === 'ArrowUp', fwd = e.key === 'ArrowRight' || e.key === 'ArrowDown';
      if (back) { go(cur - 1, true); e.preventDefault(); } else if (fwd) { go(cur + 1, true); e.preventDefault(); }
      else if (e.key === 'Home') { go(0, true); e.preventDefault(); } else if (e.key === 'End') { go(maxI, true); e.preventDefault(); }
    });
    // drag / swipe (the track follows the pointer for the slide effect)
    var sp = null, d0 = 0, moved = false, t0 = 0, base = 0, sw = 0;
    function pt(e) { return vertical ? e.clientY : e.clientX; }
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      sp = pt(e); d0 = 0; moved = false; t0 = Date.now(); base = pos(cur); sw = (slides[cur] ? (vertical ? slides[cur].offsetHeight : slides[cur].offsetWidth) : 1) + gap;
    });
    track.addEventListener('pointermove', function (e) {
      if (sp === null) return; d0 = pt(e) - sp;
      if (!moved && Math.abs(d0) > 6) { moved = true; stop(); try { track.setPointerCapture(e.pointerId); } catch (x) { } }
      if (moved && effect === 'slide') setT(base - d0, false);
    });
    function end() {
      if (sp === null) return;
      if (moved) {
        var v = Math.abs(d0) / Math.max(1, Date.now() - t0), dir = d0 < 0 ? 1 : -1;
        var steps = (Math.abs(d0) > sw * 0.25 || v > 0.4) ? Math.max(1, effect === 'slide' ? Math.round(Math.abs(d0) / sw) : 1) : 0;
        if (steps) go(cur + dir * steps, true); else render(false);
        el.__vxDragged = true; setTimeout(function () { el.__vxDragged = false; }, 0);
      }
      sp = null; moved = false;
    }
    track.addEventListener('pointerup', end); track.addEventListener('pointercancel', function () { if (moved) render(false); sp = null; moved = false; });
    track.addEventListener('click', function (e) { if (el.__vxDragged) { e.preventDefault(); e.stopPropagation(); } }, true);
    el.addEventListener('mouseenter', stop); el.addEventListener('mouseleave', play); el.addEventListener('focusin', stop);
    var onVis = function () { if (doc.hidden) stop(); else play(); }; doc.addEventListener('visibilitychange', onVis);
    var ro = null, raf = 0;
    if (root.ResizeObserver) { ro = new root.ResizeObserver(function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); }); ro.observe(el); } else root.addEventListener('resize', layout);
    $$('img', track).forEach(function (im) { if (!im.complete) im.addEventListener('load', function () { render(true); sync(); }); });
    el.__vxCarousel = { go: go, next: function () { go(cur + 1, true); }, prev: function () { go(cur - 1, true); }, index: function () { return cur; }, pages: function () { return pages; }, update: layout, play: play, stop: stop };
    layout(); go(parseInt(el.getAttribute('data-start') || '0', 10), false, 'init'); play();
    return function () { stop(); doc.removeEventListener('visibilitychange', onVis); if (ro) ro.disconnect(); else root.removeEventListener('resize', layout); };
  });

  // ---------------- lightbox ----------------
  var lb = null;
  function lightbox() {
    if (lb) return lb;
    var d = h('dialog', { class: 'vx-lightbox', 'aria-label': 'Image viewer' }), img = h('img', { alt: '' }), cap = h('div', { class: 'vx-lightbox-cap' }), list = [], i = 0;
    var x = h('button', { type: 'button', class: 'vx-lightbox-x', 'aria-label': 'Close', html: '&times;' }),
      pv = h('button', { type: 'button', class: 'vx-lightbox-nav is-prev', 'aria-label': 'Previous', html: '&#8249;' }),
      nx = h('button', { type: 'button', class: 'vx-lightbox-nav is-next', 'aria-label': 'Next', html: '&#8250;' });
    d.appendChild(img); d.appendChild(cap); d.appendChild(x); d.appendChild(pv); d.appendChild(nx);
    function show(k) { if (!list.length) return; i = (k + list.length) % list.length; var it = list[i]; img.src = it.src; img.alt = it.alt; cap.textContent = it.alt + (list.length > 1 ? '  (' + (i + 1) + '/' + list.length + ')' : ''); pv.hidden = nx.hidden = list.length < 2; }
    x.addEventListener('click', function () { d.close(); });
    pv.addEventListener('click', function () { show(i - 1); }); nx.addEventListener('click', function () { show(i + 1); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(i - 1); else if (e.key === 'ArrowRight') show(i + 1); });
    d.addEventListener('close', function () { if (d.__op && d.__op.focus) d.__op.focus(); });
    doc.body.appendChild(d);
    lb = { open: function (items, k, opener) { list = items; d.__op = opener; show(k); if (!d.open) d.showModal(); }, el: d };
    return lb;
  }
  doc.addEventListener('click', function (e) {
    var g = e.target.closest('[data-vx-lightbox]'); if (!g) return;
    var im = e.target.closest('img, a[data-full]'); if (!im || !g.contains(im)) return;
    var all = $$('img, a[data-full]', g), items = all.map(function (n) {
      var im2 = n.tagName === 'IMG' ? n : $('img', n); return { src: n.getAttribute('data-full') || (n.tagName === 'A' ? n.href : '') || n.getAttribute('data-full') || n.currentSrc || n.src, alt: (im2 && im2.alt) || n.getAttribute('data-caption') || '' };
    });
    e.preventDefault(); lightbox().open(items, all.indexOf(im), im);
  });
  register('[data-vx-lightbox]', function (g) { $$('img', g).forEach(function (im) { im.style.cursor = 'zoom-in'; }); });

  // ---------------- before / after compare ----------------
  register('[data-vx-compare]', function (el) {
    var imgs = $$('img', el); if (imgs.length < 2) return;
    el.classList.add('vx-compare'); var top = h('div', { class: 'vx-compare-top' }); top.appendChild(imgs[1]); el.insertBefore(top, imgs[0].nextSibling);
    var hd = h('div', { class: 'vx-compare-handle', role: 'slider', tabindex: '0', 'aria-label': 'Compare images', 'aria-valuemin': '0', 'aria-valuemax': '100' }); el.appendChild(hd);
    var pos = 50; function set(p) { pos = Math.max(0, Math.min(100, p)); el.style.setProperty('--pos', pos + '%'); hd.setAttribute('aria-valuenow', Math.round(pos)); emit(el, 'vx:compare', { value: pos }); }
    function mv(e) { var r = el.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); }
    hd.addEventListener('pointerdown', function (e) { hd.setPointerCapture(e.pointerId); hd.__d = true; });
    hd.addEventListener('pointermove', function (e) { if (hd.__d) mv(e); }); hd.addEventListener('pointerup', function () { hd.__d = false; });
    el.addEventListener('click', function (e) { if (e.target !== hd) mv(e); });
    hd.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { set(pos - 5); e.preventDefault(); } else if (e.key === 'ArrowRight') { set(pos + 5); e.preventDefault(); } else if (e.key === 'Home') set(0); else if (e.key === 'End') set(100); });
    set(parseFloat(el.getAttribute('data-start') || '50'));
  });

  // ---------------- signature pad ----------------
  register('canvas[data-vx-signature]', function (cv) {
    var ctx = cv.getContext('2d'), drawing = false, dirty = false, lx = 0, ly = 0, color = cv.getAttribute('data-color') || '#111827', ratio = root.devicePixelRatio || 1;
    var w = parseInt(cv.getAttribute('width') || cv.clientWidth || 400, 10), hh = parseInt(cv.getAttribute('height') || 160, 10);
    cv.width = w * ratio; cv.height = hh * ratio; cv.style.width = w + 'px'; cv.style.height = hh + 'px'; cv.style.touchAction = 'none';
    ctx.scale(ratio, ratio); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color;
    function pt(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (w / r.width), (e.clientY - r.top) * (hh / r.height)]; }
    cv.addEventListener('pointerdown', function (e) { drawing = true; cv.setPointerCapture(e.pointerId); var p = pt(e); lx = p[0]; ly = p[1]; ctx.beginPath(); ctx.arc(lx, ly, 1, 0, 6.3); ctx.fill(); });
    cv.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pt(e); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(p[0], p[1]); ctx.stroke(); lx = p[0]; ly = p[1]; dirty = true; });
    var up = function () { if (drawing) { drawing = false; emit(cv, 'vx:signature', { empty: !dirty }); var t = cv.getAttribute('data-target'); if (t && $(t)) $(t).value = api.toDataURL(); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    var api = cv.__vxSignature = {
      clear: function () { ctx.clearRect(0, 0, w, hh); dirty = false; var t = cv.getAttribute('data-target'); if (t && $(t)) $(t).value = ''; },
      isEmpty: function () { return !dirty; }, toDataURL: function () { return dirty ? cv.toDataURL('image/png') : ''; }
    };
    var c = cv.getAttribute('data-clear'); if (c && $(c)) $(c).addEventListener('click', api.clear);
  });

  // ---------------- copy to clipboard ----------------
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-vx-copy]'); if (!b) return;
    var sel = b.getAttribute('data-vx-copy'), src = sel && $(sel), text = src ? (src.value !== undefined ? src.value : src.textContent) : (b.getAttribute('data-text') || sel);
    var ok = function () { var o = b.textContent; b.setAttribute('data-copied', ''); b.textContent = b.getAttribute('data-done') || 'Copied'; announce('Copied'); emit(b, 'vx:copy', { text: text }); setTimeout(function () { b.textContent = o; b.removeAttribute('data-copied'); }, 1400); };
    if (root.navigator && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () { fallback(); }); else fallback();
    function fallback() { var t = h('textarea', { style: 'position:fixed;opacity:0' }); t.value = text; doc.body.appendChild(t); t.select(); try { doc.execCommand('copy'); ok(); } catch (er) { /* denied */ } t.remove(); }
  });

  // ---------------- countdown ----------------
  register('[data-vx-countdown]', function (el) {
    var to = Date.parse(el.getAttribute('data-vx-countdown')), up = el.hasAttribute('data-up'), t;
    if (isNaN(to)) return;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function tick() {
      var d = Math.abs(to - Date.now()), done = !up && to <= Date.now(); if (done) d = 0;
      var s = Math.floor(d / 1000), days = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
      el.textContent = (days ? days + 'd ' : '') + pad(hh) + ':' + pad(m) + ':' + pad(ss);
      if (done) { clearInterval(t); emit(el, 'vx:countdown', { done: true }); el.setAttribute('data-done', ''); }
    }
    tick(); t = setInterval(tick, 1000); return function () { clearInterval(t); };
  });

  // ---------------- animated counter ----------------
  register('[data-vx-counter]', function (el) {
    var target = parseFloat(el.getAttribute('data-vx-counter')), dec = parseInt(el.getAttribute('data-decimals') || '0', 10), dur = parseInt(el.getAttribute('data-duration') || '1200', 10), pre = el.getAttribute('data-prefix') || '', suf = el.getAttribute('data-suffix') || '';
    if (isNaN(target)) return;
    function fmt(v) { return pre + v.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf; }
    if (reduced() || !root.IntersectionObserver) { el.textContent = fmt(target); return; }
    el.textContent = fmt(0);
    var io = new IntersectionObserver(function (en) {
      if (!en.some(function (x) { return x.isIntersecting; })) return; io.disconnect(); var t0 = performance.now();
      (function step(t) { var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(target * e); if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(target); })(t0);
    }); io.observe(el); return function () { io.disconnect(); };
  });

  // ---------------- JSON viewer ----------------
  register('[data-vx-json]', function (el) {
    var data = el.getAttribute('data-vx-json') ? json(el.getAttribute('data-vx-json'), undefined) : json(el.textContent, undefined), depth = parseInt(el.getAttribute('data-open') || '1', 10);
    if (data === undefined) return; el.textContent = ''; el.classList.add('vx-json'); el.setAttribute('role', 'tree');
    function val(v) {
      var t = v === null ? 'null' : typeof v; return h('span', { class: 'vx-j-' + t, text: t === 'string' ? JSON.stringify(v) : String(v) });
    }
    function node(k, v, d, last) {
      var obj = v && typeof v === 'object', row = h('div', { class: 'vx-j-row', role: 'treeitem' });
      var key = k !== null ? [h('span', { class: 'vx-j-key', text: JSON.stringify(String(k)) }), ': '] : [];
      if (!obj) { key.forEach(function (x) { row.appendChild(typeof x === 'string' ? doc.createTextNode(x) : x); }); row.appendChild(val(v)); if (!last) row.appendChild(doc.createTextNode(',')); return row; }
      var arr = Array.isArray(v), keys = Object.keys(v), op = arr ? '[' : '{', cl = arr ? ']' : '}', open = d < depth;
      var tg = h('button', { type: 'button', class: 'vx-j-tg', 'aria-expanded': open ? 'true' : 'false', 'aria-label': 'Toggle' }), kids = h('div', { class: 'vx-j-kids', role: 'group' });
      key.forEach(function (x) { row.appendChild(typeof x === 'string' ? doc.createTextNode(x) : x); });
      var sum = h('span', { class: 'vx-j-sum', text: op + ' ' + keys.length + (arr ? ' items ' : ' keys ') + cl });
      row.insertBefore(tg, row.firstChild); row.appendChild(doc.createTextNode(op)); row.appendChild(sum); row.appendChild(kids);
      keys.forEach(function (kk, i) { kids.appendChild(node(arr ? null : kk, v[kk], d + 1, i === keys.length - 1)); });
      var close = h('div', { class: 'vx-j-close', text: cl + (last ? '' : ',') }); row.appendChild(close);
      function sync() { var o = tg.getAttribute('aria-expanded') === 'true'; kids.hidden = !o; close.hidden = !o; sum.hidden = o; }
      tg.addEventListener('click', function () { tg.setAttribute('aria-expanded', tg.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); sync(); }); sync();
      return row;
    }
    el.appendChild(node(null, data, 0, true));
  });

  // ---------------- tooltip + popover ----------------
  var tipEl = null, tipFor = null;
  function placeFloat(f, a, side) {
    var r = a.getBoundingClientRect(), fw = f.offsetWidth, fh = f.offsetHeight, vw = root.innerWidth, vh = root.innerHeight, x, y;
    if (side === 'bottom' && r.bottom + fh + 8 > vh && r.top - fh - 8 > 0) side = 'top'; else if (side === 'top' && r.top - fh - 8 < 0) side = 'bottom';
    if (side === 'top') { y = r.top - fh - 8; x = r.left + r.width / 2 - fw / 2; } else if (side === 'bottom') { y = r.bottom + 8; x = r.left + r.width / 2 - fw / 2; }
    else if (side === 'left') { x = r.left - fw - 8; y = r.top + r.height / 2 - fh / 2; } else { x = r.right + 8; y = r.top + r.height / 2 - fh / 2; }
    f.style.left = Math.max(6, Math.min(vw - fw - 6, x)) + 'px'; f.style.top = Math.max(6, Math.min(vh - fh - 6, y)) + 'px'; f.setAttribute('data-side', side);
  }
  function showTip(a) {
    var t = a.getAttribute('data-vx-tip'); if (!t) return; hideTip();
    tipEl = h('div', { class: 'vx-tip', role: 'tooltip', id: uid('tip'), text: t }); doc.body.appendChild(tipEl); tipFor = a;
    a.setAttribute('aria-describedby', tipEl.id); placeFloat(tipEl, a, a.getAttribute('data-side') || 'top');
  }
  function hideTip() { if (tipEl) { if (tipFor) tipFor.removeAttribute('aria-describedby'); tipEl.remove(); tipEl = null; tipFor = null; } }
  doc.addEventListener('mouseover', function (e) { var a = e.target.closest && e.target.closest('[data-vx-tip]'); if (a && a !== tipFor) showTip(a); });
  doc.addEventListener('mouseout', function (e) { var a = e.target.closest && e.target.closest('[data-vx-tip]'); if (a && !(e.relatedTarget && a.contains(e.relatedTarget))) hideTip(); });
  doc.addEventListener('focusin', function (e) { var a = e.target.closest && e.target.closest('[data-vx-tip]'); if (a) showTip(a); });
  doc.addEventListener('focusout', hideTip);
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideTip(); });
  var popOpen = null;
  function closePopover() { if (popOpen) { popOpen.pop.hidden = true; popOpen.btn.setAttribute('aria-expanded', 'false'); popOpen = null; } }
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-vx-popover]');
    if (b) {
      var p = $(b.getAttribute('data-vx-popover')); if (!p) return; var was = popOpen && popOpen.pop === p; closePopover(); if (was) return;
      p.classList.add('vx-popover'); p.hidden = false; p.style.position = 'fixed'; b.setAttribute('aria-expanded', 'true'); placeFloat(p, b, b.getAttribute('data-side') || 'bottom'); popOpen = { pop: p, btn: b }; return;
    }
    if (popOpen && !popOpen.pop.contains(e.target)) closePopover();
  });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && popOpen) { var b = popOpen.btn; closePopover(); b.focus(); } });
  root.addEventListener('scroll', function () { hideTip(); }, true);

  // ---------------- colour picker ----------------
  function hex(v) { return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null; }
  register('input[data-vx-color]', function (inp) {
    var sw = (inp.getAttribute('data-swatches') || '#ef4444,#f97316,#eab308,#22c55e,#14b8a6,#3b82f6,#6366f1,#a855f7,#ec4899,#111827,#6b7280,#ffffff').split(',');
    var wrap = h('div', { class: 'vx-color' }), btn = h('button', { type: 'button', class: 'vx-color-btn', 'aria-label': 'Choose colour', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }),
      chip = h('span', { class: 'vx-color-chip' }), pop = h('div', { class: 'vx-color-pop', role: 'dialog', 'aria-label': 'Colour', hidden: true });
    var native = h('input', { type: 'color', class: 'vx-color-native', 'aria-label': 'Custom colour' }), sws = h('div', { class: 'vx-color-sw' });
    inp.parentNode.insertBefore(wrap, inp); btn.appendChild(chip); wrap.appendChild(btn); wrap.appendChild(inp); wrap.appendChild(pop); pop.appendChild(sws); pop.appendChild(native);
    function set(v, fire) { var c = hex(v); if (!c) return; inp.value = c; chip.style.background = c; native.value = c; $$('button', sws).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-c') === c ? 'true' : 'false'); }); if (fire) emit(inp, 'vx:color', { value: c }); }
    sw.forEach(function (c) { var b = h('button', { type: 'button', 'data-c': hex(c) || c, 'aria-label': c, style: 'background:' + c, onclick: function () { set(c, true); } }); sws.appendChild(b); });
    native.addEventListener('input', function () { set(native.value, true); });
    inp.addEventListener('change', function () { if (hex(inp.value)) set(inp.value, true); });
    function toggle(o) { pop.hidden = !o; btn.setAttribute('aria-expanded', o ? 'true' : 'false'); }
    btn.addEventListener('click', function () { toggle(pop.hidden); });
    var off = function (e) { if (!wrap.contains(e.target)) toggle(false); }; doc.addEventListener('click', off);
    wrap.addEventListener('keydown', function (e) { if (e.key === 'Escape') { toggle(false); btn.focus(); } });
    set(inp.value || sw[0]); return function () { doc.removeEventListener('click', off); };
  });

  // ---------------- time picker ----------------
  register('input[data-vx-time]', function (inp) {
    var step = parseInt(inp.getAttribute('data-step') || '15', 10), h12 = inp.getAttribute('data-vx-time') === '12';
    var dl = h('select', { class: 'vx-select', 'aria-label': inp.getAttribute('aria-label') || 'Time' }), cur = inp.value;
    dl.appendChild(h('option', { value: '', text: inp.getAttribute('placeholder') || 'Select time' }));
    for (var m = 0; m < 1440; m += step) {
      var hh = Math.floor(m / 60), mm = m % 60, v = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm, lab = v;
      if (h12) lab = ((hh % 12) || 12) + ':' + (mm < 10 ? '0' : '') + mm + ' ' + (hh < 12 ? 'AM' : 'PM');
      dl.appendChild(h('option', { value: v, text: lab }));
    }
    inp.type = 'hidden'; inp.parentNode.insertBefore(dl, inp); dl.value = cur;
    dl.addEventListener('change', function () { inp.value = dl.value; emit(inp, 'vx:time', { value: dl.value }); });
    return function () { dl.remove(); };
  });

  // ---------------- marquee ----------------
  register('[data-vx-marquee]', function (el) {
    if (el.__mq) return; el.__mq = 1; el.classList.add('vx-marquee'); var inner = h('div', { class: 'vx-marquee-in' });
    while (el.firstChild) inner.appendChild(el.firstChild);
    var clone = inner.cloneNode(true); clone.setAttribute('aria-hidden', 'true'); inner.classList.add('vx-marquee-set'); clone.classList.add('vx-marquee-set');
    el.appendChild(inner); el.appendChild(clone); el.style.setProperty('--vx-mq-speed', (el.getAttribute('data-vx-marquee') || '30') + 's');
  });
  // =========================================================================
  // CHARTS (SVG, no dependencies)
  //   <div data-vx-chart="line|area|bar|hbar|stacked|pie|donut|spark|gauge|heat"
  //        data-labels='["Jan","Feb"]' data-series='[{"name":"Sales","values":[1,2]}]'   (or data-values='[1,2,3]')
  //        data-title="Sales" data-height="240" data-prefix="RM " data-suffix="" data-legend="false">
  //   gauge: data-value="72" data-max="100"      heat: data-series = rows, data-labels = columns
  //   VXPro.chart(el, config) draws from JS. Update: el.__vxChart.update({series:[...]})
  // =========================================================================
  var NS = 'http://www.w3.org/2000/svg';
  function s(tag, a, kids) {
    var e = doc.createElementNS(NS, tag); if (a) for (var k in a) if (a[k] !== null && a[k] !== undefined) e.setAttribute(k, a[k]);
    if (kids) (Array.isArray(kids) ? kids : [kids]).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c); }); return e;
  }
  function nice(max) { if (max <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log(max) / Math.LN10)), f = max / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  function fmtN(v, c) { var a = Math.abs(v), t = a >= 1e6 ? (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : a >= 1e4 ? (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'k' : (Math.round(v * 100) / 100).toLocaleString(); return (c.prefix || '') + t + (c.suffix || ''); }

  function chart(el, cfg) {
    cfg = cfg || {}; var type = cfg.type || 'line';
    function normalize(c) {
      var series = c.series;
      if (!series && c.values) series = [{ name: c.title || 'Value', values: c.values }];
      return (series || []).map(function (x, i) { return { name: x.name || 'Series ' + (i + 1), values: (x.values || []).map(Number), color: x.color }; });
    }
    var state = { cfg: cfg };
    function draw() {
      var c = state.cfg, series = normalize(c), labels = c.labels || [], W = 600, H = parseInt(c.height || 240, 10), type = c.type || 'line';
      el.textContent = ''; el.classList.add('vx-chart'); el.setAttribute('data-type', type);
      var color = function (i, sr) { return (sr && sr.color) || 'var(--vx-c' + ((i % 8) + 1) + ', hsl(' + (i * 47 + 230) + ' 70% 55%))'; };
      var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', class: 'vx-chart-svg', preserveAspectRatio: 'xMidYMid meet' });
      var tt = c.title || 'Chart', desc = series.map(function (x) { return x.name + ': ' + x.values.join(', '); }).join('; ');
      svg.setAttribute('aria-label', tt + '. ' + desc); svg.appendChild(s('title', null, tt));
      var legendItems = [];
      if (type === 'gauge') {
        var val = parseFloat(c.value), max = parseFloat(c.max || 100), pct = Math.max(0, Math.min(1, val / max)), cx = 150, cy = 148, r = 120; svg.setAttribute('viewBox', '0 0 300 170');
        var arc = function (p) { var a = Math.PI * (1 - p), x = cx + r * Math.cos(a), y = cy - r * Math.sin(a); return 'M ' + (cx - r) + ' ' + cy + ' A ' + r + ' ' + r + ' 0 0 1 ' + x + ' ' + y; };
        svg.appendChild(s('path', { d: arc(0.9999), class: 'vx-g-track', fill: 'none', 'stroke-width': 22, 'stroke-linecap': 'round' }));
        if (pct > 0) svg.appendChild(s('path', { d: arc(Math.min(pct, 0.9999)), class: 'vx-g-fill', fill: 'none', stroke: color(0), 'stroke-width': 22, 'stroke-linecap': 'round' }));
        svg.appendChild(s('text', { x: cx, y: cy - r * 0.25, class: 'vx-g-val', 'text-anchor': 'middle' }, fmtN(val, c)));
        svg.appendChild(s('text', { x: cx, y: cy - r * 0.25 + 22, class: 'vx-axis', 'text-anchor': 'middle' }, c.title || ''));
        el.appendChild(svg); return;
      }
      if (type === 'pie' || type === 'donut') {
        var vals = series[0] ? series[0].values : [], tot = vals.reduce(function (a, b) { return a + Math.max(0, b); }, 0) || 1, cxp = H / 2 + 10, cyp = H / 2, rp = H / 2 - 12, ri = type === 'donut' ? rp * 0.58 : 0, ang = -Math.PI / 2;
        vals.forEach(function (v, i) {
          var a2 = ang + Math.max(0, v) / tot * Math.PI * 2, big = a2 - ang > Math.PI ? 1 : 0; if (a2 - ang >= Math.PI * 2 - 1e-6) a2 = ang + Math.PI * 2 - 1e-4;
          var p = function (r, a) { return (cxp + r * Math.cos(a)) + ' ' + (cyp + r * Math.sin(a)); };
          var d = 'M ' + p(rp, ang) + ' A ' + rp + ' ' + rp + ' 0 ' + big + ' 1 ' + p(rp, a2) + (ri ? ' L ' + p(ri, a2) + ' A ' + ri + ' ' + ri + ' 0 ' + big + ' 0 ' + p(ri, ang) + ' Z' : ' L ' + cxp + ' ' + cyp + ' Z');
          svg.appendChild(s('path', { d: d, fill: color(i), class: 'vx-slice', tabindex: '0' }, s('title', null, (labels[i] || 'Item ' + (i + 1)) + ': ' + fmtN(v, c) + ' (' + Math.round(v / tot * 100) + '%)')));
          legendItems.push({ name: labels[i] || 'Item ' + (i + 1), color: color(i), v: v }); ang = a2;
        });
        if (type === 'donut' && c.center) svg.appendChild(s('text', { x: cxp, y: cyp + 6, class: 'vx-g-val', 'text-anchor': 'middle', style: 'font-size:22px' }, String(c.center)));
        svg.setAttribute('viewBox', '0 0 ' + (H + 20) + ' ' + H); el.appendChild(svg);
      } else if (type === 'spark') {
        var vv = series[0] ? series[0].values : [], mn = Math.min.apply(0, vv), mx = Math.max.apply(0, vv), sw = 120, sh = 32, rg = (mx - mn) || 1;
        var pts = vv.map(function (v, i) { return [i / Math.max(1, vv.length - 1) * (sw - 4) + 2, sh - 3 - (v - mn) / rg * (sh - 6)]; });
        svg.setAttribute('viewBox', '0 0 ' + sw + ' ' + sh); svg.setAttribute('class', 'vx-chart-svg vx-spark');
        svg.appendChild(s('path', { d: 'M ' + pts.map(function (p) { return p.join(' '); }).join(' L '), fill: 'none', stroke: color(0), 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
        if (pts.length) svg.appendChild(s('circle', { cx: pts[pts.length - 1][0], cy: pts[pts.length - 1][1], r: 2.6, fill: color(0) }));
        el.appendChild(svg); return;
      } else if (type === 'heat') {
        var rows = series, cols = labels.length || (rows[0] ? rows[0].values.length : 0), all = [].concat.apply([], rows.map(function (r) { return r.values; })), lo = Math.min.apply(0, all), hi = Math.max.apply(0, all), cw = (W - 90) / Math.max(1, cols), ch = Math.min(34, (H - 30) / Math.max(1, rows.length));
        svg.setAttribute('viewBox', '0 0 ' + W + ' ' + (rows.length * ch + 34));
        rows.forEach(function (r, y) {
          svg.appendChild(s('text', { x: 84, y: y * ch + ch / 2 + 4, class: 'vx-axis', 'text-anchor': 'end' }, r.name));
          r.values.forEach(function (v, x) {
            var t = (v - lo) / ((hi - lo) || 1);
            svg.appendChild(s('rect', { x: 90 + x * cw + 1, y: y * ch + 1, width: cw - 2, height: ch - 2, rx: 3, class: 'vx-cell', style: 'fill:color-mix(in srgb, ' + color(0) + ' ' + Math.round(8 + t * 92) + '%, transparent)' }, s('title', null, r.name + ' / ' + (labels[x] || x + 1) + ': ' + fmtN(v, c))));
          });
        });
        labels.forEach(function (l, x) { svg.appendChild(s('text', { x: 90 + x * cw + cw / 2, y: rows.length * ch + 18, class: 'vx-axis', 'text-anchor': 'middle' }, l)); });
        el.appendChild(svg);
      } else {
        // cartesian: line, area, bar, hbar, stacked
        var stacked = type === 'stacked', horizontal = type === 'hbar', n = Math.max.apply(0, series.map(function (x) { return x.values.length; }).concat([labels.length, 1]));
        var maxV = 0, minV = 0;
        for (var i = 0; i < n; i++) { var pos = 0, neg = 0; series.forEach(function (x) { var v = x.values[i] || 0; if (stacked) { if (v >= 0) pos += v; else neg += v; } else { pos = Math.max(pos, v); neg = Math.min(neg, v); } }); maxV = Math.max(maxV, pos); minV = Math.min(minV, neg); }
        var top = nice(maxV), bot = minV < 0 ? -nice(-minV) : 0, padL = horizontal ? 80 : 52, padR = 14, padT = 12, padB = 30, pw = W - padL - padR, ph = H - padT - padB;
        var ticks = 4;
        var scaleV = function (v) { return horizontal ? padL + (v - bot) / (top - bot) * pw : padT + ph - (v - bot) / (top - bot) * ph; };
        for (var t = 0; t <= ticks; t++) {
          var tv = bot + (top - bot) * t / ticks, tp = scaleV(tv);
          if (horizontal) { svg.appendChild(s('line', { x1: tp, x2: tp, y1: padT, y2: padT + ph, class: 'vx-grid' })); svg.appendChild(s('text', { x: tp, y: H - 10, class: 'vx-axis', 'text-anchor': 'middle' }, fmtN(tv, c))); }
          else { svg.appendChild(s('line', { x1: padL, x2: W - padR, y1: tp, y2: tp, class: 'vx-grid' })); svg.appendChild(s('text', { x: padL - 8, y: tp + 4, class: 'vx-axis', 'text-anchor': 'end' }, fmtN(tv, c))); }
        }
        var band = (horizontal ? ph : pw) / n, bars = (type === 'bar' || horizontal) ? series.length : 1, bw = Math.max(2, band * 0.72 / bars);
        for (var k = 0; k < n; k++) {
          var lab = labels[k] === undefined ? String(k + 1) : labels[k];
          if (horizontal) svg.appendChild(s('text', { x: padL - 8, y: padT + band * k + band / 2 + 4, class: 'vx-axis', 'text-anchor': 'end' }, lab));
          else if (n <= 14 || k % Math.ceil(n / 12) === 0) svg.appendChild(s('text', { x: padL + band * k + band / 2, y: H - 10, class: 'vx-axis', 'text-anchor': 'middle' }, lab));
        }
        var zero = scaleV(0);
        if (type === 'line' || type === 'area') {
          series.forEach(function (sr, si) {
            var pts = sr.values.map(function (v, i) { return [padL + band * i + band / 2, scaleV(v)]; });
            if (!pts.length) return;
            if (type === 'area') svg.appendChild(s('path', { d: 'M ' + pts[0][0] + ' ' + zero + ' L ' + pts.map(function (p) { return p.join(' '); }).join(' L ') + ' L ' + pts[pts.length - 1][0] + ' ' + zero + ' Z', fill: color(si, sr), opacity: 0.18 }));
            svg.appendChild(s('path', { d: 'M ' + pts.map(function (p) { return p.join(' '); }).join(' L '), fill: 'none', stroke: color(si, sr), 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', class: 'vx-line' }));
            pts.forEach(function (p, i) { svg.appendChild(s('circle', { cx: p[0], cy: p[1], r: 3.6, fill: color(si, sr), class: 'vx-dot', tabindex: '0' }, s('title', null, sr.name + ' / ' + (labels[i] || i + 1) + ': ' + fmtN(sr.values[i], c)))); });
          });
        } else {
          for (var q = 0; q < n; q++) {
            var accP = 0, accN = 0;
            series.forEach(function (sr, si) {
              var v = sr.values[q] || 0, x, y, w, hgt;
              if (stacked) { var from = v >= 0 ? accP : accN, to = from + v; if (v >= 0) accP = to; else accN = to; var a = scaleV(from), b = scaleV(to); if (horizontal) { x = Math.min(a, b); w = Math.abs(b - a); y = padT + band * q + band * 0.14; hgt = band * 0.72; } else { y = Math.min(a, b); hgt = Math.abs(b - a); x = padL + band * q + band * 0.14; w = band * 0.72; } }
              else if (horizontal) { var zx = scaleV(0), vx = scaleV(v); x = Math.min(zx, vx); w = Math.abs(vx - zx); y = padT + band * q + (band - bw * bars) / 2 + bw * si; hgt = bw; }
              else { var zy = scaleV(0), vy = scaleV(v); y = Math.min(zy, vy); hgt = Math.abs(vy - zy); x = padL + band * q + (band - bw * bars) / 2 + bw * si; w = bw; }
              svg.appendChild(s('rect', { x: x, y: y, width: Math.max(0, w - 1), height: Math.max(0, hgt), rx: 3, fill: color(si, sr), class: 'vx-bar', tabindex: '0' }, s('title', null, sr.name + ' / ' + (labels[q] || q + 1) + ': ' + fmtN(v, c))));
            });
          }
        }
        svg.appendChild(s('line', { x1: horizontal ? scaleV(0) : padL, x2: horizontal ? scaleV(0) : W - padR, y1: horizontal ? padT : zero, y2: horizontal ? padT + ph : zero, class: 'vx-baseline' }));
        series.forEach(function (sr, si) { legendItems.push({ name: sr.name, color: color(si, sr) }); });
        el.appendChild(svg);
      }
      if (c.legend !== false && c.legend !== 'false' && (legendItems.length > 1 || type === 'pie' || type === 'donut')) {
        var lg = h('ul', { class: 'vx-legend' });
        legendItems.forEach(function (it) { lg.appendChild(h('li', null, [h('i', { style: 'background:' + it.color }), it.name + (it.v !== undefined ? ' (' + fmtN(it.v, c) + ')' : '')])); });
        el.appendChild(lg);
      }
    }
    draw();
    el.__vxChart = { update: function (patch) { for (var k in patch) state.cfg[k] = patch[k]; draw(); emit(el, 'vx:chart', { type: state.cfg.type }); }, config: function () { return state.cfg; } };
    return el.__vxChart;
  }
  register('[data-vx-chart]', function (el) {
    var cfg = { type: el.getAttribute('data-vx-chart') || 'line', title: el.getAttribute('data-title') || el.getAttribute('aria-label'), height: el.getAttribute('data-height'), prefix: el.getAttribute('data-prefix'), suffix: el.getAttribute('data-suffix'), legend: el.getAttribute('data-legend'), center: el.getAttribute('data-center'), value: el.getAttribute('data-value'), max: el.getAttribute('data-max') };
    cfg.labels = json(el.getAttribute('data-labels'), []); cfg.series = json(el.getAttribute('data-series'), null); cfg.values = json(el.getAttribute('data-values'), null);
    chart(el, cfg);
  });
  // =========================================================================
  // QR CODE (byte mode, versions 1-40, error correction L/M/Q/H) -> SVG
  //   <div data-vx-qr="https://example.com" data-ecc="M" data-size="180" data-fg="#111" data-bg="#fff" data-quiet="2"></div>
  //   VXPro.qr(text, {ecc:'M'}) -> {size, modules(x,y)->bool, svg(opts)}
  // =========================================================================
  var QR = (function () {
    var ECC = { L: 0, M: 1, Q: 2, H: 3 }, FMT = { L: 1, M: 0, Q: 3, H: 2 };
    var ECW = [
      [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
      [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
      [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
      [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]];
    var NB = [
      [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
      [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
      [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
      [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]];
    function rawModules(v) { var r = (16 * v + 128) * v + 64; if (v >= 2) { var a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; } return r; }
    function dataCw(v, e) { return Math.floor(rawModules(v) / 8) - ECW[e][v] * NB[e][v]; }
    function utf8(str) { return unescape(encodeURIComponent(str)).split('').map(function (c) { return c.charCodeAt(0); }); }
    function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
    function rsDiv(n) { var r = []; for (var i = 0; i < n - 1; i++) r.push(0); r.push(1); var root = 1; for (i = 0; i < n; i++) { for (var j = 0; j < n; j++) { r[j] = mul(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; }
    function rsRem(data, div) { var r = div.map(function () { return 0; }); data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= mul(c, f); }); }); return r; }
    function bit(x, i) { return ((x >>> i) & 1) !== 0; }

    function encode(text, eccName) {
      var e = ECC[eccName === undefined ? 'M' : eccName]; if (e === undefined) e = 1;
      var bytes = utf8(String(text)), v, used;
      for (v = 1; ; v++) {
        if (v > 40) throw new Error('QR: text too long');
        var cc = v < 10 ? 8 : 16, bits = 4 + cc + bytes.length * 8; if (bits <= dataCw(v, e) * 8) { used = bits; break; }
      }
      var bb = []; function put(val, len) { for (var i = len - 1; i >= 0; i--) bb.push((val >>> i) & 1); }
      put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
      var cap = dataCw(v, e) * 8; put(0, Math.min(4, cap - bb.length)); put(0, (8 - bb.length % 8) % 8);
      for (var pad = 0xEC; bb.length < cap; pad ^= 0xEC ^ 0x11) put(pad, 8);
      var data = []; for (var i = 0; i < bb.length; i += 8) { var by = 0; for (var k = 0; k < 8; k++) by = (by << 1) | bb[i + k]; data.push(by); }
      // blocks + ecc
      var nb = NB[e][v], el = ECW[e][v], raw = Math.floor(rawModules(v) / 8), nshort = nb - raw % nb, sl = Math.floor(raw / nb), blocks = [], div = rsDiv(el), off = 0;
      for (i = 0; i < nb; i++) { var len = sl - el + (i < nshort ? 0 : 1), d = data.slice(off, off + len); off += len; var ec = rsRem(d, div); if (i < nshort) d.push(0); blocks.push(d.concat(ec)); }
      var all = []; for (i = 0; i < blocks[0].length; i++) blocks.forEach(function (b, j) { if (i !== sl - el || j >= nshort) all.push(b[i]); });
      // matrix
      var size = v * 4 + 17, mod = [], fn = []; for (i = 0; i < size; i++) { mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
      function setF(x, y, d) { mod[y][x] = d; fn[y][x] = true; }
      for (i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
      function finder(cx, cy) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var dist = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) setF(x, y, dist !== 2 && dist !== 4); } }
      finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
      var ap = []; if (v > 1) { var na = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2; ap = [6]; for (var p = size - 7; ap.length < na; p -= step) ap.splice(1, 0, p); }
      ap.forEach(function (ax, ai) { ap.forEach(function (ay, aj) { if ((ai === 0 && aj === 0) || (ai === 0 && aj === ap.length - 1) || (ai === ap.length - 1 && aj === 0)) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) setF(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
      function fmtBits(mask) { var d = (FMT[eccName === undefined ? 'M' : eccName] << 3) | mask, r = d; for (var q = 0; q < 10; q++) r = (r << 1) ^ ((r >>> 9) * 0x537); var b = ((d << 10) | r) ^ 0x5412; return b; }
      function drawFormat(mask) {
        var b = fmtBits(mask), q;
        for (q = 0; q <= 5; q++) setF(8, q, bit(b, q)); setF(8, 7, bit(b, 6)); setF(8, 8, bit(b, 7)); setF(7, 8, bit(b, 8)); for (q = 9; q < 15; q++) setF(14 - q, 8, bit(b, q));
        for (q = 0; q < 8; q++) setF(size - 1 - q, 8, bit(b, q)); for (q = 8; q < 15; q++) setF(8, size - 15 + q, bit(b, q)); setF(8, size - 8, true);
      }
      drawFormat(0);
      if (v >= 7) { var r2 = v; for (i = 0; i < 12; i++) r2 = (r2 << 1) ^ ((r2 >>> 11) * 0x1F25); var vb = (v << 12) | r2; for (i = 0; i < 18; i++) { var bt = bit(vb, i), a = size - 11 + i % 3, b2 = Math.floor(i / 3); setF(a, b2, bt); setF(b2, a, bt); } }
      // codewords
      var bi = 0; for (var right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (var vert = 0; vert < size; vert++) for (var j = 0; j < 2; j++) { var x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert; if (!fn[y][x] && bi < all.length * 8) { mod[y][x] = bit(all[bi >>> 3], 7 - (bi & 7)); bi++; } } }
      function applyMask(m) { for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) { var inv; switch (m) { case 0: inv = (x + y) % 2 === 0; break; case 1: inv = y % 2 === 0; break; case 2: inv = x % 3 === 0; break; case 3: inv = (x + y) % 3 === 0; break; case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break; case 5: inv = x * y % 2 + x * y % 3 === 0; break; case 6: inv = (x * y % 2 + x * y % 3) % 2 === 0; break; default: inv = ((x + y) % 2 + x * y % 3) % 2 === 0; } if (!fn[y][x] && inv) mod[y][x] = !mod[y][x]; } }
      function penalty() {
        var res = 0, x, y, i2;
        function line(get) {
          var str = '', run = 1, prev = get(0);
          for (var k = 0; k < size; k++) { var c = get(k); str += c ? '1' : '0'; if (k > 0) { if (c === prev) { run++; } else { if (run >= 5) res += run - 2; run = 1; prev = c; } } }
          if (run >= 5) res += run - 2;
          var pats = ['00001011101', '10111010000'];
          pats.forEach(function (p) { var at = str.indexOf(p); while (at !== -1) { res += 40; at = str.indexOf(p, at + 1); } });
        }
        for (i2 = 0; i2 < size; i2++) { (function (r) { line(function (k) { return mod[r][k]; }); line(function (k) { return mod[k][r]; }); })(i2); }
        for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) { var c0 = mod[y][x]; if (c0 === mod[y][x + 1] && c0 === mod[y + 1][x] && c0 === mod[y + 1][x + 1]) res += 3; }
        var dark = 0; mod.forEach(function (r) { r.forEach(function (c) { if (c) dark++; }); }); var tot = size * size; res += (Math.ceil(Math.abs(dark * 20 - tot * 10) / tot) - 1) * 10; return res;
      }
      var best = 0, bp = 1e9; for (var m = 0; m < 8; m++) { applyMask(m); drawFormat(m); var pn = penalty(); if (pn < bp) { bp = pn; best = m; } applyMask(m); }
      applyMask(best); drawFormat(best);
      return { size: size, version: v, mask: best, get: function (x, y) { return x >= 0 && y >= 0 && x < size && y < size && mod[y][x]; } };
    }
    function svg(q, o) {
      o = o || {}; var quiet = o.quiet === undefined ? 2 : o.quiet, n = q.size + quiet * 2, d = '';
      for (var y = 0; y < q.size; y++) { var x = 0; while (x < q.size) { if (q.get(x, y)) { var s0 = x; while (x < q.size && q.get(x, y)) x++; d += 'M' + (s0 + quiet) + ' ' + (y + quiet) + 'h' + (x - s0) + 'v1h-' + (x - s0) + 'z'; } else x++; } }
      var sz = o.size ? ' width="' + o.size + '" height="' + o.size + '"' : '';
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '"' + sz + ' shape-rendering="crispEdges" role="img" aria-label="' + (o.label || 'QR code').replace(/[<>"&]/g, '') + '"><rect width="' + n + '" height="' + n + '" fill="' + (o.bg || '#fff') + '"/><path d="' + d + '" fill="' + (o.fg || '#000') + '"/></svg>';
    }
    return { encode: encode, svg: svg };
  })();
  function qrMake(text, o) { o = o || {}; var q = QR.encode(text, o.ecc || 'M'); return { size: q.size, version: q.version, modules: q.get, svg: function (so) { var m = {}; for (var k in o) m[k] = o[k]; for (k in so || {}) m[k] = so[k]; return QR.svg(q, m); } }; }
  register('[data-vx-qr]', function (el) {
    function paint() {
      var t = el.getAttribute('data-vx-qr'); if (!t) { el.textContent = ''; return; }
      try {
        var q = qrMake(t, { ecc: el.getAttribute('data-ecc') || 'M' });
        el.innerHTML = q.svg({ size: parseInt(el.getAttribute('data-size') || '180', 10), fg: el.getAttribute('data-fg') || '#111827', bg: el.getAttribute('data-bg') || '#ffffff', quiet: parseInt(el.getAttribute('data-quiet') || '2', 10), label: el.getAttribute('aria-label') || 'QR code' });
        emit(el, 'vx:qr', { version: q.version });
      } catch (err) { el.textContent = ''; emit(el, 'vx:qrerror', { message: String(err.message || err) }); }
    }
    paint(); var mo = new MutationObserver(paint); mo.observe(el, { attributes: true, attributeFilter: ['data-vx-qr', 'data-ecc', 'data-size', 'data-fg', 'data-bg'] }); return function () { mo.disconnect(); };
  });
  // =========================================================================
  // DECLARATIVE AJAX   (no JavaScript to write)
  //   <button data-get="/items" data-target="#list">Load</button>
  //   <form data-post="/save" data-swap="none" data-success-toast="Saved">...</form>
  //   <div data-get="/stats" data-trigger="every:5s"></div>        <div data-get="/more" data-trigger="revealed"></div>
  //   <input data-get="/search" data-trigger="input:300" data-target="#results" name="q">
  // Attributes
  //   data-get | data-post | data-put | data-patch | data-delete = URL
  //   data-target   CSS selector, "this", or "closest <selector>"        (default: the element)
  //   data-swap     inner | outer | append | prepend | before | after | text | none      (default inner)
  //   data-trigger  click | submit | change | input[:ms] | keyup[:ms] | load | revealed | every:N[s|ms]
  //   data-confirm  ask first      data-indicator  selector that gets .is-loading      data-select  pick a part of the response
  //   data-include  extra fields (selector)   data-params  JSON   data-json  send JSON   data-headers  JSON   data-retry  N
  //   data-close [selector of a dialog; default the dialog around it] / data-success-toast / data-reset / data-redirect / data-quiet / data-trust (skip HTML cleaning) / data-cors
  // Server replies: HTML fragment, or JSON { html, toast, toastType, redirect, errors:{field:[msg]}, reload, target, swap }
  // Events: vx:ajaxbefore (cancel it with preventDefault)  vx:ajaxsuccess  vx:ajaxerror  vx:ajaxend  vx:swapped
  // =========================================================================
  var AJAX_SEL = '[data-get],[data-post],[data-put],[data-patch],[data-delete]';
  var BAD_TAGS = /^(SCRIPT|IFRAME|OBJECT|EMBED|META|BASE|LINK|FRAME|FRAMESET|APPLET)$/;
  function safeUrl(v) { v = String(v || '').replace(/[\u0000- ­]+/g, '').toLowerCase(); return !(/^(javascript|vbscript):/.test(v) || /^data:(?!image\/(png|jpe?g|gif|webp|avif);)/.test(v)); }
  /** Remove scripts, inline handlers and script URLs from an HTML fragment. */
  function cleanFragment(html) {
    var tpl = doc.createElement('template'); tpl.innerHTML = html; var body = tpl.content;
    (function walk(n) {
      Array.prototype.slice.call(n.children).forEach(function (c) {
        if (BAD_TAGS.test(c.tagName)) { c.remove(); return; }
        Array.prototype.slice.call(c.attributes).forEach(function (a) {
          var nm = a.name.toLowerCase();
          if (nm.indexOf('on') === 0 || nm === 'srcdoc' || nm === 'formaction' && !safeUrl(a.value)) c.removeAttribute(a.name);
          else if ((nm === 'href' || nm === 'src' || nm === 'action' || nm === 'xlink:href' || nm === 'poster') && !safeUrl(a.value)) c.removeAttribute(a.name);
        });
        walk(c);
      });
    })(body);
    return body;
  }
  function csrfHeaders() {
    var t = $('meta[name=csrf-token]'), hn = $('meta[name=csrf-header]'), o = {};
    if (t && t.content) o[(hn && hn.content) || 'X-CSRF-TOKEN'] = t.content; return o;
  }
  function pickTarget(el, spec) {
    if (!spec || spec === 'this') return el; if (spec.indexOf('closest ') === 0) return el.closest(spec.slice(8)); return $(spec);
  }
  function swapInto(target, nodes, mode) {
    var frag = doc.createDocumentFragment(); while (nodes.firstChild) frag.appendChild(nodes.firstChild);
    var added = Array.prototype.slice.call(frag.childNodes).filter(function (n) { return n.nodeType === 1; });
    switch (mode) {
      case 'outer': target.replaceWith(frag); break;
      case 'append': target.appendChild(frag); break;
      case 'prepend': target.insertBefore(frag, target.firstChild); break;
      case 'before': target.parentNode.insertBefore(frag, target); break;
      case 'after': target.parentNode.insertBefore(frag, target.nextSibling); break;
      case 'text': target.textContent = frag.textContent; break;
      default: target.textContent = ''; target.appendChild(frag);
    }
    return added;
  }
  function formDataFor(el) {
    var form = el.tagName === 'FORM' ? el : el.closest('form'), fd = new FormData();
    if (form && (el.tagName === 'FORM' || el.hasAttribute('data-include-form'))) new FormData(form).forEach(function (v, k) { fd.append(k, v); });
    else if (el.name && 'value' in el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA')) fd.append(el.name, el.value);
    var inc = el.getAttribute('data-include');
    if (inc) $$(inc).forEach(function (f) { if (f.tagName === 'FORM') new FormData(f).forEach(function (v, k) { fd.append(k, v); }); else if (f.name && !f.disabled) { if ((f.type === 'checkbox' || f.type === 'radio') && !f.checked) return; fd.append(f.name, f.value); } });
    var pr = json(el.getAttribute('data-params'), null); if (pr) for (var k in pr) fd.append(k, pr[k]);
    return fd;
  }
  function fdToObject(fd) { var o = {}; fd.forEach(function (v, k) { if (k in o) { if (!Array.isArray(o[k])) o[k] = [o[k]]; o[k].push(v); } else o[k] = v; }); return o; }
  function showServerErrors(el, errors) {
    var form = el.tagName === 'FORM' ? el : el.closest('form'), first = null; if (!form || !errors) return;
    Object.keys(errors).forEach(function (name) {
      var f = form.elements[name] || form.elements[name + '[]'] || form.querySelector('[name="' + name.replace(/"/g, '') + '"]'); if (!f) return;
      var msg = Array.isArray(errors[name]) ? errors[name][0] : errors[name]; FORMKIT.showError(f.length && !f.tagName ? f[0] : f, String(msg)); if (!first) first = f.length && !f.tagName ? f[0] : f;
    });
    if (first && first.focus) first.focus();
  }
  var AJ = { confirm: function (m) { return root.confirm(m); } };
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function request(el, ev) {
    var method = ['get', 'post', 'put', 'patch', 'delete'].filter(function (m) { return el.hasAttribute('data-' + m); })[0]; if (!method) return Promise.resolve();
    if (el.tagName === 'FORM' && el.__vxValidate && el.__vxValidate.validate().length) return Promise.resolve();
    var url = el.getAttribute('data-' + method), conf = el.getAttribute('data-confirm');
    if (conf && !AJ.confirm(conf)) return Promise.resolve();
    var abs; try { abs = new URL(url, root.location.href); } catch (e) { return Promise.resolve(); }
    if (abs.origin !== root.location.origin && !el.hasAttribute('data-cors')) { if (root.console) console.error('[vx] cross-origin request blocked (add data-cors to allow):', abs.href); return Promise.resolve(); }
    var M = method.toUpperCase(), fd = formDataFor(el), headers = { 'X-Requested-With': 'XMLHttpRequest', 'X-VX-Request': 'true', 'Accept': 'text/html,application/json;q=0.9,*/*;q=0.8' }, body;
    if (M === 'GET' || M === 'DELETE' && false) { fd.forEach(function (v, k) { if (typeof v === 'string') abs.searchParams.set(k, v); }); }
    else if (el.hasAttribute('data-json')) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(fdToObject(fd)); }
    else body = fd;
    if (M !== 'GET') { var cs = csrfHeaders(); for (var h1 in cs) headers[h1] = cs[h1]; }
    var eh = json(el.getAttribute('data-headers'), null); if (eh) for (var h2 in eh) headers[h2] = String(eh[h2]);
    var init = { method: M, headers: headers, credentials: 'same-origin', body: body };
    var before = emit(el, 'vx:ajaxbefore', { url: abs.href, method: M, init: init }); if (before.defaultPrevented) return Promise.resolve();
    if (el.__vxAbort) el.__vxAbort.abort(); var ac = new AbortController(); el.__vxAbort = ac; init.signal = ac.signal;
    var ind = el.getAttribute('data-indicator') ? $$(el.getAttribute('data-indicator')) : [], tgt0 = pickTarget(el, el.getAttribute('data-target')) || el;
    function busy(on) {
      [el].concat(ind).forEach(function (n) { n.classList.toggle('is-loading', on); }); tgt0.setAttribute('aria-busy', on ? 'true' : 'false');
      if (el.tagName === 'BUTTON' || (el.tagName === 'FORM')) $$('button[type=submit],button:not([type]),input[type=submit]', el.tagName === 'FORM' ? el : el.parentNode).forEach(function (b) { if (el.tagName === 'FORM' || b === el) b.disabled = on; });
    }
    busy(true); var retries = parseInt(el.getAttribute('data-retry') || '0', 10), attempt = 0;
    function go() {
      return fetch(abs.href, init).then(function (res) {
        if (res.status >= 500 && attempt < retries) { attempt++; return sleep(300 * Math.pow(2, attempt - 1)).then(go); }
        return res;
      }, function (err) { if (err.name === 'AbortError') throw err; if (attempt < retries) { attempt++; return sleep(300 * Math.pow(2, attempt - 1)).then(go); } throw err; });
    }
    return go().then(function (res) {
      var ct = res.headers.get('content-type') || '';
      return (/json/.test(ct) ? res.json().catch(function () { return {}; }) : res.text()).then(function (data) { return { res: res, data: data, json: /json/.test(ct) }; });
    }).then(function (r) {
      var res = r.res, d = r.data, obj = r.json ? d : null;
      if (!res.ok) {
        if (obj && obj.errors) showServerErrors(el, obj.errors);
        var msg = (obj && (obj.message || obj.error)) || 'Request failed (' + res.status + ')';
        emit(el, 'vx:ajaxerror', { status: res.status, message: msg, data: d });
        var et = el.getAttribute('data-error-target');
        if (et && $(et) && !r.json) swapInto($(et), cleanFragment(d), 'inner');
        else if (!el.hasAttribute('data-quiet') && root.VXUI) VXUI.toast(msg, { type: 'danger' });
        return;
      }
      if (el.tagName === 'FORM' || el.closest('form')) { var f = el.tagName === 'FORM' ? el : el.closest('form'); $$('[aria-invalid]', f).forEach(function (x) { FORMKIT.showError(x, ''); }); if (el.hasAttribute('data-reset') && f.reset) f.reset(); }
      var html = r.json ? obj.html : d, redirect = (obj && obj.redirect) || el.getAttribute('data-redirect'), tmsg = (obj && obj.toast) || el.getAttribute('data-success-toast');
      if (tmsg && root.VXUI) VXUI.toast(tmsg, { type: (obj && obj.toastType) || 'success' });
      var mode = (obj && obj.swap) || el.getAttribute('data-swap') || 'inner';
      if (html !== undefined && html !== null && mode !== 'none') {
        var tgt = (obj && obj.target ? $(obj.target) : null) || tgt0, nodes;
        if (el.hasAttribute('data-trust')) { var tp = doc.createElement('template'); tp.innerHTML = html; nodes = tp.content; } else nodes = cleanFragment(html);
        var sel = el.getAttribute('data-select'); if (sel) { var part = $$(sel, nodes), nb = doc.createDocumentFragment(); part.forEach(function (p) { nb.appendChild(p); }); nodes = nb; }
        var added = swapInto(tgt, nodes, mode); added.forEach(function (n) { init_mount(n); });
        emit(tgt.isConnected ? tgt : (added[0] || el), 'vx:swapped', { nodes: added });
      }
      if (el.hasAttribute('data-close')) { var cd = el.getAttribute('data-close') ? $(el.getAttribute('data-close')) : el.closest('dialog'); if (cd && cd.open) { if (cd.classList.contains('vx-drawer')) closeDrawer(cd); else cd.close(); } }
      emit(el, 'vx:ajaxsuccess', { status: res.status, data: d });
      if (obj && obj.reload) root.location.reload();
      else if (redirect) { try { var ru = new URL(redirect, root.location.href); if (ru.origin === root.location.origin) root.location.assign(ru.href); } catch (e) { /* bad url */ } }
    }).catch(function (err) {
      if (err && err.name === 'AbortError') return;
      emit(el, 'vx:ajaxerror', { status: 0, message: 'Network error' }); if (!el.hasAttribute('data-quiet') && root.VXUI) VXUI.toast('Network error. Check your connection.', { type: 'danger' });
    }).then(function () { busy(false); emit(el, 'vx:ajaxend', {}); });
  }
  function init_mount(node) { try { init(node); } catch (e) { /* mount is best effort */ } }

  register(AJAX_SEL, function (el) {
    var trig = (el.getAttribute('data-trigger') || (el.tagName === 'FORM' ? 'submit' : /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) ? 'change' : 'click')).trim(), parts = trig.split(':'), kind = parts[0], arg = parts[1], cleanups = [];
    function run(e) { if (e && e.preventDefault && (kind === 'submit' || kind === 'click')) e.preventDefault(); request(el, e); }
    function on(t, fn) { el.addEventListener(t, fn); cleanups.push(function () { el.removeEventListener(t, fn); }); }
    function debounce(fn, ms) { var t; return function (e) { clearTimeout(t); t = setTimeout(function () { fn(e); }, ms); }; }
    if (kind === 'load') setTimeout(function () { if (el.isConnected) request(el); }, 0);
    else if (kind === 'every') {
      var ms = /ms$/.test(arg || '') ? parseInt(arg, 10) : parseFloat(arg) * 1000; if (!(ms >= 200)) ms = 5000;
      var t = setInterval(function () { if (!el.isConnected) { clearInterval(t); return; } if (!doc.hidden) request(el); }, ms); cleanups.push(function () { clearInterval(t); }); if (!el.hasAttribute('data-no-initial')) request(el);
    } else if (kind === 'revealed') {
      if (root.IntersectionObserver) { var io = new IntersectionObserver(function (en) { if (en.some(function (x) { return x.isIntersecting; })) { io.disconnect(); request(el); } }); io.observe(el); cleanups.push(function () { io.disconnect(); }); } else request(el);
    } else if (kind === 'input' || kind === 'keyup') on(kind, debounce(run, parseInt(arg || '300', 10)));
    else on(kind, run);
    return function () { cleanups.forEach(function (f) { f(); }); if (el.__vxAbort) el.__vxAbort.abort(); };
  });

  // ---------------- admin shell: sidebar toggle ----------------
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-vx-sidebar-toggle]'); if (!b) { var sh = e.target.closest('.vx-admin-shade'); if (sh) sh.closest('.vx-admin').removeAttribute('data-open'); return; }
    var shell = b.closest('.vx-admin') || $('.vx-admin'); if (!shell) return;
    if (root.matchMedia && root.matchMedia('(max-width: 900px)').matches) { var o = shell.hasAttribute('data-open'); if (o) shell.removeAttribute('data-open'); else shell.setAttribute('data-open', ''); b.setAttribute('aria-expanded', String(!o)); }
    else { var c = shell.hasAttribute('data-collapsed'); if (c) shell.removeAttribute('data-collapsed'); else shell.setAttribute('data-collapsed', ''); b.setAttribute('aria-expanded', String(c)); try { localStorage.setItem('vx-sidebar', c ? '0' : '1'); } catch (er) { /* private mode */ } }
  });
  register('.vx-admin', function (shell) {
    try { if (localStorage.getItem('vx-sidebar') === '1' && !(root.matchMedia && root.matchMedia('(max-width: 900px)').matches)) shell.setAttribute('data-collapsed', ''); } catch (e) { /* private mode */ }
    if (!$('.vx-admin-shade', shell)) shell.appendChild(h('div', { class: 'vx-admin-shade', 'aria-hidden': 'true' }));
    var esc = function (e) { if (e.key === 'Escape') shell.removeAttribute('data-open'); }; doc.addEventListener('keydown', esc); return function () { doc.removeEventListener('keydown', esc); };
  });

  // =========================================================================
  // EVENT CALENDAR  <div data-vx-calendar data-events='[{"date":"2026-12-14","title":"Exam","color":"danger"}]' [data-week-start="1"]>
  // Events can span days: {"date":"…","end":"…"}. Events: vx:daypick {date}, vx:eventclick {event}.
  // =========================================================================
  register('[data-vx-calendar]', function (el) {
    var D = el.dataset, locale = D.locale || undefined, ws = D.weekStart !== undefined ? +D.weekStart : 1;
    var events = json(D.events, []), view = parseISO(D.date) || new Date(), selected = null, MAXV = +(D.maxVisible || 3);
    function byDay() {
      var m = {};
      events.forEach(function (ev, idx) {
        var s = parseISO(ev.date), e = parseISO(ev.end || ev.date) || s; if (!s) return;
        for (var d = s, n = 0; d <= e && n < 62; d = addDays(d, 1), n++) { (m[iso(d)] = m[iso(d)] || []).push({ ev: ev, idx: idx }); }
      });
      return m;
    }
    function render(focusKey) {
      el.innerHTML = '';
      el.classList.add('vx-eventcal');
      var days = monthGrid(view.getFullYear(), view.getMonth(), ws), map = byDay(), today = new Date();
      el.appendChild(h('div', { class: 'vx-eventcal-head' }, [
        h('div', { class: 'vx-eventcal-title', 'aria-live': 'polite', text: monthName(view, locale) + ' ' + view.getFullYear() }),
        h('div', { class: 'vx-eventcal-nav' }, [
          h('button', { type: 'button', class: 'vx-btn vx-btn-outline vx-btn-sm', 'data-nav': 'today', text: 'Today' }),
          h('button', { type: 'button', class: 'vx-btn vx-btn-ghost vx-btn-sm vx-btn-icon', 'data-nav': '-1', 'aria-label': 'Previous month', html: icon('left') }),
          h('button', { type: 'button', class: 'vx-btn vx-btn-ghost vx-btn-sm vx-btn-icon', 'data-nav': '1', 'aria-label': 'Next month', html: icon('right') })
        ])
      ]));
      var grid = h('div', { class: 'vx-eventcal-grid', role: 'grid' });
      weekdayNames(locale, ws).forEach(function (n) { grid.appendChild(h('div', { class: 'vx-eventcal-wd', role: 'columnheader', text: n })); });
      var fk = focusKey || (sameDay(view, today) ? iso(today) : iso(new Date(view.getFullYear(), view.getMonth(), 1)));
      days.forEach(function (d) {
        var key = iso(d), list = map[key] || [], out = d.getMonth() !== view.getMonth();
        var cell = h('div', { class: 'vx-eventcal-cell' + (out ? ' is-out' : '') + (sameDay(d, today) ? ' is-today' : '') + (key === selected ? ' is-selected' : ''), role: 'gridcell', 'data-date': key, tabindex: key === fk ? '0' : '-1',
          'aria-label': new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(d) + (list.length ? ', ' + list.length + ' event' + (list.length > 1 ? 's' : '') : '') });
        cell.appendChild(h('span', { class: 'vx-eventcal-num', text: String(d.getDate()) }));
        list.slice(0, MAXV).forEach(function (o) { cell.appendChild(h('button', { type: 'button', class: 'vx-event vx-event-' + (o.ev.color || 'primary'), 'data-ev': o.idx, tabindex: '-1', title: o.ev.title, text: o.ev.title })); });
        if (list.length > MAXV) cell.appendChild(h('span', { class: 'vx-event-more', text: '+' + (list.length - MAXV) + ' more' }));
        grid.appendChild(cell);
      });
      el.appendChild(grid);
      if (focusKey) { var f = $('[data-date="' + focusKey + '"]', el); if (f) f.focus(); }
    }
    el.addEventListener('click', function (e) {
      var nav = e.target.closest('[data-nav]');
      if (nav) { view = nav.dataset.nav === 'today' ? new Date() : addMonths(new Date(view.getFullYear(), view.getMonth(), 1), +nav.dataset.nav); render(); return; }
      var ev = e.target.closest('[data-ev]');
      if (ev) { emit(el, 'vx:eventclick', { event: events[+ev.dataset.ev] }); return; }
      var c = e.target.closest('[data-date]');
      if (c) { selected = c.dataset.date; $$('.vx-eventcal-cell', el).forEach(function (x) { x.classList.toggle('is-selected', x === c); }); emit(el, 'vx:daypick', { date: c.dataset.date, events: (byDay()[c.dataset.date] || []).map(function (o) { return o.ev; }) }); }
    });
    el.addEventListener('keydown', function (e) {
      var c = e.target.closest('.vx-eventcal-cell'); if (!c || e.target !== c) return;
      var d = parseISO(c.dataset.date), n = null;
      if (e.key === 'ArrowLeft') n = addDays(d, -1); else if (e.key === 'ArrowRight') n = addDays(d, 1); else if (e.key === 'ArrowUp') n = addDays(d, -7); else if (e.key === 'ArrowDown') n = addDays(d, 7);
      else if (e.key === 'PageUp') n = addMonths(d, -1); else if (e.key === 'PageDown') n = addMonths(d, 1);
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); return; }
      if (n) { e.preventDefault(); view = new Date(n); render(iso(n)); }
    });
    el.__vxCal = { setEvents: function (list) { events = list; render(); }, addEvent: function (ev) { events.push(ev); render(); } };
    render();
  });

  // =========================================================================
  // GANTT  <div data-vx-gantt data-tasks='[{"name":"Design","start":"2026-12-01","end":"2026-12-08","progress":60,"color":"primary"}]' [data-day-width="30"]>
  // Drag a bar to move it, drag its right edge to resize.  Event: vx:gantt-change {task, index}
  // =========================================================================
  register('[data-vx-gantt]', function (el) {
    var tasks = json(el.dataset.tasks, []), DW = +(el.dataset.dayWidth || 30), ROW = 40, locale = el.dataset.locale || undefined;
    function draw() {
      el.innerHTML = ''; el.classList.add('vx-gantt');
      var ts = tasks.map(function (t) { return { s: parseISO(t.start), e: parseISO(t.end) }; }).filter(function (x) { return x.s && x.e; });
      if (!ts.length) { el.appendChild(h('p', { class: 'vx-gantt-empty', text: 'No tasks' })); return; }
      var min = ts.reduce(function (a, x) { return x.s < a ? x.s : a; }, ts[0].s), max = ts.reduce(function (a, x) { return x.e > a ? x.e : a; }, ts[0].e);
      var rs = addDays(min, -2), re = addDays(max, 3), total = dayDiff(rs, re) + 1, width = total * DW, today = new Date();
      var names = h('div', { class: 'vx-gantt-names' }, [h('div', { class: 'vx-gantt-corner', text: el.dataset.title || 'Task' })]);
      var scroll = h('div', { class: 'vx-gantt-scroll', tabindex: '0', role: 'region', 'aria-label': 'Gantt timeline' });
      var inner = h('div', { class: 'vx-gantt-inner' }); inner.style.width = width + 'px'; inner.style.setProperty('--dw', DW + 'px');
      var months = h('div', { class: 'vx-gantt-months' }), dayRow = h('div', { class: 'vx-gantt-days' });
      for (var i = 0, mStart = 0, mCur = null; i <= total; i++) {
        var d = addDays(rs, i), key = i < total ? d.getFullYear() * 12 + d.getMonth() : null;
        if (mCur !== null && key !== mCur) { var md = addDays(rs, mStart); var lab = h('span', { class: 'vx-gantt-month', text: monthName(md, locale) + ' ' + md.getFullYear() }); lab.style.width = (i - mStart) * DW + 'px'; months.appendChild(lab); mStart = i; }
        mCur = key; if (i === total) break;
        dayRow.appendChild(h('span', { class: 'vx-gantt-day' + (d.getDay() === 0 || d.getDay() === 6 ? ' is-weekend' : '') + (sameDay(d, today) ? ' is-today' : ''), text: String(d.getDate()) }));
      }
      inner.appendChild(h('div', { class: 'vx-gantt-head' }, [months, dayRow]));
      var body = h('div', { class: 'vx-gantt-body' }); body.style.height = tasks.length * ROW + 'px';
      for (var w = 0; w < total; w++) { var wd = addDays(rs, w); if (wd.getDay() === 0 || wd.getDay() === 6) { var st = h('span', { class: 'vx-gantt-weekend' }); st.style.left = w * DW + 'px'; st.style.width = DW + 'px'; body.appendChild(st); } }
      var td = dayDiff(rs, today); if (td >= 0 && td < total) { var tl = h('span', { class: 'vx-gantt-today', 'aria-hidden': 'true' }); tl.style.left = td * DW + DW / 2 + 'px'; body.appendChild(tl); }
      tasks.forEach(function (t, idx) {
        names.appendChild(h('div', { class: 'vx-gantt-name', title: t.name, text: t.name }));
        var s = parseISO(t.start), e = parseISO(t.end); if (!s || !e) return;
        var left = dayDiff(rs, s) * DW, w2 = (dayDiff(s, e) + 1) * DW;
        var bar = h('div', { class: 'vx-gantt-bar vx-gantt-' + (t.color || 'primary'), 'data-i': idx, tabindex: '0', role: 'img', 'aria-label': t.name + ', ' + t.start + ' to ' + t.end + (t.progress !== undefined ? ', ' + t.progress + '% complete' : '') });
        bar.style.left = left + 'px'; bar.style.width = w2 + 'px'; bar.style.top = idx * ROW + 8 + 'px';
        if (t.progress !== undefined) { var pf = h('span', { class: 'vx-gantt-progress' }); pf.style.width = Math.max(0, Math.min(100, t.progress)) + '%'; bar.appendChild(pf); }
        bar.appendChild(h('span', { class: 'vx-gantt-label' + (t.progress < 35 ? ' is-dark' : ''), text: t.progress !== undefined ? t.progress + '%' : '' }));
        bar.appendChild(h('span', { class: 'vx-gantt-grip', 'aria-hidden': 'true' }));
        body.appendChild(bar);
      });
      inner.appendChild(body); scroll.appendChild(inner);
      el.appendChild(names); el.appendChild(scroll);
      if (td >= 0) scroll.scrollLeft = Math.max(0, td * DW - 120);
      body.__rs = rs;
    }
    el.addEventListener('pointerdown', function (e) {
      var bar = e.target.closest('.vx-gantt-bar'); if (!bar) return;
      var idx = +bar.dataset.i, t = tasks[idx], resize = !!e.target.closest('.vx-gantt-grip');
      var x0 = e.clientX, s0 = parseISO(t.start), e0 = parseISO(t.end), moved = 0;
      bar.setPointerCapture(e.pointerId);
      function mv(ev) {
        var dd = Math.round((ev.clientX - x0) / DW); if (dd === moved) return; moved = dd;
        if (resize) { var ne = addDays(e0, dd); if (ne < s0) ne = s0; bar.style.width = (dayDiff(s0, ne) + 1) * DW + 'px'; bar.dataset.ne = iso(ne); }
        else { bar.style.transform = 'translateX(' + dd * DW + 'px)'; bar.dataset.ns = iso(addDays(s0, dd)); bar.dataset.ne = iso(addDays(e0, dd)); }
      }
      function up() {
        bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up);
        if (moved) { if (!resize) t.start = bar.dataset.ns; t.end = bar.dataset.ne; emit(el, 'vx:gantt-change', { task: t, index: idx }); draw(); }
      }
      bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up);
    });
    el.addEventListener('keydown', function (e) {
      var bar = e.target.closest('.vx-gantt-bar'); if (!bar || e.target !== bar) return;
      var idx = +bar.dataset.i, t = tasks[idx], dd = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!dd) return;
      e.preventDefault(); if (e.shiftKey) t.end = iso(addDays(parseISO(t.end), dd)); else { t.start = iso(addDays(parseISO(t.start), dd)); t.end = iso(addDays(parseISO(t.end), dd)); }
      emit(el, 'vx:gantt-change', { task: t, index: idx }); draw(); var nb = $('.vx-gantt-bar[data-i="' + idx + '"]', el); if (nb) nb.focus();
    });
    el.__vxGantt = { setTasks: function (t) { tasks = t; draw(); }, tasks: function () { return tasks; } };
    draw();
  });
  // =========================================================================
  // FX: magnetic buttons, progress rings, FAB speed dial, view transitions
  //   [data-vx-magnetic]   data-strength=".35" data-radius="90"
  //   [data-vx-ring]       data-value=0..100 data-size data-stroke data-color data-label
  //   [data-vx-fab]        .vx-fab-group with .vx-fab-main and .vx-fab-actions
  //   VXPro.transition(fn, type)   [data-vx-transition="fade|blur|slide|slide-back|scale"]
  // =========================================================================
  var fxReduced = function () { return root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  // ---------------- magnetic ----------------
  register('[data-vx-magnetic]', function (el) {
    if (fxReduced()) return;
    var strength = parseFloat(el.getAttribute('data-strength') || '0.35'), radius = parseFloat(el.getAttribute('data-radius') || '90'), raf = 0, last = null;
    function apply() {
      raf = 0; if (!last) { el.style.transform = ''; el.removeAttribute('data-magnet-active'); return; }
      var r = el.getBoundingClientRect(), tx = parseFloat(el.__vxmx || 0), ty = parseFloat(el.__vxmy || 0);
      var cx = r.left - tx + r.width / 2, cy = r.top - ty + r.height / 2, dx = last.x - cx, dy = last.y - cy;
      var reach = Math.max(r.width, r.height) / 2 + radius, d = Math.sqrt(dx * dx + dy * dy);
      if (d > reach) { el.__vxmx = el.__vxmy = 0; el.style.transform = ''; el.removeAttribute('data-magnet-active'); return; }
      el.__vxmx = dx * strength; el.__vxmy = dy * strength; el.setAttribute('data-magnet-active', '');
      el.style.transform = 'translate(' + el.__vxmx.toFixed(1) + 'px,' + el.__vxmy.toFixed(1) + 'px)';
    }
    function move(e) { if (e.pointerType && e.pointerType !== 'mouse') return; last = { x: e.clientX, y: e.clientY }; if (!raf) raf = requestAnimationFrame(apply); }
    function leave() { last = null; el.__vxmx = el.__vxmy = 0; if (!raf) raf = requestAnimationFrame(apply); }
    doc.addEventListener('pointermove', move, { passive: true }); doc.documentElement.addEventListener('pointerleave', leave);
    return function () { doc.removeEventListener('pointermove', move); doc.documentElement.removeEventListener('pointerleave', leave); if (raf) cancelAnimationFrame(raf); el.style.transform = ''; };
  });

  // ---------------- progress ring ----------------
  var SVGNS = 'http://www.w3.org/2000/svg';
  register('[data-vx-ring]', function (el) {
    var svg, bar, label, C = 0, io = null, shown = false;
    function num(a, d) { var v = parseFloat(el.getAttribute(a)); return isNaN(v) ? d : v; }
    function build() {
      var w = num('data-stroke', 8), r = (100 - w) / 2; C = 2 * Math.PI * r;
      el.classList.add('vx-ring'); el.style.setProperty('--vx-ring-w', w);
      if (el.getAttribute('data-size')) el.style.setProperty('--vx-ring-size', el.getAttribute('data-size'));
      if (el.getAttribute('data-color')) el.style.setProperty('--vx-ring-color', el.getAttribute('data-color'));
      el.setAttribute('role', 'progressbar'); el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100');
      if (!el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')) el.setAttribute('aria-label', 'Progress');
      svg = doc.createElementNS(SVGNS, 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('aria-hidden', 'true');
      var track = doc.createElementNS(SVGNS, 'circle'); track.setAttribute('class', 'vx-ring-track'); track.setAttribute('cx', 50); track.setAttribute('cy', 50); track.setAttribute('r', r);
      bar = doc.createElementNS(SVGNS, 'circle'); bar.setAttribute('class', 'vx-ring-bar'); bar.setAttribute('cx', 50); bar.setAttribute('cy', 50); bar.setAttribute('r', r);
      bar.style.strokeDasharray = C; bar.style.strokeDashoffset = C; svg.appendChild(track); svg.appendChild(bar);
      label = h('span', { class: 'vx-ring-label' });
      el.textContent = ''; el.appendChild(svg); el.appendChild(label);
    }
    function paint() {
      var v = Math.max(0, Math.min(100, num('data-value', 0)));
      el.setAttribute('aria-valuenow', String(Math.round(v)));
      var custom = el.getAttribute('data-label'); label.textContent = custom !== null ? custom : Math.round(v) + '%';
      bar.style.strokeDashoffset = shown || !root.IntersectionObserver ? C * (1 - v / 100) : C;
    }
    build();
    if (fxReduced()) { shown = true; bar.style.transition = 'none'; paint(); }
    else if (root.IntersectionObserver) {
      paint(); io = new IntersectionObserver(function (en) { if (!en.some(function (x) { return x.isIntersecting; })) return; io.disconnect(); shown = true; requestAnimationFrame(function () { requestAnimationFrame(paint); }); }); io.observe(el);
    } else { shown = true; paint(); }
    var mo = new MutationObserver(paint); mo.observe(el, { attributes: true, attributeFilter: ['data-value', 'data-label'] });
    return function () { mo.disconnect(); if (io) io.disconnect(); };
  });

  // ---------------- FAB speed dial ----------------
  register('[data-vx-fab]', function (el) {
    el.classList.add('vx-fab-group');
    var main = $('.vx-fab-main', el), acts = $('.vx-fab-actions', el); if (!main || !acts) return;
    var id = acts.id || (acts.id = uid('fab'));
    main.setAttribute('aria-haspopup', 'true'); main.setAttribute('aria-controls', id);
    Array.prototype.forEach.call(acts.children, function (c, i) { c.style.setProperty('--i', i); });
    function set(open, focusMain) {
      if (open) el.setAttribute('data-open', ''); else el.removeAttribute('data-open');
      main.setAttribute('aria-expanded', open ? 'true' : 'false'); if ('inert' in acts) acts.inert = !open;
      acts.setAttribute('aria-hidden', open ? 'false' : 'true'); emit(el, 'vx:fab', { open: open }); if (!open && focusMain) main.focus();
    }
    set(false);
    function onMain() { set(!el.hasAttribute('data-open')); }
    function onDoc(e) { if (el.hasAttribute('data-open') && !el.contains(e.target)) set(false); }
    function onKey(e) { if (e.key === 'Escape' && el.hasAttribute('data-open')) { set(false, true); } }
    function onAct(e) { if (e.target.closest('button,a') && el.hasAttribute('data-open') && !el.hasAttribute('data-keep-open')) set(false); }
    main.addEventListener('click', onMain); doc.addEventListener('click', onDoc); el.addEventListener('keydown', onKey); acts.addEventListener('click', onAct);
    return function () { main.removeEventListener('click', onMain); doc.removeEventListener('click', onDoc); };
  });

  // ---------------- view transitions ----------------
  function transition(fn, type) {
    var html = doc.documentElement;
    if (!doc.startViewTransition || fxReduced()) { fn(); return null; }
    html.setAttribute('data-vx-vt', type || 'fade');
    var t = doc.startViewTransition(fn);
    var done = function () { html.removeAttribute('data-vx-vt'); };
    t.finished.then(done, done); return t;
  }
  // multi-page: remember the type on click, apply it to the old and the new page
  doc.addEventListener('click', function (e) {
    var a = e.target instanceof Element && e.target.closest('a[href][data-vx-transition],[data-vx-transition] a[href]'); if (!a || e.defaultPrevented || e.button) return;
    var host = a.hasAttribute('data-vx-transition') ? a : a.closest('[data-vx-transition]'), type = host.getAttribute('data-vx-transition') || 'fade';
    try { sessionStorage.setItem('vx-vt', type); } catch (x) { }
    doc.documentElement.setAttribute('data-vx-vt', type);
  }, true);
  root.addEventListener('pagereveal', function (e) {
    var type = null; try { type = sessionStorage.getItem('vx-vt'); sessionStorage.removeItem('vx-vt'); } catch (x) { }
    if (!type || !e.viewTransition) return;
    doc.documentElement.setAttribute('data-vx-vt', type);
    var done = function () { doc.documentElement.removeAttribute('data-vx-vt'); }; e.viewTransition.finished.then(done, done);
  });
  root.addEventListener('pageshow', function () { if (!doc.documentElement.hasAttribute('data-vx-vt')) return; setTimeout(function () { doc.documentElement.removeAttribute('data-vx-vt'); }, 600); });
  // =========================================================================
  // DESK: radial context menu, keyboard shortcuts, workspace panels, window manager
    //   VXPro.shortcuts.register('mod+s', fn, {desc, group})   [data-vx-shortcut="mod+s"]
  //   [data-vx-workspace]  draggable/resizable panels, saved layouts (data-persist)
  //   [data-vx-windows]    floating windows: minimize, maximize, snap, restore, taskbar
  // =========================================================================
  var isMac = /Mac|iPhone|iPad/.test((root.navigator && root.navigator.platform) || '');

  // ---------------- keyboard shortcuts ----------------
  var SC = (function () {
    var list = [], seq = [], seqTimer = 0, helpDlg = null;
    var NAMES = { esc: 'escape', space: ' ', spacebar: ' ', del: 'delete', up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright', plus: '+', return: 'enter' };
    function parse(str) {
      return String(str).trim().toLowerCase().split(/\s+/).map(function (step) {
        var parts = step === '+' ? ['+'] : step.split('+'), c = { mod: false, ctrl: false, meta: false, alt: false, shift: false, key: '' };
        parts.forEach(function (p) { if (p === 'mod' || p === 'cmd') c.mod = true; else if (p === 'ctrl' || p === 'control') c.ctrl = true; else if (p === 'meta' || p === 'win') c.meta = true; else if (p === 'alt' || p === 'option') c.alt = true; else if (p === 'shift') c.shift = true; else c.key = NAMES[p] || p; });
        return c;
      });
    }
    function stepMatch(c, e) {
      var k = (e.key || '').toLowerCase(); if (k !== c.key) { if (!(c.key.length === 1 && e.code && e.code.toLowerCase() === 'key' + c.key && (e.altKey))) return false; }
      if (c.mod) { if (!(e.ctrlKey || e.metaKey)) return false; } else if (c.ctrl !== e.ctrlKey || c.meta !== e.metaKey) return false;
      if (c.alt !== e.altKey) return false;
      var symbol = c.key.length === 1 && !/[a-z0-9]/.test(c.key);
      if (!symbol && c.shift !== e.shiftKey) return false;
      return true;
    }
    function typing(t) { return t && t.closest && t.closest('input:not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select,[contenteditable=""],[contenteditable="true"]'); }
    function pretty(str) {
      return parse(str).map(function (c) { var o = []; if (c.mod) o.push(isMac ? '⌘' : 'Ctrl'); if (c.ctrl) o.push('Ctrl'); if (c.meta) o.push(isMac ? '⌘' : 'Win'); if (c.alt) o.push(isMac ? '⌥' : 'Alt'); if (c.shift) o.push(isMac ? '⇧' : 'Shift'); var k = c.key; o.push(k === 'escape' ? 'Esc' : k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1).replace('arrow', '')); return o; });
    }
    function onKey(e) {
      if (e.defaultPrevented || e.isComposing) return;
      if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
      var inField = typing(e.target), hit = null;
      var cand = list.filter(function (s) { return !s.info; });
      // sequences first
      if (seq.length) {
        var next = seq.concat([e]);
        var full = cand.filter(function (s) { return s.steps.length === next.length && s.steps.every(function (c, i) { return stepMatch(c, next[i]); }); })[0];
        if (full && (!inField || full.global)) { e.preventDefault(); seq = []; clearTimeout(seqTimer); full.fn(e); return; }
        var partial = cand.some(function (s) { return s.steps.length > next.length && next.every(function (ev, i) { return stepMatch(s.steps[i], ev); }); });
        if (partial) { seq = next; clearTimeout(seqTimer); seqTimer = setTimeout(function () { seq = []; }, 1000); return; }
        seq = [];
      }
      cand.forEach(function (s) {
        if (hit) return;
        var c = s.steps[0], modded = c.mod || c.ctrl || c.meta || c.alt || c.key === 'escape';
        if (inField && !modded && !s.global) return;
        if (s.steps.length === 1) { if (stepMatch(c, e)) hit = s; }
      });
      if (hit) { if (hit.prevent !== false) e.preventDefault(); hit.fn(e); return; }
      var starts = cand.some(function (s) { var c = s.steps[0]; return s.steps.length > 1 && !(inField && !s.global) && stepMatch(c, e); });
      if (starts) { seq = [e]; clearTimeout(seqTimer); seqTimer = setTimeout(function () { seq = []; }, 1000); }
    }
    doc.addEventListener('keydown', onKey);
    function register(combo, fn, o) {
      o = o || {}; var s = { combo: combo, steps: parse(combo), fn: fn, desc: o.desc || '', group: o.group || 'General', global: !!o.global, info: !!o.info, prevent: o.preventDefault };
      list.push(s); return function () { var i = list.indexOf(s); if (i >= 0) list.splice(i, 1); };
    }
    function all() {
      var out = list.filter(function (s) { return s.desc; }).slice();
      if (!out.some(function (s) { return s.combo === 'esc'; })) out.push({ combo: 'esc', desc: 'Close dialog or menu', group: 'General' });
      if ($('dialog[data-vx-command]') && !out.some(function (s) { return s.combo === 'mod+k'; })) out.push({ combo: 'mod+k', desc: 'Open command palette', group: 'General' });
      return out;
    }
    function help() {
      if (helpDlg && helpDlg.open) return;
      if (!helpDlg) { helpDlg = h('dialog', { class: 'vx-modal vx-shortcuts', 'aria-labelledby': 'vx-sc-title' }); doc.body.appendChild(helpDlg); helpDlg.addEventListener('click', function (e) { if (e.target === helpDlg || e.target.closest('[data-close]')) helpDlg.close(); }); }
      helpDlg.textContent = '';
      var groups = {}; all().forEach(function (s) { (groups[s.group] = groups[s.group] || []).push(s); });
      var body = h('div', { class: 'vx-shortcuts-body' });
      Object.keys(groups).forEach(function (g) {
        var sec = h('section', {}, [h('h3', { class: 'vx-shortcuts-group', text: g })]);
        groups[g].forEach(function (s) {
          var keys = h('span', { class: 'vx-shortcuts-keys' });
          pretty(s.combo).forEach(function (step, si) { if (si) keys.appendChild(doc.createTextNode(' then ')); step.forEach(function (k, ki) { if (ki) keys.appendChild(doc.createTextNode(' + ')); keys.appendChild(h('kbd', { class: 'vx-kbd', text: k })); }); });
          sec.appendChild(h('div', { class: 'vx-shortcuts-row' }, [h('span', { text: s.desc }), keys]));
        }); body.appendChild(sec);
      });
      helpDlg.appendChild(h('div', { class: 'vx-shortcuts-head' }, [h('h2', { id: 'vx-sc-title', text: 'Keyboard shortcuts' }), h('button', { type: 'button', class: 'vx-btn vx-btn-sm', 'data-close': '', 'aria-label': 'Close', text: 'Close' })]));
      helpDlg.appendChild(body); helpDlg.showModal(); emit(doc, 'vx:shortcuts-help', {});
    }
    register('mod+/', help, { desc: 'Show keyboard shortcuts', global: true });
    register('?', help, { desc: 'Show keyboard shortcuts', group: 'General' });
    return { register: register, parse: parse, pretty: pretty, help: help, list: all };
  })();
  register('[data-vx-shortcut]', function (el) {
    var combo = el.getAttribute('data-vx-shortcut'), desc = el.getAttribute('data-shortcut-desc') || el.getAttribute('aria-label') || el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), group = el.getAttribute('data-shortcut-group') || 'Page';
    return SC.register(combo, function () {
      if (el.disabled || !el.isConnected) return;
      if (el.getAttribute('data-shortcut-action') === 'focus' || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && el.type !== 'checkbox' && el.type !== 'button') { el.focus(); if (el.select) try { el.select(); } catch (e) { } } else el.click();
    }, { desc: desc, group: group, global: el.hasAttribute('data-shortcut-global') });
  });

  // ---------------- workspace panels and window manager ----------------
  function Desk(el, windows) {
    var self = this, persist = el.getAttribute('data-persist'), grid = parseInt(el.getAttribute('data-grid') || (windows ? '1' : '16'), 10) || 1, zTop = 10, wins = {}, order = [], taskbar = null;
    var KEY = persist ? 'vx-desk:' + persist : null;
    el.classList.add('vx-desk'); if (windows) el.classList.add('vx-desk-windows');
    if (windows) { taskbar = h('div', { class: 'vx-taskbar', role: 'toolbar', 'aria-label': 'Open windows' }); el.appendChild(taskbar); }
    function sn(v) { return grid > 1 ? Math.round(v / grid) * grid : Math.round(v); }
    function box() { return { w: el.clientWidth, h: el.clientHeight - (taskbar ? taskbar.offsetHeight : 0) }; }
    function rect(w) { return { x: parseFloat(w.el.style.left) || 0, y: parseFloat(w.el.style.top) || 0, w: parseFloat(w.el.style.width) || w.el.offsetWidth, h: parseFloat(w.el.style.height) || w.el.offsetHeight }; }
    function put(w, r) { var s = w.el.style; s.left = r.x + 'px'; s.top = r.y + 'px'; s.width = r.w + 'px'; s.height = r.h + 'px'; }
    function focus(id) { var w = wins[id]; if (!w) return; w.el.style.zIndex = ++zTop; $$('.vx-win', el).forEach(function (x) { x.classList.toggle('is-active', x === w.el); }); }
    function layoutObj() { var o = {}; order.forEach(function (id) { var w = wins[id], r = w.state === 'max' && w.prev ? w.prev : rect(w); o[id] = { x: r.x, y: r.y, w: r.w, h: r.h, z: parseInt(w.el.style.zIndex, 10) || 0, state: w.state }; }); return o; }
    function save() { var l = layoutObj(); if (KEY) try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { } emit(el, 'vx:layout', { layout: l }); return l; }
    function setState(w, st) {
      var b = box(); if (w.state === st) return;
      if (w.state === 'normal') w.prev = rect(w);
      w.state = st; w.el.setAttribute('data-state', st); w.el.hidden = st === 'min';
      if (st === 'max') put(w, { x: 0, y: 0, w: b.w, h: b.h });
      else if (st === 'normal' && w.prev) put(w, w.prev);
      if (w.tb) { w.tb.setAttribute('aria-pressed', st === 'min' ? 'false' : 'true'); w.tb.classList.toggle('is-min', st === 'min'); }
      if (w.maxBtn) { w.maxBtn.setAttribute('aria-label', st === 'max' ? 'Restore' : 'Maximize'); w.maxBtn.textContent = st === 'max' ? '❐' : '□'; }
      emit(el, 'vx:window', { id: w.id, action: st === 'normal' ? 'restore' : st === 'min' ? 'minimize' : 'maximize' }); save();
    }
    function snapTo(w, side) {
      var b = box(); if (w.state === 'normal') w.prev = rect(w); w.state = 'snap'; w.el.setAttribute('data-state', 'snap');
      var r = side === 'left' ? { x: 0, y: 0, w: Math.floor(b.w / 2), h: b.h } : side === 'right' ? { x: Math.floor(b.w / 2), y: 0, w: Math.ceil(b.w / 2), h: b.h } : { x: 0, y: 0, w: b.w, h: b.h };
      if (side === 'top') { w.state = 'normal'; w.el.setAttribute('data-state', 'normal'); setState(w, 'max'); return; }
      put(w, r); emit(el, 'vx:window', { id: w.id, action: 'snap-' + side }); save();
    }
    function unsnap(w) { if (w.state === 'snap' || w.state === 'max') { var p = w.prev; w.state = 'normal'; w.el.setAttribute('data-state', 'normal'); if (w.maxBtn) { w.maxBtn.setAttribute('aria-label', 'Maximize'); w.maxBtn.textContent = '□'; } return p; } return null; }
    function wire(w) {
      var bar = w.bar, winEl = w.el;
      winEl.addEventListener('pointerdown', function () { focus(w.id); }, true);
      bar.addEventListener('pointerdown', function (e) {
        if (e.button || e.target.closest('button')) return; e.preventDefault();
        var r = rect(w), b0 = box(), px = e.clientX, py = e.clientY, moved = false, id = e.pointerId, ratio = (px - el.getBoundingClientRect().left - r.x) / Math.max(1, r.w);
        try { bar.setPointerCapture(id); } catch (x) { }
        function mv(ev) {
          var dx = ev.clientX - px, dy = ev.clientY - py; if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
          if (!moved) { moved = true; var pv = unsnap(w); if (pv) { r = { x: 0, y: 0, w: pv.w, h: pv.h }; var cr = el.getBoundingClientRect(); r.x = (px - cr.left) - pv.w * ratio; r.y = 0; px = ev.clientX; py = ev.clientY; dx = dy = 0; put(w, r); } winEl.classList.add('is-dragging'); }
          var nx = r.x + dx, ny = r.y + dy; nx = Math.max(-r.w + 80, Math.min(b0.w - 80, nx)); ny = Math.max(0, Math.min(b0.h - 30, ny));
          winEl.style.left = sn(nx) + 'px'; winEl.style.top = sn(ny) + 'px';
          if (windows) { var cr2 = el.getBoundingClientRect(), side = ev.clientX - cr2.left < 8 ? 'left' : ev.clientX - cr2.left > b0.w - 8 ? 'right' : ev.clientY - cr2.top < 8 ? 'top' : null; self.snapHint(side); w.hint = side; }
        }
        function up() {
          bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); try { bar.releasePointerCapture(id); } catch (x) { }
          winEl.classList.remove('is-dragging'); self.snapHint(null);
          if (moved) { if (windows && w.hint) { if (w.state === 'normal') w.prev = w.prev || r; var sd = w.hint; w.hint = null; snapTo(w, sd); } else save(); }
        }
        bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
      });
      if (windows) bar.addEventListener('dblclick', function (e) { if (e.target.closest('button')) return; setState(w, w.state === 'max' ? 'normal' : 'max'); });
      var rs = w.rs; if (rs) rs.addEventListener('pointerdown', function (e) {
        if (e.button) return; e.preventDefault(); e.stopPropagation(); var r = rect(w), px = e.clientX, py = e.clientY, id = e.pointerId, minw = parseInt(winEl.getAttribute('data-min-w') || '160', 10), minh = parseInt(winEl.getAttribute('data-min-h') || '90', 10);
        try { rs.setPointerCapture(id); } catch (x) { }
        if (w.state !== 'normal') { w.state = 'normal'; winEl.setAttribute('data-state', 'normal'); }
        function mv(ev) { var b = box(); winEl.style.width = Math.min(b.w - r.x, Math.max(minw, sn(r.w + ev.clientX - px))) + 'px'; winEl.style.height = Math.min(b.h - r.y, Math.max(minh, sn(r.h + ev.clientY - py))) + 'px'; }
        function up() { rs.removeEventListener('pointermove', mv); rs.removeEventListener('pointerup', up); rs.removeEventListener('pointercancel', up); save(); }
        rs.addEventListener('pointermove', mv); rs.addEventListener('pointerup', up); rs.addEventListener('pointercancel', up);
      });
      bar.addEventListener('keydown', function (e) {
        var step = e.altKey ? 1 : (grid > 1 ? grid : 10), r = rect(w), d = null;
        if (e.key === 'ArrowLeft') d = [-step, 0]; else if (e.key === 'ArrowRight') d = [step, 0]; else if (e.key === 'ArrowUp') d = [0, -step]; else if (e.key === 'ArrowDown') d = [0, step];
        if (!d || w.state === 'max') return; e.preventDefault(); unsnap(w); var b = box();
        if (e.shiftKey) { winEl.style.width = Math.max(160, Math.min(b.w - r.x, r.w + d[0])) + 'px'; winEl.style.height = Math.max(90, Math.min(b.h - r.y, r.h + d[1])) + 'px'; }
        else { winEl.style.left = Math.max(-r.w + 80, Math.min(b.w - 80, r.x + d[0])) + 'px'; winEl.style.top = Math.max(0, Math.min(b.h - 30, r.y + d[1])) + 'px'; }
        save();
      });
    }
    function build(node, o) {
      var id = o.id || node.getAttribute('data-panel') || node.id || uid('win'); if (wins[id]) return wins[id].el;
      var title = o.title || node.getAttribute('data-title') || id, kids = Array.prototype.slice.call(node.childNodes);
      var bar = h('div', { class: 'vx-win-bar', tabindex: '0', role: 'group', 'aria-label': title + ' - arrows move, shift and arrows resize' });
      bar.appendChild(h('span', { class: 'vx-win-title', text: title }));
      var ctl = h('span', { class: 'vx-win-ctl' }), w = { id: id, el: node, bar: bar, state: 'normal', prev: null };
      if (windows) {
        var minB = h('button', { type: 'button', 'aria-label': 'Minimize', text: '–', onclick: function () { setState(w, 'min'); } });
        w.maxBtn = h('button', { type: 'button', 'aria-label': 'Maximize', text: '□', onclick: function () { setState(w, w.state === 'max' ? 'normal' : 'max'); } });
        var clB = h('button', { type: 'button', 'aria-label': 'Close', text: '×', onclick: function () { self.close(id); } });
        ctl.appendChild(minB); ctl.appendChild(w.maxBtn); ctl.appendChild(clB);
      } else if (node.hasAttribute('data-closable')) ctl.appendChild(h('button', { type: 'button', 'aria-label': 'Close', text: '×', onclick: function () { self.close(id); } }));
      bar.appendChild(ctl);
      var body = h('div', { class: 'vx-win-body' }); kids.forEach(function (k) { body.appendChild(k); });
      node.classList.add('vx-win'); node.setAttribute('role', 'group'); node.setAttribute('aria-label', title); node.appendChild(bar); node.appendChild(body);
      w.rs = h('span', { class: 'vx-win-rs', 'aria-hidden': 'true' }); node.appendChild(w.rs);
      if (o.html !== undefined) body.innerHTML = VXPro_sanitize(o.html); else if (o.text !== undefined) body.textContent = o.text; else if (o.node) body.appendChild(o.node);
      wins[id] = w; order.push(id); wire(w);
      if (windows) { w.tb = h('button', { type: 'button', class: 'vx-task', 'aria-pressed': 'true', text: title, onclick: function () { if (w.state === 'min') { setState(w, 'normal'); focus(id); } else if (el.querySelector('.vx-win.is-active') === node) setState(w, 'min'); else focus(id); } }); taskbar.appendChild(w.tb); }
      return node;
    }
    function VXPro_sanitize(html) { return root.VXPro && root.VXPro.sanitize ? root.VXPro.sanitize(html) : String(html).replace(/[<>]/g, ''); }
    this.snapHint = function (side) {
      var hint = $('.vx-snap-hint', el); if (!side) { if (hint) hint.hidden = true; return; }
      if (!hint) { hint = h('div', { class: 'vx-snap-hint', 'aria-hidden': 'true' }); el.appendChild(hint); }
      hint.hidden = false; hint.setAttribute('data-side', side);
    };
    this.windows = function () { return order.slice(); };
    this.open = function (o) {
      o = o || {}; var node = h('div', { class: 'vx-win-new' }), b = box(), n = order.length;
      var id = build(node, o) && node.getAttribute('data-id'); node.classList.remove('vx-win-new');
      var wid = Object.keys(wins).filter(function (k) { return wins[k].el === node; })[0]; node.setAttribute('data-id', wid);
      put(wins[wid], { x: o.x !== undefined ? o.x : 24 + (n % 8) * 28, y: o.y !== undefined ? o.y : 24 + (n % 8) * 28, w: Math.min(o.w || 320, b.w), h: Math.min(o.h || 220, b.h) });
      el.insertBefore(node, taskbar || null); focus(wid); emit(el, 'vx:window', { id: wid, action: 'open' }); save(); return node;
    };
    this.close = function (id) { var w = wins[id]; if (!w) return; var ev = emit(el, 'vx:windowclose', { id: id }); if (ev.defaultPrevented) return; if (w.tb) w.tb.remove(); w.el.remove(); delete wins[id]; order.splice(order.indexOf(id), 1); emit(el, 'vx:window', { id: id, action: 'close' }); save(); };
    this.focus = focus; this.minimize = function (id) { wins[id] && setState(wins[id], 'min'); }; this.maximize = function (id) { wins[id] && setState(wins[id], 'max'); }; this.restore = function (id) { var w = wins[id]; if (w) { setState(w, 'normal'); focus(id); } };
    this.snap = function (id, side) { wins[id] && snapTo(wins[id], side); };
    this.tile = function () {
      var vis = order.filter(function (id) { return wins[id].state !== 'min'; }), b = box(), n = vis.length; if (!n) return;
      var cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), cw = Math.floor(b.w / cols), ch = Math.floor(b.h / rows);
      vis.forEach(function (id, i) { var w = wins[id]; w.state = 'normal'; w.el.setAttribute('data-state', 'normal'); put(w, { x: (i % cols) * cw, y: Math.floor(i / cols) * ch, w: cw, h: ch }); });
      save();
    };
    this.cascade = function () { order.forEach(function (id, i) { var w = wins[id]; if (w.state === 'min') return; w.state = 'normal'; w.el.setAttribute('data-state', 'normal'); put(w, { x: 24 + i * 28, y: 24 + i * 28, w: 320, h: 220 }); focus(id); }); save(); };
    this.layout = layoutObj; this.save = save;
    this.apply = function (l) {
      if (!l) return false; var b = box();
      Object.keys(l).forEach(function (id) {
        var w = wins[id], r = l[id]; if (!w || !r) return;
        put(w, { x: Math.max(0, Math.min(b.w - 40, r.x)), y: Math.max(0, Math.min(b.h - 30, r.y)), w: Math.min(b.w, Math.max(120, r.w)), h: Math.min(b.h, Math.max(70, r.h)) });
        w.el.style.zIndex = r.z || ''; w.state = 'normal'; w.el.setAttribute('data-state', 'normal'); w.el.hidden = false; if (w.tb) w.tb.classList.remove('is-min');
        if (r.state === 'max' || r.state === 'min') { w.prev = rect(w); setState(w, r.state); }
      });
      zTop = Math.max.apply(null, [10].concat(order.map(function (id) { return parseInt(wins[id].el.style.zIndex, 10) || 0; }))); return true;
    };
    function named() { try { return JSON.parse(localStorage.getItem((KEY || 'vx-desk:anon') + ':layouts') || '{}'); } catch (e) { return {}; } }
    this.saveAs = function (name) { var all = named(); all[name] = layoutObj(); try { localStorage.setItem((KEY || 'vx-desk:anon') + ':layouts', JSON.stringify(all)); } catch (e) { } emit(el, 'vx:layouts', { names: Object.keys(all) }); return Object.keys(all); };
    this.applyNamed = function (name) { var all = named(); return all[name] ? (self.apply(all[name]), save(), true) : false; };
    this.names = function () { return Object.keys(named()); };
    this.removeNamed = function (name) { var all = named(); delete all[name]; try { localStorage.setItem((KEY || 'vx-desk:anon') + ':layouts', JSON.stringify(all)); } catch (e) { } };
    this.reset = function () { if (KEY) try { localStorage.removeItem(KEY); } catch (e) { } self.apply(defaults); save(); };
    // initial build
    var defaults = {};
    Array.prototype.slice.call(el.children).forEach(function (c) { if (c === taskbar || !c.hasAttribute('data-panel') && !windows || c.classList.contains('vx-snap-hint')) return; if (windows && !c.hasAttribute('data-panel')) return; build(c, {}); });
    var b = box(), idx = 0;
    order.forEach(function (id) {
      var w = wins[id], n = w.el, x = parseFloat(n.getAttribute('data-x')), y = parseFloat(n.getAttribute('data-y')), ww = parseFloat(n.getAttribute('data-w')), hh = parseFloat(n.getAttribute('data-h'));
      var r = { x: isNaN(x) ? 24 + idx * 28 : x, y: isNaN(y) ? 24 + idx * 28 : y, w: isNaN(ww) ? 320 : ww, h: isNaN(hh) ? 220 : hh }; idx++;
      put(w, r); defaults[id] = { x: r.x, y: r.y, w: r.w, h: r.h, z: 0, state: 'normal' }; w.el.style.zIndex = ++zTop;
    });
    var saved = null; if (KEY) try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
    if (saved) this.apply(saved);
    if (order.length) focus(order[order.length - 1]);
    var ro = root.ResizeObserver ? new ResizeObserver(function () { order.forEach(function (id) { var w = wins[id]; if (w.state === 'max') put(w, { x: 0, y: 0, w: box().w, h: box().h }); else if (w.state === 'snap') return; else { var r = rect(w), bb = box(); if (r.x + 60 > bb.w || r.y + 30 > bb.h) put(w, { x: Math.max(0, Math.min(r.x, bb.w - 60)), y: Math.max(0, Math.min(r.y, bb.h - 30)), w: r.w, h: r.h }); } }); }) : null;
    if (ro) ro.observe(el); this.destroy = function () { if (ro) ro.disconnect(); };
  }
  register('[data-vx-workspace]', function (el) { var d = new Desk(el, false); el.__vxDesk = d; return function () { d.destroy(); delete el.__vxDesk; }; });
  register('[data-vx-windows]', function (el) { var d = new Desk(el, true); el.__vxDesk = d; return function () { d.destroy(); delete el.__vxDesk; }; });
  // =========================================================================
  // RADIAL MENU with five styles
  //   [data-vx-radial='[{"id":"copy","label":"Copy","icon":"copy"}]']  or  data-vx-radial="#menuId"
  //   data-style="pie | liquid | fan | radar | rings"    (rings is used automatically when an item has "sub")
  //   Right-click or long-press, slide to an item and release (or tap it). Arrow keys, Enter, Esc work.
  //   Event: vx:radial {id, label, item, parent}.  API: VXPro.radial.open(x, y, items, trigger, {style}) / .close()
  // =========================================================================
  var RP = {
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    share: '<circle cx="6" cy="12" r="2.2"/><circle cx="18" cy="6" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M8 11l8-4M8 13l8 4"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', pin: '<path d="M12 17v5M8 3h8l-1 7 3 3H6l3-3z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', move: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/>', rename: '<path d="M5 6h14M12 6v13M9 19h6"/>',
    duplicate: '<rect x="4" y="4" width="11" height="11" rx="2"/><rect x="9" y="9" width="11" height="11" rx="2"/>', more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12l5 5 9-10"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', home: '<path d="M4 11l8-7 8 7v9H4z"/>', bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    refresh: '<path d="M20 11A8 8 0 0 0 5 8M4 4v4h4M4 13a8 8 0 0 0 15 3M20 20v-4h-4"/>', print: '<path d="M7 9V4h10v5M7 17H5v-6h14v6h-2M7 14h10v6H7z"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'
  };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rIconH(it, size) { // html context
    var n = it.icon; if (n && RP[n]) return '<svg class="vxr-ic" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' + RP[n] + '</svg>';
    return '<span class="vxr-ic-t s' + size + '" aria-hidden="true">' + esc(n || (it.label || '?').charAt(0).toUpperCase()) + '</span>';
  }
  function rIconS(it, size, cx, cy) { // svg context
    var n = it.icon; if (n && RP[n]) return '<svg class="vxr-ic" x="' + (cx - size / 2).toFixed(1) + '" y="' + (cy - size / 2).toFixed(1) + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' + RP[n] + '</svg>';
    return '<text class="vxr-ic-t" x="' + cx.toFixed(1) + '" y="' + cy.toFixed(1) + '" text-anchor="middle" dominant-baseline="central" font-size="' + Math.round(size * .85) + '" fill="currentColor">' + esc(n || (it.label || '?').charAt(0).toUpperCase()) + '</text>';
  }
  var RD = Math.PI / 180;
  function rAng(dx, dy) { return (Math.atan2(dx, -dy) / RD + 360) % 360; }
  function rPol(r, a, o) { o = o || 0; return [o + r * Math.sin(a * RD), o - r * Math.cos(a * RD)]; }
  function rWedge(r0, r1, a0, a1, o) {
    var A = rPol(r1, a0, o), B = rPol(r1, a1, o), C = rPol(r0, a1, o), D = rPol(r0, a0, o), lg = (a1 - a0) > 180 ? 1 : 0;
    return 'M' + A[0].toFixed(2) + ' ' + A[1].toFixed(2) + 'A' + r1 + ' ' + r1 + ' 0 ' + lg + ' 1 ' + B[0].toFixed(2) + ' ' + B[1].toFixed(2) + 'L' + C[0].toFixed(2) + ' ' + C[1].toFixed(2) + 'A' + r0 + ' ' + r0 + ' 0 ' + lg + ' 0 ' + D[0].toFixed(2) + ' ' + D[1].toFixed(2) + 'Z';
  }
  var NSV = 'http://www.w3.org/2000/svg';
  // Inline style="" attributes are blocked by strict CSP (e.g. Claude artifacts), so generated markup carries data-sv and styles are applied through the CSSOM.
  function applyVars(scope) { $$('[data-sv]', scope).forEach(function (el) { el.getAttribute('data-sv').split(';').forEach(function (d) { var i = d.indexOf(':'); if (i > 0) el.style.setProperty(d.slice(0, i).trim(), d.slice(i + 1).trim()); }); el.removeAttribute('data-sv'); }); }
  function svgG(html) { var g = doc.createElementNS(NSV, 'g'); g.innerHTML = html; applyVars(g); return g; }
  var RS = {};

  RS.pie = { R: 150, build: function (root, items, ctx) {
    var n = items.length, step = 360 / n, gap = 3, id = uid('rg'), s = '<svg viewBox="0 0 340 340" aria-hidden="true"><defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="sa"/><stop offset="1" class="sb"/></linearGradient><linearGradient id="' + id + 'd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7a8f"/><stop offset="1" stop-color="#ff2d6f"/></linearGradient></defs>';
    items.forEach(function (it, i) { var a0 = i * step - step / 2 + gap / 2, a1 = i * step + step / 2 - gap / 2, m = rPol(1, i * step), ip = rPol(88, i * step, 170);
      s += '<g class="a w' + (it.danger ? ' del' : '') + (it.disabled ? ' dis' : '') + '" data-sv="--i:' + i + ';--ga:url(#' + id + 'a);--gd:url(#' + id + 'd)"><g class="h" data-sv="--tx:' + (m[0] * 9).toFixed(1) + 'px;--ty:' + (m[1] * 9).toFixed(1) + 'px"><path d="' + rWedge(46, 126, a0, a1, 170) + '"/><g class="wi">' + rIconS(it, 24, ip[0], ip[1]) + '</g></g></g>'; });
    root.innerHTML = '<div class="disc"></div>' + s + '</svg><div class="ctr"><div class="big"></div><div class="lbl"></div><div class="tip">slide &amp; release</div></div>'; applyVars(root);
    var big = $('.big', root), lbl = $('.lbl', root), tip = $('.tip', root), ws = $$('.w', root); big.innerHTML = rIconH({ icon: 'more' }, 34);
    return { pos: function (i) { return rPol(88, i * step); },
      hit: function (dx, dy) { var d = Math.hypot(dx, dy); if (d < 34 || d > 190) return null; return { i: Math.round(rAng(dx, dy) / step) % n }; },
      hover: function (h) { ws.forEach(function (w, i) { w.classList.toggle('on', !!h && h.i === i); }); if (h) { big.innerHTML = rIconH(items[h.i], 34); lbl.textContent = items[h.i].label || ''; tip.textContent = 'release'; } else { big.innerHTML = rIconH({ icon: 'more' }, 34); lbl.textContent = ''; tip.textContent = 'slide & release'; } } };
  } };

  RS.liquid = { R: 150, build: function (root, items) {
    var n = items.length, R = 98, cols = [['#7c5cff', '#22d3ee'], ['#22d3ee', '#34d399'], ['#f472b6', '#7c5cff'], ['#fbbf24', '#f472b6'], ['#34d399', '#22d3ee'], ['#fb7185', '#f43f5e']], pos = [];
    var fid = uid('goo'), defs = '<svg class="vxr-defs" width="0" height="0" aria-hidden="true"><defs><filter id="' + fid + '"><feGaussianBlur in="SourceGraphic" stdDeviation="8" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"/></filter></defs></svg>';
    root.insertAdjacentHTML('beforeend', defs);
    var goo = h('div', { class: 'goo' }), icons = h('div', { class: 'icl' }), core = h('div', { class: 'blob core' }), blobs = [], bubs = [];
    goo.style.filter = 'url(#' + fid + ')'; goo.appendChild(core);
    items.forEach(function (it, i) { var p = rPol(R, i * 360 / n); pos.push(p); var c = it.danger ? ['#fb7185', '#f43f5e'] : cols[i % 6];
      var b = h('div', { class: 'blob' }); b.style.setProperty('--i', i); b.style.setProperty('--c1', c[0]); b.style.setProperty('--c2', c[1]); b.style.transform = 'translate(0,0) scale(.3)'; goo.appendChild(b); blobs.push(b);
      var u = h('div', { class: 'bub', html: rIconH(it, 24) }); u.style.setProperty('--i', i); u.style.transform = 'translate(0,0) scale(.3)'; icons.appendChild(u); bubs.push(u); });
    var ci = h('div', { class: 'core-ic', html: rIconH({ icon: 'more' }, 26) }), chip = h('div', { class: 'chip' });
    root.appendChild(goo); root.appendChild(icons); root.appendChild(ci); root.appendChild(chip);
    core.style.transform = 'scale(0)'; requestAnimationFrame(function () { requestAnimationFrame(function () { core.style.transform = 'scale(1)'; blobs.forEach(function (b, i) { b.style.transform = 'translate(' + pos[i][0] + 'px,' + pos[i][1] + 'px) scale(1)'; }); bubs.forEach(function (u, i) { u.classList.add('in'); u.style.transform = 'translate(' + pos[i][0] + 'px,' + pos[i][1] + 'px) scale(1)'; }); }); });
    setTimeout(function () { blobs.concat(bubs).forEach(function (x) { x.classList.add('fast'); }); }, 700);
    return { pos: function (i) { return pos[i]; },
      hit: function (dx, dy) { blobs.forEach(function (b, i) { var d = Math.hypot(dx - pos[i][0], dy - pos[i][1]), sc = 1 + .6 * Math.max(0, 1 - d / 85), t = 'translate(' + pos[i][0] + 'px,' + pos[i][1] + 'px) scale(' + sc.toFixed(3) + ')'; b.style.transform = t; bubs[i].style.transform = t; });
        var d0 = Math.hypot(dx, dy); if (d0 < 34 || d0 > 190) return null; return { i: Math.round(rAng(dx, dy) / (360 / n)) % n }; },
      hover: function (hh) { chip.classList.toggle('on', !!hh); if (hh) { var p = rPol(R + 52, hh.i * 360 / n); chip.style.left = p[0] + 'px'; chip.style.top = p[1] + 'px'; chip.textContent = items[hh.i].label || ''; ci.innerHTML = rIconH(items[hh.i], 26); } else ci.innerHTML = rIconH({ icon: 'more' }, 26); } };
  } };

  RS.fan = { R: 175, build: function (root, items, ctx) {
    var n = items.length, step = Math.min(34, 200 / Math.max(1, n - 1)), R = 116, base = rAng(ctx.vw / 2 - ctx.x, ctx.vh / 2 - ctx.y), as = [], id = uid('fg');
    var span = (n - 1) * step, a0 = base - span / 2, a1 = base + span / 2, p0 = rPol(R, a0, 200), p1 = rPol(R, a1, 200), len = Math.round(R * span * RD + 10), poss = [];
    root.innerHTML = '<svg class="arc" viewBox="0 0 400 400" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="sa"/><stop offset="1" class="sb"/></linearGradient></defs><path data-sv="--len:' + len + ';stroke:url(#' + id + ')" d="M' + p0[0] + ' ' + p0[1] + 'A' + R + ' ' + R + ' 0 ' + (span > 180 ? 1 : 0) + ' 1 ' + p1[0] + ' ' + p1[1] + '"/></svg><div class="core"></div>'; applyVars(root);
    var els = items.map(function (it, i) { var a = a0 + i * step, p = rPol(R, a); as.push(a); poss.push(p); var b = h('div', { class: 'it ' + (Math.sin(a * RD) >= 0 ? 'r' : 'l') + (it.danger ? ' del' : '') + (it.disabled ? ' dis' : ''), html: rIconH(it, 22) + '<span class="t">' + esc(it.label) + '</span>' });
      b.style.setProperty('--i', i); b.style.setProperty('--px', p[0] + 'px'); b.style.setProperty('--py', p[1] + 'px'); root.appendChild(b); return b; });
    requestAnimationFrame(function () { requestAnimationFrame(function () { els.forEach(function (b) { b.classList.add('in'); }); }); });
    return { pos: function (i) { return poss[i]; },
      hit: function (dx, dy) { var d = Math.hypot(dx, dy); if (d < 30 || d > 230) return null; var a = rAng(dx, dy), best = -1, bd = 999; as.forEach(function (x, i) { var df = Math.abs(((a - x + 540) % 360) - 180); if (df < bd) { bd = df; best = i; } }); return bd <= step * .65 ? { i: best } : null; },
      hover: function (hh) { els.forEach(function (b, i) { b.classList.toggle('on', !!hh && hh.i === i); }); } };
  } };

  RS.radar = { R: 175, build: function (root, items) {
    var n = items.length, R = 98, o = 190, pos = [], s = '<svg viewBox="0 0 380 380" aria-hidden="true"><circle class="ring" data-sv="--len:' + Math.round(2 * Math.PI * R) + '" cx="190" cy="190" r="' + R + '"/><circle class="ring" data-sv="--len:' + Math.round(2 * Math.PI * 52) + '" cx="190" cy="190" r="52" opacity=".6"/><circle class="ticks" cx="190" cy="190" r="128"/><circle class="dash" cx="190" cy="190" r="146"/><line class="beam" x1="190" y1="190" x2="190" y2="190"/>';
    items.forEach(function (it, i) { var p = rPol(R, i * 360 / n, o); pos.push(rPol(R, i * 360 / n)); var hx = []; for (var k = 0; k < 6; k++) { var q = rPol(25, k * 60 + 30, 0); hx.push((p[0] + q[0]).toFixed(1) + ',' + (p[1] + q[1]).toFixed(1)); }
      s += '<g class="node' + (it.danger ? ' del' : '') + (it.disabled ? ' dis' : '') + '" data-sv="--i:' + i + '"><polygon class="hex" points="' + hx.join(' ') + '"/><g class="ni">' + rIconS(it, 22, p[0], p[1]) + '</g></g>'; });
    s += '<circle class="corec" cx="190" cy="190" r="5"/></svg><div class="hud">select</div>'; root.innerHTML = s; applyVars(root);
    var nodes = $$('.node', root), beam = $('.beam', root), hud = $('.hud', root);
    return { pos: function (i) { return pos[i]; },
      hit: function (dx, dy) { var d = Math.hypot(dx, dy); if (d < 30 || d > 190) return null; return { i: Math.round(rAng(dx, dy) / (360 / n)) % n }; },
      hover: function (hh) { nodes.forEach(function (x, i) { x.classList.toggle('on', !!hh && hh.i === i); }); beam.classList.toggle('on', !!hh);
        if (hh) { var a = rPol(14, hh.i * 360 / n, o), b = rPol(R - 27, hh.i * 360 / n, o); beam.setAttribute('x1', a[0]); beam.setAttribute('y1', a[1]); beam.setAttribute('x2', b[0]); beam.setAttribute('y2', b[1]); hud.textContent = '> ' + (items[hh.i].label || ''); hud.classList.toggle('del', !!items[hh.i].danger); } else { hud.textContent = 'select'; hud.classList.remove('del'); } } };
  } };

  RS.rings = { R: 215, build: function (root, items) {
    var n = items.length, step = 360 / n, o = 210, openI = -1, pal = ['#7c5cff', '#22a6e8', '#f5b335', '#34c98e', '#ff4d6d', '#f472b6', '#22d3ee', '#a3e635'];
    items.forEach(function (it, i) { it._col = it.color || (it.danger ? '#ff4d6d' : pal[i % pal.length]); });
    root.innerHTML = '<div class="disc"></div><svg viewBox="0 0 420 420" aria-hidden="true"><g class="l1"></g><g class="l2"></g></svg><div class="ctr"><div class="big"></div><div class="lbl"></div><div class="tip">slide outward</div></div>';
    var l1 = $('.l1', root), l2 = $('.l2', root), big = $('.big', root), lbl = $('.lbl', root), tip = $('.tip', root);
    function sSpan(m) { return Math.min(38, 60 / Math.max(1, m - 1) + 14); }
    var w1 = items.map(function (it, i) { var a0 = i * step - step / 2 + 2, a1 = i * step + step / 2 - 2, m = rPol(1, i * step), ip = rPol(70, i * step, o);
      var x = svgG('<g class="h" data-sv="--tx:' + (m[0] * 7).toFixed(1) + 'px;--ty:' + (m[1] * 7).toFixed(1) + 'px"><path d="' + rWedge(40, 98, a0, a1, o) + '"/><g class="wi">' + rIconS(it, 22, ip[0], ip[1]) + '</g></g>');
      x.setAttribute('class', 'a w1' + (it.disabled ? ' dis' : '')); x.style.setProperty('--i', i); x.style.setProperty('--col', it._col); l1.appendChild(x); return x; });
    big.innerHTML = rIconH({ icon: 'more' }, 30);
    function showSub(i) { openI = i; l2.innerHTML = ''; w1.forEach(function (w, k) { w.classList.toggle('open', k === i); });
      if (i < 0 || !items[i].sub) return; var it = items[i], subs = it.sub, m = subs.length, ss = sSpan(m), start = i * step - (m - 1) * ss / 2, sg = svgG(''); sg.setAttribute('class', 'sub'); sg.style.setProperty('--col', it._col);
      subs.forEach(function (sb, j) { var c = start + j * ss, a0 = c - ss / 2 + 1.5, a1 = c + ss / 2 - 1.5, m1 = rPol(1, c), tp = rPol(130, c, o);
        var x = svgG('<g class="h" data-sv="--tx:' + (m1[0] * 7).toFixed(1) + 'px;--ty:' + (m1[1] * 7).toFixed(1) + 'px"><path d="' + rWedge(104, 160, a0, a1, o) + '"/><g class="wi">' + rIconS(sb, 18, tp[0], tp[1] - 8) + '</g><text class="st" x="' + tp[0].toFixed(1) + '" y="' + (tp[1] + 10).toFixed(1) + '">' + esc(sb.label) + '</text></g>');
        x.setAttribute('class', 'w2' + (sb.disabled ? ' dis' : '')); x.style.setProperty('--col', it._col); sg.appendChild(x); });
      l2.appendChild(sg); }
    return { pos: function (i) { return rPol(70, i * step); },
      hit: function (dx, dy) { var d = Math.hypot(dx, dy); if (d < 32 || d > 175) return null; var a = rAng(dx, dy);
        if (d > 101 && openI >= 0 && items[openI].sub) { var m = items[openI].sub.length, ss = sSpan(m), st = openI * step - (m - 1) * ss / 2, j = Math.round((((a - st + 540) % 360) - 180) / ss); return j >= 0 && j < m ? { i: openI, j: j } : null; }
        if (d > 101) return null; return { i: Math.round(a / step) % n }; },
      hover: function (hh) { if (hh && hh.j === undefined && hh.i !== openI) showSub(hh.i);
        w1.forEach(function (w, i) { w.classList.toggle('on', !!hh && hh.i === i && hh.j === undefined); });
        $$('.w2', l2).forEach(function (w, j) { w.classList.toggle('on', !!hh && hh.j === j); });
        if (hh) { var it = items[hh.i], lab = hh.j !== undefined ? it.sub[hh.j] : it; big.innerHTML = rIconH(lab, 30); lbl.textContent = lab.label || ''; tip.textContent = (hh.j === undefined && it.sub) ? 'slide outward' : 'release'; } else { big.innerHTML = rIconH({ icon: 'more' }, 30); lbl.textContent = ''; tip.textContent = 'slide outward'; } } };
  } };

  var radialState = null;
  function radialClose(refocus) {
    if (!radialState) return; var s = radialState; radialState = null;
    s.ov.remove(); root.removeEventListener('pointermove', s.mv, true); root.removeEventListener('pointerup', s.up, true); doc.removeEventListener('keydown', s.kd, true); root.removeEventListener('resize', s.rs);
    if (refocus && s.trigger && s.trigger.focus) try { s.trigger.focus({ preventScroll: true }); } catch (e) { }
  }
  function hkey(x) { return x ? x.i + ':' + (x.j === undefined ? '' : x.j) : ''; }
  function radialOpen(x, y, items, trigger, opts) {
    radialClose(); opts = opts || {}; if (!items || !items.length) return null;
    var sty = opts.style || (root.VXPro && root.VXPro.radial && root.VXPro.radial.defaults.style) || 'pie';
    if (items.some(function (it) { return it.sub && it.sub.length; })) sty = 'rings'; if (!RS[sty]) sty = 'pie';
    var C = RS[sty], vw = root.innerWidth, vh = root.innerHeight, pad = Math.min(C.R + 10, Math.min(vw, vh) / 2);
    x = Math.max(pad, Math.min(vw - pad, x)); y = Math.max(pad, Math.min(vh - pad, y));
    var ov = h('div', { class: 'vx-radial vxr-' + sty, role: 'menu', 'aria-label': opts.label || 'Actions' }); ov.style.setProperty('--x', x + 'px'); ov.style.setProperty('--y', y + 'px');
    var an = h('div', { class: 'vxr-anchor' }); an.style.left = x + 'px'; an.style.top = y + 'px'; ov.appendChild(an); doc.body.appendChild(ov);
    var inst = C.build(an, items, { x: x, y: y, vw: vw, vh: vh }), hov = null, moved = false, ox = x, oy = y;
    // accessible, invisible buttons mirror the top-level items
    var btns = items.map(function (it, i) { var p = inst.pos(i), b = h('button', { type: 'button', class: 'vx-radial-item', role: 'menuitem', 'aria-label': it.label || it.id || ('Item ' + (i + 1)), tabindex: i === 0 ? '0' : '-1' });
      b.style.left = p[0] + 'px'; b.style.top = p[1] + 'px'; if (it.disabled) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); } an.appendChild(b); return b; });
    function setH(nh) { if (hkey(nh) !== hkey(hov)) { hov = nh; inst.hover(nh); if (nh && navigator.vibrate) try { navigator.vibrate(8); } catch (e) { } } }
    function lookup(hh) { var it = items[hh.i]; return hh.j !== undefined ? it.sub[hh.j] : it; }
    function pick(hh) {
      if (!hh) return; var it = lookup(hh); if (it.disabled) return; if (hh.j === undefined && it.sub && it.sub.length) return;
      var rp = h('div', { class: 'vxr-ripple' }); rp.style.left = x + 'px'; rp.style.top = y + 'px'; doc.body.appendChild(rp); setTimeout(function () { rp.remove(); }, 520);
      radialClose(true); if (it.el) it.el.click();
      emit(trigger || doc, 'vx:radial', { id: it.id || null, label: it.label || '', item: it.data || it, parent: hh.j !== undefined ? (items[hh.i].id || items[hh.i].label) : null });
    }
    var mv = function (e) { if (Math.hypot(e.clientX - ox, e.clientY - oy) > 8) moved = true; setH(inst.hit(e.clientX - x, e.clientY - y)); };
    var up = function (e) { if (moved && hov && Math.hypot(e.clientX - x, e.clientY - y) > 26) pick(hov); };
    var kd = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); radialClose(true); return; } if (e.key === 'Tab') { radialClose(); return; }
      var n = items.length, i = hov ? hov.i : -1, j = hov && hov.j !== undefined ? hov.j : -1, it = i >= 0 ? items[i] : null, nx = null;
      if (e.key === 'ArrowRight' || (e.key === 'ArrowDown' && !(it && it.sub))) nx = j >= 0 ? { i: i, j: (j + 1) % it.sub.length } : { i: (i + 1 + n) % n };
      else if (e.key === 'ArrowLeft' || (e.key === 'ArrowUp' && !(it && it.sub))) nx = j >= 0 ? { i: i, j: (j - 1 + it.sub.length) % it.sub.length } : { i: (i - 1 + n) % n };
      else if (e.key === 'ArrowDown' && it && it.sub) nx = { i: i, j: j >= 0 ? (j + 1) % it.sub.length : 0 };
      else if (e.key === 'ArrowUp' && it && it.sub) { nx = j > 0 ? { i: i, j: j - 1 } : { i: i }; }
      else if (e.key === 'Home') nx = { i: 0 }; else if (e.key === 'End') nx = { i: n - 1 };
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (hov) { if (hov.j === undefined && it && it.sub) setH({ i: i, j: 0 }); else pick(hov); } else if (doc.activeElement && btns.indexOf(doc.activeElement) >= 0) pick({ i: btns.indexOf(doc.activeElement) }); return; }
      if (nx) { e.preventDefault(); setH(nx); btns.forEach(function (b, k) { b.tabIndex = k === nx.i ? 0 : -1; }); btns[nx.i].focus({ preventScroll: true }); }
    };
    ov.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.vx-radial-item')) return; var hh = inst.hit(e.clientX - x, e.clientY - y); if (hh) pick(hh); else radialClose(true); });
    ov.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var rs = function () { radialClose(); };
    root.addEventListener('pointermove', mv, true); root.addEventListener('pointerup', up, true); doc.addEventListener('keydown', kd, true); root.addEventListener('resize', rs);
    radialState = { ov: ov, mv: mv, up: up, kd: kd, rs: rs, trigger: trigger };
    if (opts.focus !== false && btns[0]) btns[0].focus({ preventScroll: true });
    return ov;
  }
  function radialItems(spec) {
    spec = (spec || '').trim();
    function fromEl(src) { return $$(':scope > button, :scope > a, :scope > [role=menuitem], :scope > li > button, :scope > li > a', src).map(function (b) {
      var o = { id: b.getAttribute('data-id') || b.id || null, label: b.getAttribute('aria-label') || b.textContent.trim(), icon: b.getAttribute('data-icon') || '', disabled: b.disabled || b.getAttribute('aria-disabled') === 'true', danger: b.hasAttribute('data-danger'), color: b.getAttribute('data-color') || '', el: b };
      var sub = b.getAttribute('data-sub'); if (sub && sub.charAt(0) === '#') { var se = doc.getElementById(sub.slice(1)); if (se) o.sub = fromEl(se); } return o; }); }
    if (spec.charAt(0) === '#') { var src = doc.getElementById(spec.slice(1)); return src ? fromEl(src) : []; }
    var j = json(spec, []); return Array.isArray(j) ? j : [];
  }
  register('[data-vx-radial]', function (el) {
    var timer = 0, sx = 0, sy = 0, openedAt = 0; el.style.webkitTouchCallout = 'none';
    function show(x, y) { var items = radialItems(el.getAttribute('data-vx-radial')); if (!items.length) return; openedAt = Date.now(); radialOpen(x, y, items, el, { style: el.getAttribute('data-style') || '', label: el.getAttribute('data-label') || '' }); }
    function onCtx(e) {
      if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"]') && !el.hasAttribute('data-radial-force')) return;
      if (e.target.closest('[data-vx-radial]') !== el) return; e.preventDefault(); if (radialState && Date.now() - openedAt < 700) return; show(e.clientX, e.clientY);
    }
    function onDown(e) { if (e.pointerType === 'mouse') return; sx = e.clientX; sy = e.clientY; clearTimeout(timer); timer = setTimeout(function () { show(sx, sy); }, parseInt(el.getAttribute('data-hold') || '420', 10)); }
    function cancel(e) { if (e && e.type === 'pointermove' && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) < 10) return; clearTimeout(timer); }
    el.addEventListener('contextmenu', onCtx); el.addEventListener('pointerdown', onDown); el.addEventListener('pointermove', cancel); el.addEventListener('pointerup', cancel); el.addEventListener('pointercancel', cancel);
    return function () { clearTimeout(timer); el.removeEventListener('contextmenu', onCtx); el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointermove', cancel); el.removeEventListener('pointerup', cancel); el.removeEventListener('pointercancel', cancel); };
  });
  var RADIAL_API = { open: radialOpen, close: radialClose, styles: Object.keys(RS), icons: Object.keys(RP), defaults: { style: 'pie' } };
  // =========================================================================
  // MODERN CSS LAYER: native where the browser has it, a small script where it does not.
  //   popover + anchor   <button popovertarget="p" data-vx-anchor="p"> <div popover id="p" class="vx-anchored" data-placement="bottom-start">
  //   scroll progress    [data-vx-scroll-progress]  data-target="#scroller" (default: the page)
  //   stagger            .stagger / .stagger-fast / .stagger-slow  on each child  (or data-vx-stagger on the parent)
  //   scroll reveal      .scroll-reveal / .scroll-reveal-x / .scroll-reveal-scale
  //   snap carousel      [data-vx-snap]  native scroll-snap scroller with dots, arrows, keyboard (the transform carousel is [data-vx-carousel] in vx-ui.js)
  //   VXPro.support      feature report;  VXPro.place(anchor, floating, placement)
  // =========================================================================
  var SUP = (function () {
    var C = root.CSS && root.CSS.supports ? function (a, b) { try { return b === undefined ? root.CSS.supports(a) : root.CSS.supports(a, b); } catch (e) { return false; } } : function () { return false; };
    return {
      anchor: C('anchor-name', '--a'), scrollTimeline: C('animation-timeline', 'scroll()'),
      siblingIndex: C('width', 'calc(sibling-index() * 1px)'), baseSelect: C('appearance', 'base-select'),
      popover: typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype, startingStyle: C('selector(:popover-open)'),
      viewTransition: !!(doc.startViewTransition), containerQueries: C('container-type', 'inline-size'), has: C('selector(:has(*))')
    };
  })();

  // ---- placement helper (used when native anchor positioning is missing, and by tooltips) ----
  function vxPlace(anchor, flo, placement, gap) {
    gap = gap == null ? 8 : gap; placement = placement || 'bottom-start';
    var a = anchor.getBoundingClientRect(), w = flo.offsetWidth, hh = flo.offsetHeight, vw = root.innerWidth, vh = root.innerHeight;
    var side = placement.split('-')[0], al = placement.split('-')[1] || 'center';
    function pos(s) {
      var x, y;
      if (s === 'bottom') y = a.bottom + gap; else if (s === 'top') y = a.top - hh - gap; else if (s === 'left') x = a.left - w - gap; else x = a.right + gap;
      if (s === 'bottom' || s === 'top') x = al === 'start' ? a.left : al === 'end' ? a.right - w : a.left + a.width / 2 - w / 2;
      else y = al === 'start' ? a.top : al === 'end' ? a.bottom - hh : a.top + a.height / 2 - hh / 2;
      return [x, y];
    }
    var opp = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }, p = pos(side);
    var out = side === 'bottom' ? p[1] + hh > vh : side === 'top' ? p[1] < 0 : side === 'left' ? p[0] < 0 : p[0] + w > vw;
    if (out) { var q = pos(opp[side]), ok = opp[side] === 'bottom' ? q[1] + hh <= vh : opp[side] === 'top' ? q[1] >= 0 : opp[side] === 'left' ? q[0] >= 0 : q[0] + w <= vw; if (ok) { p = q; side = opp[side]; } }
    var x = Math.max(8, Math.min(p[0], vw - w - 8)), y = Math.max(8, Math.min(p[1], vh - hh - 8));
    flo.style.position = 'fixed'; flo.style.inset = 'auto'; flo.style.margin = '0'; flo.style.left = x + 'px'; flo.style.top = y + 'px'; flo.setAttribute('data-side', side);
  }

  // ---- anchored popovers ----
  var anchorN = 0;
  register('[data-vx-anchor]', function (src) {
    var tgt = doc.getElementById(src.getAttribute('data-vx-anchor') || src.getAttribute('popovertarget') || '');
    if (!tgt) return;
    tgt.classList.add('vx-anchored');
    if (!tgt.getAttribute('data-placement')) tgt.setAttribute('data-placement', src.getAttribute('data-placement') || 'bottom-start');
    var name = '--vxa-' + (++anchorN);
    if (SUP.anchor) { src.style.setProperty('anchor-name', name); tgt.style.setProperty('position-anchor', name); return; }
    function reposition() { if (tgt.matches(':popover-open') || tgt.hasAttribute('data-open') || tgt.open) vxPlace(src, tgt, tgt.getAttribute('data-placement')); }
    function onToggle(e) { if (e.newState === 'open') { reposition(); root.addEventListener('scroll', reposition, true); root.addEventListener('resize', reposition); } else { root.removeEventListener('scroll', reposition, true); root.removeEventListener('resize', reposition); } }
    tgt.addEventListener('toggle', onToggle);
    return function () { tgt.removeEventListener('toggle', onToggle); root.removeEventListener('scroll', reposition, true); root.removeEventListener('resize', reposition); };
  });

  // ---- scroll progress (fallback) ----
  register('[data-vx-scroll-progress]', function (el) {
    el.classList.add('vx-scroll-progress'); el.setAttribute('role', 'progressbar'); el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100');
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', 'Reading progress');
    var tsel = el.getAttribute('data-target'), t = tsel ? $(tsel) : null, ev = t || root;
    function calc() {
      var top = t ? t.scrollTop : (root.pageYOffset || doc.documentElement.scrollTop), max = t ? t.scrollHeight - t.clientHeight : doc.documentElement.scrollHeight - root.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, top / max)) : 0; el.style.setProperty('--p', p); el.setAttribute('aria-valuenow', Math.round(p * 100));
      if (!SUP.scrollTimeline || t) el.style.transform = 'scaleX(' + p + ')';
    }
    ev.addEventListener('scroll', calc, { passive: true }); calc();
    return function () { ev.removeEventListener('scroll', calc); };
  });

  // ---- stagger ----
  function setIndex(list) { list.forEach(function (c, i) { c.style.setProperty('--vx-i', i); }); }
  register('[data-vx-stagger]', function (p) { setIndex([].slice.call(p.children)); });
  if (!SUP.siblingIndex) register('.stagger,.stagger-fast,.stagger-slow', function (el) { if (el.parentNode) setIndex([].slice.call(el.parentNode.children)); });
  function stagger(el) { // replay the entrance animation of a stagger group
    var kids = [].slice.call(el.children); setIndex(kids);
    kids.forEach(function (k) { k.style.animation = 'none'; }); void el.offsetWidth; kids.forEach(function (k) { k.style.animation = ''; });
  }

  // ---- scroll reveal (fallback with IntersectionObserver) ----
  if (!SUP.scrollTimeline) register('.scroll-reveal,.scroll-reveal-x,.scroll-reveal-scale', function (el) {
    if (fxReducedMotion() || !root.IntersectionObserver) return;
    var cls = el.classList.contains('scroll-reveal-x') ? 'vx-reveal-x' : el.classList.contains('scroll-reveal-scale') ? 'vx-reveal-scale' : 'vx-reveal';
    el.style.animation = 'none'; el.style.opacity = '0';
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { el.style.opacity = ''; el.style.animation = cls + ' .7s cubic-bezier(.16,1,.3,1) both'; io.disconnect(); } }); }, { threshold: .12 });
    io.observe(el); return function () { io.disconnect(); };
  });
  function fxReducedMotion() { return root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  // ---- carousel ----
  register('[data-vx-snap]', function (el) {
    var track = $('.vx-snap-track', el) || el.firstElementChild, slides = [].slice.call(track.children), dots = h('div', { class: 'vx-snap-dots', role: 'tablist' });
    track.classList.add('vx-snap-track'); el.classList.add('vx-snap'); el.setAttribute('role', 'region'); el.setAttribute('aria-roledescription', 'snap carousel');
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', 'Carousel');
    if (!track.hasAttribute('tabindex')) track.setAttribute('tabindex', '0');
    slides.forEach(function (s, i) { s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'slide'); s.setAttribute('aria-label', (i + 1) + ' of ' + slides.length);
      dots.appendChild(h('button', { type: 'button', role: 'tab', 'aria-label': 'Go to slide ' + (i + 1), onclick: function () { go(i); } })); });
    var prev = h('button', { type: 'button', class: 'vx-snap-btn prev', 'aria-label': 'Previous slide', html: '&#8249;', onclick: function () { go(cur() - 1); } });
    var next = h('button', { type: 'button', class: 'vx-snap-btn next', 'aria-label': 'Next slide', html: '&#8250;', onclick: function () { go(cur() + 1); } });
    if (el.getAttribute('data-arrows') !== 'false') { el.appendChild(prev); el.appendChild(next); }
    el.appendChild(dots);
    function cur() { var c = track.scrollLeft + track.clientWidth / 2, best = 0, bd = 1e9; slides.forEach(function (s, i) { var d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - track.offsetLeft - c); if (d < bd) { bd = d; best = i; } }); return best; }
    function go(i) { i = Math.max(0, Math.min(slides.length - 1, i)); var s = slides[i]; track.scrollTo({ left: s.offsetLeft - track.offsetLeft - (track.clientWidth - s.offsetWidth) / 2, behavior: fxReducedMotion() ? 'auto' : 'smooth' }); }
    function sync() { var c = cur(); [].slice.call(dots.children).forEach(function (d, i) { d.setAttribute('aria-selected', i === c); }); prev.disabled = c === 0; next.disabled = c === slides.length - 1; emit(el, 'vx:snap', { index: c }); }
    track.addEventListener('scroll', function () { clearTimeout(track.__t); track.__t = setTimeout(sync, 60); }, { passive: true });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(cur() + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur() - 1); } });
    var auto = +el.getAttribute('data-autoplay') || 0, timer = 0;
    if (auto && !fxReducedMotion()) { timer = setInterval(function () { if (!el.matches(':hover,:focus-within')) go(cur() === slides.length - 1 ? 0 : cur() + 1); }, auto); }
    sync(); return function () { clearInterval(timer); };
  });
  // =========================================================================
  // PRODUCT TOUR: spotlight + step cards, hotspot beacons, onboarding checklist
  //   <ol hidden id="t1" data-vx-tour data-persist="tour-home" data-autostart>
  //     <li data-target="#search" data-title="Search" data-placement="bottom">Press / anywhere.</li> ...
  //   </ol>
  //   <button data-vx-tour-start="#t1">Take the tour</button>
  //   <button data-vx-beacon data-persist="new-alerts">Alerts</button>
  //   <div data-vx-checklist data-persist="onboard"> <label><input type="checkbox" data-key="profile"> ... </label> </div>
  //   VXPro.tour.start('#t1' | [steps], opts)   events: vx:tour {action: start|step|finish|skip, index, id}
  // =========================================================================
    // vxReveal: scroll an element to the middle of what the person sees, trying several ways in turn, because an embedded
  // frame (artifact viewers, previews) may not let the page scroll itself. Falls back to telling a same-origin-agnostic host.
  function vxReveal(t, opt) {
    opt = opt || {}; if (!t) return;
    var smooth = opt.smooth ? 'smooth' : 'auto';
    function inView() { var r = t.getBoundingClientRect(); return r.bottom > 0 && r.top < root.innerHeight; }
    try { t.scrollIntoView({ block: 'center', inline: 'nearest', behavior: smooth }); } catch (e) { t.scrollIntoView(); }
    setTimeout(function () {
      if (inView() && !(root.top !== root.self && opt.force)) return;
      // 1) scroll every scrollable ancestor by hand
      var n = t.parentElement; while (n && n !== doc.documentElement) { if (n.scrollHeight > n.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) { var rr = t.getBoundingClientRect(), nr = n.getBoundingClientRect(); n.scrollTop += rr.top - nr.top - n.clientHeight / 2 + rr.height / 2; } n = n.parentElement; }
      // 2) focusing a focusable element makes the browser bring it into view, including through the frame boundary
      var had = t.hasAttribute('tabindex'), prev = doc.activeElement;
      try { if (!had) t.setAttribute('tabindex', '-1'); t.focus(); if (!had) t.removeAttribute('tabindex'); if (prev && prev !== t && prev.focus && opt.restore !== false) prev.focus({ preventScroll: true }); } catch (e) {}
      // 3) ask an embedding page that listens (own sites, docs viewers)
      var r = t.getBoundingClientRect();
      try { if (root.parent && root.parent !== root) root.parent.postMessage({ type: 'vx:scroll', top: r.top + root.scrollY, height: r.height, id: t.id || null }, '*'); } catch (e) {}
      try { root.scrollBy(0, r.top - root.innerHeight / 2 + r.height / 2); } catch (e) {}
    }, 120);
  }
  // links that carry an id scroll to it, also inside embedded frames
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return;
    var id = decodeURIComponent(a.getAttribute('href').slice(1)); if (!id) return;
    var el = doc.getElementById(id); if (!el) return; e.preventDefault();
    vxReveal(el, { smooth: true, restore: false }); try { history.replaceState(null, '', '#' + id); } catch (x) {}
  });
  if (location.hash.length > 1) root.addEventListener('load', function () { var el = doc.getElementById(decodeURIComponent(location.hash.slice(1))); if (el) setTimeout(function () { vxReveal(el); }, 150); });
var TOUR = (function () {
    var active = null;
    function store(k, v) { try { if (v === undefined) return root.localStorage.getItem('vx-' + k); if (v === null) root.localStorage.removeItem('vx-' + k); else root.localStorage.setItem('vx-' + k, v); } catch (e) { return null; } }
    function stepsFrom(src) {
      var el = typeof src === 'string' ? $(src) : src; if (!el) return [];
      if (Array.isArray(el)) return el;
      return [].slice.call(el.children).map(function (li) {
        return { target: li.getAttribute('data-target'), title: li.getAttribute('data-title') || '', text: li.innerHTML, placement: li.getAttribute('data-placement') || 'bottom', click: li.getAttribute('data-click') === 'true' };
      });
    }
    function start(src, opts) {
      opts = opts || {}; if (active) active.close('replaced');
      var srcEl = typeof src === 'string' ? $(src) : (Array.isArray(src) ? null : src), steps = stepsFrom(src).filter(function (s) { return s; }), id = (srcEl && (srcEl.getAttribute('data-persist') || srcEl.id)) || opts.id || 'tour', idx = -1, snapT = 0, prevFocus = doc.activeElement;
      if (!steps.length) return null;
      var hole = h('div', { class: 'vx-tour-hole', 'aria-hidden': 'true' }), card = h('div', { class: 'vx-tour-card', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': uid('tt'), tabindex: '-1' });
      var tt = h('h4', { class: 'vx-tour-title', id: card.getAttribute('aria-labelledby') }), tx = h('div', { class: 'vx-tour-text', 'aria-live': 'polite' }), dots = h('div', { class: 'vx-tour-dots', 'aria-hidden': 'true' });
      var bSkip = h('button', { type: 'button', class: 'vx-btn vx-btn-ghost vx-tour-skip', text: opts.skipLabel || 'Skip' }), bPrev = h('button', { type: 'button', class: 'vx-btn', text: opts.backLabel || 'Back' }), bNext = h('button', { type: 'button', class: 'vx-btn vx-btn-primary', text: opts.nextLabel || 'Next' });
      var nav = h('div', { class: 'vx-tour-nav' }, [bSkip, dots, h('span', { class: 'vx-tour-btns' }, [bPrev, bNext])]);
      var hint = h('button', { type: 'button', class: 'vx-tour-hint', hidden: true, onclick: function () { var st = steps[idx], tg = st && target(st); if (tg) vxReveal(tg, { smooth: true, force: true, restore: false }); } }); card.appendChild(tt); card.appendChild(tx); card.appendChild(hint); card.appendChild(nav);
      var shield = h('div', { class: 'vx-tour-shield' }); doc.documentElement.appendChild(shield); doc.documentElement.appendChild(hole); doc.documentElement.appendChild(card);
      steps.forEach(function () { dots.appendChild(h('i')); });
      function target(s) { return s.target ? $(s.target) : null; }
      // Inside an embedding page (iframe) the frame may be as tall as its content, so scrolling is done by the host and
      // scrollIntoView does nothing. Strips watched by IntersectionObserver tell us which part of the frame the person really sees.
      var framed = false; try { framed = root.top !== root.self; } catch (e) { framed = true; }
      var strips = null, band = null, sio = null;
      function buildStrips() {
        if (!framed || !root.IntersectionObserver) return; if (strips) strips.remove(); if (sio) sio.disconnect();
        var tot = Math.max(doc.documentElement.scrollHeight, root.innerHeight), step = 160, n = Math.min(300, Math.ceil(tot / step)), vis = {};
        strips = h('div', { class: 'vx-tour-strips', 'aria-hidden': 'true' }); doc.documentElement.appendChild(strips);
        sio = new IntersectionObserver(function (es) {
          es.forEach(function (e) { vis[e.target.__k] = e.isIntersecting ? e.intersectionRect : null; });
          var t0 = 1e9, b0 = -1e9; Object.keys(vis).forEach(function (k) { var r = vis[k]; if (r && r.height > 0) { t0 = Math.min(t0, r.top); b0 = Math.max(b0, r.bottom); } });
          band = b0 > t0 ? { top: t0, bottom: b0 } : null; if (idx >= 0) { if (band && wantSlide) { wantSlide = false; slideToBand(target(steps[idx])); } layout(true); }
        }, { threshold: [0, 1] });
        for (var k = 0; k < n; k++) { var d = h('i', { class: 'vx-tour-strip' }); d.__k = k; d.style.top = (k * step) + 'px'; d.style.height = step + 'px'; strips.appendChild(d); sio.observe(d); }
      }
      var shift = 0, wantSlide = false;
      function setShift(v) { shift = v; doc.body.classList.toggle('vx-tour-shifted', !!v); doc.body.style.setProperty('transform', v ? 'translateY(' + (-v) + 'px)' : ''); }
      // last resort inside a frame the host will not scroll: slide the page itself so the target sits in the visible band
      function slideToBand(t) {
        if (!framed || !band || !t) return; var r = t.getBoundingClientRect();
        if (r.top >= band.top + 8 && r.bottom <= band.bottom - 8) return;
        setShift(shift + (r.top + r.height / 2) - (band.top + band.bottom) / 2); setTimeout(function () { layout(true); }, 300);
      }
      function area() { return framed && band ? band : { top: 0, bottom: root.innerHeight }; }
      function layout(snap) {
        var s = steps[idx], t = s && target(s); if (!s) return;
        if (snap === true) { hole.classList.add('snap'); card.classList.add('snap'); }
        var pad = 6, r, A = area(), docked = false;
        if (t) { r = t.getBoundingClientRect(); docked = framed && band && (r.bottom < A.top + 2 || r.top > A.bottom - 2); }
        if (docked) { hole.classList.add('center'); hole.style.left = root.innerWidth / 2 + 'px'; hole.style.top = (A.top + A.bottom) / 2 + 'px'; hole.style.width = '0px'; hole.style.height = '0px'; hint.hidden = false; hint.textContent = (r.top > A.bottom - 2 ? '\u2193 The highlighted item is further down. Tap here or scroll.' : '\u2191 The highlighted item is further up. Tap here or scroll.'); }
        else if (t) { hint.hidden = true; hole.classList.remove('center'); hole.style.left = (r.left - pad) + 'px'; hole.style.top = (r.top - pad) + 'px'; hole.style.width = (r.width + pad * 2) + 'px'; hole.style.height = (r.height + pad * 2) + 'px'; }
        else { hint.hidden = true; hole.classList.add('center'); hole.style.left = root.innerWidth / 2 + 'px'; hole.style.top = (A.top + A.bottom) / 2 + 'px'; hole.style.width = '0px'; hole.style.height = '0px'; }
        var cw = card.offsetWidth, ch = card.offsetHeight, vw = root.innerWidth, vh = A.bottom, vt = A.top, left, top;
        if (!t || docked) { left = (vw - cw) / 2; top = vt + (A.bottom - A.top - ch) / 2; card.setAttribute('data-side', 'center'); }
        else {
          var pl = s.placement || 'bottom', side = pl;
          var room = { bottom: vh - r.bottom, top: r.top - vt, right: vw - r.right, left: r.left };
          if ((side === 'bottom' && room.bottom < ch + 20) || (side === 'top' && room.top < ch + 20)) side = room.bottom >= room.top ? 'bottom' : 'top';
          if (side === 'right' && room.right < cw + 20) side = room.bottom > room.top ? 'bottom' : 'top';
          if (side === 'left' && room.left < cw + 20) side = room.bottom > room.top ? 'bottom' : 'top';
          if (side === 'bottom') { top = r.bottom + pad + 12; left = r.left + r.width / 2 - cw / 2; } else if (side === 'top') { top = r.top - pad - 12 - ch; left = r.left + r.width / 2 - cw / 2; }
          else if (side === 'right') { left = r.right + pad + 12; top = r.top + r.height / 2 - ch / 2; } else { left = r.left - pad - 12 - cw; top = r.top + r.height / 2 - ch / 2; }
          card.setAttribute('data-side', side);
        }
        card.style.left = Math.max(10, Math.min(left, vw - cw - 10)) + 'px'; card.style.top = Math.max(vt + 10, Math.min(top, vh - ch - 10)) + 'px';
        if (snap === true) { void card.offsetWidth; clearTimeout(snapT); snapT = setTimeout(function () { hole.classList.remove('snap'); card.classList.remove('snap'); }, 120); }
      }
      function onMove() { layout(true); }
      function go(i, dir) {
        dir = dir || 1;
        if (i < 0) return; if (i >= steps.length) return finish();
        var s = steps[i], t = target(s);
        if (s.target && !t) return go(i + dir, dir); // target missing: skip it
        idx = i; tt.textContent = s.title || ''; tx.innerHTML = s.text || ''; tx.querySelectorAll('script').forEach(function (n) { n.remove(); });
        [].slice.call(dots.children).forEach(function (d, k) { d.classList.toggle('on', k === i); });
        bPrev.disabled = i === 0; bNext.textContent = i === steps.length - 1 ? (opts.doneLabel || 'Done') : (opts.nextLabel || 'Next');
        if (t) { vxReveal(t); if (framed) setTimeout(function () { if (idx === i) { wantSlide = !band; var tg = target(steps[i]); slideToBand(tg); layout(true); } }, 450); }
        var first = !card.classList.contains('on'); card.classList.add('on'); hole.classList.add('on'); layout(first); if (first) { setTimeout(function () { layout(true); }, 60); } else setTimeout(layout, 340);
        bNext.focus({ preventScroll: true });
        emit(srcEl || doc, 'vx:tour', { action: 'step', index: i, id: id, step: s });
      }
      function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); skip(); } else if (e.key === 'ArrowRight') go(idx + 1, 1); else if (e.key === 'ArrowLeft') go(idx - 1, -1);
        else if (e.key === 'Tab') { var f = [bSkip, bPrev, bNext].filter(function (b) { return !b.disabled; }), i = f.indexOf(doc.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } } }
      function close(why) { root.removeEventListener('resize', onMove); root.removeEventListener('scroll', onMove, true); clearTimeout(snapT); doc.removeEventListener('keydown', onKey, true); setShift(0); hole.remove(); card.remove(); shield.remove(); if (strips) strips.remove(); if (sio) sio.disconnect(); active = null; if (prevFocus && prevFocus.focus) try { prevFocus.focus({ preventScroll: true }); } catch (e) { } }
      function finish() { store('tour-' + id, 'done'); close('finish'); emit(srcEl || doc, 'vx:tour', { action: 'finish', id: id }); }
      function skip() { store('tour-' + id, 'skipped'); close('skip'); emit(srcEl || doc, 'vx:tour', { action: 'skip', index: idx, id: id }); }
      bNext.onclick = function () { go(idx + 1, 1); }; bPrev.onclick = function () { go(idx - 1, -1); }; bSkip.onclick = skip;
      shield.onclick = function (e) { e.stopPropagation(); };
      root.addEventListener('resize', onMove); root.addEventListener('scroll', onMove, true); doc.addEventListener('keydown', onKey, true);
      emit(srcEl || doc, 'vx:tour', { action: 'start', id: id });
      active = { close: close, go: go, next: function () { go(idx + 1, 1); }, prev: function () { go(idx - 1, -1); }, id: id };
      buildStrips(); go(0, 1); return active;
    }
    function seen(id) { return !!store('tour-' + id); }
    function reset(id) { store('tour-' + id, null); }
    return { start: start, seen: seen, reset: reset, active: function () { return active; } };
  })();

  register('[data-vx-tour]', function (el) {
    var id = el.getAttribute('data-persist') || el.id;
    if (el.hasAttribute('data-autostart') && !TOUR.seen(id)) {
      var t = setTimeout(function () { TOUR.start(el); }, +(el.getAttribute('data-delay') || 400)); return function () { clearTimeout(t); };
    }
  });
  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-vx-tour-start]'); if (!b) return;
    e.preventDefault(); var t = $(b.getAttribute('data-vx-tour-start')); if (t) { if (b.hasAttribute('data-reset')) TOUR.reset(t.getAttribute('data-persist') || t.id); TOUR.start(t); }
  });

  // ---- hotspot beacon ----
  register('[data-vx-beacon]', function (el) {
    var key = el.getAttribute('data-persist'); try { if (key && root.localStorage.getItem('vx-beacon-' + key)) return; } catch (e) { }
    var dot = h('span', { class: 'vx-beacon-dot', 'aria-hidden': 'true' }); el.classList.add('vx-beacon'); el.appendChild(dot);
    var tip = el.getAttribute('data-beacon-label'); if (tip) { dot.setAttribute('data-vx-tip', tip); }
    function dismiss() { dot.remove(); el.classList.remove('vx-beacon'); el.removeEventListener('click', dismiss); el.removeEventListener('focus', dismiss); try { if (key) root.localStorage.setItem('vx-beacon-' + key, '1'); } catch (e) { } emit(el, 'vx:beacon', { dismissed: true, key: key }); }
    el.addEventListener('click', dismiss); if (el.getAttribute('data-dismiss') === 'focus') el.addEventListener('focus', dismiss);
    return function () { el.removeEventListener('click', dismiss); };
  });

  // ---- onboarding checklist ----
  var CHECK = {};
  register('[data-vx-checklist]', function (el) {
    var key = el.getAttribute('data-persist') || '', saved = {}; try { saved = JSON.parse(root.localStorage.getItem('vx-check-' + key) || '{}'); } catch (e) { }
    var items = $$('input[type=checkbox][data-key]', el), bar = $('[data-vx-checklist-bar]', el) || $(el.getAttribute('data-bar') || '#none'), label = $('[data-vx-checklist-label]', el);
    function save() { var o = {}; items.forEach(function (i) { if (i.checked) o[i.getAttribute('data-key')] = 1; }); try { if (key) root.localStorage.setItem('vx-check-' + key, JSON.stringify(o)); } catch (e) { } }
    function paint(quiet) {
      var n = items.filter(function (i) { return i.checked; }).length, p = items.length ? n / items.length : 0;
      items.forEach(function (i) { var l = i.closest('label') || i.parentNode; l.classList.toggle('is-done', i.checked); });
      if (bar) { bar.style.setProperty('--p', p); bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-valuenow', Math.round(p * 100)); bar.setAttribute('aria-valuemin', 0); bar.setAttribute('aria-valuemax', 100); if (!bar.getAttribute('aria-label')) bar.setAttribute('aria-label', 'Setup progress'); }
      if (label) label.textContent = n + ' of ' + items.length + ' done';
      el.classList.toggle('is-complete', items.length > 0 && n === items.length);
      if (!quiet) emit(el, 'vx:checklist', { done: n, total: items.length, complete: n === items.length && items.length > 0 });
    }
    items.forEach(function (i) { if (saved[i.getAttribute('data-key')]) i.checked = true; i.addEventListener('change', function () { save(); paint(); }); });
    function complete(k, v) { items.forEach(function (i) { if (i.getAttribute('data-key') === k) { i.checked = v !== false; } }); save(); paint(); }
    el.__vxCheck = { complete: complete, items: items }; if (key) CHECK[key] = el.__vxCheck;
    // items can complete themselves from tour or click events:  data-complete-on="tour:finish:home" | "click:#selector"
    var offs = [];
    items.forEach(function (i) {
      var on = i.getAttribute('data-complete-on'); if (!on) return; var p = on.split(':'), k = i.getAttribute('data-key');
      if (p[0] === 'tour') { var f = function (e) { if (e.detail && e.detail.action === p[1] && e.detail.id === p[2]) complete(k); }; doc.addEventListener('vx:tour', f); offs.push(function () { doc.removeEventListener('vx:tour', f); }); }
      else if (p[0] === 'click') { var sel = on.slice(6), g = function (e) { if (e.target.closest && e.target.closest(sel)) complete(k); }; doc.addEventListener('click', g); offs.push(function () { doc.removeEventListener('click', g); }); }
    });
    paint(true); return function () { offs.forEach(function (f) { f(); }); };
  });
  function checklist(key) { return CHECK[key] || null; }
  // =========================================================================
  // IMAGE CROPPER + OKLCH COLOUR PICKER
  //   <div data-vx-cropper data-src="photo.jpg" data-aspect="1" data-shape="circle" data-ratios="free,1,1.7778,0.8" data-max-width="1024" data-input="#file"></div>
  //     el.vxCropper.toBlob(cb, 'image/jpeg', .9)   .toDataURL()   .getData()   .setAspect(n)   .rotate(90)   .flip('x')   .reset()   .load(fileOrUrl)
  //     event vx:crop {x,y,width,height,aspect}
  //   <input data-vx-colorpicker value="#4f46e5" data-format="hex|oklch|rgb|hsl" data-swatches="#ef4444,#22c55e" data-alpha>
  //     event vx:color {hex, oklch, rgb, inGamut};  VXPro.color.parse(str) / .format(c, fmt) / .contrast(a, b)
  // =========================================================================
  register('[data-vx-cropper]', function (el) {
    var NS = {}, stage, canvas, box, ctxc, img = null, src = null, W = 0, H = 0, aspect = parseFloat(el.getAttribute('data-aspect')) || 0, shape = el.getAttribute('data-shape') || 'rect', rot = 0, fx = 1, fy = 1, crop = { x: 0, y: 0, w: 0, h: 0 }, mode = null, raf = 0;
    el.classList.add('vx-cropper'); var tb = h('div', { class: 'vx-cropper-bar' }); el.appendChild(tb);
    var wrap = h('div', { class: 'vx-cropper-wrap' }); stage = h('div', { class: 'vx-cropper-stage' }); canvas = h('canvas', { 'aria-hidden': 'true' }); ctxc = canvas.getContext('2d');
    box = h('div', { class: 'vx-cropper-box', tabindex: '0', role: 'application', 'aria-label': 'Crop area. Arrow keys move it, Alt plus arrow keys resize it.' });
    ['nw', 'ne', 'sw', 'se'].forEach(function (d) { box.appendChild(h('span', { class: 'vx-cropper-h ' + d, 'data-h': d })); });
    stage.appendChild(canvas); stage.appendChild(box); wrap.appendChild(stage); el.insertBefore(wrap, tb); el.classList.toggle('is-round', shape === 'circle');
    var info = h('span', { class: 'vx-cropper-info', 'aria-live': 'polite' });
    function btn(t, label, fn, pressed) { var b = h('button', { type: 'button', class: 'vx-btn vx-btn-sm', 'aria-label': label, title: label, html: t, onclick: fn }); if (pressed !== undefined) b.setAttribute('aria-pressed', pressed); tb.appendChild(b); return b; }
    var ratios = (el.getAttribute('data-ratios') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean), rbtn = [];
    ratios.forEach(function (r) { var v = r === 'free' ? 0 : parseFloat(r), lab = r === 'free' ? 'Free' : (Math.abs(v - 1) < .01 ? '1:1' : Math.abs(v - 1.7778) < .01 ? '16:9' : Math.abs(v - 1.3333) < .01 ? '4:3' : Math.abs(v - .8) < .01 ? '4:5' : r); rbtn.push(btn(lab, 'Aspect ' + lab, function () { setAspect(v); }, String(Math.abs(v - aspect) < .001))); rbtn[rbtn.length - 1].__v = v; });
    if (el.getAttribute('data-tools') !== 'false') { btn('&#8634;', 'Rotate left', function () { rotate(-90); }); btn('&#8635;', 'Rotate right', function () { rotate(90); }); btn('&#8596;', 'Flip horizontally', function () { flip('x'); }); btn('&#8597;', 'Flip vertically', function () { flip('y'); }); btn('Reset', 'Reset crop', reset); }
    tb.appendChild(info);

    function scale() { return canvas.clientWidth / (W || 1); }
    function redraw() {
      if (!src) return; var rad = rot * Math.PI / 180, sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height, q = (rot / 90) % 2 !== 0;
      var cap = +el.getAttribute('data-work-width') || 2400, k = Math.min(1, cap / Math.max(sw, sh)); // working copy keeps big photos fast
      W = Math.round((q ? sh : sw) * k); H = Math.round((q ? sw : sh) * k); canvas.width = W; canvas.height = H;
      ctxc.save(); ctxc.translate(W / 2, H / 2); ctxc.rotate(rad); ctxc.scale(fx, fy); ctxc.drawImage(src, -sw * k / 2, -sh * k / 2, sw * k, sh * k); ctxc.restore(); img = true;
    }
    function layout() {
      if (!img) return; var s = scale(); box.style.left = crop.x * s + 'px'; box.style.top = crop.y * s + 'px'; box.style.width = crop.w * s + 'px'; box.style.height = crop.h * s + 'px';
      info.textContent = Math.round(crop.w) + ' x ' + Math.round(crop.h) + ' px';
    }
    function clamp() {
      var min = Math.min(24, W / 4, H / 4); crop.w = Math.max(min, Math.min(crop.w, W)); crop.h = Math.max(min, Math.min(crop.h, H));
      if (aspect) { if (crop.w / crop.h > aspect) crop.w = crop.h * aspect; else crop.h = crop.w / aspect; }
      crop.x = Math.max(0, Math.min(crop.x, W - crop.w)); crop.y = Math.max(0, Math.min(crop.y, H - crop.h));
    }
    function fire() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; layout(); emit(el, 'vx:crop', getData()); }); }
    function initBox() { var m = .8; crop.w = W * m; crop.h = H * m; if (aspect) { if (crop.w / crop.h > aspect) crop.w = crop.h * aspect; else crop.h = crop.w / aspect; } crop.x = (W - crop.w) / 2; crop.y = (H - crop.h) / 2; clamp(); layout(); emit(el, 'vx:crop', getData()); }
    function getData() { return { x: Math.round(crop.x), y: Math.round(crop.y), width: Math.round(crop.w), height: Math.round(crop.h), aspect: aspect, rotate: rot, shape: shape, canvasWidth: W, canvasHeight: H }; }
    function setAspect(v) { aspect = v || 0; rbtn.forEach(function (b) { b.setAttribute('aria-pressed', String(Math.abs((b.__v || 0) - aspect) < .001)); }); if (aspect) { var cx = crop.x + crop.w / 2, cy = crop.y + crop.h / 2; if (crop.w / crop.h > aspect) crop.w = crop.h * aspect; else crop.h = crop.w / aspect; crop.x = cx - crop.w / 2; crop.y = cy - crop.h / 2; } clamp(); layout(); fire(); }
    function rotate(d) { if (!src) return; rot = (rot + d + 360) % 360; redraw(); initBox(); }
    function flip(a) { if (!src) return; if (a === 'x') fx *= -1; else fy *= -1; redraw(); layout(); fire(); }
    function reset() { rot = 0; fx = fy = 1; if (src) { redraw(); initBox(); } }
    function load(s) {
      return new Promise(function (res, rej) {
        function ok(im) { src = im; rot = 0; fx = fy = 1; redraw(); initBox(); el.classList.add('is-ready'); res(im); }
        if (s && s.nodeType === 1 && (s.tagName === 'IMG' || s.tagName === 'CANVAS')) return ok(s);
        var im = new Image(); im.crossOrigin = el.getAttribute('data-cors') || 'anonymous'; im.onload = function () { ok(im); }; im.onerror = function () { emit(el, 'vx:crop-error', { src: String(s) }); rej(new Error('image failed to load')); };
        if (s && s.type && root.URL && root.URL.createObjectURL) { var u = root.URL.createObjectURL(s); im.onload = function () { ok(im); }; im.src = u; } else im.src = s;
      });
    }
    function getCanvas(o) {
      o = o || {}; var maxW = o.width || +el.getAttribute('data-output-width') || +el.getAttribute('data-max-width') || 0, k = W / (src.naturalWidth ? (rot / 90 % 2 ? src.naturalHeight : src.naturalWidth) : W) || 1;
      var sw = crop.w, sh = crop.h, ow = Math.round(sw / (k < 1 ? k : 1)), oh = Math.round(sh / (k < 1 ? k : 1)); // output at original resolution when working copy was shrunk
      if (maxW && ow > maxW) { oh = Math.round(oh * maxW / ow); ow = maxW; }
      var out = doc.createElement('canvas'); out.width = Math.max(1, ow); out.height = Math.max(1, oh); var c = out.getContext('2d');
      if (o.background) { c.fillStyle = o.background; c.fillRect(0, 0, ow, oh); }
      if (shape === 'circle') { c.beginPath(); c.ellipse(ow / 2, oh / 2, ow / 2, oh / 2, 0, 0, Math.PI * 2); c.clip(); }
      c.imageSmoothingQuality = 'high'; c.drawImage(canvas, crop.x, crop.y, crop.w, crop.h, 0, 0, ow, oh); return out;
    }
    function toBlob(cb, type, q, o) { type = type || (shape === 'circle' ? 'image/png' : 'image/jpeg'); getCanvas(o).toBlob(cb, type, q == null ? .92 : q); }
    function toDataURL(type, q, o) { return getCanvas(o).toDataURL(type || (shape === 'circle' ? 'image/png' : 'image/jpeg'), q == null ? .92 : q); }

    // pointer interaction
    function toCanvas(e) { var r = canvas.getBoundingClientRect(), s = W / r.width; return [(e.clientX - r.left) * s, (e.clientY - r.top) * s]; }
    var anchorPt = null, start = null;
    box.addEventListener('pointerdown', function (e) {
      var hd = e.target.getAttribute && e.target.getAttribute('data-h'); e.preventDefault(); box.focus({ preventScroll: true }); try { box.setPointerCapture(e.pointerId); } catch (x) { }
      var p = toCanvas(e); start = { p: p, c: { x: crop.x, y: crop.y, w: crop.w, h: crop.h } };
      if (hd) { mode = 'r'; anchorPt = [hd.indexOf('w') >= 0 ? crop.x + crop.w : crop.x, hd.indexOf('n') >= 0 ? crop.y + crop.h : crop.y]; start.dx = hd.indexOf('w') >= 0 ? -1 : 1; start.dy = hd.indexOf('n') >= 0 ? -1 : 1; } else mode = 'm';
    });
    box.addEventListener('pointermove', function (e) {
      if (!mode) return; var p = toCanvas(e);
      if (mode === 'm') { crop.x = start.c.x + (p[0] - start.p[0]); crop.y = start.c.y + (p[1] - start.p[1]); clamp(); }
      else {
        var ax = anchorPt[0], ay = anchorPt[1], dx = start.dx, dy = start.dy, w = Math.max(10, (p[0] - ax) * dx), hh = Math.max(10, (p[1] - ay) * dy);
        var maxW = dx > 0 ? W - ax : ax, maxH = dy > 0 ? H - ay : ay;
        if (aspect) { if (w / hh > aspect) hh = w / aspect; else w = hh * aspect; var f = Math.min(1, maxW / w, maxH / hh); w *= f; hh *= f; } else { w = Math.min(w, maxW); hh = Math.min(hh, maxH); }
        crop.w = w; crop.h = hh; crop.x = dx > 0 ? ax : ax - w; crop.y = dy > 0 ? ay : ay - hh;
      }
      fire();
    });
    function up() { mode = null; } box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('keydown', function (e) {
      var st = e.shiftKey ? 10 : 1, k = e.key, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!d) return; e.preventDefault();
      if (e.altKey) { crop.w += d[0] * st * 2; crop.h = aspect ? crop.w / aspect : crop.h + d[1] * st * 2; } else { crop.x += d[0] * st; crop.y += d[1] * st; } clamp(); fire();
    });
    var ro = root.ResizeObserver ? new ResizeObserver(layout) : null; if (ro) ro.observe(wrap);
    var inp = el.getAttribute('data-input') ? $(el.getAttribute('data-input')) : null;
    function onFile() { if (inp.files && inp.files[0]) load(inp.files[0]); } if (inp) inp.addEventListener('change', onFile);
    var s0 = el.getAttribute('data-src') || (el.querySelector('img') && el.querySelector('img').getAttribute('src')); var im0 = el.querySelector(':scope > img'); if (im0) { im0.hidden = true; } if (s0) load(s0).catch(function () { });
    el.vxCropper = { load: load, getCanvas: getCanvas, toBlob: toBlob, toDataURL: toDataURL, getData: getData, setAspect: setAspect, rotate: rotate, flip: flip, reset: reset, setShape: function (s) { shape = s; el.classList.toggle('is-round', s === 'circle'); } };
    return function () { if (ro) ro.disconnect(); if (inp) inp.removeEventListener('change', onFile); };
  });

  // ---------------- colour maths (OKLCH) ----------------
  var COLOR = (function () {
    function lin(c) { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }
    function gam(x) { return x <= .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055; }
    function rgb2ok(r, g, b) { var R = lin(r), G = lin(g), B = lin(b), l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), s = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B);
      var L = .2104542553 * l + .793617785 * m - .0040720468 * s, a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, bb = .0259040371 * l + .7827717662 * m - .808675766 * s; var C = Math.sqrt(a * a + bb * bb), hh = C < 1e-4 ? 0 : (Math.atan2(bb, a) * 180 / Math.PI + 360) % 360; return { L: L, C: C, h: hh, a: 1 }; }
    function ok2lin(L, C, hd) { var a = C * Math.cos(hd * Math.PI / 180), b = C * Math.sin(hd * Math.PI / 180), l = Math.pow(L + .3963377774 * a + .2158037573 * b, 3), m = Math.pow(L - .1055613458 * a - .0638541728 * b, 3), s = Math.pow(L - .0894841775 * a - 1.291485548 * b, 3);
      return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]; }
    function toRgb(c) { var v = ok2lin(c.L, c.C, c.h), inn = v.every(function (x) { return x >= -.0005 && x <= 1.0005; }); var o = v.map(function (x) { return Math.round(Math.max(0, Math.min(1, gam(Math.max(0, Math.min(1, x))))) * 255); }); return { r: o[0], g: o[1], b: o[2], a: c.a == null ? 1 : c.a, inGamut: inn }; }
    function hex(c) { var r = toRgb(c), x = function (n) { return ('0' + n.toString(16)).slice(-2); }; return '#' + x(r.r) + x(r.g) + x(r.b) + (r.a < 1 ? x(Math.round(r.a * 255)) : ''); }
    function hsl(c) { var r = toRgb(c), R = r.r / 255, G = r.g / 255, B = r.b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn, s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)), hh = 0; if (d) { if (mx === R) hh = ((G - B) / d + 6) % 6; else if (mx === G) hh = (B - R) / d + 2; else hh = (R - G) / d + 4; hh *= 60; } return 'hsl(' + Math.round(hh) + ' ' + Math.round(s * 100) + '% ' + Math.round(l * 100) + '%' + (r.a < 1 ? ' / ' + (+r.a.toFixed(2)) : '') + ')'; }
    function format(c, f) { var r = toRgb(c); if (f === 'oklch') return 'oklch(' + +(c.L * 100).toFixed(1) + '% ' + +c.C.toFixed(3) + ' ' + +c.h.toFixed(1) + (c.a < 1 ? ' / ' + +c.a.toFixed(2) : '') + ')'; if (f === 'rgb') return 'rgb(' + r.r + ' ' + r.g + ' ' + r.b + (r.a < 1 ? ' / ' + +r.a.toFixed(2) : '') + ')'; if (f === 'hsl') return hsl(c); return hex(c); }
    function parse(s) {
      s = String(s || '').trim().toLowerCase(); var m;
      if ((m = /^#([0-9a-f]{3,8})$/.exec(s))) { var h2 = m[1]; if (h2.length === 3 || h2.length === 4) h2 = h2.split('').map(function (x) { return x + x; }).join(''); if (h2.length !== 6 && h2.length !== 8) return null; var o = rgb2ok(parseInt(h2.slice(0, 2), 16), parseInt(h2.slice(2, 4), 16), parseInt(h2.slice(4, 6), 16)); if (h2.length === 8) o.a = parseInt(h2.slice(6, 8), 16) / 255; return o; }
      if ((m = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?(?:\s*\/\s*([\d.]+)(%?))?\s*\)$/.exec(s))) return { L: parseFloat(m[1]) / (m[2] ? 100 : 1), C: parseFloat(m[3]), h: parseFloat(m[4]) % 360, a: m[5] ? parseFloat(m[5]) / (m[6] ? 100 : 1) : 1 };
      if ((m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[\/,]\s*([\d.]+)(%?))?\s*\)$/.exec(s))) { var q = rgb2ok(+m[1], +m[2], +m[3]); if (m[4]) q.a = parseFloat(m[4]) / (m[5] ? 100 : 1); return q; }
      if ((m = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:\s*[\/,]\s*([\d.]+)(%?))?\s*\)$/.exec(s))) { var H = +m[1] % 360, S = +m[2] / 100, Lg = +m[3] / 100, k = function (n) { return (n + H / 30) % 12; }, aa = S * Math.min(Lg, 1 - Lg), f = function (n) { return Lg - aa * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); }, w = rgb2ok(f(0) * 255, f(8) * 255, f(4) * 255); if (m[4]) w.a = parseFloat(m[4]) / (m[5] ? 100 : 1); return w; }
      return null;
    }
    function lum(c) { var r = toRgb(c); return .2126 * lin(r.r) + .7152 * lin(r.g) + .0722 * lin(r.b); }
    function contrast(a, b) { var A = typeof a === 'string' ? parse(a) : a, B = typeof b === 'string' ? parse(b) : b; if (!A || !B) return 0; var x = lum(A), y = lum(B); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
    return { parse: parse, format: format, toRgb: toRgb, hex: hex, contrast: contrast };
  })();

  register('input[data-vx-colorpicker]', function (inp) {
    var fmt = inp.getAttribute('data-format') || 'hex', alpha = inp.hasAttribute('data-alpha'), cur = COLOR.parse(inp.value) || { L: .6, C: .19, h: 268, a: 1 }, open = false, own = false, lastOut = '';
    var wrapEl = h('span', { class: 'vx-cp' }), sw = h('button', { type: 'button', class: 'vx-cp-swatch', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-label': 'Choose colour' }), swc = h('span', { class: 'vx-cp-fill' }); sw.appendChild(swc);
    inp.parentNode.insertBefore(wrapEl, inp); wrapEl.appendChild(sw); wrapEl.appendChild(inp); inp.classList.add('vx-cp-input');
    var panel = h('div', { class: 'vx-cp-panel', role: 'dialog', 'aria-label': 'Colour picker', id: uid('cp'), hidden: true });
    function slider(lbl, min, max, step) { var i = h('input', { type: 'range', min: min, max: max, step: step, class: 'vx-cp-range', 'aria-label': lbl }), v = h('output', { class: 'vx-cp-val' }), row = h('label', { class: 'vx-cp-row' }, [h('span', { text: lbl }), i, v]); panel.appendChild(row); return { i: i, v: v }; }
    var sL = slider('Lightness', 0, 1, .005), sC = slider('Chroma', 0, .4, .002), sH = slider('Hue', 0, 360, 1), sA = alpha ? slider('Opacity', 0, 1, .01) : null;
    var gamut = h('div', { class: 'vx-cp-gamut' }), tints = h('div', { class: 'vx-cp-tints', role: 'group', 'aria-label': 'Shades' }), sws = h('div', { class: 'vx-cp-sws', role: 'group', 'aria-label': 'Swatches' });
    var foot = h('div', { class: 'vx-cp-foot' }); panel.appendChild(gamut); panel.appendChild(tints);
    (inp.getAttribute('data-swatches') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (c) { var sb = h('button', { type: 'button', class: 'vx-cp-s', 'aria-label': c, title: c, onclick: function () { var p = COLOR.parse(c); if (p) { cur = p; sync(true); } } }); sb.style.background = c; sws.appendChild(sb); });
    if (sws.children.length) panel.appendChild(sws);
    if (root.EyeDropper) foot.appendChild(h('button', { type: 'button', class: 'vx-btn vx-btn-sm', text: 'Pick from screen', onclick: function () { new root.EyeDropper().open().then(function (r) { var p = COLOR.parse(r.sRGBHex); if (p) { cur = p; sync(true); } }).catch(function () { }); } }));
    foot.appendChild(h('button', { type: 'button', class: 'vx-btn vx-btn-sm vx-btn-primary', text: 'Done', onclick: function () { show(false); } })); panel.appendChild(foot); doc.body.appendChild(panel);
    function track(el, stops) { el.style.background = 'linear-gradient(90deg,' + stops.join(',') + ')'; }
    function paint() {
      var hx = COLOR.hex({ L: cur.L, C: cur.C, h: cur.h, a: 1 }); swc.style.background = COLOR.format(cur, 'rgb'); wrapEl.style.setProperty('--cp', hx);
      sL.i.value = cur.L; sC.i.value = cur.C; sH.i.value = cur.h; sL.v.textContent = Math.round(cur.L * 100) + '%'; sC.v.textContent = cur.C.toFixed(3); sH.v.textContent = Math.round(cur.h) + '°'; if (sA) { sA.i.value = cur.a; sA.v.textContent = Math.round(cur.a * 100) + '%'; }
      var a = [], b = [], c = [], i; for (i = 0; i <= 10; i++) { a.push(COLOR.hex({ L: i / 10, C: cur.C, h: cur.h })); b.push(COLOR.hex({ L: cur.L, C: i / 10 * .4, h: cur.h })); } for (i = 0; i <= 12; i++) c.push(COLOR.hex({ L: cur.L, C: cur.C, h: i * 30 }));
      track(sL.i, a); track(sC.i, b); track(sH.i, c); if (sA) track(sA.i, ['transparent', hx]);
      var rgb = COLOR.toRgb(cur); gamut.textContent = rgb.inGamut ? 'Inside normal screen colours' : 'Outside normal screens: shown as the closest colour'; gamut.className = 'vx-cp-gamut ' + (rgb.inGamut ? 'ok' : 'warn');
      tints.innerHTML = ''; [.96, .84, .68, .5, .32, .2].forEach(function (l) { var c2 = { L: l, C: Math.min(cur.C, .16), h: cur.h, a: 1 }, bt = h('button', { type: 'button', class: 'vx-cp-t', title: COLOR.hex(c2), 'aria-label': 'Shade ' + COLOR.hex(c2), onclick: function () { cur.L = c2.L; cur.C = c2.C; sync(true); } }); bt.style.background = COLOR.hex(c2); tints.appendChild(bt); });
    }
    function out() { var v = COLOR.format(cur, fmt); inp.value = v; lastOut = v; return v; }
    function sync(fire) { paint(); var v = out(); if (fire) { own = true; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); own = false; emit(inp, 'vx:color', { value: v, hex: COLOR.hex(cur), oklch: COLOR.format(cur, 'oklch'), rgb: COLOR.format(cur, 'rgb'), inGamut: COLOR.toRgb(cur).inGamut, alpha: cur.a }); } }
    [[sL, 'L'], [sC, 'C'], [sH, 'h'], [sA, 'a']].forEach(function (p) { if (p[0]) p[0].i.addEventListener('input', function () { cur[p[1]] = parseFloat(p[0].i.value); sync(true); }); });
    inp.addEventListener('change', function () { if (own || inp.value === lastOut) return; var p = COLOR.parse(inp.value); if (p) { cur = p; paint(); } });
    inp.addEventListener('blur', function () { var p = COLOR.parse(inp.value); if (p && !own && inp.value !== lastOut) { cur = p; sync(false); } });
    function pos() { vxPlace(sw, panel, 'bottom-start', 6); }
    function show(v) { open = v; panel.hidden = !v; sw.setAttribute('aria-expanded', v); if (v) { pos(); doc.addEventListener('pointerdown', away, true); doc.addEventListener('keydown', esc, true); root.addEventListener('resize', pos); sL.i.focus({ preventScroll: true }); } else { doc.removeEventListener('pointerdown', away, true); doc.removeEventListener('keydown', esc, true); root.removeEventListener('resize', pos); } }
    function away(e) { if (!panel.contains(e.target) && !wrapEl.contains(e.target)) show(false); }
    function esc(e) { if (e.key === 'Escape') { show(false); sw.focus(); } }
    sw.addEventListener('click', function () { show(!open); });
    sync(false);
    return function () { show(false); panel.remove(); };
  });
  // =========================================================================
  // PWA KIT (runtime half; `vx pwa` writes manifest, service worker, offline page and icons)
  //   <html data-vx-sw="/sw.js">                     registers the service worker, announces updates
  //   <button data-vx-install hidden>Install app</button>   shown only when the browser can install it
  //   <div data-vx-offline hidden>You are offline.</div>    shown while offline
  //   <span data-vx-queue-count></span>              number of saved actions waiting to send
  //   VXPro.pwa.send(url, {method, headers, body})   sends now, or saves and sends when back online
  // NOTIFICATION CENTRE
  //   <div data-vx-notify data-src="/api/notes.json" data-poll="30" data-persist="notes" data-toast></div>
  //   VXPro.notify.push({id, title, text, time, href, type: info|success|warning|danger, read})
  // =========================================================================
  var PWA = (function () {
    var deferred = null, QK = 'vx-pwa-queue', flushing = false, sw = null;
    function lsGet(k, d) { try { return JSON.parse(root.localStorage.getItem(k)) || d; } catch (e) { return d; } }
    function lsSet(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
    function online() { return root.navigator ? root.navigator.onLine !== false : true; }
    function standalone() { return (root.matchMedia && root.matchMedia('(display-mode: standalone)').matches) || (root.navigator && root.navigator.standalone === true); }
    function isIOS() { return /iphone|ipad|ipod/i.test((root.navigator && root.navigator.userAgent) || '') && !standalone(); }
    function paint() {
      doc.documentElement.classList.toggle('is-offline', !online()); doc.documentElement.classList.toggle('is-standalone', standalone());
      $$('[data-vx-offline]').forEach(function (b) { b.hidden = online(); if (!b.getAttribute('role')) b.setAttribute('role', 'status'); });
      $$('[data-vx-install]').forEach(function (b) { b.hidden = !(deferred && !standalone()); });
      $$('[data-vx-install-hint]').forEach(function (b) { b.hidden = !isIOS(); });
      var n = lsGet(QK, []).length; $$('[data-vx-queue-count]').forEach(function (c) { c.textContent = n; c.hidden = false; });
    }
    function queue() { return lsGet(QK, []); }
    function send(url, o) {
      o = o || {}; var method = (o.method || 'GET').toUpperCase();
      if (online()) return root.fetch(url, o).catch(function (err) { if (method === 'GET') throw err; return enqueue(url, o); });
      if (method === 'GET') return root.fetch(url, o);
      return Promise.resolve(enqueue(url, o));
    }
    function enqueue(url, o) { var q = lsGet(QK, []); q.push({ url: url, method: (o.method || 'POST').toUpperCase(), headers: o.headers || {}, body: typeof o.body === 'string' ? o.body : (o.body == null ? null : JSON.stringify(o.body)), t: Date.now() }); lsSet(QK, q); paint(); emit(doc, 'vx:pwa', { action: 'queued', count: q.length }); return { queued: true, ok: true, status: 202 }; }
    function flush() {
      if (flushing || !online()) return Promise.resolve(0); var q = lsGet(QK, []); if (!q.length) return Promise.resolve(0); flushing = true; var sent = 0;
      return q.reduce(function (p, it) { return p.then(function () { return root.fetch(it.url, { method: it.method, headers: it.headers, body: it.body }).then(function (r) { if (r.ok || (r.status >= 400 && r.status < 500)) { sent++; var cur = lsGet(QK, []); cur = cur.filter(function (x) { return !(x.t === it.t && x.url === it.url); }); lsSet(QK, cur); } }).catch(function () { }); }); }, Promise.resolve()).then(function () { flushing = false; paint(); if (sent) emit(doc, 'vx:pwa', { action: 'synced', count: sent }); return sent; });
    }
    function install() { if (!deferred) return Promise.resolve(false); var d = deferred; deferred = null; paint(); d.prompt(); return d.userChoice.then(function (c) { emit(doc, 'vx:pwa', { action: 'install', outcome: c.outcome }); return c.outcome === 'accepted'; }); }
    function register(url, o) {
      if (!root.navigator || !root.navigator.serviceWorker) return Promise.resolve(null);
      return root.navigator.serviceWorker.register(url, o || {}).then(function (reg) {
        sw = reg; reg.addEventListener('updatefound', function () { var nw = reg.installing; if (nw) nw.addEventListener('statechange', function () { if (nw.state === 'installed' && root.navigator.serviceWorker.controller) { emit(doc, 'vx:pwa', { action: 'update', registration: reg }); $$('[data-vx-update]').forEach(function (b) { b.hidden = false; }); } }); });
        return reg;
      });
    }
    function applyUpdate() { if (sw && sw.waiting) { sw.waiting.postMessage({ type: 'SKIP_WAITING' }); root.navigator.serviceWorker.addEventListener('controllerchange', function () { root.location.reload(); }, { once: true }); } else if (root.location) root.location.reload(); }
    root.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; paint(); });
    root.addEventListener('appinstalled', function () { deferred = null; paint(); emit(doc, 'vx:pwa', { action: 'installed' }); });
    root.addEventListener('online', function () { paint(); flush(); emit(doc, 'vx:pwa', { action: 'online' }); });
    root.addEventListener('offline', function () { paint(); emit(doc, 'vx:pwa', { action: 'offline' }); });
    doc.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-vx-install],[data-vx-update]'); if (!b) return; if (b.hasAttribute('data-vx-install')) install(); else applyUpdate(); });
    return { send: send, flush: flush, queue: queue, install: install, register: register, update: applyUpdate, online: online, standalone: standalone, paint: paint, canInstall: function () { return !!deferred; } };
  })();
  register('[data-vx-sw]', function (el) { PWA.register(el.getAttribute('data-vx-sw')); });
  register('[data-vx-install],[data-vx-offline],[data-vx-queue-count],[data-vx-install-hint],[data-vx-update]', function (el) { if (el.hasAttribute('data-vx-update')) el.hidden = true; PWA.paint(); });

  // ---------------- notification centre ----------------
  var NOTIFY = (function () {
    var hubs = [];
    function ago(t) { var s = Math.max(0, (Date.now() - t) / 1000); if (s < 45) return 'now'; if (s < 3600) return Math.round(s / 60) + 'm'; if (s < 86400) return Math.round(s / 3600) + 'h'; if (s < 604800) return Math.round(s / 86400) + 'd'; return new Date(t).toLocaleDateString(); }
    function dayKey(t) { var d = new Date(t), n = new Date(), a = new Date(d.getFullYear(), d.getMonth(), d.getDate()), b = new Date(n.getFullYear(), n.getMonth(), n.getDate()), diff = Math.round((b - a) / 86400000); return diff <= 0 ? 'Today' : diff === 1 ? 'Yesterday' : 'Earlier'; }
    function toTime(x) { if (x == null) return Date.now(); if (typeof x === 'number') return x; var d = Date.parse(x); return isNaN(d) ? Date.now() : d; }
    function mount(el) {
      var key = el.getAttribute('data-persist') || '', items = [], readSet = {}, tab = 'all', open = false, max = +el.getAttribute('data-max') || 50, timer = 0, es = null;
      try { readSet = JSON.parse(root.localStorage.getItem('vx-notify-' + key) || '{}'); } catch (e) { }
      el.classList.add('vx-notify'); el.innerHTML = '';
      var bell = h('button', { type: 'button', class: 'vx-notify-bell', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-label': 'Notifications' }), badge = h('span', { class: 'vx-notify-badge', 'aria-hidden': 'true', hidden: true });
      bell.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 6 2 7 2 7H4s2-1 2-7"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>'; bell.appendChild(badge);
      var panel = h('div', { class: 'vx-notify-panel', role: 'dialog', 'aria-label': 'Notifications', id: uid('nt'), hidden: true }), live = h('div', { class: 'vx-sr-only', 'aria-live': 'polite', role: 'status' });
      var title = h('strong', { text: el.getAttribute('data-title') || 'Notifications' }), mark = h('button', { type: 'button', class: 'vx-btn vx-btn-sm vx-btn-ghost', text: 'Mark all read' }), head = h('div', { class: 'vx-notify-head' }, [title, mark]);
      var tAll = h('button', { type: 'button', class: 'vx-notify-tab', 'aria-pressed': 'true', text: 'All' }), tUn = h('button', { type: 'button', class: 'vx-notify-tab', 'aria-pressed': 'false', text: 'Unread' }), tabs = h('div', { class: 'vx-notify-tabs' }, [tAll, tUn]);
      var list = h('div', { class: 'vx-notify-list' }), foot = el.getAttribute('data-all-href') ? h('a', { class: 'vx-notify-foot', href: el.getAttribute('data-all-href'), text: 'See all' }) : null;
      panel.appendChild(head); panel.appendChild(tabs); panel.appendChild(list); if (foot) panel.appendChild(foot); el.appendChild(bell); el.appendChild(live); doc.body.appendChild(panel);
      function save() { try { if (key) root.localStorage.setItem('vx-notify-' + key, JSON.stringify(readSet)); } catch (e) { } }
      function isRead(n) { return !!(n.read || readSet[n.id]); }
      function unread() { return items.filter(function (n) { return !isRead(n); }).length; }
      function render() {
        list.innerHTML = ''; var show = items.filter(function (n) { return tab === 'all' || !isRead(n); }).sort(function (a, b) { return b.time - a.time; });
        if (!show.length) list.appendChild(h('div', { class: 'vx-notify-empty', text: tab === 'all' ? 'No notifications' : 'You are all caught up' }));
        var last = ''; show.forEach(function (n) {
          var g = dayKey(n.time); if (g !== last) { last = g; list.appendChild(h('div', { class: 'vx-notify-group', text: g })); }
          var row = h(n.href ? 'a' : 'button', { class: 'vx-notify-item t-' + (n.type || 'info') + (isRead(n) ? '' : ' is-unread'), href: n.href || null, type: n.href ? null : 'button', 'data-id': n.id });
          row.appendChild(h('span', { class: 'vx-notify-ic', 'aria-hidden': 'true', text: n.icon || ({ success: '✓', warning: '!', danger: '!', message: '✉' }[n.type] || 'i') }));
          row.appendChild(h('span', { class: 'vx-notify-body' }, [h('b', { text: n.title || '' }), n.text ? h('small', { text: n.text }) : null, h('small', { class: 'vx-notify-time', text: ago(n.time) })]));
          row.appendChild(h('span', { class: 'vx-notify-dot', 'aria-label': isRead(n) ? '' : 'unread' }));
          row.addEventListener('click', function (e) { var ev = emit(el, 'vx:notify', { action: 'click', item: n }); markRead(n); if (ev.defaultPrevented) e.preventDefault(); });
          list.appendChild(row);
        });
        var u = unread(); badge.textContent = u > 9 ? '9+' : u; badge.hidden = !u; bell.setAttribute('aria-label', 'Notifications' + (u ? ', ' + u + ' unread' : ''));
      }
      function markRead(n) { if (isRead(n)) return; readSet[n.id] = 1; n.read = true; save(); render(); emit(el, 'vx:notify', { action: 'read', item: n }); }
      function markAll() { items.forEach(function (n) { readSet[n.id] = 1; n.read = true; }); save(); render(); emit(el, 'vx:notify', { action: 'readall' }); }
      function push(raw, quiet) {
        var n = { id: raw.id != null ? String(raw.id) : uid('n'), title: raw.title, text: raw.text, time: toTime(raw.time), href: raw.href, type: raw.type, icon: raw.icon, read: !!raw.read };
        var ex = items.filter(function (i) { return i.id === n.id; })[0]; if (ex) { Object.keys(n).forEach(function (k) { if (n[k] !== undefined) ex[k] = n[k]; }); render(); return ex; }
        items.unshift(n); if (items.length > max) items.length = max; render();
        if (!quiet && !isRead(n)) {
          bell.classList.remove('is-ring'); void bell.offsetWidth; bell.classList.add('is-ring'); live.textContent = 'New notification: ' + (n.title || ''); setTimeout(function () { live.textContent = ''; }, 1500);
          if (el.hasAttribute('data-toast') && root.VXUI && root.VXUI.toast) root.VXUI.toast((n.title || '') + (n.text ? ' - ' + n.text : ''), { type: n.type === 'danger' ? 'danger' : (n.type === 'success' ? 'success' : '') });
          emit(el, 'vx:notify', { action: 'push', item: n });
        } return n;
      }
      function setTab(t) { tab = t; tAll.setAttribute('aria-pressed', t === 'all'); tUn.setAttribute('aria-pressed', t === 'unread'); render(); }
      function pos() { vxPlace(bell, panel, el.getAttribute('data-placement') || 'bottom-end', 8); }
      function show(v) { open = v; panel.hidden = !v; bell.setAttribute('aria-expanded', v); if (v) { render(); pos(); doc.addEventListener('pointerdown', away, true); doc.addEventListener('keydown', esc, true); root.addEventListener('resize', pos); emit(el, 'vx:notify', { action: 'open' }); } else { doc.removeEventListener('pointerdown', away, true); doc.removeEventListener('keydown', esc, true); root.removeEventListener('resize', pos); } }
      function away(e) { if (!panel.contains(e.target) && !el.contains(e.target)) show(false); }
      function esc(e) { if (e.key === 'Escape') { show(false); bell.focus(); } }
      bell.addEventListener('click', function () { show(!open); }); mark.addEventListener('click', markAll); tAll.addEventListener('click', function () { setTab('all'); }); tUn.addEventListener('click', function () { setTab('unread'); });
      function load(first) { var u = el.getAttribute('data-src'); if (!u) return; root.fetch(u, { credentials: 'same-origin', headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); }).then(function (d) { (Array.isArray(d) ? d : d.items || []).forEach(function (r) { push(r, first); }); }).catch(function () { }); }
      load(true); var poll = +el.getAttribute('data-poll') || 0; if (poll) timer = setInterval(function () { if (!doc.hidden) load(false); }, poll * 1000);
      var sse = el.getAttribute('data-sse'); if (sse && root.EventSource) { es = new EventSource(sse); es.onmessage = function (m) { try { var d = JSON.parse(m.data); (Array.isArray(d) ? d : [d]).forEach(function (r) { push(r, false); }); } catch (x) { } }; }
      var api = { push: push, markAll: markAll, items: function () { return items.slice(); }, unread: unread, open: function () { show(true); }, close: function () { show(false); } };
      el.vxNotify = api; hubs.push(api); render();
      return function () { clearInterval(timer); if (es) es.close(); show(false); panel.remove(); hubs = hubs.filter(function (x) { return x !== api; }); };
    }
    return { mount: mount, push: function (r, sel) { var t = sel ? $(sel) : $('[data-vx-notify]'); if (t && t.vxNotify) return t.vxNotify.push(r); return null; }, hubs: function () { return hubs; } };
  })();
  register('[data-vx-notify]', NOTIFY.mount);

  // =========================================================================
  // CONTEXT MENU  <div data-vx-contextmenu="#menu"> right-click / long-press / Shift+F10 </div>
  //   <div class="vx-menu" id="menu" role="menu" hidden> <button role="menuitem" data-action="rename">Rename</button> <hr> … </div>
  // Event on the menu: vx:menu {action, item, target}
  // =========================================================================
  var ctx = { menu: null, target: null };
  function closeMenu() { if (ctx.menu) { ctx.menu.hidden = true; ctx.menu = null; } }
  function openMenu(menu, x, y, target) {
    closeMenu(); ctx.menu = menu; ctx.target = target;
    menu.hidden = false; menu.style.position = 'fixed'; menu.style.left = '0px'; menu.style.top = '0px';
    var w = menu.offsetWidth, hh = menu.offsetHeight;
    menu.style.left = Math.max(4, Math.min(x, root.innerWidth - w - 4)) + 'px'; menu.style.top = Math.max(4, Math.min(y, root.innerHeight - hh - 4)) + 'px';
    var first = $('[role=menuitem]:not([disabled])', menu); if (first) first.focus();
  }
  doc.addEventListener('contextmenu', function (e) {
    var host = e.target.closest('[data-vx-contextmenu]'); if (!host) return;
    var menu = $(host.dataset.vxContextmenu); if (!menu) return;
    e.preventDefault(); openMenu(menu, e.clientX, e.clientY, e.target);
  });
  doc.addEventListener('keydown', function (e) {
    if (ctx.menu) {
      var items = $$('[role=menuitem]:not([disabled])', ctx.menu), i = items.indexOf(doc.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); } else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
      else if (e.key === 'Escape') { var t = ctx.target; closeMenu(); if (t && t.focus) t.focus(); }
      else if (e.key === 'Tab') closeMenu();
      return;
    }
    if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
      var host = e.target.closest && e.target.closest('[data-vx-contextmenu]'); if (!host) return;
      var menu = $(host.dataset.vxContextmenu); if (!menu) return; e.preventDefault();
      var r = e.target.getBoundingClientRect(); openMenu(menu, r.left + 12, r.bottom - 4, e.target);
    }
  });
  doc.addEventListener('click', function (e) {
    if (!ctx.menu) return;
    var it = e.target.closest('[role=menuitem]');
    if (it && ctx.menu.contains(it) && !it.disabled) { var m = ctx.menu, t = ctx.target; closeMenu(); emit(m, 'vx:menu', { action: it.dataset.action || it.textContent.trim(), item: it, target: t }); }
    else if (!ctx.menu.contains(e.target)) closeMenu();
  });
  doc.addEventListener('pointerdown', function (e) { if (ctx.menu && !ctx.menu.contains(e.target)) closeMenu(); }, true);
  root.addEventListener('blur', closeMenu); root.addEventListener('resize', closeMenu);
  var lp = 0;
  doc.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch') return; var host = e.target.closest('[data-vx-contextmenu]'); if (!host) return;
    var x = e.clientX, y = e.clientY, tgt = e.target; clearTimeout(lp);
    lp = setTimeout(function () { var menu = $(host.dataset.vxContextmenu); if (menu) openMenu(menu, x, y, tgt); }, 550);
  });
  ['pointerup', 'pointermove', 'pointercancel'].forEach(function (n) { doc.addEventListener(n, function () { clearTimeout(lp); }); });

  // =========================================================================
  // COMMAND PALETTE  Ctrl/Cmd+K  (or [data-vx-command-open="#id"])
  //   <dialog class="vx-command" id="cmd" data-vx-command>
  //     <input class="vx-command-input" placeholder="Type a command…">
  //     <div class="vx-command-list"> <div class="vx-command-group">Go to</div> <button class="vx-command-item" data-keywords="home start">Dashboard</button> <a class="vx-command-item" href="…">…</a> </div>
  //     <p class="vx-command-empty" hidden>No results</p>
  //   </dialog>
  // Selecting an item clicks it (links navigate). Event: vx:command {item}
  // =========================================================================
  function score(q, text) {
    q = q.toLowerCase(); text = text.toLowerCase();
    if (!q) return 1; var idx = text.indexOf(q); if (idx >= 0) return 100 - idx + (idx === 0 ? 50 : 0);
    var qi = 0, s = 0, last = -2;
    for (var i = 0; i < text.length && qi < q.length; i++) if (text[i] === q[qi]) { s += (i === last + 1) ? 3 : 1; last = i; qi++; }
    return qi === q.length ? s : 0;
  }
  register('dialog[data-vx-command]', function (dlg) {
    var input = $('.vx-command-input', dlg), list = $('.vx-command-list', dlg), empty = $('.vx-command-empty', dlg);
    var all = $$('.vx-command-item', list), act = 0, vis = [];
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-expanded', 'true'); input.setAttribute('autocomplete', 'off');
    list.setAttribute('role', 'listbox'); list.id = list.id || uid('cmdl'); input.setAttribute('aria-controls', list.id);
    all.forEach(function (it, i) { it.setAttribute('role', 'option'); it.id = it.id || uid('cmd'); it.tabIndex = -1; it.__o = i; });
    var groups = $$('.vx-command-group', list);
    function filter() {
      var q = input.value.trim();
      var scored = all.map(function (it) { return { it: it, s: score(q, it.textContent + ' ' + (it.dataset.keywords || '')) }; });
      vis = scored.filter(function (x) { return x.s > 0; }).sort(function (a, b) { return q ? b.s - a.s || a.it.__o - b.it.__o : a.it.__o - b.it.__o; }).map(function (x) { return x.it; });
      all.forEach(function (it) { it.hidden = vis.indexOf(it) < 0; });
      if (q) { groups.forEach(function (g) { g.hidden = true; }); vis.forEach(function (it) { list.appendChild(it); }); }
      else { groups.forEach(function (g) { g.hidden = false; }); rebuild(); }
      empty.hidden = vis.length > 0; set(0);
    }
    var skeleton = Array.prototype.slice.call(list.children);
    function rebuild() { skeleton.forEach(function (n) { list.appendChild(n); }); }
    function set(i) {
      act = vis.length ? (i + vis.length) % vis.length : 0;
      all.forEach(function (it) { it.classList.remove('is-active'); it.setAttribute('aria-selected', 'false'); });
      var a = vis[act]; if (a) { a.classList.add('is-active'); a.setAttribute('aria-selected', 'true'); input.setAttribute('aria-activedescendant', a.id); a.scrollIntoView({ block: 'nearest' }); }
    }
    function run(it) { if (it) it.click(); }
    function open() { input.value = ''; filter(); if (!dlg.open) dlg.showModal(); input.focus(); }
    dlg.__vxOpen = open;
    input.addEventListener('input', filter);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); set(act + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); set(act - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); run(vis[act]); }
    });
    list.addEventListener('click', function (e) { var it = e.target.closest('.vx-command-item'); if (it) { dlg.close(); emit(dlg, 'vx:command', { item: it }); } });
    list.addEventListener('pointermove', function (e) { var it = e.target.closest('.vx-command-item'); if (it) { var i = vis.indexOf(it); if (i >= 0 && i !== act) set(i); } });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    filter();
  });
  doc.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      var d = $('dialog[data-vx-command]'); if (!d) return; e.preventDefault(); if (d.open) d.close(); else d.__vxOpen();
    }
  });
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-vx-command-open]'); if (!b) return;
    var d = $(b.dataset.vxCommandOpen) || $('dialog[data-vx-command]'); if (d && d.__vxOpen) d.__vxOpen();
  });

  // =========================================================================
  // FILE MANAGER  <div data-vx-filemanager data-files='[{"name":"Docs","type":"folder","children":[…]},{"name":"a.pdf","type":"file","size":120000,"modified":"2026-12-01"}]'>
  // Navigate (double-click / Enter), breadcrumb, search, list/grid view, multi-select (Ctrl/Shift), rename (F2), new folder, delete (Del),
  // drag files in from the desktop. The manager only edits its own in-memory tree: listen to events to talk to your server:
  //   vx:fm-open {item,path}   vx:fm-rename {item,from}   vx:fm-delete {items}   vx:fm-newfolder {item}   vx:fm-upload {files,path}
  // =========================================================================
  function bytes(n) { if (n === undefined || n === null) return ''; var u = ['B', 'KB', 'MB', 'GB']; var i = 0; while (n >= 1024 && i < 3) { n /= 1024; i++; } return (i ? n.toFixed(1) : n) + ' ' + u[i]; }
  register('[data-vx-filemanager]', function (el) {
    var root_ = { name: 'Home', type: 'folder', children: json(el.dataset.files, []) };
    var path = [root_], sel = [], last = null, q = '', view = el.dataset.view === 'grid' ? 'grid' : 'list', renaming = null;
    var menuId = uid('fmenu');
    var menu = h('div', { class: 'vx-menu', id: menuId, role: 'menu', hidden: true }, [
      h('button', { type: 'button', role: 'menuitem', 'data-action': 'open', text: 'Open' }),
      h('button', { type: 'button', role: 'menuitem', 'data-action': 'rename', text: 'Rename' }),
      h('hr', { class: 'vx-menu-sep' }),
      h('button', { type: 'button', role: 'menuitem', 'data-action': 'delete', class: 'is-danger', text: 'Delete' })
    ]);
    function cur() { return path[path.length - 1]; }
    function items() {
      var l = (cur().children || []).slice().filter(function (c) { return !q || c.name.toLowerCase().indexOf(q.toLowerCase()) >= 0; });
      return l.sort(function (a, b) { return (a.type === b.type ? 0 : a.type === 'folder' ? -1 : 1) || a.name.localeCompare(b.name, undefined, { numeric: true }); });
    }
    function ext(n) { var m = /\.([a-z0-9]+)$/i.exec(n); return m ? m[1].toUpperCase() : ''; }
    function draw() {
      el.innerHTML = ''; el.classList.add('vx-fm'); el.setAttribute('data-vx-contextmenu', '#' + menuId);
      var crumbs = h('nav', { class: 'vx-fm-crumbs', 'aria-label': 'Folder path' });
      path.forEach(function (p, i) { if (i) crumbs.appendChild(h('span', { class: 'vx-fm-sep', text: '/' })); crumbs.appendChild(h('button', { type: 'button', class: 'vx-fm-crumb', 'data-up': i, 'aria-current': i === path.length - 1 ? 'page' : null, text: p.name })); });
      var search = h('input', { class: 'vx-input vx-fm-search', type: 'search', placeholder: 'Search this folder', 'aria-label': 'Search files', value: q });
      search.addEventListener('input', function () { q = search.value; var pos = search.selectionStart; draw(); var s = $('.vx-fm-search', el); s.focus(); s.setSelectionRange(pos, pos); });
      var fileIn = h('input', { type: 'file', multiple: true, hidden: true });
      fileIn.addEventListener('change', function () { addFiles(Array.prototype.slice.call(fileIn.files)); });
      var bar = h('div', { class: 'vx-fm-bar' }, [crumbs, h('div', { class: 'vx-fm-tools' }, [search,
        h('button', { type: 'button', class: 'vx-btn vx-btn-outline vx-btn-sm', 'data-fm': 'newfolder', html: icon('plus') + ' Folder' }),
        h('button', { type: 'button', class: 'vx-btn vx-btn-outline vx-btn-sm', 'data-fm': 'upload', html: icon('upload') + ' Upload' }),
        h('button', { type: 'button', class: 'vx-btn vx-btn-ghost vx-btn-sm vx-btn-icon', 'data-fm': 'view', 'aria-label': 'Switch to ' + (view === 'list' ? 'grid' : 'list') + ' view', html: icon(view === 'list' ? 'grid' : 'list') }), fileIn])]);
      var list = items();
      var body = h('div', { class: 'vx-fm-body is-' + view, role: 'listbox', 'aria-multiselectable': 'true', 'aria-label': cur().name });
      if (view === 'list') body.appendChild(h('div', { class: 'vx-fm-row vx-fm-head', 'aria-hidden': 'true' }, [h('span', { text: 'Name' }), h('span', { text: 'Size' }), h('span', { text: 'Modified' })]));
      list.forEach(function (it, i) {
        var on = sel.indexOf(it) >= 0;
        var nameEl = renaming === it ? h('input', { class: 'vx-input vx-fm-rename', value: it.name, 'aria-label': 'Name' }) : h('span', { class: 'vx-fm-name', text: it.name });
        var row = h('div', { class: 'vx-fm-item' + (on ? ' is-selected' : '') + (view === 'list' ? ' vx-fm-row' : ''), role: 'option', 'aria-selected': on ? 'true' : 'false', tabindex: (on || (!sel.length && i === 0)) ? '0' : '-1', 'data-i': i }, view === 'list' ?
          [h('span', { class: 'vx-fm-cell-name' }, [h('span', { class: 'vx-fm-ico is-' + it.type, html: icon(it.type === 'folder' ? 'folder' : 'file') }), nameEl]), h('span', { class: 'vx-fm-meta', text: it.type === 'folder' ? ((it.children || []).length + ' items') : bytes(it.size) }), h('span', { class: 'vx-fm-meta', text: it.modified || '' })] :
          [h('span', { class: 'vx-fm-ico is-' + it.type, html: icon(it.type === 'folder' ? 'folder' : 'file') }), nameEl, h('span', { class: 'vx-fm-meta', text: it.type === 'folder' ? '' : ext(it.name) + ' ' + bytes(it.size) })]);
        body.appendChild(row);
      });
      if (!list.length) body.appendChild(h('p', { class: 'vx-fm-empty', text: q ? 'No files match' : 'This folder is empty. Drop files here.' }));
      var status = h('div', { class: 'vx-fm-status', 'aria-live': 'polite', text: list.length + ' item' + (list.length === 1 ? '' : 's') + (sel.length ? ' · ' + sel.length + ' selected' : '') });
      el.appendChild(bar); el.appendChild(body); el.appendChild(status); el.appendChild(menu);
      if (renaming) { var ri = $('.vx-fm-rename', el); ri.focus(); ri.select(); ri.addEventListener('keydown', function (e) { if (e.key === 'Enter') finishRename(ri.value); else if (e.key === 'Escape') { renaming = null; draw(); } e.stopPropagation(); }); ri.addEventListener('blur', function () { if (renaming) finishRename(ri.value); }); ri.addEventListener('click', function (e) { e.stopPropagation(); }); ri.addEventListener('dblclick', function (e) { e.stopPropagation(); }); }
    }
    function paintSel() {
      var list = items();
      $$('.vx-fm-item', el).forEach(function (row) {
        var it = list[+row.dataset.i], on = sel.indexOf(it) >= 0;
        row.classList.toggle('is-selected', on); row.setAttribute('aria-selected', on ? 'true' : 'false'); row.tabIndex = (on && it === (sel[sel.length - 1])) ? 0 : -1;
      });
      if (!sel.length) { var f0 = $('.vx-fm-item', el); if (f0) f0.tabIndex = 0; }
      var st = $('.vx-fm-status', el); if (st) st.textContent = list.length + ' item' + (list.length === 1 ? '' : 's') + (sel.length ? ' · ' + sel.length + ' selected' : '');
    }
    function finishRename(v) {
      var it = renaming; renaming = null; v = (v || '').trim().replace(/[\/\\]/g, '');
      if (it && v && v !== it.name) { var from = it.name; it.name = v; emit(el, 'vx:fm-rename', { item: it, from: from }); }
      draw();
    }
    function open(it) {
      if (it.type === 'folder') { path.push(it); sel = []; q = ''; draw(); focusFirst(); } emit(el, 'vx:fm-open', { item: it, path: path.map(function (p) { return p.name; }) });
    }
    function focusFirst() { var f = $('.vx-fm-item', el); if (f) f.focus(); }
    function remove(list) {
      if (!list.length) return; var c = cur();
      c.children = c.children.filter(function (x) { return list.indexOf(x) < 0; }); sel = []; emit(el, 'vx:fm-delete', { items: list }); draw();
    }
    function addFiles(files) {
      if (!files.length) return; var c = cur(); var d = new Date();
      files.forEach(function (f) { c.children.push({ name: f.name, type: 'file', size: f.size, modified: iso(d), file: f }); });
      emit(el, 'vx:fm-upload', { files: files, path: path.map(function (p) { return p.name; }) }); draw();
    }
    function newFolder() {
      var c = cur(), n = 'New folder', i = 1; while (c.children.some(function (x) { return x.name === n; })) n = 'New folder ' + (++i);
      var f = { name: n, type: 'folder', children: [], modified: iso(new Date()) }; c.children.push(f); q = ''; renaming = f; sel = [f]; draw(); emit(el, 'vx:fm-newfolder', { item: f });
    }
    el.addEventListener('click', function (e) {
      var up = e.target.closest('[data-up]'); if (up) { path = path.slice(0, +up.dataset.up + 1); sel = []; q = ''; draw(); return; }
      var t = e.target.closest('[data-fm]'); if (t) { var a = t.dataset.fm; if (a === 'view') { view = view === 'list' ? 'grid' : 'list'; draw(); } else if (a === 'newfolder') newFolder(); else if (a === 'upload') $('input[type=file]', el).click(); return; }
      var row = e.target.closest('.vx-fm-item'); if (!row) { if (e.target.closest('.vx-fm-body')) { sel = []; paintSel(); } return; }
      var list = items(), it = list[+row.dataset.i];
      if (e.shiftKey && last) { var a1 = list.indexOf(last), b1 = list.indexOf(it); sel = list.slice(Math.min(a1, b1), Math.max(a1, b1) + 1); }
      else if (e.ctrlKey || e.metaKey) { var k = sel.indexOf(it); if (k >= 0) sel.splice(k, 1); else sel.push(it); last = it; }
      else { sel = [it]; last = it; }
      paintSel(); var f = $('.vx-fm-item[data-i="' + row.dataset.i + '"]', el); if (f) f.focus();
    });
    el.addEventListener('dblclick', function (e) { var row = e.target.closest('.vx-fm-item'); if (row) open(items()[+row.dataset.i]); });
    el.addEventListener('keydown', function (e) {
      if (e.target.closest('input')) return;
      var row = e.target.closest('.vx-fm-item'); if (!row) return; var list = items(), i = +row.dataset.i, n = null;
      var step = view === 'grid' ? 4 : 1;
      if (e.key === 'ArrowDown') n = i + step; else if (e.key === 'ArrowUp') n = i - step; else if (e.key === 'ArrowRight' && view === 'grid') n = i + 1; else if (e.key === 'ArrowLeft' && view === 'grid') n = i - 1;
      if (n !== null) { e.preventDefault(); n = Math.max(0, Math.min(list.length - 1, n)); sel = e.shiftKey && last ? list.slice(Math.min(list.indexOf(last), n), Math.max(list.indexOf(last), n) + 1) : [list[n]]; if (!e.shiftKey) last = list[n]; paintSel(); var f = $('.vx-fm-item[data-i="' + n + '"]', el); if (f) f.focus(); }
      else if (e.key === 'Enter') { e.preventDefault(); open(list[i]); }
      else if (e.key === 'Backspace' && path.length > 1) { e.preventDefault(); path.pop(); sel = []; draw(); focusFirst(); }
      else if (e.key === 'Delete') { e.preventDefault(); remove(sel.length ? sel : [list[i]]); }
      else if (e.key === 'F2') { e.preventDefault(); renaming = list[i]; sel = [list[i]]; draw(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); sel = list.slice(); paintSel(); }
    });
    el.addEventListener('contextmenu', function (e) {
      var row = e.target.closest('.vx-fm-item'); if (row) { var it = items()[+row.dataset.i]; if (sel.indexOf(it) < 0) { sel = [it]; paintSel(); } }
    }, true);
    menu.addEventListener('vx:menu', function (e) {
      var a = e.detail.action, list = items(), picked = sel.length ? sel : [];
      if (a === 'open' && picked[0]) open(picked[0]); else if (a === 'rename' && picked[0]) { renaming = picked[0]; draw(); } else if (a === 'delete') remove(picked);
      e.stopPropagation();
    });
    ['dragenter', 'dragover'].forEach(function (n) { el.addEventListener(n, function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) { e.preventDefault(); el.classList.add('is-drop'); } }); });
    ['dragleave', 'drop'].forEach(function (n) { el.addEventListener(n, function (e) { if (n === 'drop' || !el.contains(e.relatedTarget)) el.classList.remove('is-drop'); }); });
    el.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); addFiles(Array.prototype.slice.call(e.dataTransfer.files)); } });
    el.__vxFm = { tree: function () { return root_.children; }, path: function () { return path.map(function (p) { return p.name; }); } };
    draw();
  });

  // =========================================================================
  // RICH TEXT EDITOR  <div data-vx-editor> <textarea name="body">…html…</textarea> </div>
  // CKEditor-class editor built from small plugins. Core (this file): sanitiser, Markdown, diff, history, dialogs, panels.
  // The textarea always holds clean, allow-listed HTML. ALWAYS sanitise again on your server (src/HtmlSanitizer.php does it).
  // Events: vx:change {html,text,words}  vx:comment  vx:version  vx:suggestion  vx:autosave  vx:upload  vx:mode  vx:ai
  // Extend: VXPro.editor.use(function (ed) { ed.button('hello', 'Hi', 'Say hi', ...); });
  // =========================================================================
  var EDITOR_PLUGINS = [];
  var I18N = { ms: { 'Bold': 'Tebal', 'Italic': 'Condong', 'Underline': 'Garis bawah', 'Strikethrough': 'Garis tengah', 'Undo': 'Buat asal', 'Redo': 'Buat semula', 'Link': 'Pautan', 'Table': 'Jadual', 'Image': 'Imej', 'Find and replace': 'Cari dan ganti', 'Paragraph': 'Perenggan', 'Heading 1': 'Tajuk 1', 'Heading 2': 'Tajuk 2', 'Heading 3': 'Tajuk 3', 'Bulleted list': 'Senarai berpeluru', 'Numbered list': 'Senarai bernombor', 'To-do list': 'Senarai tugasan', 'Block quote': 'Petikan', 'Code block': 'Blok kod', 'Source': 'Sumber', 'Fullscreen': 'Skrin penuh', 'Comments': 'Komen', 'Versions': 'Versi', 'Outline': 'Rangka', 'Cancel': 'Batal', 'Apply': 'Guna', 'Insert': 'Sisip', 'Save': 'Simpan', 'Editing': 'Menyunting', 'Suggesting': 'Mencadang', 'Commenting': 'Mengulas', 'Viewing': 'Melihat' } };
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9À-￿]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'section'; }
  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function textNodes(rootEl) { var w = doc.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null), a = [], n; while ((n = w.nextNode())) a.push(n); return a; }

  // ---- sanitiser (allow-list) ------------------------------------------------
  var TAGS = { P: 'p', H1: 'h1', H2: 'h2', H3: 'h3', H4: 'h4', H5: 'h4', H6: 'h4', UL: 'ul', OL: 'ol', LI: 'li', BLOCKQUOTE: 'blockquote', PRE: 'pre', CODE: 'code', B: 'strong', STRONG: 'strong', I: 'em', EM: 'em', U: 'u', S: 's', STRIKE: 's', DEL: 'del', INS: 'ins', SUB: 'sub', SUP: 'sup', MARK: 'mark', A: 'a', BR: 'br', HR: 'hr', SPAN: 'span', TABLE: 'table', THEAD: 'thead', TBODY: 'tbody', TFOOT: 'tfoot', TR: 'tr', TH: 'th', TD: 'td', CAPTION: 'caption', COLGROUP: 'colgroup', COL: 'col', FIGURE: 'figure', FIGCAPTION: 'figcaption', IMG: 'img', DIV: 'div', KBD: 'kbd', SMALL: 'small', ABBR: 'abbr' };
  var DROP = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, NOSCRIPT: 1, TEMPLATE: 1, SVG: 1, MATH: 1, FORM: 1, INPUT: 1, TEXTAREA: 1, SELECT: 1, BUTTON: 1, TITLE: 1, META: 1, LINK: 1, HEAD: 1, CANVAS: 1, AUDIO: 1, VIDEO: 1, FRAME: 1, FRAMESET: 1, APPLET: 1, BASE: 1 };
  var BLOCK = { P: 1, H1: 1, H2: 1, H3: 1, H4: 1, UL: 1, OL: 1, BLOCKQUOTE: 1, PRE: 1, TABLE: 1, FIGURE: 1, HR: 1, DIV: 1 };
  var DIV_OK = /(^|\s)(vx-pagebreak|vx-toc|vx-footnotes|vx-callout)(\s|$)/;
  var CLS_OK = /^(vx-[\w-]+|language-[\w-]+|mermaid|todo)$/;
  var CLR = /^(#[0-9a-f]{3,8}|rgba?\([\d\s,.%\/]+\)|hsla?\([\d\s,.%deg\/]+\)|[a-z]{3,24})$/i;
  var LEN = /^\d+(\.\d+)?(px|em|rem)$/i;
  var STYLE_OK = { 'color': CLR, 'background-color': CLR, 'font-size': /^\d+(\.\d+)?(px|em|rem|%|pt)$/i, 'font-family': /^[\w\s,'"-]{1,80}$/, 'line-height': /^\d+(\.\d+)?(px|em|rem|%)?$/i, 'text-align': /^(left|right|center|justify)$/i, 'margin-left': LEN, 'padding-left': LEN, 'width': /^\d+(\.\d+)?(px|%)$/i, 'table-layout': /^(fixed|auto)$/i, 'vertical-align': /^(top|middle|bottom)$/i };
  function safeHref(v) { v = String(v || '').trim(); return /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(v) ? v : null; }
  function safeSrc(v) { v = String(v || '').trim(); return /^(https?:\/\/|\/(?!\/)|data:image\/(png|jpe?g|gif|webp|avif);base64,[a-z0-9+\/=\s]+$|(?![a-z][a-z0-9+.-]*:)[^\s<>"']+$)/i.test(v) ? v : null; }
  function cleanStyle(s) {
    var out = [];
    String(s || '').split(';').forEach(function (d) {
      var i = d.indexOf(':'); if (i < 1) return;
      var p = d.slice(0, i).trim().toLowerCase(), v = d.slice(i + 1).trim();
      if (STYLE_OK[p] && !/url\(|\\|\/\*|expression|@|<|>/i.test(v) && STYLE_OK[p].test(v)) out.push(p + ':' + v);
    });
    return out.join(';');
  }
  function styleMarks(st) {
    var w = [], s = String(st || '').toLowerCase();
    if (/font-weight\s*:\s*(bold|[6-9]00)/.test(s)) w.push('strong');
    if (/font-style\s*:\s*italic/.test(s)) w.push('em');
    if (/text-decoration[^;]*underline/.test(s)) w.push('u');
    if (/text-decoration[^;]*line-through/.test(s)) w.push('s');
    if (/vertical-align\s*:\s*super/.test(s)) w.push('sup');
    if (/vertical-align\s*:\s*sub/.test(s)) w.push('sub');
    return w;
  }
  function officeLists(body) {
    var kids = Array.prototype.slice.call(body.children), stack = null, holder = null;
    kids.forEach(function (p) {
      var st = (p.getAttribute('style') || '') + ' ' + (p.className || '');
      if (p.tagName !== 'P' || !/mso-list|MsoList/.test(st)) { stack = null; return; }
      $$('[style*="mso-list:Ignore"],[style*="mso-list: Ignore"]', p).forEach(function (x) { x.remove(); });
      var txt = p.textContent.replace(/ /g, ' ').trim(), ord = /^(\d+|[a-z])[.)]\s/i.test(txt) || /MsoListParagraph/.test(p.className) && /^\d/.test(txt);
      var lvl = /level(\d+)/.exec(st); lvl = lvl ? +lvl[1] : 1;
      p.innerHTML = p.innerHTML.replace(/^\s*(<[^>]+>\s*)*?([·•o§\-–]|\d+[.)]|[a-z][.)])(&nbsp;|\s)+/i, '$1');
      if (!stack) { stack = []; }
      while (stack.length > lvl) stack.pop();
      while (stack.length < lvl) { var l = doc.createElement(ord ? 'ol' : 'ul'); if (stack.length) { stack[stack.length - 1].lastChild.appendChild(l); } else { p.parentNode.insertBefore(l, p); } stack.push(l); }
      var li = doc.createElement('li'); li.innerHTML = p.innerHTML; stack[stack.length - 1].appendChild(li); p.remove();
    });
  }
  function sanitize(html, opts) {
    opts = opts || {};
    var src = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html').body;
    if (/mso-|MsoNormal|MsoList/.test(html)) officeLists(src);
    var out = doc.createElement('div');
    function hasBlock(n) { return Array.prototype.some.call(n.children, function (c) { return BLOCK[c.tagName] || hasBlock(c); }); }
    function walk(node, into) {
      Array.prototype.forEach.call(node.childNodes, function (n) {
        if (n.nodeType === 3) { into.appendChild(doc.createTextNode(n.nodeValue.replace(/\u200b/g, ''))); return; }
        if (n.nodeType !== 1) return;
        var tag = n.tagName.toUpperCase(), cls = n.getAttribute('class') || '';
        if (DROP[tag] || /(^|\s)vx-ui(\s|$)/.test(cls) || /:/.test(tag)) return;
        var name = TAGS[tag], st = n.getAttribute('style') || '';
        if (!name) { walk(n, into); return; }
        if ((tag === 'INS' || tag === 'DEL') && !/(^|\s)vx-sug(\s|$)/.test(cls)) { if (tag === 'DEL') name = 's'; else { walk(n, into); return; } }
        if (name === 'div') {
          if (!DIV_OK.test(cls)) { if (hasBlock(n)) { walk(n, into); } else { var pp = doc.createElement('p'); walk(n, pp); if (pp.childNodes.length) into.appendChild(pp); } return; }
        }
        var el = doc.createElement(name), id = n.getAttribute('id');
        var cl = cls.split(/\s+/).filter(function (c) { return CLS_OK.test(c); });
        if (/^(strong|em|u|s)$/.test(name) && tag !== name.toUpperCase() && false) { /* keep */ }
        // Word / Google Docs wrappers: <b style="font-weight:normal"> must not become bold
        if (tag === 'B' && /font-weight\s*:\s*(normal|[1-4]00)/i.test(st)) { walk(n, into); return; }
        if (cl.length) el.setAttribute('class', cl.join(' '));
        var cs = cleanStyle(st); if (cs) el.setAttribute('style', cs);
        var lang = n.getAttribute('lang'); if (lang && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(lang)) el.setAttribute('lang', lang);
        var dir = n.getAttribute('dir'); if (dir === 'rtl' || dir === 'ltr') el.setAttribute('dir', dir);
        if (id && /^[A-Za-z][\w:-]{0,63}$/.test(id) && !/^(mso|docs-internal)/i.test(id)) el.setAttribute('id', id);
        if (name === 'a') {
          var href = safeHref(n.getAttribute('href'));
          if (!href) { if (id && /^[A-Za-z][\w:-]{0,63}$/.test(id)) { /* named anchor: keep */ } else { walk(n, into); return; } } else { el.setAttribute('href', href); el.setAttribute('rel', 'noopener noreferrer nofollow'); }
          var dm = n.getAttribute('data-mention'); if (dm && /^[\w.-]{1,64}$/.test(dm)) el.setAttribute('data-mention', dm);
        } else if (name === 'img') {
          var s = safeSrc(n.getAttribute('src')); if (!s) return;
          el.setAttribute('src', s); el.setAttribute('alt', String(n.getAttribute('alt') || '').slice(0, 300));
          ['width', 'height'].forEach(function (a) { var v = n.getAttribute(a); if (v && /^\d{1,4}$/.test(v)) el.setAttribute(a, v); });
          el.setAttribute('loading', 'lazy');
        } else if (name === 'td' || name === 'th') {
          ['colspan', 'rowspan'].forEach(function (a) { var v = n.getAttribute(a); if (v && /^\d{1,2}$/.test(v) && +v > 1) el.setAttribute(a, v); });
          var sc = n.getAttribute('scope'); if (sc === 'row' || sc === 'col') el.setAttribute('scope', sc);
        } else if (name === 'ol') {
          var sv = n.getAttribute('start'); if (sv && /^-?\d{1,6}$/.test(sv)) el.setAttribute('start', sv);
          var ty = n.getAttribute('type'); if (ty && /^[1aAiI]$/.test(ty)) el.setAttribute('type', ty);
        } else if (name === 'li') {
          var dc = n.getAttribute('data-checked'); if (dc === 'true' || dc === 'false') el.setAttribute('data-checked', dc);
        } else if (name === 'span') {
          var dcm = n.getAttribute('data-comment'); if (dcm && /^[\w-]{1,40}$/.test(dcm)) el.setAttribute('data-comment', dcm);
          var tex = n.getAttribute('data-tex'); if (tex && tex.length <= 600 && /(^|\s)vx-math(\s|$)/.test(cls)) el.setAttribute('data-tex', tex);
          var mf = n.getAttribute('data-merge'); if (mf && /^[\w.-]{1,60}$/.test(mf)) el.setAttribute('data-merge', mf);
        } else if (name === 'figure') {
          var emb = safeHref(n.getAttribute('data-embed')); if (emb && /^https:/i.test(emb)) el.setAttribute('data-embed', emb);
          var msrc = n.getAttribute('data-model-src'); if (msrc && /^(https:\/\/|\/(?!\/)|(?![a-z][a-z0-9+.-]*:))[^\s<>"'\\]+\.(glb|gltf)(\?[^\s<>"'\\]*)?$/i.test(msrc)) el.setAttribute('data-model-src', msrc);
          var msh = n.getAttribute('data-model-shape'); if (/^(box|sphere|torus|cylinder|cone|plane)$/.test(msh || '')) el.setAttribute('data-model-shape', msh);
          var mcl = n.getAttribute('data-model-color'); if (/^#[0-9a-f]{6}$/i.test(mcl || '')) el.setAttribute('data-model-color', mcl);
          var mpo = safeSrc(n.getAttribute('data-model-poster')); if (mpo && !/^data:/i.test(mpo)) el.setAttribute('data-model-poster', mpo);
          var mhe = n.getAttribute('data-model-height'); if (/^\d{2,4}$/.test(mhe || '')) el.setAttribute('data-model-height', String(Math.min(900, Math.max(120, +mhe))));
          if (n.getAttribute('data-model-spin') === 'off') el.setAttribute('data-model-spin', 'off');
        } else if (name === 'ins' || name === 'del') {
          var au = n.getAttribute('data-author'); if (au) el.setAttribute('data-author', au.replace(/[^\w .@-]/g, '').slice(0, 40));
          var tm = n.getAttribute('data-time'); if (tm && /^\d{10,14}$/.test(tm)) el.setAttribute('data-time', tm);
        }
        // semantic marks from inline styles (Word, Google Docs, Notion exports)
        var marks = (name === 'span' || name === 'p' || name === 'td' || name === 'th') && !opts.noMarks ? styleMarks(st) : [];
        var inner = el;
        marks.forEach(function (m) { var w = doc.createElement(m); inner.appendChild(w); inner = w; });
        if (name === 'span' && /(^|\s)vx-math(\s|$)/.test(el.getAttribute('class') || '') && el.getAttribute('data-tex')) { el.textContent = el.getAttribute('data-tex'); into.appendChild(el); return; }
        if (name === 'span' && el.getAttribute('data-merge')) { el.textContent = '{{' + el.getAttribute('data-merge') + '}}'; into.appendChild(el); return; }
        if (name !== 'br' && name !== 'hr' && name !== 'img' && name !== 'col') walk(n, inner);
        if (name === 'span' && !el.attributes.length) { while (el.firstChild) into.appendChild(el.firstChild); return; }
        if (name === 'figure' && !el.firstChild && !(el.getAttribute('data-model-src') || el.getAttribute('data-model-shape'))) return;
        into.appendChild(el);
      });
    }
    walk(src, out);
    var res = doc.createElement('div'), run = null;
    Array.prototype.slice.call(out.childNodes).forEach(function (n) {
      if (n.nodeType === 1 && BLOCK[n.tagName.toUpperCase()]) { run = null; res.appendChild(n); }
      else { if (!run) { run = doc.createElement('p'); res.appendChild(run); } run.appendChild(n); }
    });
    $$('p', res).forEach(function (p) { if (!p.childNodes.length || (p.childNodes.length === 1 && p.firstChild.nodeType === 3 && !p.textContent.trim() && p.parentNode === res && false)) p.remove(); });
    return res.innerHTML.replace(/<p>(<br>)?<\/p>/g, '');
  }

  // ---- Markdown <-> HTML ------------------------------------------------------
  function mdInline(s) {
    s = escHtml(s);
    var codes = [];
    s = s.replace(/`([^`]+)`/g, function (m, c) { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, '<img alt="$1" src="$2">');
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
    s = s.replace(/\*\*([^*]+)\*\*|__([^_]+)__/g, function (m, a, b) { return '<strong>' + (a || b) + '</strong>'; });
    s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>').replace(/(^|[^_\w])_([^_\s][^_]*?)_(?!\w)/g, '$1<em>$2</em>');
    s = s.replace(/~~([^~]+)~~/g, '<s>$1</s>');
    return s.replace(/\u0000(\d+)\u0000/g, function (m, i) { return '<code>' + codes[i] + '</code>'; });
  }
  var LI_RE = /^\s*([-*+]|\d+[.)])\s+/;
  function mdList(lines) {
    var base = /^\s*/.exec(lines[0])[0].length, ord = /^\s*\d/.test(lines[0]), lis = [], cur = null, todo = false;
    lines.forEach(function (l) {
      var ind = /^\s*/.exec(l)[0].length;
      if (ind <= base) { cur = { t: l.replace(LI_RE, ''), sub: [] }; lis.push(cur); } else if (cur) cur.sub.push(l);
    });
    var h2 = lis.map(function (x) {
      var t = x.t, chk = /^\[( |x|X)\]\s+/.exec(t), a = '';
      if (chk) { todo = true; a = ' data-checked="' + (chk[1] !== ' ') + '"'; t = t.slice(chk[0].length); }
      return '<li' + a + '>' + mdInline(t) + (x.sub.length ? mdList(x.sub) : '') + '</li>';
    }).join('');
    var tag = ord ? 'ol' : 'ul';
    return '<' + tag + (todo ? ' class="todo"' : '') + '>' + h2 + '</' + tag + '>';
  }
  function mdToHtml(md) {
    var lines = String(md).replace(/\r\n?/g, '\n').split('\n'), out = [], i = 0, m, buf = [];
    function para() { if (buf.length) out.push('<p>' + mdInline(buf.join('\n')).replace(/\n/g, '<br>') + '</p>'); buf = []; }
    function cells(l) { return l.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); }); }
    while (i < lines.length) {
      var ln = lines[i];
      if ((m = /^```([\w-]+)?\s*$/.exec(ln))) { para(); var code = []; i++; while (i < lines.length && !/^```\s*$/.test(lines[i])) code.push(lines[i++]); i++; out.push('<pre><code' + (m[1] ? ' class="language-' + m[1] + '"' : '') + '>' + escHtml(code.join('\n')) + '</code></pre>'); continue; }
      if (!ln.trim()) { para(); i++; continue; }
      if ((m = /^(#{1,4})\s+(.*?)\s*#*\s*$/.exec(ln))) { para(); out.push('<h' + m[1].length + '>' + mdInline(m[2]) + '</h' + m[1].length + '>'); i++; continue; }
      if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(ln)) { para(); out.push('<hr>'); i++; continue; }
      if (/^>\s?/.test(ln)) { para(); var q = []; while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, '')); out.push('<blockquote>' + mdToHtml(q.join('\n')) + '</blockquote>'); continue; }
      if (LI_RE.test(ln)) { para(); var items = []; while (i < lines.length && (LI_RE.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) items.push(lines[i++]); out.push(mdList(items)); continue; }
      if (/^\|.*\|\s*$/.test(ln) && i + 1 < lines.length && /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1])) {
        para(); var head = cells(ln); i += 2; var rows = [];
        while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
        out.push('<figure class="vx-table"><table><thead><tr>' + head.map(function (c) { return '<th>' + mdInline(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + mdInline(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></figure>');
        continue;
      }
      buf.push(ln); i++;
    }
    para();
    return out.join('');
  }
  function htmlToMd(html) {
    var rootEl = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html').body;
    function inl(n) {
      var s = '';
      Array.prototype.forEach.call(n.childNodes, function (c) {
        if (c.nodeType === 3) { s += c.nodeValue.replace(/([*_`\[\]\\])/g, '\\$1'); return; }
        if (c.nodeType !== 1) return;
        var t = c.tagName.toLowerCase(), x = t === 'br' ? '' : inl(c);
        if (t === 'strong') s += '**' + x + '**'; else if (t === 'em') s += '*' + x + '*'; else if (t === 's') s += '~~' + x + '~~';
        else if (t === 'code') s += '`' + c.textContent + '`';
        else if (t === 'a') s += c.getAttribute('href') ? '[' + x + '](' + c.getAttribute('href') + ')' : x;
        else if (t === 'img') s += '![' + (c.getAttribute('alt') || '') + '](' + c.getAttribute('src') + ')';
        else if (t === 'br') s += '  \n';
        else if (t === 'u' || t === 'sub' || t === 'sup' || t === 'mark') s += '<' + t + '>' + x + '</' + t + '>';
        else if (t === 'ins') s += x; else if (t === 'del') s += '';
        else s += x;
      });
      return s;
    }
    function list(n, depth) {
      var ord = n.tagName === 'OL', i = +(n.getAttribute('start') || 1), s = '';
      Array.prototype.forEach.call(n.children, function (li) {
        var pre = ord ? (i++) + '. ' : '- ', todo = n.classList.contains('todo') ? (li.getAttribute('data-checked') === 'true' ? '[x] ' : '[ ] ') : '', body = '', sub = '';
        Array.prototype.forEach.call(li.childNodes, function (c) { if (c.nodeType === 1 && /^(UL|OL)$/.test(c.tagName)) sub += list(c, depth + 1); else body += c.nodeType === 3 ? c.nodeValue.replace(/([*_`\[\]\\])/g, '\\$1') : (c.nodeType === 1 ? inl({ childNodes: [c] }) : ''); });
        s += new Array(depth + 1).join('  ') + pre + todo + body.trim() + '\n' + sub;
      });
      return s;
    }
    function table(t) {
      var rows = $$('tr', t).map(function (tr) { return Array.prototype.map.call(tr.children, function (c) { return inl(c).replace(/\|/g, '\\|').replace(/\n/g, ' ').trim(); }); });
      if (!rows.length) return '';
      var w = Math.max.apply(null, rows.map(function (r) { return r.length; }));
      rows = rows.map(function (r) { while (r.length < w) r.push(''); return '| ' + r.join(' | ') + ' |'; });
      rows.splice(1, 0, '| ' + new Array(w + 1).join('--- | ').trim() + (w ? '' : ''));
      return rows.join('\n') + '\n\n';
    }
    function blocks(n) {
      var s = '';
      Array.prototype.forEach.call(n.childNodes, function (c) {
        if (c.nodeType === 3) { if (c.nodeValue.trim()) s += c.nodeValue.trim() + '\n\n'; return; }
        if (c.nodeType !== 1) return;
        var t = c.tagName.toLowerCase();
        if (t === 'p') s += inl(c).trim() + '\n\n';
        else if (/^h[1-4]$/.test(t)) s += new Array(+t[1] + 1).join('#') + ' ' + inl(c).trim() + '\n\n';
        else if (t === 'ul' || t === 'ol') s += list(c, 0) + '\n';
        else if (t === 'blockquote') s += blocks(c).trim().split('\n').map(function (l) { return '> ' + l; }).join('\n') + '\n\n';
        else if (t === 'pre') { var cd = $('code', c), lg = cd && /language-([\w-]+)/.exec(cd.className); s += '```' + (lg ? lg[1] : '') + '\n' + c.textContent.replace(/\n$/, '') + '\n```\n\n'; }
        else if (t === 'hr') s += '---\n\n';
        else if (t === 'table') s += table(c);
        else if (t === 'figure') { var tb = $('table', c), im = $('img', c); if (tb) s += table(tb); else if (im) s += '![' + (im.getAttribute('alt') || '') + '](' + im.getAttribute('src') + ')\n\n'; else if (c.getAttribute('data-embed')) s += '<' + c.getAttribute('data-embed') + '>\n\n'; else s += blocks(c); }
        else if (t === 'div' && /vx-pagebreak/.test(c.className)) s += '<!-- pagebreak -->\n\n';
        else if (t === 'div' && /vx-toc/.test(c.className)) s += '[TOC]\n\n';
        else s += blocks(c);
      });
      return s;
    }
    return blocks(rootEl).replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  // ---- word diff (versions) ----------------------------------------------------
  function diffText(a, b) {
    var A = a.split(/(\s+)/).filter(Boolean), B = b.split(/(\s+)/).filter(Boolean), n = A.length, m = B.length;
    if (n * m > 9e6) return { html: '<p>' + escHtml('Documents are too different to diff inline.') + '</p>', added: 0, removed: 0 };
    var W = m + 1, T = new Uint16Array((n + 1) * W), i, j;
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) T[i * W + j] = A[i] === B[j] ? T[(i + 1) * W + j + 1] + 1 : Math.max(T[(i + 1) * W + j], T[i * W + j + 1]);
    var out = '', ad = 0, rm = 0; i = 0; j = 0;
    function flush(tag, buf) { if (buf) out += '<' + tag + ' class="vx-diff-' + (tag === 'ins' ? 'ins' : 'del') + '">' + escHtml(buf) + '</' + tag + '>'; }
    var di = '', dd = '';
    while (i < n || j < m) {
      if (i < n && j < m && A[i] === B[j]) { flush('del', dd); flush('ins', di); dd = di = ''; out += escHtml(A[i]); i++; j++; }
      else if (j < m && (i >= n || T[i * W + j + 1] >= T[(i + 1) * W + j])) { di += B[j]; if (B[j].trim()) ad++; j++; }
      else { dd += A[i]; if (A[i].trim()) rm++; i++; }
    }
    flush('del', dd); flush('ins', di);
    return { html: out, added: ad, removed: rm };
  }
  function syllables(w) { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (!w) return 0; if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); var m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1; }
  function readability(text) {
    var words = text.match(/[A-Za-zÀ-ɏ'’-]+/g) || [], sent = Math.max(1, (text.match(/[.!?]+(\s|$)/g) || []).length), syl = 0;
    words.forEach(function (w) { syl += syllables(w); });
    if (words.length < 5) return { score: null, label: '', sentences: sent, avg: words.length };
    var sc = Math.max(0, Math.min(100, Math.round(206.835 - 1.015 * (words.length / sent) - 84.6 * (syl / words.length))));
    return { score: sc, label: sc >= 80 ? 'Easy' : sc >= 60 ? 'Plain' : sc >= 40 ? 'Fairly hard' : 'Hard', sentences: sent, avg: Math.round(words.length / sent) };
  }

  // ---- selection helpers ---------------------------------------------------------
  function getOffsets(rootEl) {
    var s = doc.getSelection(); if (!s.rangeCount) return null;
    var r = s.getRangeAt(0); if (!rootEl.contains(r.startContainer)) return null;
    var pre = doc.createRange(); pre.selectNodeContents(rootEl); pre.setEnd(r.startContainer, r.startOffset);
    var st = pre.toString().length; return { s: st, e: st + r.toString().length };
  }
  function setOffsets(rootEl, o) {
    if (!o) return;
    var nodes = textNodes(rootEl), pos = 0, r = doc.createRange(), sOk = false, eOk = false;
    r.selectNodeContents(rootEl); r.collapse(true);
    nodes.forEach(function (t) {
      var len = t.nodeValue.length;
      if (!sOk && o.s <= pos + len) { r.setStart(t, o.s - pos); sOk = true; }
      if (!eOk && o.e <= pos + len) { r.setEnd(t, o.e - pos); eOk = true; }
      pos += len;
    });
    if (!sOk) { r.selectNodeContents(rootEl); r.collapse(false); } else if (!eOk) r.collapse(true);
    var s = doc.getSelection(); s.removeAllRanges(); s.addRange(r);
  }
  function keyStr(e) {
    var k = e.key, p = [];
    if (e.ctrlKey || e.metaKey) p.push('mod'); if (e.altKey) p.push('alt'); if (e.shiftKey) p.push('shift');
    if (e.altKey && /^Digit\d$/.test(e.code)) k = e.code.slice(5); else k = k.length === 1 ? k.toLowerCase() : k.toLowerCase();
    p.push(k); return p.join('+');
  }

  // ---- editor core ------------------------------------------------------------------
  function Editor(el) {
    var ed = { el: el, mode: 'edit', cmds: {}, keys: {}, hooks: {}, hist: [], hi: -1, last: null, btns: {}, panels: {}, api: {}, decorators: [] };
    var loc = el.dataset.locale || (doc.documentElement.lang || '').slice(0, 2);
    ed.level = { basic: 1, standard: 2, full: 3 }[el.dataset.preset || 'full'] || 3;
    ed.t = function (s) { var d = I18N[loc] || (root.VXPro && root.VXPro.i18n && root.VXPro.i18n[loc]); return d && d[s] ? d[s] : s; };
    var ta = $('textarea', el) || h('textarea', { name: el.dataset.name || '' });
    ta.hidden = true; ta.setAttribute('aria-hidden', 'true'); ta.tabIndex = -1;
    ed.ta = ta;
    ed.tb = h('div', { class: 'vx-editor-toolbar', role: 'toolbar', 'aria-label': ed.t('Formatting') });
    ed.ctx = h('div', { class: 'vx-editor-ctx', role: 'toolbar', 'aria-label': ed.t('Context tools'), hidden: true });
    ed.bars = h('div', { class: 'vx-editor-bars' });
    ed.body = h('div', { class: 'vx-editor-body vx-prose', contenteditable: 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': el.dataset.label || 'Rich text', 'data-placeholder': el.dataset.placeholder || 'Write something… (type / for commands)', spellcheck: 'true' });
    ed.src = h('textarea', { class: 'vx-editor-source vx-input', hidden: true, spellcheck: 'false', 'aria-label': 'HTML source' });
    ed.wrap = h('div', { class: 'vx-editor-wrap' }, [ed.body, ed.src]);
    ed.side = h('div', { class: 'vx-editor-side', hidden: true });
    ed.main = h('div', { class: 'vx-editor-main' }, [ed.wrap, ed.side]);
    ed.foot = h('div', { class: 'vx-editor-foot' });
    var body = ed.body;
    var kids = [ed.tb, ed.ctx, ed.bars];
    if (el.dataset.title !== undefined) {
      ed.title = h('input', { class: 'vx-editor-title', type: 'text', placeholder: el.dataset.title || 'Document title', 'aria-label': 'Document title', name: (ta.name || 'body') + '_title', value: el.dataset.titleValue || '' });
      kids.push(ed.title);
    }
    kids.push(ed.main, ed.foot);
    kids.forEach(function (k) { el.appendChild(k); });
    el.appendChild(ta);
    el.classList.add('vx-editor-root');

    // ---- hooks / commands ----
    ed.on = function (n, fn) { (ed.hooks[n] = ed.hooks[n] || []).push(fn); return ed; };
    ed.fire = function (n, a, b) { var r = false; (ed.hooks[n] || []).slice().forEach(function (f) { if (f(a, b) === true) r = true; }); return r; };
    ed.cmd = function (name, fn, key, always, cm) { ed.cmds[name] = { fn: fn, always: !!always, cm: !!cm }; if (key) [].concat(key).forEach(function (k) { ed.keys[k] = name; }); return ed; };
    ed.allowed = function (c) { return ed.mode === 'edit' || ed.mode === 'suggest' || c.always || (ed.mode === 'comment' && c.cm); };
    ed.run = function (name, arg) {
      var c = ed.cmds[name]; if (!c) return;
      if (!ed.allowed(c)) return;
      if (!c.always && !c.cm) { ed.focus(); }
      c.fn.call(ed, arg); ed.fire('selection');
    };
    ed.focus = function () { body.focus({ preventScroll: true }); if (ed.last) { var s = doc.getSelection(); s.removeAllRanges(); try { s.addRange(ed.last); } catch (e) { /* stale */ } } };
    ed.range = function () { var s = doc.getSelection(); if (s.rangeCount && body.contains(s.anchorNode)) return s.getRangeAt(0); return ed.last; };
    ed.inside = function (sel) { var r = ed.range(), n = r && r.commonAncestorContainer; if (n && n.nodeType === 3) n = n.parentNode; return n && n.closest && body.contains(n) ? n.closest(sel) : null; };
    ed.blocks = function () {
      var r = ed.range(), out = [];
      if (!r) return out;
      $$('p,h1,h2,h3,h4,li,pre,td,th,figcaption,blockquote', body).forEach(function (b) {
        if (!r.intersectsNode(b)) return;
        if (b.tagName === 'BLOCKQUOTE' && b.querySelector('p,h1,h2,h3,h4,li,pre')) return;
        if (b.tagName === 'LI' && b.querySelector(':scope > p')) return;
        if (r.collapsed && !b.contains(r.startContainer)) return;
        if (b.querySelector('li,p,h2') && b.tagName === 'LI' && b.querySelector('ul,ol') && !r.collapsed) { /* parent li still counts */ }
        out.push(b);
      });
      if (r.collapsed) { var inner = out.filter(function (b) { return !out.some(function (o) { return o !== b && b.contains(o); }); }); return inner; }
      return out;
    };
    ed.button = function (name, label, title, o) {
      o = o || {};
      var b = h('button', { type: 'button', class: 'vx-editor-btn' + (o.cls ? ' ' + o.cls : ''), 'data-cmd': name, 'aria-label': ed.t(title), title: ed.t(title) + (o.hint ? ' (' + o.hint + ')' : ''), tabindex: '-1' });
      if (o.html) b.innerHTML = label; else b.textContent = label;
      if (o.toggle) b.setAttribute('aria-pressed', 'false');
      if (o.popup) b.setAttribute('aria-haspopup', 'true');
      b.__state = o.state; ed.btns[name] = b; (o.into || ed.tb).appendChild(b); return b;
    };
    ed.sep = function (into) { (into || ed.tb).appendChild(h('span', { class: 'vx-editor-sep', role: 'separator' })); };
    ed.select = function (name, title, options, o) {
      o = o || {};
      var s = h('select', { class: 'vx-editor-select', 'aria-label': ed.t(title), title: ed.t(title), 'data-sel': name, tabindex: '-1' }, options.map(function (x) { return h('option', { value: x[0], text: ed.t(x[1]) }); }));
      s.__state = o.state; s.addEventListener('mousedown', function () { ed.save(); });
      s.addEventListener('change', function () { var v = s.value; ed.focus(); ed.run(name, v); });
      ed.btns[name] = s; (o.into || ed.tb).appendChild(s); return s;
    };
    ed.save = function () { var s = doc.getSelection(); if (s.rangeCount && body.contains(s.anchorNode)) ed.last = s.getRangeAt(0).cloneRange(); };
    ed.pop = function (anchor, content, o) { return showPop(content, anchor, o); };
    ed.announce = announce;
    ed.toast = function (msg) { announce(msg); var t = h('div', { class: 'vx-editor-toast', role: 'status', text: msg }); el.appendChild(t); setTimeout(function () { t.remove(); }, 2400); };
    ed.decorate = function () { ed.decorators.forEach(function (f) { f(body); }); };

    // ---- dialog (native <dialog>) ----
    ed.dialog = function (title, fields, ok, o) {
      o = o || {}; ed.save();
      var dlg = h('dialog', { class: 'vx-editor-dialog', 'aria-label': title }), form = h('form', { method: 'dialog' });
      form.appendChild(h('h3', { text: title }));
      var inputs = {};
      fields.forEach(function (f) {
        var id = uid('f'), inp;
        if (f.type === 'select') inp = h('select', { class: 'vx-input', id: id, name: f.name }, f.options.map(function (x) { return h('option', { value: x[0], text: x[1], selected: String(x[0]) === String(f.value) }); }));
        else if (f.type === 'textarea') { inp = h('textarea', { class: 'vx-input', id: id, name: f.name, rows: f.rows || 5, placeholder: f.placeholder || '' }); inp.value = f.value || ''; }
        else if (f.type === 'checkbox') { inp = h('input', { type: 'checkbox', id: id, name: f.name, checked: !!f.value }); }
        else if (f.type === 'file') inp = h('input', { type: 'file', id: id, name: f.name, accept: f.accept || '', class: 'vx-input' });
        else { inp = h('input', { class: 'vx-input', id: id, name: f.name, type: f.type || 'text', placeholder: f.placeholder || '', list: f.list || null, min: f.min, max: f.max }); inp.value = f.value === undefined ? '' : f.value; }
        if (f.required) inp.required = true;
        inputs[f.name] = inp;
        form.appendChild(h('div', { class: 'vx-editor-field' }, [h('label', { for: id, text: f.label }), inp, f.hint ? h('small', { text: f.hint }) : null]));
      });
      var okBtn = h('button', { type: 'submit', class: 'vx-btn vx-btn-primary vx-btn-sm', text: o.okText || ed.t('Apply') });
      var cancel = h('button', { type: 'button', class: 'vx-btn vx-btn-ghost vx-btn-sm', text: ed.t('Cancel') });
      form.appendChild(h('div', { class: 'vx-editor-actions' }, [cancel].concat(o.extra || [], [okBtn])));
      dlg.appendChild(form); doc.body.appendChild(dlg);
      var done = false;
      function close() { if (dlg.open) dlg.close(); dlg.remove(); ed.focus(); }
      cancel.addEventListener('click', close);
      dlg.addEventListener('cancel', function () { setTimeout(close, 0); });
      form.addEventListener('submit', function (e) {
        e.preventDefault(); if (done) return; done = true;
        var v = {}; fields.forEach(function (f) { var i = inputs[f.name]; v[f.name] = f.type === 'checkbox' ? i.checked : f.type === 'file' ? (i.files && i.files[0]) : i.value; });
        close(); ok(v);
      });
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      var first = fields.length ? inputs[fields[0].name] : okBtn; first.focus(); if (first.select && first.type !== 'file') try { first.select(); } catch (e) { /* ignore */ }
      return dlg;
    };

    // ---- contextual bar: providers return {key, build(container)} or null ----
    var ctxKey = null, ctxProviders = [];
    ed.ctxProvider = function (fn, first) { if (first) ctxProviders.unshift(fn); else ctxProviders.push(fn); };
    ed.refreshCtx = function () {
      var f = null, i;
      if (ed.mode === 'edit' || ed.mode === 'suggest') for (i = 0; i < ctxProviders.length && !f; i++) f = ctxProviders[i]();
      if (!f) { if (ctxKey !== null) { ed.ctx.innerHTML = ''; ctxKey = null; ed.ctx.hidden = true; } return; }
      if (f.key === ctxKey) return;
      ed.ctx.innerHTML = ''; ctxKey = f.key; f.build(ed.ctx); ed.ctx.hidden = false;
    };
    ed.on('selection', function () { ed.refreshCtx(); });

    // ---- side panels ----
    ed.panel = function (id, title, build, onopen) {
      var p = { id: id, title: ed.t(title), el: h('section', { class: 'vx-editor-panel', hidden: true, 'aria-label': ed.t(title) }), content: h('div', { class: 'vx-editor-panel-body' }) };
      var closeB = h('button', { type: 'button', class: 'vx-editor-btn', 'aria-label': 'Close panel', html: icon('x') });
      p.el.appendChild(h('header', { class: 'vx-editor-panel-head' }, [h('strong', { text: p.title }), closeB])); p.el.appendChild(p.content);
      ed.side.appendChild(p.el); var built = false;
      p.open = function () { if (!built) { built = true; if (build) build(p.content, p); } Object.keys(ed.panels).forEach(function (k) { if (k !== id) ed.panels[k].el.hidden = true; if (k !== id && ed.btns['panel-' + k]) ed.btns['panel-' + k].setAttribute('aria-pressed', 'false'); }); p.el.hidden = false; ed.side.hidden = false; el.classList.add('has-side'); if (ed.btns['panel-' + id]) ed.btns['panel-' + id].setAttribute('aria-pressed', 'true'); if (onopen) onopen(p); };
      p.close = function () { p.el.hidden = true; ed.side.hidden = !Object.keys(ed.panels).some(function (k) { return !ed.panels[k].el.hidden; }); el.classList.toggle('has-side', !ed.side.hidden); if (ed.btns['panel-' + id]) ed.btns['panel-' + id].setAttribute('aria-pressed', 'false'); };
      p.toggle = function () { if (p.el.hidden) p.open(); else p.close(); };
      p.isOpen = function () { return !p.el.hidden; };
      closeB.addEventListener('click', function () { p.close(); ed.focus(); });
      ed.panels[id] = p; ed.cmd('panel-' + id, function () { p.toggle(); }, null, true);
      return p;
    };
    ed.panelButton = function (id, label, title, o) { o = o || {}; o.toggle = true; return ed.button('panel-' + id, label, title, o); };

    // ---- history (own undo stack; native undo is bypassed) ----
    var histTimer = 0;
    function snap() { return { h: body.innerHTML, o: getOffsets(body) }; }
    ed.pushHistory = function () {
      clearTimeout(histTimer); histTimer = 0;
      var s = snap(); if (ed.hist[ed.hi] && ed.hist[ed.hi].h === s.h) { ed.hist[ed.hi].o = s.o; return; }
      ed.hist.length = ed.hi + 1; ed.hist.push(s); if (ed.hist.length > 300) ed.hist.shift(); ed.hi = ed.hist.length - 1;
    };
    function restore(s) { body.innerHTML = s.h; ed.decorate(); setOffsets(body, s.o); ed.save(); sync(true); }
    ed.undo = function () { if (histTimer) ed.pushHistory(); if (ed.hi > 0) { ed.hi--; restore(ed.hist[ed.hi]); } };
    ed.redo = function () { if (histTimer) ed.pushHistory(); if (ed.hi < ed.hist.length - 1) { ed.hi++; restore(ed.hist[ed.hi]); } };

    // ---- sync ----
    var statTimer = 0;
    function ensureTrailing() {
      var last = body.lastElementChild;
      if (!last || /^(TABLE|FIGURE|HR|PRE|UL|OL|DIV|BLOCKQUOTE)$/.test(last.tagName)) { var p = doc.createElement('p'); p.innerHTML = '<br>'; body.appendChild(p); }
    }
    function sync(fire) {
      if (el.classList.contains('is-source')) return;
      ensureTrailing();
      var html = sanitize(body.innerHTML); ta.value = html;
      clearTimeout(statTimer); statTimer = setTimeout(function () { ed.fire('stats'); }, 250);
      if (fire) {
        ed.fire('change', html);
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        var text = body.innerText.trim();
        emit(el, 'vx:change', { html: html, text: text, words: text ? text.split(/\s+/).length : 0 });
      }
    }
    ed.sync = sync;
    ed.change = function () { ed.pushHistory(); sync(true); };
    ed.html = function () { return ta.value; };
    ed.setHTML = function (v, quiet) { body.innerHTML = sanitize(v || '') || '<p><br></p>'; ed.decorate(); ed.pushHistory(); sync(!quiet); };
    ed.text = function () { return body.innerText.trim(); };
    ed.isEmpty = function () { return !body.textContent.replace(/\u200b/g, '').trim() && !body.querySelector('img,table,hr,figure,.vx-toc,.vx-pagebreak'); };
    ed.insertHTML = function (html) {
      ed.focus(); var clean = sanitize(html), r = ed.range(), inl = !/<(p|h[1-4]|ul|ol|li|table|figure|blockquote|pre|div|hr)[\s>]/i.test(html);
      if (inl) clean = clean.replace(/^<p>([\s\S]*)<\/p>$/, '$1');
      if (r && inl) {
        r.deleteContents(); var frag = r.createContextualFragment(clean), last = frag.lastChild; r.insertNode(frag);
        if (last) { var nr = doc.createRange(); nr.setStartAfter(last); nr.collapse(true); var s = doc.getSelection(); s.removeAllRanges(); s.addRange(nr); ed.last = nr.cloneRange(); }
      } else doc.execCommand('insertHTML', false, clean);
      ed.decorate(); ed.change();
    };
    ed.insertBlock = function (html, after) {
      ed.focus(); var blk = ed.inside('p,h1,h2,h3,h4,li,pre,blockquote,td,th'), top = blk;
      while (top && top.parentNode !== body) top = top.parentNode;
      var tmp = doc.createElement('div'); tmp.innerHTML = sanitize(html); var nodes = Array.prototype.slice.call(tmp.childNodes);
      if (!top) { nodes.forEach(function (n) { body.appendChild(n); }); }
      else if (top.tagName === 'P' && !top.textContent.trim() && !top.querySelector('img,figure')) { nodes.forEach(function (n) { body.insertBefore(n, top); }); if (!after) top.remove(); }
      else { var ref = top.nextSibling; nodes.forEach(function (n) { body.insertBefore(n, ref); }); }
      ed.decorate(); ed.change();
      return nodes;
    };
    ed.selectNode = function (n) { var r = doc.createRange(); r.selectNodeContents(n); r.collapse(false); var s = doc.getSelection(); s.removeAllRanges(); s.addRange(r); ed.last = r.cloneRange(); };
    ed.replaceBlockTag = function (tag) {
      var off = getOffsets(body);
      ed.blocks().forEach(function (b) {
        if (b.tagName === 'LI' || b.tagName === 'TD' || b.tagName === 'TH' || b.tagName === 'FIGCAPTION') return;
        if (b.tagName.toLowerCase() === tag) return;
        var n = doc.createElement(tag); while (b.firstChild) n.appendChild(b.firstChild);
        Array.prototype.forEach.call(b.attributes, function (a) { if (/^(style|dir|lang|id)$/.test(a.name)) n.setAttribute(a.name, a.value); });
        b.parentNode.replaceChild(n, b);
      });
      setOffsets(body, off);
    };
    ed.setMode = function (m) {
      ed.mode = m; var editable = m === 'edit' || m === 'suggest';
      body.contentEditable = editable ? 'true' : 'false'; el.dataset.mode = m;
      Array.prototype.forEach.call(ed.tb.querySelectorAll('button,select'), function (b) { var c = ed.cmds[b.dataset.cmd || b.dataset.sel]; b.disabled = !(c ? ed.allowed(c) : editable); });
      ed.fire('mode', m); emit(el, 'vx:mode', { mode: m });
    };

    // ---- events ----
    doc.addEventListener('selectionchange', function () {
      var s = doc.getSelection(); if (!s.rangeCount || !body.contains(s.anchorNode)) return;
      ed.last = s.getRangeAt(0).cloneRange();
      cancelAnimationFrame(ed.__raf); ed.__raf = requestAnimationFrame(function () { updateState(); ed.fire('selection'); });
    });
    ed.updateState = function () { updateState(); };
    function updateState() {
      Object.keys(ed.btns).forEach(function (k) { var b = ed.btns[k]; if (b.__state) { var v; try { v = b.__state(); } catch (e) { v = false; } if (b.tagName === 'SELECT') { if (v !== undefined && v !== null) b.value = v; } else b.setAttribute('aria-pressed', v ? 'true' : 'false'); } });
    }
    ed.updateState = updateState;
    body.addEventListener('input', function (e) {
      ed.fire('input', e);
      clearTimeout(histTimer); histTimer = setTimeout(function () { ed.pushHistory(); }, 500); sync(true);
    });
    body.addEventListener('beforeinput', function (e) {
      if (e.inputType === 'historyUndo') { e.preventDefault(); ed.undo(); return; }
      if (e.inputType === 'historyRedo') { e.preventDefault(); ed.redo(); return; }
      if (ed.fire('beforeinput', e)) e.preventDefault();
    });
    body.addEventListener('keydown', function (e) {
      if (ed.fire('keydown', e)) return;
      var c = ed.keys[keyStr(e)];
      if (c) { e.preventDefault(); ed.run(c); }
    });
    body.addEventListener('keyup', function () { ed.save(); });
    body.addEventListener('mouseup', function () { ed.save(); });
    body.addEventListener('click', function (e) { ed.fire('click', e); });
    body.addEventListener('paste', function (e) { ed.fire('paste', e); });
    body.addEventListener('dragstart', function () { ed.dragging = true; });
    body.addEventListener('dragend', function () { ed.dragging = false; });
    body.addEventListener('drop', function (e) { if (!ed.fire('drop', e)) { /* native drop of internal content */ } ed.dragging = false; setTimeout(function () { ed.change(); }, 0); });
    body.addEventListener('dragover', function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) e.preventDefault(); });
    body.addEventListener('focus', function () { el.classList.add('is-focus'); }); body.addEventListener('blur', function () { el.classList.remove('is-focus'); });
    ed.cmd('undo', function () { ed.undo(); }, ['mod+z'], false); ed.cmd('redo', function () { ed.redo(); }, ['mod+y', 'mod+shift+z']);

    // toolbar behaviour
    ed.tb.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) { e.preventDefault(); ed.save(); } });
    ed.ctx.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) { e.preventDefault(); ed.save(); } });
    function onBar(e) { var b = e.target.closest('[data-cmd]'); if (b && !b.disabled) { ed.run(b.dataset.cmd, b); } }
    ed.tb.addEventListener('click', onBar); ed.ctx.addEventListener('click', onBar);
    [ed.tb, ed.ctx].forEach(function (bar) {
      bar.addEventListener('keydown', function (e) {
        var bs = $$('button:not([disabled]),select:not([disabled])', bar), i = bs.indexOf(doc.activeElement); if (i < 0) return;
        var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? bs.length - 1 : null;
        if (e.key === 'Escape') { e.preventDefault(); body.focus(); return; }
        if (n !== null && doc.activeElement.tagName !== 'SELECT') { e.preventDefault(); n = (n + bs.length) % bs.length; bs.forEach(function (b) { b.tabIndex = -1; }); bs[n].tabIndex = 0; bs[n].focus(); }
      });
    });
    body.addEventListener('keydown', function (e) { if (e.altKey && e.key === 'F10') { e.preventDefault(); var f = $('button:not([disabled])', ed.tb); if (f) { f.tabIndex = 0; f.focus(); } } });

    // ---- public API ----
    ed.api = {
      ed: ed, html: function () { return ta.value; }, set: function (v) { ed.setHTML(v, true); }, text: ed.text, focus: function () { body.focus(); },
      markdown: function () { return htmlToMd(ta.value); }, setMarkdown: function (md) { ed.setHTML(mdToHtml(md)); },
      undo: ed.undo, redo: ed.redo, command: function (n, a) { ed.run(n, a); }, mode: function (m) { if (m) ed.setMode(m); return ed.mode; },
      insertHTML: ed.insertHTML, on: function (n, f) { ed.on(n, f); }
    };

    // ---- boot ----
    EDITOR_PLUGINS.forEach(function (pl) { try { pl(ed); } catch (e) { if (root.console) console.error('[vx-editor plugin]', e); } });
    var first = $('button', ed.tb); if (first) first.tabIndex = 0;
    body.innerHTML = sanitize(ta.value || '') || '<p><br></p>';
    try { doc.execCommand('defaultParagraphSeparator', false, 'p'); doc.execCommand('styleWithCSS', false, true); } catch (e) { /* ignore */ }
    ed.decorate(); ed.pushHistory(); sync(false); ed.fire('stats'); updateState();
    ed.setMode(el.dataset.mode || (el.hasAttribute('data-readonly') ? 'view' : 'edit'));
    if (ta.form) ta.form.addEventListener('submit', function () { sync(false); ed.fire('submit'); });
    el.__vxEditor = ed.api;
  }
  register('[data-vx-editor]', Editor);

  // ---- plugin: text formatting, lists, links, alignment ------------------------------
  function svgp(p) { return '<svg viewBox="0 0 24 24" width="1.1em" height="1.1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + p + '"/></svg>'; }
  function wrapRange(range, make) {
    var nodes = [], rt = range.commonAncestorContainer, made = [];
    if (rt.nodeType === 3) nodes = [rt]; else { var w = doc.createTreeWalker(rt, NodeFilter.SHOW_TEXT, null), n; while ((n = w.nextNode())) if (range.intersectsNode(n)) nodes.push(n); }
    nodes.forEach(function (t) {
      var s = t === range.startContainer ? range.startOffset : 0, e = t === range.endContainer ? range.endOffset : t.nodeValue.length;
      if (e <= s) return;
      var par = t.parentNode; if (!par || (par.closest && par.closest('.vx-ui'))) return;
      if (!/\S/.test(t.nodeValue.slice(s, e)) && /^(UL|OL|TABLE|TBODY|THEAD|TR|FIGURE|DIV|BODY)$/.test(par.tagName)) return;
      if (e < t.nodeValue.length) t.splitText(e);
      var mid = s > 0 ? t.splitText(s) : t, w2 = make();
      mid.parentNode.insertBefore(w2, mid); w2.appendChild(mid); made.push(w2);
    });
    return made;
  }
  function unwrap(n) { var p = n.parentNode; if (!p) return; while (n.firstChild) p.insertBefore(n.firstChild, n); p.removeChild(n); p.normalize(); }
  EDITOR_PLUGINS.push(function (ed) {
    var body = ed.body;
    function qs(c) { try { return doc.queryCommandState(c); } catch (e) { return false; } }
    function qv(c) { try { return String(doc.queryCommandValue(c)); } catch (e) { return ''; } }
    function selSpans() { var r = ed.range(); return r ? $$('span[style],font', body).filter(function (s) { return r.intersectsNode(s); }) : []; }
    function clearProp(prop) { selSpans().forEach(function (s) { s.style.removeProperty(prop); if (!s.getAttribute('style') && s.tagName === 'SPAN' && !s.className) unwrap(s); }); }
    ed.wrapRange = wrapRange; ed.unwrap = unwrap;

    ed.button('undo', svgp('M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3'), 'Undo', { html: true, hint: 'Ctrl+Z' }); ed.button('redo', svgp('M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3'), 'Redo', { html: true, hint: 'Ctrl+Y' }); ed.sep();
    ed.select('heading', 'Block style', [['p', 'Paragraph'], ['h1', 'Heading 1'], ['h2', 'Heading 2'], ['h3', 'Heading 3'], ['h4', 'Heading 4']], { state: function () { var b = ed.inside('h1,h2,h3,h4,p,pre,blockquote'); return b ? (b.tagName === 'BLOCKQUOTE' ? 'p' : b.tagName.toLowerCase()) : 'p'; } });
    ed.cmd('heading', function (v) { ed.replaceBlockTag(v); ed.change(); }, null);
    ['1', '2', '3', '4'].forEach(function (n) { ed.cmd('h' + n, function () { ed.replaceBlockTag('h' + n); ed.change(); }, 'mod+alt+' + n); });
    ed.cmd('para', function () { ed.replaceBlockTag('p'); ed.change(); }, 'mod+alt+0');
    function reselect(list) { list = list.filter(function (n) { return n.isConnected; }); if (!list.length) return; var r = doc.createRange(); r.setStartBefore(list[0]); r.setEndAfter(list[list.length - 1]); var sl = doc.getSelection(); sl.removeAllRanges(); sl.addRange(r); ed.last = r.cloneRange(); }
    function curNode() { var r = ed.range(); if (!r) return null; var n = r.startContainer; if (n.nodeType === 1 && !r.collapsed && n.childNodes[r.startOffset] && n.childNodes[r.startOffset].nodeType === 1) n = n.childNodes[r.startOffset]; if (n.nodeType === 3) n = n.parentNode; return body.contains(n) ? n : null; }
    function showOpt(sel, val, label) { var o = Array.prototype.filter.call(sel.options, function (x) { return x.value === val; })[0]; if (!o) { o = doc.createElement('option'); o.value = val; o.setAttribute('data-tmp', '1'); sel.appendChild(o); } o.textContent = label; return val; }
    function dropTmp(sel) { Array.prototype.forEach.call(sel.querySelectorAll('option[data-tmp]'), function (o) { o.remove(); }); }
    ed.select('fontfamily', 'Font family', [['', 'Font'], ['Arial, sans-serif', 'Arial'], ['Verdana, sans-serif', 'Verdana'], ['Trebuchet MS, sans-serif', 'Trebuchet'], ['Georgia, serif', 'Georgia'], ['Times New Roman, serif', 'Times'], ['Courier New, monospace', 'Courier'], ['-', '✕ Reset']], { state: function () { var n = curNode(); if (!n) return ''; var sel = ed.btns.fontfamily; dropTmp(sel); var fam = (getComputedStyle(n).fontFamily || '').split(',')[0].replace(/["']/g, '').trim().toLowerCase(); if (!fam) return ''; var m = Array.prototype.filter.call(sel.options, function (o) { return o.value && o.value !== '-' && o.value.split(',')[0].trim().toLowerCase() === fam; })[0]; if (m) return m.value; if (/^(ui-|system-ui|-apple-system|sans-serif$|serif$|monospace$|inter$|segoe)/.test(fam)) return ''; var nm = fam.replace(/\b\w/g, function (c) { return c.toUpperCase(); }); return showOpt(sel, fam, nm); } });
    ed.cmd('fontfamily', function (v) {
      if (v === '-') clearProp('font-family'); else if (v) {
        doc.execCommand('fontName', false, 'vxfontmark');
        var made = []; $$('font[face="vxfontmark"]', body).forEach(function (f) { var s = doc.createElement('span'); made.push(s); s.setAttribute('style', f.getAttribute('style') || ''); s.style.fontFamily = v; while (f.firstChild) s.appendChild(f.firstChild); f.parentNode.replaceChild(s, f); });
        $$('span', body).forEach(function (f) { if (/vxfontmark/.test(f.style.fontFamily || '')) { f.style.fontFamily = v; made.push(f); } });
        reselect(made);
      }
      ed.change(); ed.updateState();
    });
    ed.select('fontsize', 'Font size', [['', 'Size'], ['12px', '12'], ['14px', '14'], ['16px', '16'], ['18px', '18'], ['24px', '24'], ['32px', '32'], ['48px', '48'], ['-', '✕ Reset']], { state: function () { var n = curNode(); if (!n) return ''; var sel = ed.btns.fontsize; dropTmp(sel); var px = Math.round(parseFloat(getComputedStyle(n).fontSize) * 10) / 10; if (!px) return ''; var v = px + 'px'; return showOpt(sel, v, String(px)); } });
    ed.cmd('fontsize', function (v) {
      if (v === '-') clearProp('font-size'); else if (v) {
        var made = []; doc.execCommand('fontSize', false, '7');
        $$('font[size="7"],span', body).forEach(function (f) { if (f.tagName === 'FONT' || f.style.fontSize === 'xxx-large') { var s = doc.createElement('span'); made.push(s); s.setAttribute('style', (f.getAttribute('style') || '').replace(/font-size:[^;]+;?/, '')); s.style.fontSize = v; while (f.firstChild) s.appendChild(f.firstChild); f.parentNode.replaceChild(s, f); } });
        reselect(made);
      }
      ed.change(); ed.updateState();
    });
    ed.sep();
    var inl = [['bold', 'B', 'Bold', 'mod+b', 'is-bold', 'bold'], ['italic', 'I', 'Italic', 'mod+i', 'is-italic', 'italic'], ['underline', 'U', 'Underline', 'mod+u', 'is-underline', 'underline'], ['strikeThrough', 'S', 'Strikethrough', 'mod+shift+x', 'is-strike', 'strikeThrough'], ['subscript', 'x<sub>2</sub>', 'Subscript', 'mod+,', '', 'subscript'], ['superscript', 'x<sup>2</sup>', 'Superscript', 'mod+.', '', 'superscript']];
    inl.forEach(function (t) {
      ed.button(t[0], t[1], t[2], { html: true, toggle: true, cls: t[4], hint: t[3] ? t[3].replace('mod', 'Ctrl') : '', state: function () { return qs(t[5]); } });
      ed.cmd(t[0], function () { doc.execCommand(t[0]); ed.change(); }, t[3]);
    });
    ed.button('code', '</>', 'Inline code', { toggle: true, state: function () { var r = ed.range(); return !!r && $$('code', body).some(function (c) { return !c.closest('pre') && (r.collapsed ? c.contains(r.startContainer) : r.intersectsNode(c)); }); } });
    ed.cmd('code', function () {
      var r = ed.range(), hit = r ? $$('code', body).filter(function (c) { return !c.closest('pre') && (r.collapsed ? c.contains(r.startContainer) : r.intersectsNode(c)); }) : [];
      if (hit.length) { var off = getOffsets(body); hit.forEach(unwrap); setOffsets(body, off); ed.change(); return; }
      if (!r || r.collapsed) return;
      var made = wrapRange(r, function () { return doc.createElement('code'); });
      if (made.length) { var nr = doc.createRange(); nr.setStartBefore(made[0]); nr.setEndAfter(made[made.length - 1]); var s = doc.getSelection(); s.removeAllRanges(); s.addRange(nr); }
      ed.change();
    }, 'mod+e');

    function palette(anchor, onPick) {
      var cols = ['#000000', '#434343', '#666666', '#999999', '#cccccc', '#ffffff', '#ef4444', '#f97316', '#f59e0b', '#eab308', '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#ec4899', '#fecaca', '#fed7aa', '#fef08a', '#bbf7d0', '#bae6fd', '#ddd6fe'];
      var custom = h('input', { type: 'color', 'aria-label': 'Custom colour', value: '#3b82f6' });
      var pop = h('div', { class: 'vx-editor-pop vx-editor-palette', role: 'dialog', 'aria-label': 'Colours' }, [h('div', { class: 'vx-editor-swatches' }, cols.map(function (c) { return h('button', { type: 'button', 'data-c': c, style: 'background:' + c, 'aria-label': c, title: c }); })), h('div', { class: 'vx-editor-palette-foot' }, [custom, h('button', { type: 'button', class: 'vx-btn vx-btn-ghost vx-btn-sm', 'data-c': '', text: 'Reset' })])]);
      pop.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
      pop.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (b) { closePop(); ed.focus(); onPick(b.dataset.c); } });
      custom.addEventListener('change', function () { closePop(); ed.focus(); onPick(custom.value); });
      ed.pop(anchor, pop);
    }
    ed.palette = palette;
    ed.button('fontcolor', '<span class="vx-editor-colorA">A</span>', 'Font colour', { html: true, popup: true });
    ed.cmd('fontcolor', function () { palette(ed.btns.fontcolor, function (c) { if (c) doc.execCommand('foreColor', false, c); else clearProp('color'); ed.change(); }); });
    ed.button('highlight', '<span class="vx-editor-hl">ab</span>', 'Highlight', { html: true, popup: true });
    ed.cmd('highlight', function () { palette(ed.btns.highlight, function (c) { if (c) doc.execCommand('hiliteColor', false, c); else clearProp('background-color'); ed.change(); }); });
    ed.sep();

    // alignment / indent / direction
    [['left', 'M4 6h16M4 10h10M4 14h16M4 18h10', 'Align left'], ['center', 'M4 6h16M7 10h10M4 14h16M7 18h10', 'Align centre'], ['right', 'M4 6h16M10 10h10M4 14h16M10 18h10', 'Align right'], ['justify', 'M4 6h16M4 10h16M4 14h16M4 18h16', 'Justify']].forEach(function (a) {
      ed.button('align-' + a[0], svgp(a[1]), a[2], { html: true, toggle: true, state: function () { var b = ed.blocks()[0]; var al = b ? (b.style.textAlign || getComputedStyle(b).textAlign) : ''; return al === a[0] || (a[0] === 'left' && (al === 'start' || al === 'left') && !b.style.textAlign) && a[0] === 'left'; } });
      ed.cmd('align-' + a[0], function () { ed.blocks().forEach(function (b) { if (a[0] === 'left') b.style.removeProperty('text-align'); else b.style.textAlign = a[0]; if (!b.getAttribute('style')) b.removeAttribute('style'); }); ed.change(); });
    });
    function indentBy(dir) {
      if (ed.inside('li')) { doc.execCommand(dir > 0 ? 'indent' : 'outdent'); ed.change(); return; }
      ed.blocks().forEach(function (b) { var cur = parseFloat(b.style.marginLeft) || 0, n = Math.max(0, Math.min(12, cur + dir * 2)); if (n) b.style.marginLeft = n + 'em'; else b.style.removeProperty('margin-left'); if (!b.getAttribute('style')) b.removeAttribute('style'); });
      ed.change();
    }
    ed.button('indent', svgp('M4 6h16M10 10h10M10 14h10M4 18h16M4 9l3 3-3 3'), 'Increase indent', { html: true }); ed.cmd('indent', function () { indentBy(1); });
    ed.button('outdent', svgp('M4 6h16M10 10h10M10 14h10M4 18h16M7 9l-3 3 3 3'), 'Decrease indent', { html: true }); ed.cmd('outdent', function () { indentBy(-1); });
    ed.button('rtl', '⇄', 'Toggle right-to-left', { toggle: true, state: function () { var b = ed.blocks()[0]; return !!b && b.getAttribute('dir') === 'rtl'; } });
    ed.cmd('rtl', function () { var rtl = ed.blocks()[0] && ed.blocks()[0].getAttribute('dir') === 'rtl'; ed.blocks().forEach(function (b) { if (rtl) b.removeAttribute('dir'); else b.setAttribute('dir', 'rtl'); }); ed.change(); });
    ed.sep();

    // lists
    ed.button('ul', svgp('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'), 'Bulleted list', { html: true, toggle: true, state: function () { var l = ed.inside('ul,ol'); return !!l && l.tagName === 'UL' && !l.classList.contains('todo'); } });
    ed.button('ol', svgp('M10 6h10M10 12h10M10 18h10M4 5l1-1v4M3.5 13.5c0-1 2-1 2 0s-2 1.5-2 2.5h2'), 'Numbered list', { html: true, toggle: true, state: function () { var l = ed.inside('ul,ol'); return !!l && l.tagName === 'OL'; } });
    ed.button('todo', '☑', 'To-do list', { toggle: true, state: function () { var l = ed.inside('ul'); return !!l && l.classList.contains('todo'); } });
    function plainList(l) { l.classList.remove('todo'); if (!l.getAttribute('class')) l.removeAttribute('class'); $$(':scope > li', l).forEach(function (li) { li.removeAttribute('data-checked'); }); }
    ed.cmd('ul', function () { var l = ed.inside('ul,ol'); if (l && l.classList.contains('todo')) { plainList(l); } else doc.execCommand('insertUnorderedList'); ed.change(); }, 'mod+shift+8');
    ed.cmd('ol', function () { doc.execCommand('insertOrderedList'); ed.change(); }, 'mod+shift+7');
    ed.cmd('todo', function () {
      var l = ed.inside('ul,ol');
      if (l && l.tagName === 'UL' && l.classList.contains('todo')) { plainList(l); ed.change(); return; }
      if (!l) { doc.execCommand('insertUnorderedList'); l = ed.inside('ul,ol'); }
      if (l && l.tagName === 'OL') { doc.execCommand('insertUnorderedList'); l = ed.inside('ul,ol'); }
      if (l) { l.classList.add('todo'); $$(':scope > li', l).forEach(function (li) { if (!li.hasAttribute('data-checked')) li.setAttribute('data-checked', 'false'); }); }
      ed.change();
    }, 'mod+shift+9');
    ed.cmd('listprops', function () {
      var l = ed.inside('ol'); if (!l) return;
      ed.dialog('List properties', [{ name: 'start', label: 'Start at', type: 'number', value: l.getAttribute('start') || 1 }, { name: 'type', label: 'Numbering style', type: 'select', value: l.getAttribute('type') || '1', options: [['1', '1, 2, 3'], ['a', 'a, b, c'], ['A', 'A, B, C'], ['i', 'i, ii, iii'], ['I', 'I, II, III']] }], function (v) {
        if (+v.start > 1 || +v.start < 0) l.setAttribute('start', String(parseInt(v.start, 10))); else l.removeAttribute('start');
        if (v.type !== '1') l.setAttribute('type', v.type); else l.removeAttribute('type'); ed.change();
      });
    });
    ed.on('click', function (e) {
      var li = e.target.closest && e.target.closest('li'); if (!li || !body.contains(li)) return;
      var l = li.parentNode; if (!l || !l.classList || !l.classList.contains('todo') || (ed.mode !== 'edit' && ed.mode !== 'suggest')) return;
      var r = li.getBoundingClientRect(); if (e.clientX - r.left < 28 && e.clientX >= r.left - 4) { li.setAttribute('data-checked', li.getAttribute('data-checked') === 'true' ? 'false' : 'true'); ed.change(); }
    });
    ed.on('keydown', function (e) {
      var li = ed.inside('li');
      if (e.key === 'Tab' && li) { e.preventDefault(); doc.execCommand(e.shiftKey ? 'outdent' : 'indent'); ed.change(); return true; }
      if (e.key === 'Enter' && li && li.parentNode.classList.contains('todo')) setTimeout(function () { var n = ed.inside('li'); if (n && n !== li) { n.setAttribute('data-checked', 'false'); ed.change(); } }, 0);
    });
    ed.sep();

    // case change, format painter, remove formatting, block styles, language
    ed.select('case', 'Change case', [['', 'Aa'], ['upper', 'UPPERCASE'], ['lower', 'lowercase'], ['title', 'Title Case'], ['sentence', 'Sentence case']]);
    ed.cmd('case', function (k) {
      var r = ed.range(); if (!r || !k) return;
      if (r.collapsed) { doc.getSelection().modify('move', 'backward', 'word'); doc.getSelection().modify('extend', 'forward', 'word'); r = ed.range(); }
      var off = getOffsets(body), nodes = textNodes(body).filter(function (t) { return r.intersectsNode(t); });
      nodes.forEach(function (t) {
        var s = t === r.startContainer ? r.startOffset : 0, e = t === r.endContainer ? r.endOffset : t.nodeValue.length, seg = t.nodeValue.slice(s, e);
        if (k === 'upper') seg = seg.toUpperCase(); else if (k === 'lower') seg = seg.toLowerCase();
        else if (k === 'title') seg = seg.toLowerCase().replace(/(^|[\s(["'-])([a-zà-ɏ])/g, function (m, a, b) { return a + b.toUpperCase(); });
        else seg = seg.toLowerCase().replace(/(^|[.!?]\s+)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); }).replace(/^([a-z])/, function (m) { return m.toUpperCase(); });
        t.nodeValue = t.nodeValue.slice(0, s) + seg + t.nodeValue.slice(e);
      });
      setOffsets(body, off); ed.btns['case'].value = ''; ed.change();
    });
    var painter = null;
    ed.button('painter', '🖌', 'Format painter', { toggle: true, state: function () { return !!painter; } });
    ed.cmd('painter', function () {
      if (painter) { painter = null; return; }
      painter = { b: qs('bold'), i: qs('italic'), u: qs('underline'), s: qs('strikeThrough'), sub: qs('subscript'), sup: qs('superscript'), fc: qv('foreColor'), bg: qv('hiliteColor'), ff: qv('fontName'), fs: (function () { var n = ed.range() && ed.range().startContainer; n = n && (n.nodeType === 3 ? n.parentNode : n); return n ? getComputedStyle(n).fontSize : ''; })() };
      ed.toast('Format copied. Select text to apply it.');
    });
    body.addEventListener('mouseup', function () {
      if (!painter) return; var r = ed.range(); if (!r || r.collapsed) return;
      var p = painter; painter = null;
      ['bold', 'italic', 'underline', 'strikeThrough', 'subscript', 'superscript'].forEach(function (c, i) { var want = [p.b, p.i, p.u, p.s, p.sub, p.sup][i]; if (qs(c) !== want) doc.execCommand(c); });
      if (p.fc && p.fc !== 'rgb(0, 0, 0)') doc.execCommand('foreColor', false, p.fc);
      if (p.bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(p.bg)) doc.execCommand('hiliteColor', false, p.bg);
      if (p.fs && p.fs !== '16px') { doc.execCommand('fontSize', false, '7'); $$('font[size="7"],span', body).forEach(function (f) { if (f.tagName === 'FONT' || f.style.fontSize === 'xxx-large') { var s = doc.createElement('span'); s.style.fontSize = p.fs; while (f.firstChild) s.appendChild(f.firstChild); f.parentNode.replaceChild(s, f); } }); }
      ed.change(); ed.fire('selection');
    });
    ed.button('removeformat', 'Tx', 'Remove formatting', { hint: 'Ctrl+\\' });
    ed.cmd('removeformat', function () {
      doc.execCommand('removeFormat');
      var r = ed.range();
      if (r) $$('span,font,mark,u,s,sub,sup,code', body).forEach(function (n) { if (r.intersectsNode(n) && !n.closest('pre') && !n.classList.contains('vx-comment') && !n.hasAttribute('data-comment') && !n.hasAttribute('data-merge') && !n.classList.contains('vx-math')) unwrap(n); });
      ed.blocks().forEach(function (b) { b.removeAttribute('style'); });
      ed.change();
    }, 'mod+\\');
    ed.select('style', 'Block styles', [['', 'Style'], ['vx-callout vx-callout-info', 'ℹ Info box'], ['vx-callout vx-callout-warn', '⚠ Warning box'], ['vx-callout vx-callout-success', '✓ Success box'], ['vx-callout vx-callout-danger', '✕ Danger box'], ['vx-lead', 'Lead text'], ['vx-small', 'Small print'], ['-', '✕ No style']]);
    ed.cmd('style', function (v) {
      if (!v) return;
      ed.blocks().forEach(function (b) {
        if (!/^(P|H[1-4]|BLOCKQUOTE)$/.test(b.tagName)) return;
        (b.getAttribute('class') || '').split(/\s+/).forEach(function (c) { if (/^vx-(callout|lead|small)/.test(c)) b.classList.remove(c); });
        if (v !== '-') v.split(' ').forEach(function (c) { b.classList.add(c); });
        if (!b.getAttribute('class')) b.removeAttribute('class');
      });
      ed.btns.style.value = ''; ed.change();
    });
    var LANGS = [['', 'Language'], ['en', 'English'], ['ms', 'Malay'], ['ar', 'Arabic (RTL)'], ['zh', 'Chinese'], ['ta', 'Tamil'], ['hi', 'Hindi'], ['fr', 'French'], ['de', 'German'], ['es', 'Spanish'], ['ja', 'Japanese'], ['-', '✕ Remove']];
    ed.select('lang', 'Text part language', LANGS);
    ed.cmd('lang', function (v) {
      var r = ed.range(); if (!r || !v) return;
      if (v === '-') { $$('span[lang]', body).forEach(function (s) { if (r.intersectsNode(s)) unwrap(s); }); }
      else if (!r.collapsed) wrapRange(r, function () { var s = doc.createElement('span'); s.setAttribute('lang', v); if (v === 'ar') s.setAttribute('dir', 'rtl'); return s; });
      ed.btns.lang.value = ''; ed.change();
    });
    ed.sep();

    // links
    ed.button('link', svgp('M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1'), 'Link', { html: true, toggle: true, hint: 'Ctrl+K', state: function () { return !!ed.inside('a[href]'); } });
    ed.cmd('link', function () {
      var a = ed.inside('a[href]'), r = ed.range(), collapsed = !r || r.collapsed;
      var ids = $$('[id]', body).map(function (n) { return n.id; });
      var dl = h('datalist', { id: 'vx-bm-' + uid('l') }, ids.map(function (i) { return h('option', { value: '#' + i }); })); doc.body.appendChild(dl);
      var fields = [{ name: 'href', label: 'Link URL', type: 'text', value: a ? a.getAttribute('href') : 'https://', list: dl.id, hint: 'http(s), mailto:, tel:, or #bookmark', required: true }];
      if (!a && collapsed) fields.push({ name: 'text', label: 'Link text', value: '' });
      ed.dialog('Link', fields, function (v) {
        dl.remove(); var href = safeHref(v.href); if (!href) { ed.toast('That link address is not allowed.'); return; }
        if (a) { a.setAttribute('href', href); } else if (collapsed) { var t = (v.text || href); doc.execCommand('insertHTML', false, '<a href="' + escHtml(href) + '">' + escHtml(t) + '</a>'); } else doc.execCommand('createLink', false, href);
        ed.change();
      });
    }, 'mod+k');
    ed.cmd('unlink', function () { var a = ed.inside('a[href]'); if (a) unwrap(a); else doc.execCommand('unlink'); ed.change(); });
    ed.on('click', function (e) { var a = e.target.closest && e.target.closest('a'); if (a && (e.ctrlKey || e.metaKey) && a.href) root.open(a.href, '_blank', 'noopener'); });
    ed.ctxProvider(function () {
      var a = ed.inside('a[href]');
      if (a && !ed.inside('figure.vx-image')) return { key: 'link:' + a.getAttribute('href'), build: function (c) {
        c.appendChild(h('a', { class: 'vx-editor-ctx-link', href: a.getAttribute('href'), target: '_blank', rel: 'noopener noreferrer', text: a.getAttribute('href').slice(0, 48) }));
        ed.button('link-edit', 'Edit', 'Edit link', { into: c }); ed.button('unlink', 'Unlink', 'Remove link', { into: c });
      } };
      if (ed.inside('ol')) return { key: 'ol', build: function (c) { ed.button('listprops', 'List properties', 'List properties', { into: c }); } };
      return null;
    });
    ed.cmd('link-edit', function () { ed.run('link'); });
  });

  // ---- plugin: block elements (quote, code, hr, page break, tables) ---------------------
  var LANG_CODE = [['', 'Plain text'], ['js', 'JavaScript'], ['ts', 'TypeScript'], ['html', 'HTML'], ['css', 'CSS'], ['php', 'PHP'], ['sql', 'SQL'], ['python', 'Python'], ['bash', 'Bash'], ['json', 'JSON'], ['java', 'Java'], ['c', 'C'], ['cpp', 'C++'], ['csharp', 'C#'], ['go', 'Go'], ['rust', 'Rust'], ['yaml', 'YAML'], ['markdown', 'Markdown']];
  EDITOR_PLUGINS.push(function (ed) {
    if (ed.level < 2) return;
    var body = ed.body;
    ed.sep();
    ed.button('quote', '❝', 'Block quote', { toggle: true, state: function () { return !!ed.inside('blockquote'); } });
    ed.cmd('quote', function () { doc.execCommand('formatBlock', false, ed.inside('blockquote') ? 'p' : 'blockquote'); ed.change(); });
    ed.button('codeblock', '{ }', 'Code block', { toggle: true, state: function () { return !!ed.inside('pre'); } });
    ed.cmd('codeblock', function () {
      var off = getOffsets(body);
      if (ed.inside('pre')) { var pre = ed.inside('pre'), p = doc.createElement('p'); p.textContent = pre.textContent; pre.parentNode.replaceChild(p, pre); ed.selectNode(p); }
      else {
        var bl = ed.blocks().filter(function (b) { return /^(P|H[1-4])$/.test(b.tagName); }), last;
        if (!bl.length) return;
        var pre2 = doc.createElement('pre'), code = doc.createElement('code'); pre2.appendChild(code);
        code.textContent = bl.map(function (b) { return b.innerText.replace(/\n$/, ''); }).join('\n');
        bl[0].parentNode.insertBefore(pre2, bl[0]); bl.forEach(function (b) { b.remove(); }); ed.selectNode(code); last = code;
      }
      ed.change();
    });
    ed.cmd('codelang', function (v) { var pre = ed.inside('pre'); if (!pre) return; var c = $('code', pre) || pre.appendChild(doc.createElement('code')); c.className = v ? 'language-' + v : ''; if (!c.className) c.removeAttribute('class'); ed.change(); });
    ed.ctxProvider(function () {
      if (!ed.inside('pre')) return null;
      return { key: 'pre', build: function (c) {
        var cur = (($('code', ed.inside('pre')) || {}).className || '').replace('language-', '');
        var s = h('select', { class: 'vx-editor-select', 'aria-label': 'Code language' }, LANG_CODE.map(function (x) { return h('option', { value: x[0], text: x[1], selected: x[0] === cur }); }));
        s.addEventListener('change', function () { ed.run('codelang', s.value); }); c.appendChild(h('span', { class: 'vx-editor-ctx-label', text: 'Code language' })); c.appendChild(s);
      } };
    });
    ed.on('keydown', function (e) {
      var pre = ed.inside('pre'); if (!pre) return;
      if (e.key === 'Tab') { e.preventDefault(); doc.execCommand('insertText', false, '  '); return true; }
      if (e.key === 'Enter') {
        e.preventDefault();
        var r = ed.range(), atEnd = false; if (r && r.collapsed) { var pr = doc.createRange(); pr.selectNodeContents(pre); pr.setStart(r.startContainer, r.startOffset); atEnd = pr.toString().length === 0; }
        if (atEnd && /\n$/.test(pre.textContent) || e.ctrlKey || e.metaKey) {
          if (/\n$/.test(pre.textContent) && !e.ctrlKey) pre.textContent = pre.textContent.replace(/\n+$/, '');
          var p = doc.createElement('p'); p.innerHTML = '<br>'; pre.parentNode.insertBefore(p, pre.nextSibling); ed.selectNode(p); ed.change(); return true;
        }
        doc.execCommand('insertText', false, '\n' + (atEnd ? '\n' : '')); if (atEnd) { doc.getSelection().modify('move', 'backward', 'character'); } return true;
      }
    });
    ed.button('hr', '―', 'Horizontal line'); ed.cmd('hr', function () { ed.insertBlock('<hr>', true); });
    ed.button('pagebreak', '⏎', 'Page break'); ed.cmd('pagebreak', function () { ed.insertBlock('<div class="vx-pagebreak"></div>', true); });
    ed.decorators.push(function (b) { $$('.vx-pagebreak,.vx-toc,.vx-footnotes', b).forEach(function (n) { n.contentEditable = 'false'; }); $$('.vx-footnotes li', b).forEach(function (n) { n.contentEditable = 'true'; }); });

    // ---- tables ----
    ed.sep();
    function mkTable(r, c, header) {
      var rows = '';
      for (var i = 0; i < r; i++) { rows += '<tr>'; for (var j = 0; j < c; j++) rows += (i === 0 && header ? '<th><br></th>' : '<td><br></td>'); rows += '</tr>'; }
      return '<figure class="vx-table"><table><tbody>' + rows + '</tbody></table></figure>';
    }
    ed.button('table', svgp('M4 5h16v14H4zM4 10h16M4 15h16M10 5v14'), 'Table', { html: true, popup: true });
    ed.cmd('table', function () {
      var grid = h('div', { class: 'vx-editor-tgrid', role: 'grid' }), label = h('div', { class: 'vx-editor-tlabel', text: 'Insert table' }), cells = [];
      for (var i = 1; i <= 8; i++) for (var j = 1; j <= 8; j++) { var b = h('button', { type: 'button', class: 'vx-editor-tcell', 'data-r': i, 'data-c': j, 'aria-label': i + ' × ' + j, tabindex: i === 1 && j === 1 ? '0' : '-1' }); cells.push(b); grid.appendChild(b); }
      var pop = h('div', { class: 'vx-editor-pop' }, [grid, label]);
      function hi(r, c) { cells.forEach(function (x) { x.classList.toggle('on', +x.dataset.r <= r && +x.dataset.c <= c); }); label.textContent = r + ' × ' + c; }
      pop.addEventListener('pointerover', function (e) { var b = e.target.closest('.vx-editor-tcell'); if (b) hi(+b.dataset.r, +b.dataset.c); });
      pop.addEventListener('focusin', function (e) { var b = e.target.closest('.vx-editor-tcell'); if (b) hi(+b.dataset.r, +b.dataset.c); });
      pop.addEventListener('pointerdown', function (e) { e.preventDefault(); });
      pop.addEventListener('keydown', function (e) {
        var b = e.target.closest('.vx-editor-tcell'); if (!b) return; var r = +b.dataset.r, c = +b.dataset.c;
        if (e.key === 'ArrowRight') c = Math.min(8, c + 1); else if (e.key === 'ArrowLeft') c = Math.max(1, c - 1); else if (e.key === 'ArrowDown') r = Math.min(8, r + 1); else if (e.key === 'ArrowUp') r = Math.max(1, r - 1); else return;
        e.preventDefault(); cells[(r - 1) * 8 + c - 1].focus();
      });
      pop.addEventListener('click', function (e) { var b = e.target.closest('.vx-editor-tcell'); if (!b) return; closePop(); ed.focus(); var n = ed.insertBlock(mkTable(+b.dataset.r, +b.dataset.c, true)); var f = n[0] && $('th,td', n[0]); if (f) ed.selectNode(f); });
      ed.pop(ed.btns.table, pop); var f0 = cells[0]; f0.focus();
    });
    function T() { var c = ed.inside('td,th'); if (c) return { cell: c, row: c.parentNode, table: c.closest('table') }; var cap = ed.inside('caption'); return cap ? { cell: null, row: null, table: cap.closest('table') } : null; }
    function colIndex(cell) { var i = 0; Array.prototype.forEach.call(cell.parentNode.children, function (c, k) { if (c === cell) i = k; }); return i; }
    function mkCell(tag) { var c = doc.createElement(tag); c.innerHTML = '<br>'; return c; }
    function addRow(after) {
      var t = T(); if (!t || !t.cell) return; var tr = doc.createElement('tr'), n = 0;
      Array.prototype.forEach.call(t.row.children, function (c) { n += c.colSpan || 1; });
      var hdr = t.row.parentNode.tagName === 'THEAD'; for (var i = 0; i < n; i++) tr.appendChild(mkCell(!after && hdr ? 'th' : 'td'));
      if (after && hdr) { var tb = t.table.tBodies[0] || t.table.appendChild(doc.createElement('tbody')); tb.insertBefore(tr, tb.firstChild); }
      else t.row.parentNode.insertBefore(tr, after ? t.row.nextSibling : t.row);
      ed.selectNode(tr.firstChild); ed.change();
    }
    function addCol(after) {
      var t = T(); if (!t || !t.cell) return; var idx = colIndex(t.cell) + (after ? 1 : 0);
      $$('tr', t.table).forEach(function (tr) { var ref = tr.children[idx] || null, tag = (tr.children[0] && tr.children[0].tagName === 'TH' && tr.parentNode.tagName === 'THEAD') || (tr === t.table.rows[0] && tr.children[0] && tr.children[0].tagName === 'TH' && tr.querySelectorAll('td').length === 0) ? 'th' : 'td'; tr.insertBefore(mkCell(tag), ref); });
      ed.change();
    }
    ed.ctxProvider(function () {
      if (!T()) return null;
      return { key: 'table', build: function (c) {
        [['row-above', '↑ Row', 'Insert row above'], ['row-below', '↓ Row', 'Insert row below'], ['col-left', '← Col', 'Insert column left'], ['col-right', '→ Col', 'Insert column right'], ['row-del', '✕ Row', 'Delete row'], ['col-del', '✕ Col', 'Delete column'], ['hdr-row', 'Header row', 'Toggle header row'], ['hdr-col', 'Header col', 'Toggle header column'], ['cell-merge', 'Merge →', 'Merge with right cell'], ['cell-split', 'Split', 'Split cell'], ['cell-bg', 'Cell colour', 'Cell background'], ['tbl-caption', 'Caption', 'Toggle table caption'], ['tbl-del', '🗑 Table', 'Delete table']].forEach(function (x) { ed.button('t-' + x[0], x[1], x[2], { into: c }); });
      } };
    }, true);
    ed.cmd('t-row-above', function () { addRow(false); }); ed.cmd('t-row-below', function () { addRow(true); });
    ed.cmd('t-col-left', function () { addCol(false); }); ed.cmd('t-col-right', function () { addCol(true); });
    ed.cmd('t-row-del', function () { var t = T(); if (!t || !t.cell) return; if (t.table.rows.length < 2) { t.table.closest('figure,table').remove(); } else { var nx = t.row.nextElementSibling || t.row.previousElementSibling; t.row.remove(); if (nx) ed.selectNode(nx.children[Math.min(colIndex(t.cell), nx.children.length - 1)]); } ed.change(); });
    ed.cmd('t-col-del', function () { var t = T(); if (!t || !t.cell) return; var i = colIndex(t.cell); if (t.row.children.length < 2) { t.table.closest('figure,table').remove(); } else { var row = t.row; $$('tr', t.table).forEach(function (tr) { if (tr.children[i]) tr.children[i].remove(); }); if (row.children.length) ed.selectNode(row.children[Math.min(i, row.children.length - 1)]); } ed.change(); });
    function swapTag(c, tag) { if (c.tagName.toLowerCase() === tag) return c; var n = doc.createElement(tag); Array.prototype.forEach.call(c.attributes, function (a) { n.setAttribute(a.name, a.value); }); while (c.firstChild) n.appendChild(c.firstChild); c.parentNode.replaceChild(n, c); return n; }
    ed.cmd('t-hdr-row', function () { var t = T(); if (!t || !t.cell) return; var off = getOffsets(body); var first = t.table.rows[0], on = first.children[0].tagName === 'TH'; Array.prototype.slice.call(first.children).forEach(function (c) { swapTag(c, on ? 'td' : 'th'); }); setOffsets(body, off); ed.change(); });
    ed.cmd('t-hdr-col', function () { var t = T(); if (!t || !t.cell) return; var off = getOffsets(body); var on = t.table.rows[0].children[0].tagName === 'TH' && t.table.rows.length > 1 && t.table.rows[1].children[0].tagName === 'TH'; Array.prototype.forEach.call(t.table.rows, function (r, i) { if (i === 0 && !on) return; if (r.children[0]) swapTag(r.children[0], on ? 'td' : 'th'); if (!on && r.children[0]) r.children[0].setAttribute('scope', 'row'); }); setOffsets(body, off); ed.change(); });
    ed.cmd('t-cell-merge', function () { var t = T(); if (!t || !t.cell) return; var nx = t.cell.nextElementSibling; if (!nx) return; var sp = (t.cell.colSpan || 1) + (nx.colSpan || 1); if (nx.textContent.trim()) { t.cell.appendChild(doc.createTextNode(' ')); while (nx.firstChild) t.cell.appendChild(nx.firstChild); } nx.remove(); t.cell.setAttribute('colspan', sp); $$('br', t.cell).forEach(function (b, i, a) { if (a.length > 1 && !b.nextSibling) b.remove(); }); ed.change(); });
    ed.cmd('t-cell-split', function () { var t = T(); if (!t || !(t.cell.colSpan > 1)) return; var n = t.cell.colSpan; t.cell.removeAttribute('colspan'); for (var i = 1; i < n; i++) t.cell.parentNode.insertBefore(mkCell(t.cell.tagName.toLowerCase()), t.cell.nextSibling); ed.change(); });
    ed.cmd('t-cell-bg', function () { var t = T(); if (!t || !t.cell) return; ed.palette(ed.btns['t-cell-bg'], function (c) { if (c) t.cell.style.backgroundColor = c; else t.cell.style.removeProperty('background-color'); if (!t.cell.getAttribute('style')) t.cell.removeAttribute('style'); ed.change(); }); });
    ed.cmd('t-tbl-caption', function () { var t = T(); if (!t) return; var cap = t.table.caption; if (cap) { cap.remove(); var fc = $('th,td', t.table); if (fc) ed.selectNode(fc); } else { cap = t.table.createCaption(); cap.textContent = 'Table caption'; ed.selectNode(cap); } ed.change(); });
    ed.cmd('t-tbl-del', function () { var t = T(); if (!t) return; var f = t.table.closest('figure') || t.table; f.remove(); ed.change(); });
    ed.on('keydown', function (e) {
      if (e.key !== 'Tab') return; var t = T(); if (!t || !t.cell) return; e.preventDefault();
      var cells = $$('th,td', t.table), i = cells.indexOf(t.cell);
      if (e.shiftKey) { if (i > 0) ed.selectNode(cells[i - 1]); return true; }
      if (i === cells.length - 1) { addRow(true); return true; }
      ed.selectNode(cells[i + 1]); return true;
    });
    // column resizing: drag the right edge of a cell
    var drag = null;
    body.addEventListener('mousemove', function (e) {
      if (drag) { var w = Math.max(40, drag.w + e.clientX - drag.x); drag.cells.forEach(function (c) { c.style.width = w + 'px'; }); drag.table.style.tableLayout = 'fixed'; return; }
      var c = e.target.closest && e.target.closest('td,th'); if (!c || ed.mode !== 'edit') { body.classList.remove('is-colresize'); return; }
      var r = c.getBoundingClientRect(); body.classList.toggle('is-colresize', e.clientX > r.right - 6 && e.clientX <= r.right + 2);
    });
    body.addEventListener('mousedown', function (e) {
      var c = e.target.closest && e.target.closest('td,th'); if (!c || !body.classList.contains('is-colresize')) return;
      var r = c.getBoundingClientRect(); if (e.clientX < r.right - 6) return; e.preventDefault();
      var table = c.closest('table'), idx = colIndex(c);
      var cells = $$('tr', table).map(function (tr) { return tr.children[idx]; }).filter(Boolean);
      $$('tr:first-child > *', table).forEach(function (x) { x.style.width = x.getBoundingClientRect().width + 'px'; });
      drag = { x: e.clientX, w: r.width, cells: cells, table: table };
      function up() { doc.removeEventListener('mouseup', up); drag = null; body.classList.remove('is-colresize'); ed.change(); }
      doc.addEventListener('mouseup', up);
    });
  });

  // ---- plugin: images, media embeds, diagrams, math, special characters, emoji ------------
  var SPECIALS = { 'Currency': '$ € £ ¥ ₹ ₩ ₽ ₺ ¢ ₿ ฿ ₫ ₱ ₦ RM'.split(' '), 'Math': '± × ÷ ≠ ≈ ≤ ≥ ∞ √ ∑ ∏ ∫ ∂ ∆ ∇ ∈ ∉ ∩ ∪ ⊂ ⊃ ∴ ∵ ° ‰ ¼ ½ ¾ ² ³ ⁿ π µ'.split(' '), 'Arrows': '← → ↑ ↓ ↔ ↕ ⇐ ⇒ ⇑ ⇓ ⇔ ↩ ↪ ↗ ↘ ↖ ↙ ➜ ➤'.split(' '), 'Punctuation': '… – — ‘ ’ “ ” « » ‹ › † ‡ • · ¶ § © ® ™ ¿ ¡ №'.split(' '), 'Latin': 'À Á Â Ã Ä Å Æ Ç È É Ê Ë Ì Í Î Ï Ñ Ò Ó Ô Õ Ö Ø Ù Ú Û Ü Ý ß à á â ã ä å æ ç è é ê ë ì í î ï ñ ò ó ô õ ö ø ù ú û ü ý ÿ'.split(' '), 'Greek': 'Α Β Γ Δ Ε Ζ Η Θ Ι Κ Λ Μ Ν Ξ Ο Π Ρ Σ Τ Υ Φ Χ Ψ Ω α β γ δ ε ζ η θ ι κ λ μ ν ξ ο π ρ σ τ υ φ χ ψ ω'.split(' '), 'Symbols': '★ ☆ ✓ ✔ ✗ ✘ ♥ ♦ ♣ ♠ ☀ ☁ ☂ ☎ ✉ ✂ ✈ ⚑ ⚠ ☑ ☐ ♪ ♫ ⌘ ⌥ ⇧'.split(' ') };
  var EMOJI = '😀 grin|😃 smile|😄 happy|😁 beam|😆 laugh|😅 sweat|🤣 rofl|😂 joy|🙂 slight|😉 wink|😊 blush|😇 angel|🥰 love|😍 heart eyes|🤩 star struck|😘 kiss|😋 yum|😜 tongue|🤔 think|🤨 eyebrow|😐 neutral|😑 expressionless|😶 silent|🙄 eyeroll|😏 smirk|😴 sleep|😷 mask|🤒 sick|🥳 party|😎 cool|🤓 nerd|😕 confused|😟 worried|😮 wow|😲 astonished|😳 flushed|🥺 pleading|😢 cry|😭 sob|😱 scream|😤 steam|😡 angry|🤯 mind blown|🥵 hot|🥶 cold|👍 thumbs up|👎 thumbs down|👏 clap|🙌 raised hands|🙏 pray thanks|🤝 handshake|💪 strong|👋 wave|✌ peace|🤞 fingers crossed|👌 ok|👀 eyes|🧠 brain|❤ red heart|🧡 orange heart|💛 yellow heart|💚 green heart|💙 blue heart|💜 purple heart|💔 broken heart|💯 hundred|🔥 fire|✨ sparkles|⭐ star|🌟 glowing star|⚡ zap|💡 idea bulb|🎉 tada celebrate|🎁 gift|🏆 trophy|🥇 gold medal|🚀 rocket|✈ plane|🚗 car|🏠 home house|🏢 office building|📅 calendar|📌 pin|📎 paperclip|📝 memo note|📚 books|📖 book|💻 laptop|📱 phone|⌨ keyboard|🖥 desktop|🖱 mouse|🔒 lock|🔑 key|🔔 bell|📢 megaphone|📧 email|📞 call|🔍 search|⚙ gear settings|🛠 tools|🧩 puzzle|📊 chart|📈 growth|📉 decline|💰 money|💳 card|🛒 cart|☕ coffee|🍕 pizza|🍔 burger|🍜 noodles|🍚 rice|🍎 apple|🌴 palm|🌍 earth|🌙 moon|☀ sun|🌧 rain|❄ snow|🐱 cat|🐶 dog|🐯 tiger|🦁 lion|🐘 elephant|🇲🇾 malaysia flag|✅ check done|❌ cross|⚠ warning|❓ question|❗ exclamation|➕ plus|➖ minus|🔗 link|🏷 tag|🗑 trash'.split('|').map(function (x) { var i = x.indexOf(' '); return [x.slice(0, i), x.slice(i + 1)]; });
  var EMBEDS = [
    { name: 'YouTube', re: /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,15})/i, src: function (m) { return 'https://www.youtube-nocookie.com/embed/' + m[1]; } },
    { name: 'Vimeo', re: /^https:\/\/(?:www\.)?vimeo\.com\/(?:video\/)?(\d{5,12})/i, src: function (m) { return 'https://player.vimeo.com/video/' + m[1]; } },
    { name: 'Loom', re: /^https:\/\/(?:www\.)?loom\.com\/(?:share|embed)\/([\w]{20,40})/i, src: function (m) { return 'https://www.loom.com/embed/' + m[1]; } },
    { name: 'Spotify', re: /^https:\/\/open\.spotify\.com\/(track|album|playlist|episode|show)\/([\w]{10,30})/i, src: function (m) { return 'https://open.spotify.com/embed/' + m[1] + '/' + m[2]; }, h: 152 },
    { name: 'Google Maps', re: /^https:\/\/www\.google\.com\/maps\/embed\?[^\s"'<>]+$/i, src: function (m) { return m[0]; } }
  ];
  function embedFor(url) { for (var i = 0; i < EMBEDS.length; i++) { var m = EMBEDS[i].re.exec(url); if (m) return { p: EMBEDS[i], src: EMBEDS[i].src(m) }; } return null; }
  /** Public-site helper: turn <figure class="vx-media" data-embed> into privacy-friendly responsive iframes. */
  function renderEmbeds(ctx) {
    $$('figure.vx-media[data-embed]', ctx || doc).forEach(function (f) {
      if (f.__vxEmb) return; var e = embedFor(f.getAttribute('data-embed')); if (!e) return; f.__vxEmb = true;
      var box = h('div', { class: 'vx-embed-frame', style: e.p.h ? 'aspect-ratio:auto;height:' + e.p.h + 'px' : '' }, [h('iframe', { src: e.src, loading: 'lazy', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin', sandbox: 'allow-scripts allow-same-origin allow-presentation allow-popups', title: e.p.name + ' embed', allow: 'fullscreen; picture-in-picture' })]);
      f.insertBefore(box, f.firstChild); $$('a', f).forEach(function (a) { a.classList.add('vx-sr-only'); });
    });
  }
  function renderDiagrams(ctx) { if (root.mermaid && root.mermaid.run) { try { root.mermaid.run({ nodes: $$('pre.mermaid', ctx || doc) }); } catch (e) { /* ignore */ } } }
  function renderMath(ctx) { if (!root.katex) return; $$('.vx-math[data-tex]', ctx || doc).forEach(function (m) { try { m.innerHTML = root.katex.renderToString(m.getAttribute('data-tex'), { throwOnError: false }); } catch (e) { /* ignore */ } }); }

  EDITOR_PLUGINS.push(function (ed) {
    if (ed.level < 2) return;
    var body = ed.body, ds = ed.el.dataset;
    ed.sep();
    // ---- upload / optimise ----
    ed.upload = function (file) {
      return new Promise(function (resolve, reject) {
        var maxMb = +(ds.maxSize || 8); if (file.size > maxMb * 1048576) { reject(new Error('Image is larger than ' + maxMb + ' MB')); return; }
        if (!/^image\/(png|jpe?g|gif|webp|avif)$/.test(file.type)) { reject(new Error('Unsupported image type')); return; }
        if (ds.uploadUrl) {
          var fd = new FormData(); fd.append(ds.uploadField || 'file', file);
          var hd = {}; try { hd = JSON.parse(ds.uploadHeaders || '{}'); } catch (e) { /* ignore */ }
          fetch(ds.uploadUrl, { method: 'POST', body: fd, headers: hd, credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('Upload failed (' + r.status + ')'); return r.json(); }).then(function (j) {
            var u = j.url || j.location || (j.data && (j.data.link || j.data.url)); if (!u || !safeSrc(u)) throw new Error('Upload response had no usable URL'); emit(ed.el, 'vx:upload', { file: file, url: u, status: 'ok' }); resolve(u);
          }).catch(reject);
          return;
        }
        var fr = new FileReader();
        fr.onload = function () {
          if (file.type === 'image/gif' || file.type === 'image/avif') { resolve(fr.result); return; }
          var img = new Image();
          img.onload = function () {
            var mw = +(ds.imageMaxWidth || 1600), sc = Math.min(1, mw / img.width), c = doc.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            var out = c.toDataURL('image/webp', 0.85); if (!/^data:image\/webp/.test(out)) out = c.toDataURL('image/jpeg', 0.85);
            emit(ed.el, 'vx:upload', { file: file, url: '(inline)', status: 'inline', bytes: out.length }); resolve(out.length < fr.result.length ? out : fr.result);
          };
          img.onerror = function () { reject(new Error('Could not read image')); }; img.src = fr.result;
        };
        fr.onerror = function () { reject(new Error('Could not read file')); }; fr.readAsDataURL(file);
      });
    };
    function insertImage(src, alt) { ed.focus(); var n = ed.insertBlock('<figure class="vx-image"><img src="' + escHtml(src) + '" alt="' + escHtml(alt || '') + '"></figure>', true); return n[0]; }
    ed.insertImageFiles = function (files) {
      Array.prototype.forEach.call(files, function (f) { ed.toast('Uploading ' + f.name + '…'); ed.upload(f).then(function (u) { insertImage(u, f.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ')); }).catch(function (err) { ed.toast(err.message); emit(ed.el, 'vx:upload', { file: f, status: 'error', error: err.message }); }); });
    };
    ed.button('image', svgp('M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01'), 'Image', { html: true });
    ed.cmd('image', function () {
      var f = [{ name: 'url', label: 'Image URL', value: '', placeholder: 'https://… (or choose a file below)' }, { name: 'file', label: 'Or upload (resized & compressed in the browser)', type: 'file', accept: 'image/png,image/jpeg,image/gif,image/webp,image/avif' }, { name: 'alt', label: 'Alternative text', hint: 'Describes the image for screen readers.' }];
      ed.dialog('Insert image', f, function (v) { if (v.file) { ed.insertImageFiles([v.file]); return; } var s = safeSrc(v.url); if (!s) { ed.toast('Enter an image address or choose a file.'); return; } insertImage(s, v.alt); }, { okText: 'Insert' });
    });
    function paste(e) {
      var fl = (e.clipboardData && e.clipboardData.files) || (e.dataTransfer && e.dataTransfer.files);
      var imgs = fl ? Array.prototype.filter.call(fl, function (f) { return /^image\//.test(f.type); }) : [];
      if (imgs.length) { e.preventDefault(); e.__vxHandled = true; ed.insertImageFiles(imgs); return true; }
    }
    ed.on('paste', paste);
    ed.on('drop', function (e) { var r = paste(e); if (r) return true; });
    // selecting images, ctx bar, resize handle
    var handle = h('div', { class: 'vx-ui vx-resize-handle', hidden: true, role: 'slider', 'aria-label': 'Resize image', tabindex: '-1' }); ed.wrap.appendChild(handle);
    var selFig = null;
    function figOf() { var f = ed.inside('figure.vx-image'); return f; }
    function place() {
      var f = figOf(); $$('figure.vx-image.is-selected', body).forEach(function (x) { if (x !== f) x.classList.remove('is-selected'); });
      if (!f || ed.mode !== 'edit') { handle.hidden = true; selFig = null; return; }
      f.classList.add('is-selected'); selFig = f;
      var im = $('img', f); if (!im) { handle.hidden = true; return; }
      var r = im.getBoundingClientRect(), w = ed.wrap.getBoundingClientRect(); handle.hidden = false; handle.style.left = (r.right - w.left - 8) + 'px'; handle.style.top = (r.bottom - w.top - 8) + 'px';
    }
    ed.on('selection', place); body.addEventListener('scroll', place); root.addEventListener('resize', place);
    ed.on('click', function (e) { if (e.target.tagName === 'IMG' && body.contains(e.target)) { var r = doc.createRange(); r.selectNode(e.target); var s = doc.getSelection(); s.removeAllRanges(); s.addRange(r); ed.last = r.cloneRange(); ed.fire('selection'); } });
    handle.addEventListener('pointerdown', function (e) {
      if (!selFig) return; e.preventDefault(); handle.setPointerCapture(e.pointerId);
      var bw = body.getBoundingClientRect().width - 32, startX = e.clientX, startW = selFig.getBoundingClientRect().width;
      function mv(ev) { var w = Math.max(60, Math.min(bw, startW + ev.clientX - startX)); selFig.style.width = Math.round(w / bw * 100) + '%'; place(); }
      function up() { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); ed.change(); }
      handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up);
    });
    ed.ctxProvider(function () {
      var f = figOf(); if (!f) return null;
      return { key: 'img', build: function (c) {
        [['img-left', 'Left', 'Align left'], ['img-center', 'Centre', 'Align centre'], ['img-right', 'Right', 'Align right'], ['img-25', '25%', 'Width 25%'], ['img-50', '50%', 'Width 50%'], ['img-75', '75%', 'Width 75%'], ['img-100', '100%', 'Full width'], ['img-alt', 'Alt text', 'Alternative text'], ['img-caption', 'Caption', 'Toggle caption'], ['img-link', 'Link', 'Link image'], ['img-del', '🗑', 'Delete image']].forEach(function (x) { ed.button(x[0], x[1], x[2], { into: c }); });
      } };
    }, true);
    function fig() { return figOf(); }
    ['left', 'center', 'right'].forEach(function (a) { ed.cmd('img-' + a, function () { var f = fig(); if (!f) return; ['left', 'center', 'right'].forEach(function (x) { f.classList.remove('vx-align-' + x); }); f.classList.add('vx-align-' + a); ed.change(); place(); }); });
    [25, 50, 75, 100].forEach(function (n) { ed.cmd('img-' + n, function () { var f = fig(); if (!f) return; if (n === 100) f.style.removeProperty('width'); else f.style.width = n + '%'; if (!f.getAttribute('style')) f.removeAttribute('style'); ed.change(); place(); }); });
    ed.cmd('img-alt', function () { var f = fig(), im = f && $('img', f); if (!im) return; ed.dialog('Alternative text', [{ name: 'alt', label: 'Describe the image', value: im.getAttribute('alt') || '' }], function (v) { im.setAttribute('alt', v.alt.slice(0, 300)); ed.change(); }); });
    ed.cmd('img-caption', function () { var f = fig(); if (!f) return; var c = $('figcaption', f); if (c) c.remove(); else { c = doc.createElement('figcaption'); c.textContent = 'Caption'; f.appendChild(c); ed.selectNode(c); } ed.change(); });
    ed.cmd('img-link', function () { var f = fig(), im = f && $('img', f); if (!im) return; var a = im.closest('a'); ed.dialog('Link image', [{ name: 'href', label: 'Link URL (empty removes)', value: a ? a.getAttribute('href') : '' }], function (v) { var href = v.href && safeHref(v.href); if (a && !href) unwrap(a); else if (href) { if (!a) { a = doc.createElement('a'); im.parentNode.insertBefore(a, im); a.appendChild(im); } a.setAttribute('href', href); } ed.change(); }); });
    ed.cmd('img-del', function () { var f = fig(); if (f) { f.remove(); ed.change(); ed.fire('selection'); } });
    // ---- media embed ----
    ed.button('media', '▶', 'Media embed'); 
    ed.cmd('media', function () {
      ed.dialog('Embed media', [{ name: 'url', label: 'Video / audio / map URL', placeholder: 'https://www.youtube.com/watch?v=…', required: true, hint: 'YouTube, Vimeo, Loom, Spotify and Google Maps embeds. Other links are inserted as a link.' }], function (v) {
        var u = safeHref(v.url); if (!u || !/^https:/i.test(u)) { ed.toast('Use a secure https:// address.'); return; }
        var e = embedFor(u);
        if (!e) { ed.insertBlock('<p><a href="' + escHtml(u) + '">' + escHtml(u) + '</a></p>', true); return; }
        ed.insertBlock('<figure class="vx-media" data-embed="' + escHtml(u) + '"><a href="' + escHtml(u) + '">' + escHtml(e.p.name + ': ' + u) + '</a></figure>', true);
      }, { okText: 'Embed' });
    });
    ed.decorators.push(function (b) {
      $$('figure.vx-media', b).forEach(function (f) { f.contentEditable = 'false'; if (!$('.vx-media-ph', f)) { var e = embedFor(f.getAttribute('data-embed') || ''); f.insertBefore(h('div', { class: 'vx-ui vx-media-ph', text: '▶ ' + (e ? e.p.name : 'Media') + ' — ' + (f.getAttribute('data-embed') || '') }), f.firstChild); } });
      $$('figure.vx-diagram', b).forEach(function (f) { f.contentEditable = 'false'; });
      $$('.vx-math', b).forEach(function (m) { m.contentEditable = 'false'; if (root.katex && !m.__k) { m.__k = 1; var u = h('span', { class: 'vx-ui vx-math-ui' }); try { u.innerHTML = root.katex.renderToString(m.getAttribute('data-tex'), { throwOnError: false }); m.classList.add('is-rendered'); m.appendChild(u); } catch (er) { /* ignore */ } } });
      if (root.mermaid && root.mermaid.render) $$('figure.vx-diagram', b).forEach(function (f) { var pre = $('pre.mermaid', f); if (pre && !$('.vx-ui', f)) { var ui = h('div', { class: 'vx-ui vx-diagram-ui' }); f.appendChild(ui); try { root.mermaid.render('vxm' + uid('d'), pre.textContent).then(function (r) { ui.innerHTML = r.svg; f.classList.add('is-rendered'); }).catch(function () { /* invalid diagram */ }); } catch (er) { /* ignore */ } } });
    });
    ed.on('click', function (e) {
      if (e.detail < 2) return; var d = e.target.closest && e.target.closest('figure.vx-diagram'), m = e.target.closest && e.target.closest('.vx-math');
      if (d) editDiagram(d); else if (m) editMath(m);
    });
    function editDiagram(f) {
      var pre = f && $('pre.mermaid', f); if (!pre) return;
      ed.dialog('Diagram (Mermaid)', [{ name: 'code', label: 'Mermaid source', type: 'textarea', rows: 9, value: pre.textContent, hint: root.mermaid ? 'Rendered live in the editor.' : 'Load the Mermaid library on the page to see a live preview; the source is always saved.' }], function (v) { pre.textContent = v.code; $$('.vx-ui', f).forEach(function (x) { x.remove(); }); f.classList.remove('is-rendered'); ed.decorate(); ed.change(); });
    }
    ed.button('diagram', '◇', 'Diagram (Mermaid)'); ed.cmd('diagram', function () { var n = ed.insertBlock('<figure class="vx-diagram"><pre class="mermaid">flowchart LR\n  A[Start] --> B{Choice}\n  B -->|Yes| C[Done]\n  B -->|No| A</pre></figure>', true); editDiagram(n[0]); });
    function editMath(m) {
      ed.dialog('Formula (LaTeX)', [{ name: 'tex', label: 'LaTeX', value: m ? m.getAttribute('data-tex') : 'E = mc^2', hint: root.katex ? 'Rendered with KaTeX.' : 'Load KaTeX on the page for rendered output; the LaTeX is always saved.' }], function (v) {
        var t = v.tex.slice(0, 600); if (m) { m.setAttribute('data-tex', t); m.textContent = t; m.__k = 0; m.classList.remove('is-rendered'); ed.decorate(); ed.change(); } else ed.insertHTML('<span class="vx-math" data-tex="' + escHtml(t) + '">' + escHtml(t) + '</span>&nbsp;');
      });
    }
    ed.button('math', 'Σ', 'Math formula'); ed.cmd('math', function () { editMath(null); });

    // ---- special characters / emoji ----
    ed.button('special', 'Ω', 'Special characters', { popup: true });
    ed.cmd('special', function () {
      var cats = Object.keys(SPECIALS), cur = cats[0], grid = h('div', { class: 'vx-editor-chars' }), sel = h('select', { class: 'vx-editor-select', 'aria-label': 'Category' }, cats.map(function (c) { return h('option', { text: c }); }));
      function draw() { grid.innerHTML = ''; SPECIALS[cur].forEach(function (c) { grid.appendChild(h('button', { type: 'button', class: 'vx-editor-char', text: c, title: 'U+' + c.codePointAt(0).toString(16).toUpperCase(), 'aria-label': c })); }); }
      sel.addEventListener('change', function () { cur = sel.value; draw(); }); draw();
      var pop = h('div', { class: 'vx-editor-pop vx-editor-pop-wide' }, [sel, grid]);
      pop.addEventListener('pointerdown', function (e) { if (e.target.closest('.vx-editor-char')) e.preventDefault(); });
      pop.addEventListener('click', function (e) { var b = e.target.closest('.vx-editor-char'); if (b) { ed.focus(); doc.execCommand('insertText', false, b.textContent); ed.change(); } });
      ed.pop(ed.btns.special, pop);
    });
    ed.emojiList = EMOJI;
    ed.button('emoji', '☺', 'Emoji', { popup: true });
    ed.cmd('emoji', function () {
      var q = h('input', { class: 'vx-input', type: 'search', placeholder: 'Search emoji…', 'aria-label': 'Search emoji' }), grid = h('div', { class: 'vx-editor-chars' });
      function draw() { grid.innerHTML = ''; var s = q.value.toLowerCase(); EMOJI.filter(function (e) { return !s || e[1].indexOf(s) >= 0; }).forEach(function (e) { grid.appendChild(h('button', { type: 'button', class: 'vx-editor-char', text: e[0], title: e[1], 'aria-label': e[1] })); }); }
      q.addEventListener('input', draw); draw();
      var pop = h('div', { class: 'vx-editor-pop vx-editor-pop-wide' }, [q, grid]);
      pop.addEventListener('pointerdown', function (e) { if (e.target.closest('.vx-editor-char')) e.preventDefault(); });
      pop.addEventListener('click', function (e) { var b = e.target.closest('.vx-editor-char'); if (b) { ed.focus(); doc.execCommand('insertText', false, b.textContent); ed.change(); closePop(); } });
      ed.pop(ed.btns.emoji, pop); q.focus();
    });
    ed.api.insertImageFiles = ed.insertImageFiles;
  });

  // ---- plugin: paste, autoformat, suggestions (@ / :), find & replace ---------------------
  function looksMd(t) { var n = 0; [/^#{1,4}\s\S/m, /^\s*[-*+]\s\S/m, /\*\*[^*\n]+\*\*/, /^\s*\d+[.)]\s\S/m, /\[[^\]\n]+\]\([^)\s]+\)/, /^>\s\S/m, /^\|.+\|\s*$/m, /`[^`\n]+`/].forEach(function (r) { if (r.test(t)) n++; }); return /^```/m.test(t) || n >= 2; }
  function download(name, mime, data) { var a = h('a', { href: URL.createObjectURL(new Blob([data], { type: mime })), download: name }); doc.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  EDITOR_PLUGINS.push(function (ed) {
    var body = ed.body, ds = ed.el.dataset;
    // ---- paste: Word / Google Docs / web cleanup, Markdown detection ----
    ed.on('paste', function (e) {
      if (e.__vxHandled) return true;
      e.preventDefault(); var cd = e.clipboardData || root.clipboardData, html = cd.getData('text/html'), text = cd.getData('text/plain');
      if (ed.mode === 'suggest' && ed.suggestInsert) { ed.suggestInsert(text); return true; }
      if (ed.inside('pre')) { doc.execCommand('insertText', false, text); ed.change(); return true; }
      var clean = html ? sanitize(html) : '';
      if (!clean && text) clean = looksMd(text) ? sanitize(mdToHtml(text)) : sanitize(text.split(/\n{2,}/).map(function (p) { return '<p>' + escHtml(p).replace(/\n/g, '<br>') + '</p>'; }).join(''));
      var one = /^<p>((?:(?!<\/?p>)[\s\S])*)<\/p>$/.exec(clean);
      if (one) doc.execCommand('insertHTML', false, one[1]); else if (clean) doc.execCommand('insertHTML', false, clean); else doc.execCommand('insertText', false, text);
      ed.decorate(); ed.change(); return true;
    });
    ed.on('drop', function (e) {
      if (ed.dragging || e.__vxHandled) return false;
      var dt = e.dataTransfer; if (!dt) return false; var html = dt.getData('text/html'), text = dt.getData('text/plain');
      if (!html && !text) return false; e.preventDefault();
      var r = doc.caretRangeFromPoint ? doc.caretRangeFromPoint(e.clientX, e.clientY) : null; if (r) { var s = doc.getSelection(); s.removeAllRanges(); s.addRange(r); }
      doc.execCommand('insertHTML', false, html ? sanitize(html) : escHtml(text)); ed.decorate(); ed.change(); return true;
    });

    // ---- autoformat (Markdown as you type) and text transformation ----
    function caretAt(n, off) { var r = doc.createRange(); r.setStart(n, off); r.collapse(true); var s = doc.getSelection(); s.removeAllRanges(); s.addRange(r); ed.last = r.cloneRange(); }
    function tail(n, off, len, rep) { n.nodeValue = n.nodeValue.slice(0, off - len) + rep + n.nodeValue.slice(off); caretAt(n, off - len + rep.length); }
    var TRANS = [[/\(c\)$/i, '©'], [/\(r\)$/i, '®'], [/\(tm\)$/i, '™'], [/->$/, '→'], [/<-$/, '←'], [/\.\.\.$/, '…'], [/!=$/, '≠'], [/<=$/, '≤'], [/>=$/, '≥'], [/\+-$/, '±'], [/<<$/, '«'], [/>>$/, '»']];
    var TRANS_SP = [[/(^|\s)1\/2\s$/, '$1½ '], [/(^|\s)1\/4\s$/, '$1¼ '], [/(^|\s)3\/4\s$/, '$1¾ '], [/\s---\s$/, ' — '], [/\s--\s$/, ' – ']];
    function inlineWrap(n, off, re, tag, delim) {
      var txt = n.nodeValue.slice(0, off), m = re.exec(txt); if (!m) return false;
      var inner = m[m.length - 1], start = txt.length - m[0].length + (m[1] !== undefined && m.length > 3 ? m[1].length : 0);
      var before = n.nodeValue.slice(0, start), after = n.nodeValue.slice(off), el2 = doc.createElement(tag); el2.textContent = inner;
      n.nodeValue = before; var tn = doc.createTextNode(after || '​'); n.parentNode.insertBefore(el2, n.nextSibling); el2.parentNode.insertBefore(tn, el2.nextSibling); caretAt(tn, after ? 0 : 1); return true;
    }
    ed.on('input', function (e) {
      if (ed.mode !== 'edit' && ed.mode !== 'suggest') return;
      if (e.inputType === 'insertText' && e.data) {
        var r = ed.range(); if (r && r.collapsed && r.startContainer.nodeType === 3 && !ed.inside('pre,code')) {
          var n = r.startContainer, off = r.startOffset, txt = n.nodeValue.slice(0, off), ch = e.data;
          if (ch === ' ' || ch === ' ') {
            var blk = ed.inside('p'), m = /^(#{1,4}|[-*+]|\d+[.)]|\[\s?\]|\[[xX]\]|>)[\s ]$/.exec(txt);
            if (m && blk && blk.firstChild === n && ed.level >= 1) {
              n.nodeValue = n.nodeValue.slice(txt.length); caretAt(n, 0); if (!n.nodeValue) { n.parentNode.insertBefore(doc.createElement('br'), n); }
              var k = m[1];
              if (k[0] === '#') ed.replaceBlockTag('h' + k.length); else if (k === '>') doc.execCommand('formatBlock', false, 'blockquote');
              else if (k[0] === '[') { ed.run('todo'); if (/x/i.test(k)) { var li = ed.inside('li'); if (li) li.setAttribute('data-checked', 'true'); } }
              else if (/\d/.test(k)) { doc.execCommand('insertOrderedList'); var ol = ed.inside('ol'), st = parseInt(k, 10); if (ol && st > 1) ol.setAttribute('start', st); }
              else doc.execCommand('insertUnorderedList');
              ed.change(); return;
            }
            for (var i = 0; i < TRANS_SP.length; i++) if (TRANS_SP[i][0].test(txt)) { var nt = txt.replace(TRANS_SP[i][0], TRANS_SP[i][1]); n.nodeValue = nt + n.nodeValue.slice(off); caretAt(n, nt.length); break; }
            var lk = /(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)]|www\.[^\s<>"']+[^\s<>"'.,;:!?)]|[\w.+-]+@[\w-]+\.[\w.-]+[\w])[\s ]$/.exec(n.nodeValue.slice(0, caretOff(n)));
            if (lk && !ed.inside('a')) { var off2 = caretOff(n), u = lk[1], href = /^www\./.test(u) ? 'https://' + u : /@/.test(u) && !/^https?:/.test(u) ? 'mailto:' + u : u, st2 = off2 - lk[0].length, aft = n.nodeValue.slice(off2 - 1); var a = doc.createElement('a'); a.setAttribute('href', href); a.textContent = u; n.nodeValue = n.nodeValue.slice(0, st2); var tn = doc.createTextNode(aft); n.parentNode.insertBefore(a, n.nextSibling); a.parentNode.insertBefore(tn, a.nextSibling); caretAt(tn, aft.length); }
          } else {
            if (ch === '*' || ch === '_' || ch === '`' || ch === '~') {
              (ch === '*' && (inlineWrap(n, off, /\*\*([^*\s][^*]*?)\*\*$/, 'strong') || inlineWrap(n, off, /(^|[\s(])\*([^*\s][^*]*?)\*$/, 'em'))) ||
              (ch === '_' && (inlineWrap(n, off, /__([^_\s][^_]*?)__$/, 'strong') || inlineWrap(n, off, /(^|[\s(])_([^_\s][^_]*?)_$/, 'em'))) ||
              (ch === '`' && inlineWrap(n, off, /`([^`]+)`$/, 'code')) || (ch === '~' && inlineWrap(n, off, /~~([^~]+)~~$/, 's'));
            } else {
              for (var j = 0; j < TRANS.length; j++) { var mm = TRANS[j][0].exec(txt); if (mm) { tail(n, off, mm[0].length, TRANS[j][1]); break; } }
              if (ds.smartQuotes !== undefined && (ch === '"' || ch === "'")) { var prev = txt.slice(-2, -1), open = !prev || /[\s([{—–]/.test(prev); tail(n, off, 1, ch === '"' ? (open ? '“' : '”') : (open ? '‘' : '’')); }
            }
          }
        }
      }
      suggestCheck(e);
    });
    function caretOff(n) { var r = ed.range(); return r && r.startContainer === n ? r.startOffset : n.nodeValue.length; }
    ed.on('keydown', function (e) {
      if (e.key !== 'Enter' || e.shiftKey) return;
      var b = ed.inside('p'); if (!b || ed.inside('li,td,th')) return; var t = b.textContent.trim(), m;
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) { e.preventDefault(); var hr = doc.createElement('hr'); b.parentNode.replaceChild(hr, b); var p = doc.createElement('p'); p.innerHTML = '<br>'; hr.parentNode.insertBefore(p, hr.nextSibling); ed.selectNode(p); ed.change(); return true; }
      if ((m = /^```([\w-]*)$/.exec(t))) { e.preventDefault(); var pre = doc.createElement('pre'), code = doc.createElement('code'); if (m[1]) code.className = 'language-' + m[1]; code.appendChild(doc.createElement('br')); pre.appendChild(code); b.parentNode.replaceChild(pre, b); ed.selectNode(code); ed.change(); return true; }
    });

    // ---- suggestion menu: @mentions, /commands, :emoji ----
    var menu = null;
    function items(kind, q) {
      q = q.toLowerCase();
      if (kind === '/') return ed.slashItems.filter(function (i) { return !q || (i.label + ' ' + (i.keys || '')).toLowerCase().indexOf(q) >= 0; }).slice(0, 9).map(function (i) { return { label: i.label, desc: i.desc, run: i.run }; });
      if (kind === ':') return q.length < 2 ? [] : ed.emojiList.filter(function (x) { return x[1].indexOf(q) >= 0; }).slice(0, 8).map(function (x) { return { label: x[0] + '  ' + x[1], run: function () { doc.execCommand('insertText', false, x[0]); ed.change(); } }; });
      if (kind === '@') {
        var list = []; try { list = JSON.parse(ds.mentions || '[]'); } catch (er) { /* ignore */ }
        return list.map(function (u) { return typeof u === 'string' ? { id: u, name: u } : u; }).filter(function (u) { return !q || String(u.name).toLowerCase().indexOf(q) >= 0; }).slice(0, 8).map(function (u) {
          return { label: '@' + u.name, desc: u.role || '', run: function () { var href = (ds.mentionHref || '#user-{id}').replace('{id}', encodeURIComponent(u.id)); ed.insertHTML('<a class="vx-mention" href="' + escHtml(href) + '" data-mention="' + escHtml(String(u.id)) + '">@' + escHtml(u.name) + '</a>&nbsp;'); emit(ed.el, 'vx:mention', { id: u.id, name: u.name }); } };
        });
      }
      return [];
    }
    function closeMenu() { if (menu) { var m = menu; menu = null; closePop(); } }
    function suggestCheck(e) {
      if (ed.mode !== 'edit' && ed.mode !== 'suggest') { closeMenu(); return; }
      var r = ed.range(); if (!r || !r.collapsed || r.startContainer.nodeType !== 3 || ed.inside('pre,code')) { closeMenu(); return; }
      var n = r.startContainer, txt = n.nodeValue.slice(0, r.startOffset), m;
      var kind = null, q = '', idx = 0;
      if ((m = /(^|[\s(])@([\w.-]{0,24})$/.exec(txt)) && ds.mentions) { kind = '@'; q = m[2]; idx = txt.length - q.length - 1; }
      else if ((m = /(^|\s)\/([\w-]{0,16})$/.exec(txt)) && (n.parentNode.closest('p,h1,h2,h3,h4,li,td,th'))) { kind = '/'; q = m[2]; idx = txt.length - q.length - 1; }
      else if ((m = /(^|\s):([a-z0-9_+-]{2,16})$/.exec(txt))) { kind = ':'; q = m[2]; idx = txt.length - q.length - 1; }
      if (!kind) { closeMenu(); return; }
      var its = items(kind, q); if (!its.length) { closeMenu(); return; }
      var rect = (function () { var rr = r.cloneRange(), rc = rr.getClientRects()[0] || (n.parentNode.getBoundingClientRect()); return rc; })();
      var anchor = { getBoundingClientRect: function () { return rect; }, contains: function () { return false; }, focus: function () { } };
      var sel = menu && menu.kind === kind ? menu.i : 0;
      var el2 = h('div', { class: 'vx-editor-pop vx-editor-suggest', role: 'listbox' }, its.map(function (it, k) { return h('div', { class: 'vx-editor-sug' + (k === sel ? ' on' : ''), role: 'option', 'data-k': k, 'aria-selected': k === sel ? 'true' : 'false' }, [h('span', { text: it.label }), it.desc ? h('small', { text: it.desc }) : null]); }));
      menu = { kind: kind, items: its, i: Math.min(sel, its.length - 1), n: n, idx: idx, off: r.startOffset, el: el2 };
      showPop(el2, anchor, { onClose: function () { if (menu && menu.el === el2) menu = null; } });
      el2.addEventListener('pointerdown', function (ev) { ev.preventDefault(); });
      el2.addEventListener('click', function (ev) { var s = ev.target.closest('.vx-editor-sug'); if (s) pick(+s.dataset.k); });
    }
    function pick(k) {
      if (!menu) return; var m = menu, it = m.items[k]; closeMenu();
      m.n.nodeValue = m.n.nodeValue.slice(0, m.idx) + m.n.nodeValue.slice(m.off); caretAt(m.n, m.idx);
      ed.focus(); it.run(); ed.change();
    }
    ed.on('keydown', function (e) {
      if (!menu) return false;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); menu.i = (menu.i + (e.key === 'ArrowDown' ? 1 : -1) + menu.items.length) % menu.items.length; $$('.vx-editor-sug', menu.el).forEach(function (x, k) { x.classList.toggle('on', k === menu.i); x.setAttribute('aria-selected', k === menu.i ? 'true' : 'false'); }); return true; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(menu.i); return true; }
      if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return true; }
      return false;
    });
    ed.slashItems = [];
    function slash(label, desc, keys, run) { ed.slashItems.push({ label: label, desc: desc, keys: keys, run: run }); }
    ed.slash = slash;
    slash('Heading 1', 'Big section title', 'h1 title', function () { ed.run('h1'); }); slash('Heading 2', 'Section heading', 'h2', function () { ed.run('h2'); }); slash('Heading 3', 'Sub-heading', 'h3', function () { ed.run('h3'); });
    slash('Bulleted list', '', 'ul bullets', function () { ed.run('ul'); }); slash('Numbered list', '', 'ol numbers', function () { ed.run('ol'); }); slash('To-do list', '', 'todo checkbox tasks', function () { ed.run('todo'); });
    slash('Quote', '', 'blockquote', function () { ed.run('quote'); }); slash('Code block', '', 'pre code', function () { ed.run('codeblock'); }); slash('Divider', '', 'hr line', function () { ed.run('hr'); });
    slash('Table', '3 × 3', 'grid', function () { ed.insertBlock('<figure class="vx-table"><table><tbody><tr><th><br></th><th><br></th><th><br></th></tr><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></tbody></table></figure>'); });
    slash('Image', 'URL or upload', 'picture photo', function () { ed.run('image'); }); slash('Embed media', 'YouTube, Vimeo…', 'video', function () { ed.run('media'); });
    slash('Info box', '', 'callout note', function () { ed.run('style', 'vx-callout vx-callout-info'); }); slash('Warning box', '', 'callout', function () { ed.run('style', 'vx-callout vx-callout-warn'); });
    slash('Page break', '', 'print', function () { ed.run('pagebreak'); }); slash('Today’s date', '', 'date', function () { doc.execCommand('insertText', false, new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })); });
    slash('Emoji', '', 'smile', function () { ed.run('emoji'); });
    ed.on('selection', function () { if (menu) { var r = ed.range(); if (!r || r.startContainer !== menu.n) closeMenu(); } });

    // ---- find & replace ----
    var fp = ed.panel('find', 'Find and replace', function (c) {
      var f = h('input', { class: 'vx-input', type: 'search', placeholder: 'Find…', 'aria-label': 'Find' }), rep = h('input', { class: 'vx-input', type: 'text', placeholder: 'Replace with…', 'aria-label': 'Replace with' });
      var cs = h('input', { type: 'checkbox' }), wd = h('input', { type: 'checkbox' }), rx = h('input', { type: 'checkbox' }), info = h('div', { class: 'vx-editor-find-info', 'aria-live': 'polite' });
      function opt(i, t) { return h('label', { class: 'vx-editor-opt' }, [i, ' ' + t]); }
      var prev = h('button', { type: 'button', class: 'vx-btn vx-btn-sm', text: '↑' }), next = h('button', { type: 'button', class: 'vx-btn vx-btn-sm', text: '↓' }), r1 = h('button', { type: 'button', class: 'vx-btn vx-btn-sm', text: 'Replace' }), ra = h('button', { type: 'button', class: 'vx-btn vx-btn-sm', text: 'Replace all' });
      c.appendChild(f); c.appendChild(rep); c.appendChild(h('div', { class: 'vx-editor-opts' }, [opt(cs, 'Aa'), opt(wd, 'Word'), opt(rx, 'Regex')])); c.appendChild(h('div', { class: 'vx-editor-row' }, [prev, next, r1, ra])); c.appendChild(info);
      var ranges = [], cur = -1;
      function build() {
        ranges = []; var q = f.value; info.textContent = ''; if (!q) { paint(); return; }
        var nodes = textNodes(body).filter(function (t) { return !t.parentNode.closest('.vx-ui'); }), str = '', map = [], lastBlk = null;
        nodes.forEach(function (t) { var b = t.parentNode.closest('p,h1,h2,h3,h4,li,td,th,pre,blockquote,figcaption'); if (lastBlk && b !== lastBlk) str += '\u0001'; lastBlk = b; map.push({ t: t, s: str.length }); str += t.nodeValue; });
        var re; try { var src = rx.checked ? q : q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); if (wd.checked) src = '\\b(?:' + src + ')\\b'; re = new RegExp(src, 'g' + (cs.checked ? '' : 'i')); } catch (er) { info.textContent = 'Invalid pattern'; paint(); return; }
        var m, guard = 0; while ((m = re.exec(str)) && guard++ < 3000) { if (!m[0].length) { re.lastIndex++; continue; } var a = locate(map, m.index), b2 = locate(map, m.index + m[0].length, true); if (!a || !b2) continue; var rg = doc.createRange(); rg.setStart(a.t, a.o); rg.setEnd(b2.t, b2.o); ranges.push(rg); }
        if (cur >= ranges.length) cur = ranges.length - 1; if (cur < 0 && ranges.length) cur = 0;
        info.textContent = ranges.length ? (cur + 1) + ' of ' + ranges.length : 'No matches'; paint();
      }
      function locate(map, idx, end) { for (var i = map.length - 1; i >= 0; i--) { if (idx > map[i].s || (idx === map[i].s && !end) || (end && idx === map[i].s + map[i].t.nodeValue.length && idx >= map[i].s)) { var o = idx - map[i].s; if (o <= map[i].t.nodeValue.length) return { t: map[i].t, o: o }; } } return null; }
      function paint() {
        if (!(root.CSS && CSS.highlights && root.Highlight)) return;
        try { var hl = new Highlight(); ranges.forEach(function (r) { hl.add(r); }); CSS.highlights.set('vx-find', hl); var hc = new Highlight(); if (ranges[cur]) hc.add(ranges[cur]); CSS.highlights.set('vx-find-cur', hc); } catch (er) { /* ignore */ }
      }
      function go(d) { if (!ranges.length) return; cur = (cur + d + ranges.length) % ranges.length; var rg = ranges[cur]; var s = doc.getSelection(); s.removeAllRanges(); s.addRange(rg.cloneRange()); var p = rg.startContainer.parentElement; if (p) p.scrollIntoView({ block: 'center' }); info.textContent = (cur + 1) + ' of ' + ranges.length; paint(); }
      function replaceOne(rg, txt) { rg.deleteContents(); rg.insertNode(doc.createTextNode(txt)); }
      function repl(m) { return rx.checked ? m : rep.value; }
      f.addEventListener('input', function () { cur = 0; build(); if (ranges.length) go(0); });
      [cs, wd, rx].forEach(function (x) { x.addEventListener('change', function () { cur = 0; build(); }); });
      next.addEventListener('click', function () { if (!ranges.length) build(); go(1); }); prev.addEventListener('click', function () { if (!ranges.length) build(); go(-1); });
      f.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(e.shiftKey ? -1 : 1); } });
      r1.addEventListener('click', function () { if (!ranges.length) build(); if (cur < 0 || !ranges[cur]) return; var rg = ranges[cur], was = cur; var txt = rx.checked ? rg.toString().replace(new RegExp(f.value, cs.checked ? '' : 'i'), rep.value) : rep.value; replaceOne(rg, txt); ed.change(); cur = was; build(); go(0); });
      ra.addEventListener('click', function () { build(); var n = ranges.length; if (!n) return; var re2 = rx.checked ? new RegExp(f.value, cs.checked ? '' : 'i') : null; ranges.slice().reverse().forEach(function (rg) { replaceOne(rg, re2 ? rg.toString().replace(re2, rep.value) : rep.value); }); ed.change(); cur = 0; build(); info.textContent = 'Replaced ' + n; });
      fp.refresh = build; fp.input = f;
    }, function (p) { p.input.focus(); p.input.select(); p.refresh(); });
    ed.on('change', function () { if (fp.isOpen() && fp.refresh) fp.refresh(); });
    var oldClose = fp.close; fp.close = function () { oldClose(); if (root.CSS && CSS.highlights) { CSS.highlights.delete('vx-find'); CSS.highlights.delete('vx-find-cur'); } };
    ed.panelButton('find', svgp('M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.5-4.5'), 'Find and replace', { html: true, hint: 'Ctrl+F' });
    ed.cmd('find', function () { fp.open(); }, ['mod+f', 'mod+h'], true);
  });

  // ---- plugin: document tools (outline/TOC, footnotes, bookmarks, templates, merge fields, restricted editing,
  //      views, source, help, minimap, autosave, import/export, statistics) -----------------------------------
  function unzipDocx(buf) {
    var u8 = new Uint8Array(buf), dv = new DataView(buf), eocd = -1, i;
    for (i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('This is not a .docx file');
    var n = dv.getUint16(eocd + 10, true), p = dv.getUint32(eocd + 16, true), list = {}, total = 0;
    for (var k = 0; k < n && k < 2000; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
      list[name] = { method: dv.getUint16(p + 10, true), csize: dv.getUint32(p + 20, true), usize: dv.getUint32(p + 24, true), lho: dv.getUint32(p + 42, true) };
      total += list[name].usize; p += 46 + nl + xl + cl;
    }
    if (total > 80 * 1048576) throw new Error('The document is too large to import');
    return { has: function (nm) { return !!list[nm]; }, read: function (nm) {
      var e = list[nm]; if (!e) return Promise.reject(new Error('Missing ' + nm)); if (e.usize > 30 * 1048576) return Promise.reject(new Error('Part too large'));
      var lh = e.lho, start = lh + 30 + dv.getUint16(lh + 26, true) + dv.getUint16(lh + 28, true), data = u8.subarray(start, start + e.csize);
      if (e.method === 0) return Promise.resolve(data.slice().buffer);
      if (e.method !== 8 || typeof DecompressionStream === 'undefined') return Promise.reject(new Error('This browser cannot open compressed .docx files'));
      return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    } };
  }
  function docxToHtml(buf) {
    var z = unzipDocx(buf), td = new TextDecoder(), xml = function (t) { return new DOMParser().parseFromString(t, 'application/xml'); };
    var rels = {}, nums = {}, absFmt = {}, images = {}, styles = {};
    return z.read('word/document.xml').then(function (b) { var d = xml(td.decode(b)); return d; }).then(function (d) {
      var jobs = [];
      if (z.has('word/_rels/document.xml.rels')) jobs.push(z.read('word/_rels/document.xml.rels').then(function (b) { Array.prototype.forEach.call(xml(td.decode(b)).getElementsByTagName('Relationship'), function (r) { rels[r.getAttribute('Id')] = { t: r.getAttribute('Target'), ext: r.getAttribute('TargetMode') === 'External', ty: r.getAttribute('Type') }; }); }));
      if (z.has('word/styles.xml')) jobs.push(z.read('word/styles.xml').then(function (b) { Array.prototype.forEach.call(xml(td.decode(b)).getElementsByTagName('w:style'), function (st) { var id = st.getAttribute('w:styleId'), nm = st.getElementsByTagName('w:name')[0], np = st.getElementsByTagName('w:numPr')[0], ni = np && np.getElementsByTagName('w:numId')[0], il = np && np.getElementsByTagName('w:ilvl')[0]; styles[id] = { name: nm ? nm.getAttribute('w:val') : id, num: ni ? { id: ni.getAttribute('w:val'), lvl: il ? +il.getAttribute('w:val') : 0 } : null }; }); }));
      if (z.has('word/numbering.xml')) jobs.push(z.read('word/numbering.xml').then(function (b) {
        var nd = xml(td.decode(b)); Array.prototype.forEach.call(nd.getElementsByTagName('w:abstractNum'), function (a) { var id = a.getAttribute('w:abstractNumId'); absFmt[id] = {}; Array.prototype.forEach.call(a.getElementsByTagName('w:lvl'), function (l) { var f = l.getElementsByTagName('w:numFmt')[0]; absFmt[id][l.getAttribute('w:ilvl')] = f ? f.getAttribute('w:val') : 'bullet'; }); });
        Array.prototype.forEach.call(nd.getElementsByTagName('w:num'), function (nn) { var a = nn.getElementsByTagName('w:abstractNumId')[0]; nums[nn.getAttribute('w:numId')] = a ? a.getAttribute('w:val') : null; });
      }));
      return Promise.all(jobs).then(function () {
        var imgJobs = [], mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
        Object.keys(rels).forEach(function (id) { var r = rels[id]; if (!/image$/.test(r.ty) || r.ext) return; var path = 'word/' + r.t.replace(/^\//, '').replace(/^word\//, ''), ext = (path.split('.').pop() || '').toLowerCase(); if (!mime[ext] || !z.has(path)) return; imgJobs.push(z.read(path).then(function (b) { if (b.byteLength > 2.5 * 1048576) return; var s = '', u = new Uint8Array(b); for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); images[id] = 'data:' + mime[ext] + ';base64,' + btoa(s); }).catch(function () { })); });
        return Promise.all(imgJobs);
      }).then(function () { return d; });
    }).then(function (d) {
      function ch(n, name) { for (var c = n && n.firstChild; c; c = c.nextSibling) if (c.nodeName === name) return c; return null; }
      function on(n) { if (!n) return false; var v = n.getAttribute('w:val'); return v !== '0' && v !== 'false' && v !== 'none'; }
      function runHtml(r) {
        var rp = ch(r, 'w:rPr'), out = '';
        Array.prototype.forEach.call(r.childNodes, function (c) {
          if (c.nodeName === 'w:t') out += escHtml(c.textContent); else if (c.nodeName === 'w:tab') out += '&emsp;'; else if (c.nodeName === 'w:br') out += c.getAttribute('w:type') === 'page' ? '' : '<br>';
          else if (c.nodeName === 'w:drawing' || c.nodeName === 'w:pict') { var bl = c.getElementsByTagName('a:blip')[0]; var rid = bl && (bl.getAttribute('r:embed')); if (rid && images[rid]) out += '<img src="' + images[rid] + '" alt="">'; }
        });
        if (!out) return '';
        if (rp) {
          if (on(ch(rp, 'w:b'))) out = '<strong>' + out + '</strong>'; if (on(ch(rp, 'w:i'))) out = '<em>' + out + '</em>'; if (on(ch(rp, 'w:u'))) out = '<u>' + out + '</u>'; if (on(ch(rp, 'w:strike'))) out = '<s>' + out + '</s>';
          var va = ch(rp, 'w:vertAlign'); if (va) { var v = va.getAttribute('w:val'); if (v === 'superscript') out = '<sup>' + out + '</sup>'; else if (v === 'subscript') out = '<sub>' + out + '</sub>'; }
          var col = ch(rp, 'w:color'); if (col && /^[0-9a-f]{6}$/i.test(col.getAttribute('w:val') || '') && col.getAttribute('w:val') !== '000000') out = '<span style="color:#' + col.getAttribute('w:val') + '">' + out + '</span>';
          var hl = ch(rp, 'w:highlight'); if (hl && hl.getAttribute('w:val') !== 'none') out = '<mark>' + out + '</mark>';
        }
        return out;
      }
      function inline(n) {
        var s = '';
        Array.prototype.forEach.call(n.childNodes, function (c) {
          if (c.nodeName === 'w:r') s += runHtml(c);
          else if (c.nodeName === 'w:hyperlink') { var rid = c.getAttribute('r:id'), an = c.getAttribute('w:anchor'), href = rid && rels[rid] ? rels[rid].t : (an ? '#' + an : ''); var inner = inline(c); s += href && safeHref(href) ? '<a href="' + escHtml(href) + '">' + inner + '</a>' : inner; }
          else if (c.nodeName === 'w:ins' || c.nodeName === 'w:smartTag' || c.nodeName === 'w:sdt' || c.nodeName === 'w:sdtContent' || c.nodeName === 'w:fldSimple') s += inline(c);
        });
        return s;
      }
      var out = '', stack = [];
      function closeLists(to) { while (stack.length > to) out += '</li></' + stack.pop() + '>'; }
      function para(p) {
        var ppr = ch(p, 'w:pPr'), style = '', num = null, jc = '';
        if (ppr) { var ps = ch(ppr, 'w:pStyle'); style = ps ? ps.getAttribute('w:val') : ''; var np = ch(ppr, 'w:numPr'); if (np) { var il = ch(np, 'w:ilvl'), ni = ch(np, 'w:numId'); if (ni && ni.getAttribute('w:val') !== '0') num = { lvl: il ? +il.getAttribute('w:val') : 0, id: ni.getAttribute('w:val') }; } var j = ch(ppr, 'w:jc'); jc = j ? j.getAttribute('w:val') : ''; }
        var sd = styles[style]; if (!num && sd && sd.num && sd.num.id !== '0') num = sd.num; var sname = sd ? sd.name : style; var html = inline(p), hm = /^heading\s?([1-6])$/i.exec(sname) || /^heading\s?([1-6])$/i.exec(style), tag = hm ? 'h' + Math.min(4, +hm[1]) : /^title$/i.test(sname) ? 'h1' : /^(quote|intense quote|intensequote)$/i.test(sname) ? 'blockquote' : 'p';
        if (num && tag === 'p') {
          var fmt = (absFmt[nums[num.id]] || {})[num.lvl] || 'bullet', lt = fmt === 'bullet' ? 'ul' : 'ol';
          if (stack.length > num.lvl + 1) closeLists(num.lvl + 1);
          if (stack.length === num.lvl + 1) { if (stack[stack.length - 1] !== lt) { closeLists(num.lvl); } else out += '</li>'; }
          while (stack.length < num.lvl + 1) { out += '<' + lt + '>' + (stack.length < num.lvl ? '<li>' : ''); stack.push(lt); }
          out += '<li>' + html; return;
        }
        closeLists(0);
        if (!html.trim() && tag === 'p') return;
        out += '<' + tag + (jc && /^(center|right|both)$/.test(jc) ? ' style="text-align:' + (jc === 'both' ? 'justify' : jc) + '"' : '') + '>' + html + '</' + tag + '>';
      }
      function table(t) {
        closeLists(0); var rows = '', first = true;
        Array.prototype.forEach.call(t.childNodes, function (tr) {
          if (tr.nodeName !== 'w:tr') return; var trp = ch(tr, 'w:trPr'), hdr = first && trp && ch(trp, 'w:tblHeader'), cells = '';
          Array.prototype.forEach.call(tr.childNodes, function (tc) { if (tc.nodeName !== 'w:tc') return; var tcp = ch(tc, 'w:tcPr'), gs = tcp && ch(tcp, 'w:gridSpan'), saved = out, savedStack = stack; out = ''; stack = []; Array.prototype.forEach.call(tc.childNodes, function (x) { if (x.nodeName === 'w:p') para(x); }); closeLists(0); var inner = out; out = saved; stack = savedStack; var tg = hdr ? 'th' : 'td'; cells += '<' + tg + (gs && +gs.getAttribute('w:val') > 1 ? ' colspan="' + gs.getAttribute('w:val') + '"' : '') + '>' + (inner.replace(/^<p>([\s\S]*)<\/p>$/, '$1') || '<br>') + '</' + tg + '>'; });
          rows += '<tr>' + cells + '</tr>'; first = false;
        });
        out += '<figure class="vx-table"><table><tbody>' + rows + '</tbody></table></figure>';
      }
      function walk(n) { Array.prototype.forEach.call(n.childNodes, function (c) { if (c.nodeName === 'w:p') para(c); else if (c.nodeName === 'w:tbl') table(c); else if (c.nodeName === 'w:sdt' || c.nodeName === 'w:sdtContent') walk(c); }); }
      var bd = d.getElementsByTagName('w:body')[0]; if (!bd) throw new Error('Empty document'); walk(bd); closeLists(0);
      return sanitize(out);
    });
  }
  EDITOR_PLUGINS.push(function (ed) {
    var body = ed.body, ds = ed.el.dataset, el = ed.el;
    // ---- statistics ----
    var statEl = h('span', { class: 'vx-editor-stat' }), savedEl = h('span', { class: 'vx-editor-saved' }), goalEl = h('span', { class: 'vx-editor-goal', hidden: true });
    ed.foot.appendChild(statEl); ed.foot.appendChild(goalEl); ed.foot.appendChild(savedEl);
    ed.stats = function () {
      var nodes = textNodes(body).filter(function (t) { var p = t.parentNode; return !p.closest('.vx-ui,.vx-toc,.vx-footnotes,del.vx-sug'); }), text = nodes.map(function (t) { return t.nodeValue; }).join(' ').replace(/\s+/g, ' ').trim();
      var words = text ? text.split(' ').length : 0, rd = readability(text), mins = Math.max(1, Math.round(words / 200));
      var s = words.toLocaleString() + ' word' + (words === 1 ? '' : 's') + ' · ' + text.length.toLocaleString() + ' characters' + (words > 20 ? ' · ' + mins + ' min read' : '') + (rd.score !== null ? ' · Readability ' + rd.score + ' (' + rd.label + ')' : '');
      var r = ed.range(); if (r && !r.collapsed) { var sel = r.toString().trim(); if (sel) s += ' · ' + sel.split(/\s+/).length + ' selected'; }
      statEl.textContent = s;
      var goal = +ds.goal; if (goal) { goalEl.hidden = false; var pct = Math.min(100, Math.round(words / goal * 100)); goalEl.innerHTML = '<span class="vx-editor-goalbar"><i style="width:' + pct + '%"></i></span> ' + pct + '% of ' + goal.toLocaleString() + ' words'; }
      ed.statsData = { words: words, chars: text.length, readability: rd, minutes: mins, text: text };
    };
    ed.on('stats', function () { ed.stats(); }); ed.on('selection', function () { clearTimeout(ed.__st); ed.__st = setTimeout(ed.stats, 120); });
    if (ed.level < 2) return;

    // ---- views / source / fullscreen / help ----
    ed.sep();
    ed.button('showblocks', '¶▢', 'Show blocks', { toggle: true, state: function () { return body.classList.contains('vx-showblocks'); } }); ed.cmd('showblocks', function () { body.classList.toggle('vx-showblocks'); }, null, true);
    ed.button('fullscreen', '⛶', 'Fullscreen', { toggle: true, state: function () { return el.classList.contains('is-fullscreen'); } });
    ed.cmd('fullscreen', function () { el.classList.toggle('is-fullscreen'); doc.documentElement.classList.toggle('vx-editor-lock', el.classList.contains('is-fullscreen')); ed.fire('selection'); }, 'f11', true);
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && el.classList.contains('is-fullscreen') && !doc.querySelector('dialog[open]') && !doc.querySelector('.vx-editor-pop')) { el.classList.remove('is-fullscreen'); doc.documentElement.classList.remove('vx-editor-lock'); } });
    var srcMode = null;
    function pretty(html) { return html.replace(/(<\/(?:p|h[1-4]|li|blockquote|pre|tr|figure|figcaption|div|caption|hr)>|<hr>|<br>)/g, '$1\n').replace(/(<(?:ul|ol|table|tbody|thead|tr)[^>]*>)/g, '$1\n').replace(/\n{2,}/g, '\n').trim(); }
    function toggleSource(kind) {
      if (srcMode === kind) { var v = ed.src.value; ed.src.hidden = true; body.hidden = false; el.classList.remove('is-source'); srcMode = null; ed.setHTML(kind === 'md' ? mdToHtml(v) : v); ed.updateSource && ed.updateSource(); Array.prototype.forEach.call(ed.tb.querySelectorAll('button,select'), function (b) { b.disabled = false; }); ed.setMode(ed.mode); body.focus(); return; }
      if (srcMode) toggleSource(srcMode);
      ed.src.value = kind === 'md' ? htmlToMd(ed.html()) : pretty(ed.html()); ed.src.hidden = false; body.hidden = true; el.classList.add('is-source'); srcMode = kind;
      Array.prototype.forEach.call(ed.tb.querySelectorAll('button,select'), function (b) { var c = b.dataset.cmd; b.disabled = !(c === 'source' || c === 'sourcemd' || c === 'fullscreen' || (c && ed.cmds[c] && ed.cmds[c].always && /^panel-/.test(c) === false)); });
      ed.src.focus();
    }
    ed.src.addEventListener('input', function () { if (srcMode === 'html') ta_set(ed.src.value); });
    function ta_set(v) { ed.ta.value = sanitize(v); }
    ed.button('source', '</>', 'Source', { toggle: true, cls: 'is-wide', state: function () { return srcMode === 'html'; } }); ed.cmd('source', function () { toggleSource('html'); }, null, true);
    ed.button('sourcemd', 'MD', 'Markdown source', { toggle: true, state: function () { return srcMode === 'md'; } }); ed.cmd('sourcemd', function () { toggleSource('md'); }, null, true);
    ed.button('help', '?', 'Keyboard shortcuts', { hint: 'Alt+0' });
    ed.cmd('help', function () {
      var rows = [['Bold / Italic / Underline', 'Ctrl+B / I / U'], ['Strikethrough', 'Ctrl+Shift+X'], ['Link', 'Ctrl+K'], ['Inline code', 'Ctrl+E'], ['Undo / Redo', 'Ctrl+Z / Ctrl+Y'], ['Headings 1–4 / paragraph', 'Ctrl+Alt+1…4 / 0'], ['Bulleted / numbered / to-do list', 'Ctrl+Shift+8 / 7 / 9'], ['Indent / outdent list item', 'Tab / Shift+Tab'], ['Find and replace', 'Ctrl+F'], ['Remove formatting', 'Ctrl+\\'], ['Slash commands', '/ at the start of a line'], ['Mentions / emoji', '@name / :smile'], ['Markdown as you type', '# , - , 1. , > , **bold** , `code`'], ['Focus the toolbar', 'Alt+F10'], ['Leave the toolbar', 'Esc'], ['Move between table cells', 'Tab / Shift+Tab'], ['Exit a code block', 'Enter twice or Ctrl+Enter'], ['Fullscreen', 'F11 (Esc to leave)']];
      var tbl = h('table', { class: 'vx-editor-keys' }, rows.map(function (r) { return h('tr', null, [h('td', { text: r[0] }), h('td', null, [h('kbd', { text: r[1] })])]); }));
      var d = ed.dialog('Keyboard shortcuts', [], function () { }, { okText: 'Close' }); d.querySelector('form').insertBefore(tbl, d.querySelector('.vx-editor-actions'));
    }, 'alt+0', true);

    if (ed.level < 3) return;
    ed.sep();
    // ---- outline / TOC ----
    function headings() { return $$('h1,h2,h3,h4', body).filter(function (x) { return !x.closest('.vx-ui,.vx-toc'); }); }
    function ensureIds() { var used = {}; $$('[id]', body).forEach(function (n) { used[n.id] = 1; }); var ch = false; headings().forEach(function (hd) { if (!hd.id) { var b = slug(hd.textContent), i = b, k = 2; while (used[i]) i = b + '-' + (k++); hd.id = i; used[i] = 1; ch = true; } }); return ch; }
    function refreshToc() {
      var tocs = $$('.vx-toc', body); if (!tocs.length) return false; var ch = ensureIds(), hs = headings();
      var html = '<p class="vx-toc-title">Contents</p><ul>' + hs.map(function (x) { return '<li class="vx-toc-l' + x.tagName[1] + '"><a href="#' + x.id + '">' + escHtml(x.textContent.trim() || '(untitled)') + '</a></li>'; }).join('') + '</ul>';
      tocs.forEach(function (t) { if (t.innerHTML !== html) { t.innerHTML = html; ch = true; } });
      return ch;
    }
    ed.button('toc', '☰', 'Table of contents'); ed.cmd('toc', function () { if ($('.vx-toc', body)) { ed.toast('This document already has a table of contents.'); return; } ed.insertBlock('<div class="vx-toc"></div>'); refreshToc(); ed.decorate(); ed.change(); });
    ed.slash('Table of contents', 'Auto-updating', 'toc contents', function () { ed.run('toc'); });
    var op = ed.panel('outline', 'Outline', function (c) { op.list = h('div', { class: 'vx-editor-outline', role: 'list' }); c.appendChild(op.list); c.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (!b) return; var t = headings()[+b.dataset.i]; if (t) { t.scrollIntoView({ block: 'start', behavior: 'smooth' }); ed.selectNode(t); body.focus({ preventScroll: true }); } }); }, function () { drawOutline(); });
    function drawOutline() { if (!op.isOpen()) return; var hs = headings(); op.list.innerHTML = ''; if (!hs.length) { op.list.appendChild(h('p', { class: 'vx-editor-empty', text: 'Add headings and they appear here.' })); return; } hs.forEach(function (x, i) { op.list.appendChild(h('button', { type: 'button', class: 'vx-editor-ol l' + x.tagName[1], 'data-i': i, text: x.textContent.trim() || '(untitled)' })); }); }
    ed.panelButton('outline', '☷', 'Outline');
    ed.on('stats', function () { if (refreshToc()) ed.sync(false); drawOutline(); renumberNotes(); });

    // ---- footnotes ----
    function renumberNotes() {
      var refs = $$('sup.vx-fnref', body), box = $('.vx-footnotes', body); if (!refs.length && !box) return;
      var items = refs.map(function (s) { var a = $('a', s), id = a && (a.getAttribute('href') || '').slice(1), li = id && box ? $('#' + CSS.escape(id), box) : null; return { s: s, a: a, li: li }; });
      var sig = items.map(function (x) { return (x.li ? x.li.id : '-') ; }).join(); var want = items.map(function (x, i) { return 'fn-' + (i + 1); }).join();
      if (sig === want && (!box || $$('li', box).length === items.length)) return;
      if (!items.length) { if (box) { box.remove(); ed.sync(false); } return; }
      var ol = $('ol', box) || (box.appendChild(doc.createElement('ol'))); var keep = [];
      items.forEach(function (x, i) { var n = i + 1; if (x.a) { x.a.id = 'fnref-' + n; x.a.setAttribute('href', '#fn-' + n); x.a.textContent = '[' + n + ']'; } if (x.li) { x.li.removeAttribute('id'); keep.push({ li: x.li, n: n }); } });
      $$('li', box).forEach(function (li) { if (!keep.some(function (k) { return k.li === li; })) li.remove(); });
      keep.forEach(function (k) { k.li.id = 'fn-' + k.n; var back = $('a[href^="#fnref-"]', k.li); if (back) back.setAttribute('href', '#fnref-' + k.n); ol.appendChild(k.li); });
      ed.sync(false);
    }
    ed.button('footnote', 'ⁿ', 'Footnote'); ed.cmd('footnote', function () {
      ed.dialog('Footnote', [{ name: 'note', label: 'Footnote text', type: 'textarea', rows: 3, required: true }], function (v) {
        var box = $('.vx-footnotes', body); if (!box) { box = doc.createElement('div'); box.className = 'vx-footnotes'; box.appendChild(doc.createElement('ol')); body.appendChild(box); }
        var n = $$('sup.vx-fnref', body).length + 1; box.querySelector('ol').insertAdjacentHTML('beforeend', '<li id="fn-' + n + '">' + escHtml(v.note) + ' <a href="#fnref-' + n + '">↩</a></li>');
        ed.insertHTML('<sup class="vx-fnref"><a href="#fn-' + n + '" id="fnref-' + n + '">[' + n + ']</a></sup>'); ed.decorate(); renumberNotes(); ed.change();
      });
    });
    // ---- bookmarks ----
    ed.button('bookmark', '🔖', 'Bookmark'); ed.cmd('bookmark', function () {
      var b = ed.blocks()[0]; if (!b) return;
      ed.dialog('Bookmark', [{ name: 'id', label: 'Bookmark name (link target)', value: b.id || '', hint: 'Letters, numbers, - and _ . Leave empty to remove. Link with #name.' }], function (v) { var id = v.id.trim().replace(/[^\w-]+/g, '-'); if (!id) b.removeAttribute('id'); else if (/^[A-Za-z]/.test(id)) b.id = id; else ed.toast('Start the name with a letter.'); ed.change(); });
    });

    // ---- templates ----
    var BUILTIN = [
      { name: 'Meeting notes', html: '<h2>Meeting notes</h2><p><strong>Date:</strong> </p><p><strong>Attendees:</strong> </p><h3>Agenda</h3><ul><li><br></li></ul><h3>Decisions</h3><ul><li><br></li></ul><h3>Action items</h3><ul class="todo"><li data-checked="false"><br></li></ul>' },
      { name: 'Blog post', html: '<h1>Post title</h1><p class="vx-lead">A one-sentence summary that makes people want to read on.</p><h2>Introduction</h2><p><br></p><h2>Main points</h2><p><br></p><h2>Conclusion</h2><p><br></p>' },
      { name: 'Project brief', html: '<h2>Project brief</h2><h3>Goal</h3><p><br></p><h3>Scope</h3><ul><li><br></li></ul><h3>Timeline</h3><figure class="vx-table"><table><tbody><tr><th>Milestone</th><th>Owner</th><th>Due</th></tr><tr><td><br></td><td><br></td><td><br></td></tr></tbody></table></figure><h3>Risks</h3><p><br></p>' },
      { name: 'Email', html: '<p>Hi {{first_name}},</p><p><br></p><p>Kind regards,</p><p><br></p>' }
    ];
    function userTpl() { try { return JSON.parse(localStorage.getItem('vx-editor-templates') || '[]'); } catch (e) { return []; } }
    function allTpl() { var x = []; try { x = JSON.parse(ds.templates || '[]'); } catch (e) { /* ignore */ } return BUILTIN.concat(x, userTpl()); }
    ed.button('template', '▤', 'Templates', { popup: true });
    ed.cmd('template', function () {
      var list = allTpl(), pop = h('div', { class: 'vx-editor-pop vx-editor-menu' }, list.map(function (t, i) { return h('button', { type: 'button', class: 'vx-editor-menu-item', 'data-i': i, text: t.name }); }).concat([h('hr'), h('button', { type: 'button', class: 'vx-editor-menu-item', 'data-save': '1', text: 'Save this document as a template…' })]));
      pop.addEventListener('pointerdown', function (e) { e.preventDefault(); });
      pop.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return; closePop();
        if (b.dataset.save) { ed.dialog('Save as template', [{ name: 'name', label: 'Template name', required: true }], function (v) { var u = userTpl(); u.push({ name: v.name.slice(0, 60), html: ed.html() }); try { localStorage.setItem('vx-editor-templates', JSON.stringify(u)); ed.toast('Template saved in this browser.'); } catch (er) { ed.toast('Could not save template.'); } }); return; }
        var t = list[+b.dataset.i], empty = ed.isEmpty();
        ed.focus(); if (empty) ed.setHTML(t.html); else ed.insertBlock(t.html); ed.decorate(); ed.change();
      });
      ed.pop(ed.btns.template, pop);
    });
    // ---- merge fields ----
    var fields = null; try { fields = JSON.parse(ds.fields || 'null'); } catch (e) { fields = null; }
    if (fields) {
      var flist = Array.isArray(fields) ? fields.map(function (f) { return [f, f]; }) : Object.keys(fields).map(function (k) { return [k, fields[k]]; });
      var samples = {}; try { samples = JSON.parse(ds.fieldSamples || '{}'); } catch (e) { /* ignore */ }
      ed.button('merge', '{{ }}', 'Merge field', { popup: true });
      ed.cmd('merge', function () {
        var pop = h('div', { class: 'vx-editor-pop vx-editor-menu' }, flist.map(function (f) { return h('button', { type: 'button', class: 'vx-editor-menu-item', 'data-k': f[0], text: f[1] }); }));
        pop.addEventListener('pointerdown', function (e) { e.preventDefault(); });
        pop.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; closePop(); ed.focus(); ed.insertHTML('<span class="vx-merge" data-merge="' + escHtml(b.dataset.k) + '">{{' + escHtml(b.dataset.k) + '}}</span>&nbsp;'); });
        ed.pop(ed.btns.merge, pop);
      });
      ed.button('mergeprev', '👁', 'Preview merge fields', { toggle: true, state: function () { return body.classList.contains('is-preview'); } });
      ed.cmd('mergeprev', function () { body.classList.toggle('is-preview'); $$('.vx-merge', body).forEach(function (m) { m.setAttribute('data-sample', samples[m.getAttribute('data-merge')] || ('[' + m.getAttribute('data-merge') + ']')); }); }, null, true);
      ed.slash('Merge field…', '', 'variable placeholder', function () { ed.run('merge'); });
    }
    // ---- restricted editing ----
    function applyRestrict() { var on = el.classList.contains('is-restricted'); Array.prototype.forEach.call(body.children, function (b) { if (on && !b.classList.contains('vx-open')) b.contentEditable = 'false'; else if (b.contentEditable === 'false' && !/vx-(pagebreak|toc|footnotes|media|diagram)/.test(b.className)) b.removeAttribute('contenteditable'); }); }
    ed.decorators.push(applyRestrict);
    ed.button('region', '✎▢', 'Mark region as editable (for restricted editing)', { toggle: true, state: function () { var b = ed.inside('.vx-open'); return !!b; } });
    ed.cmd('region', function () { var r = ed.range(), n = r && r.startContainer; while (n && n.parentNode !== body) n = n.parentNode; if (n && n.nodeType === 1) { n.classList.toggle('vx-open'); if (!n.className) n.removeAttribute('class'); applyRestrict(); ed.change(); } });
    ed.button('restrict', '🔒', 'Restricted editing mode', { toggle: true, state: function () { return el.classList.contains('is-restricted'); } });
    ed.cmd('restrict', function () { el.classList.toggle('is-restricted'); applyRestrict(); ed.announce(el.classList.contains('is-restricted') ? 'Restricted editing on. Only marked regions can be edited.' : 'Restricted editing off'); }, null, true);
    ed.on('beforeinput', function (e) { if (!el.classList.contains('is-restricted')) return false; var r = ed.range(); if (!r) return false; return $$('[contenteditable=false]', body).some(function (n) { return !n.classList.contains('vx-footnotes') && r.intersectsNode(n) && !r.collapsed; }); });
    if (el.hasAttribute('data-restricted')) { el.classList.add('is-restricted'); }
    // ---- minimap ----
    if (ds.minimap !== undefined) {
      var mm = h('div', { class: 'vx-ui vx-editor-minimap', 'aria-hidden': 'true' }), vp = h('div', { class: 'vx-editor-minimap-vp' }); ed.wrap.appendChild(mm); el.classList.add('has-minimap');
      var drawMini = function () { var H = mm.clientHeight || 200, tot = body.scrollHeight || 1, k = H / tot; mm.innerHTML = ''; Array.prototype.forEach.call(body.children, function (b) { var d = h('i', { class: /^H[1-4]$/.test(b.tagName) ? 'hd' : (/TABLE|FIGURE/.test(b.tagName) ? 'bx' : '') }); d.style.top = (b.offsetTop * k) + 'px'; d.style.height = Math.max(2, b.offsetHeight * k - 2) + 'px'; mm.appendChild(d); }); mm.appendChild(vp); posVp(); };
      var posVp = function () { var H = mm.clientHeight || 200, tot = body.scrollHeight || 1; vp.style.top = (body.scrollTop / tot * H) + 'px'; vp.style.height = (body.clientHeight / tot * H) + 'px'; };
      body.addEventListener('scroll', posVp); ed.on('stats', drawMini);
      mm.addEventListener('click', function (e) { var r = mm.getBoundingClientRect(); body.scrollTop = (e.clientY - r.top) / r.height * body.scrollHeight - body.clientHeight / 2; });
    }
    // ---- autosave + recovery ----
    if (ds.autosave || ds.autosaveUrl) {
      var key = 'vx-editor:' + (ds.autosave || el.id || ed.ta.name || 'doc'), timer = 0, saved = ed.html();
      try { var st = JSON.parse(localStorage.getItem(key) || 'null'); if (st && st.html && sanitize(st.html) !== saved) { var bar = h('div', { class: 'vx-editor-bar', role: 'status' }, [h('span', { text: 'Unsaved draft from ' + new Date(st.t).toLocaleString() + ' found. ' }), h('button', { type: 'button', class: 'vx-btn vx-btn-sm', text: 'Restore' }), h('button', { type: 'button', class: 'vx-btn vx-btn-ghost vx-btn-sm', text: 'Discard' })]); ed.bars.appendChild(bar); bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.textContent === 'Restore') ed.setHTML(st.html); else try { localStorage.removeItem(key); } catch (er) { /* ignore */ } bar.remove(); }); } } catch (e) { /* ignore */ }
      ed.on('change', function (html) {
        clearTimeout(timer); savedEl.textContent = 'Unsaved changes…';
        timer = setTimeout(function () {
          try { localStorage.setItem(key, JSON.stringify({ html: html, t: Date.now() })); } catch (e) { /* storage full */ }
          emit(el, 'vx:autosave', { status: 'local', html: html });
          if (ds.autosaveUrl) {
            savedEl.textContent = 'Saving…'; var hd = { 'Content-Type': 'application/json' }; try { Object.assign(hd, JSON.parse(ds.autosaveHeaders || '{}')); } catch (e) { /* ignore */ }
            fetch(ds.autosaveUrl, { method: 'POST', headers: hd, body: JSON.stringify({ html: html, markdown: htmlToMd(html) }), credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(r.status); savedEl.textContent = 'Saved ' + new Date().toLocaleTimeString(); emit(el, 'vx:autosave', { status: 'saved', html: html }); }).catch(function (er) { savedEl.textContent = 'Saved on this device only'; emit(el, 'vx:autosave', { status: 'error', error: String(er) }); });
          } else savedEl.textContent = 'Draft saved ' + new Date().toLocaleTimeString();
        }, 900);
      });
      ed.on('submit', function () { try { localStorage.removeItem(key); } catch (e) { /* ignore */ } });
    }
    // ---- import / export ----
    function fname() { return ((ed.title && ed.title.value) || ds.filename || 'document').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'document'; }
    function fullHtml(css) { return '<!doctype html><html><head><meta charset="utf-8"><title>' + escHtml(fname()) + '</title><style>' + (css || 'body{font:16px/1.6 system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:.4rem .6rem}img{max-width:100%;height:auto}pre{background:#f4f4f5;padding:.75rem;overflow:auto}blockquote{border-left:4px solid #ccc;margin-left:0;padding-left:1rem;color:#555}.vx-pagebreak{page-break-after:always}ul.todo{list-style:none;padding-left:0}ul.todo li[data-checked=true]::before{content:"☑ "}ul.todo li[data-checked=false]::before{content:"☐ "}') + '</style></head><body>' + cleanHTML() + '</body></html>'; }
    function cleanHTML() { var d = new DOMParser().parseFromString('<body>' + ed.html() + '</body>', 'text/html').body; $$('span[data-comment]', d).forEach(function (s) { unwrap(s); }); $$('ins.vx-sug', d).forEach(function (s) { unwrap(s); }); $$('del.vx-sug', d).forEach(function (s) { s.remove(); }); return d.innerHTML; }
    ed.cleanHTML = cleanHTML;
    function printDoc() {
      var f = h('iframe', { style: 'position:fixed;right:0;bottom:0;width:0;height:0;border:0', 'aria-hidden': 'true' }); doc.body.appendChild(f);
      f.srcdoc = fullHtml(); f.onload = function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* blocked */ } setTimeout(function () { f.remove(); }, 2000); };
    }
    ed.button('export', '⤓', 'Export', { popup: true });
    ed.cmd('export', function () {
      var acts = [['html', 'Download HTML'], ['md', 'Download Markdown'], ['txt', 'Download plain text'], ['doc', 'Download Word (.doc)'], ['print', 'Print / Save as PDF'], ['chtml', 'Copy HTML'], ['cmd', 'Copy Markdown']];
      var pop = h('div', { class: 'vx-editor-pop vx-editor-menu' }, acts.map(function (a) { return h('button', { type: 'button', class: 'vx-editor-menu-item', 'data-a': a[0], text: a[1] }); }));
      pop.addEventListener('pointerdown', function (e) { e.preventDefault(); });
      pop.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return; closePop(); var a = b.dataset.a, n = fname();
        if (a === 'html') download(n + '.html', 'text/html', fullHtml()); else if (a === 'md') download(n + '.md', 'text/markdown', htmlToMd(cleanHTML())); else if (a === 'txt') download(n + '.txt', 'text/plain', ed.text());
        else if (a === 'doc') download(n + '.doc', 'application/msword', '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>' + escHtml(n) + '</title><style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt}table{border-collapse:collapse}td,th{border:1px solid #888;padding:4pt}</style></head><body>' + cleanHTML() + '</body></html>');
        else if (a === 'print') printDoc();
        else { var txt = a === 'chtml' ? cleanHTML() : htmlToMd(cleanHTML()); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { ed.toast('Copied'); }, function () { ed.toast('Copy is blocked by the browser.'); }); }
        emit(el, 'vx:export', { type: a });
      });
      ed.pop(ed.btns['export'], pop, { align: 'end' });
    }, null, true);
    var fileIn = h('input', { type: 'file', accept: '.md,.markdown,.txt,.html,.htm,.docx', hidden: true, 'aria-hidden': 'true', tabindex: '-1' }); el.appendChild(fileIn);
    ed.button('import', '⤒', 'Import (.docx, .md, .html, .txt)'); ed.cmd('import', function () { ed.save(); fileIn.value = ''; fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files[0]; if (!f) return; if (f.size > 25 * 1048576) { ed.toast('That file is too large.'); return; }
      var ext = (f.name.split('.').pop() || '').toLowerCase(), done = function (html) { var empty = ed.isEmpty(); ed.focus(); if (empty) ed.setHTML(html); else ed.insertBlock(html); ed.decorate(); ed.change(); ed.toast('Imported ' + f.name); emit(el, 'vx:import', { name: f.name, type: ext }); };
      if (ext === 'docx') { f.arrayBuffer().then(docxToHtml).then(done).catch(function (er) { ed.toast('Import failed: ' + er.message); }); }
      else { var fr = new FileReader(); fr.onload = function () { var t = String(fr.result); done(/^(html?)$/.test(ext) ? sanitize(t) : /^(md|markdown)$/.test(ext) ? sanitize(mdToHtml(t)) : sanitize(t.split(/\n{2,}/).map(function (p) { return '<p>' + escHtml(p).replace(/\n/g, '<br>') + '</p>'; }).join(''))); }; fr.readAsText(f); }
    });
    ed.api.exportMarkdown = function () { return htmlToMd(cleanHTML()); }; ed.api.exportHTML = cleanHTML; ed.api.importDocx = function (buf) { return docxToHtml(buf).then(function (h2) { ed.setHTML(h2); }); };
  });

  // ---- plugin: collaboration-style extras that need no server (comments, versions, suggestions),
  //      accessibility checker, focus mode, AI hook, editing modes ----------------------------------------
  function plainText(html) { return new DOMParser().parseFromString('<body>' + String(html).replace(/<\/(p|h[1-4]|li|tr|div|blockquote|pre|figcaption)>|<br>/g, '\n') + '</body>', 'text/html').body.textContent.replace(/\n{3,}/g, '\n\n').trim(); }
  function lum(rgb) { var c = rgb.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function parseRgb(s) { var m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/.exec(s || ''); return m ? { c: [+m[1], +m[2], +m[3]], a: m[4] === undefined ? 1 : +m[4] } : null; }
  EDITOR_PLUGINS.push(function (ed) {
    if (ed.level < 3) return;
    var body = ed.body, ds = ed.el.dataset, el = ed.el, user = ds.user || 'You';
    function ago(t) { var s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : new Date(t).toLocaleDateString(); }
    function flash(n) { if (!n) return; n.classList.add('vx-flash'); setTimeout(function () { n.classList.remove('vx-flash'); }, 1200); }
    ed.sep();

    // ================= comments =================
    var comments = [], cInput = null, filter = 'open', listEl, composer, hidden;
    try { comments = JSON.parse(ds.comments || '[]'); } catch (e) { comments = []; }
    var cname = ds.commentsInput ? doc.querySelector(ds.commentsInput) : null; hidden = cname || h('input', { type: 'hidden', name: (ed.ta.name || 'body') + '_comments' }); if (!cname) el.appendChild(hidden);
    if (!comments.length && hidden.value) { try { comments = JSON.parse(hidden.value); } catch (e) { comments = []; } }
    function saveComments(action, c) { hidden.value = JSON.stringify(comments); emit(el, 'vx:comment', { action: action, comment: c || null, comments: comments }); drawComments(); }
    function spans(id) { return $$('span.vx-comment[data-comment="' + id + '"]', body); }
    var cp = ed.panel('comments', 'Comments', function (c) {
      composer = h('div', { class: 'vx-editor-composer' }, [h('textarea', { class: 'vx-input', rows: 3, placeholder: 'Select text, then write a comment…', 'aria-label': 'New comment' }), h('button', { type: 'button', class: 'vx-btn vx-btn-primary vx-btn-sm', text: 'Comment' })]);
      var tabs = h('div', { class: 'vx-editor-tabs', role: 'tablist' }, [h('button', { type: 'button', 'data-f': 'open', class: 'on', text: 'Open' }), h('button', { type: 'button', 'data-f': 'resolved', text: 'Resolved' })]);
      listEl = h('div', { class: 'vx-editor-threads' }); c.appendChild(composer); c.appendChild(tabs); c.appendChild(listEl);
      tabs.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; filter = b.dataset.f; $$('button', tabs).forEach(function (x) { x.classList.toggle('on', x === b); }); drawComments(); });
      $('button', composer).addEventListener('click', function () { var ta = $('textarea', composer), txt = ta.value.trim(); if (!txt) return; addComment(txt) && (ta.value = ''); });
      listEl.addEventListener('click', function (e) {
        var card = e.target.closest('[data-id]'); if (!card) return; var id = card.dataset.id, c2 = comments.filter(function (x) { return x.id === id; })[0]; if (!c2) return;
        var b = e.target.closest('button[data-do]');
        if (b) {
          var d = b.dataset.do;
          if (d === 'resolve') { c2.resolved = !c2.resolved; spans(id).forEach(function (s) { s.classList.toggle('vx-resolved', c2.resolved); }); ed.change(); saveComments(c2.resolved ? 'resolve' : 'reopen', c2); }
          else if (d === 'delete') { comments = comments.filter(function (x) { return x.id !== id; }); spans(id).forEach(function (s) { unwrap(s); }); ed.change(); saveComments('delete', c2); }
          else if (d === 'reply') { var inp = $('textarea', card), t = inp.value.trim(); if (t) { c2.replies.push({ author: user, text: t, time: Date.now() }); saveComments('reply', c2); } }
          return;
        }
        var sp = spans(id)[0]; if (sp) { sp.scrollIntoView({ block: 'center' }); flash(sp); spans(id).forEach(function (s) { s.classList.add('is-active'); setTimeout(function () { s.classList.remove('is-active'); }, 1600); }); }
      });
    }, function () { drawComments(); });
    function addComment(text) {
      var r = ed.range(); if (!r || r.collapsed) { ed.toast('Select the text you want to comment on first.'); return false; }
      var id = 'c' + Date.now().toString(36) + Math.floor(Math.random() * 99), quote = r.toString().replace(/\s+/g, ' ').trim().slice(0, 120);
      var made = wrapRange(r, function () { var s = doc.createElement('span'); s.className = 'vx-comment'; s.setAttribute('data-comment', id); return s; });
      if (!made.length) return false;
      var c = { id: id, author: user, text: text, time: Date.now(), quote: quote, resolved: false, replies: [] }; comments.push(c); ed.change(); saveComments('add', c); return true;
    }
    function drawComments() {
      if (!listEl) return; listEl.innerHTML = '';
      var shown = comments.filter(function (c) { return !!c.resolved === (filter === 'resolved'); });
      if (!shown.length) listEl.appendChild(h('p', { class: 'vx-editor-empty', text: filter === 'open' ? 'No open comments.' : 'No resolved comments.' }));
      shown.forEach(function (c) {
        var orphan = !spans(c.id).length;
        listEl.appendChild(h('article', { class: 'vx-editor-thread' + (orphan ? ' is-orphan' : ''), 'data-id': c.id }, [
          h('blockquote', { text: c.quote || '(text)' + (orphan ? ' — text deleted' : '') }),
          h('div', { class: 'vx-editor-cmt' }, [h('strong', { text: c.author }), h('small', { text: ' ' + ago(c.time) }), h('p', { text: c.text })]),
        ].concat(c.replies.map(function (r) { return h('div', { class: 'vx-editor-cmt reply' }, [h('strong', { text: r.author }), h('small', { text: ' ' + ago(r.time) }), h('p', { text: r.text })]); }), [
          c.resolved ? null : h('textarea', { class: 'vx-input', rows: 1, placeholder: 'Reply…', 'aria-label': 'Reply' }),
          h('div', { class: 'vx-editor-row' }, [c.resolved ? null : h('button', { type: 'button', class: 'vx-btn vx-btn-sm', 'data-do': 'reply', text: 'Reply' }), h('button', { type: 'button', class: 'vx-btn vx-btn-sm', 'data-do': 'resolve', text: c.resolved ? 'Reopen' : 'Resolve' }), h('button', { type: 'button', class: 'vx-btn vx-btn-ghost vx-btn-sm', 'data-do': 'delete', text: 'Delete' })])
        ])));
      });
      if (ed.btns['panel-comments']) ed.btns['panel-comments'].dataset.badge = comments.filter(function (c) { return !c.resolved; }).length || '';
    }
    ed.panelButton('comments', '💬', 'Comments'); 
    ed.cmd('comment', function () { cp.open(); $('textarea', composer).focus(); }, 'mod+alt+m', false, true);
    ed.button('comment', '＋💬', 'Add comment', { hint: 'Ctrl+Alt+M' });
    ed.on('click', function (e) { var s = e.target.closest && e.target.closest('span.vx-comment'); if (s) { cp.open(); var id = s.getAttribute('data-comment'); var card = $('[data-id="' + id + '"]', listEl); if (card) { card.scrollIntoView({ block: 'nearest' }); flash(card); } } });
    ed.api.comments = function () { return comments; }; ed.api.setComments = function (c) { comments = c || []; saveComments('set'); };
    drawComments();

    // ================= version history =================
    var versions = [], vlist, vprev, vkey = ds.autosave ? 'vx-editor-ver:' + ds.autosave : null;
    try { versions = JSON.parse(ds.versions || '[]'); } catch (e) { versions = []; }
    if (vkey) { try { var sv = JSON.parse(localStorage.getItem(vkey) || '[]'); if (sv.length) versions = sv; } catch (e) { /* ignore */ } }
    function persistVersions() { if (vkey) { try { localStorage.setItem(vkey, JSON.stringify(versions.slice(-40))); } catch (e) { /* full */ } } }
    function saveVersion(name, auto) { var html = ed.html(); if (versions.length && versions[versions.length - 1].html === html) return null; var v = { id: 'v' + Date.now().toString(36), name: name || '', time: Date.now(), author: user, html: html, auto: !!auto }; versions.push(v); var autos = versions.filter(function (x) { return x.auto; }); if (autos.length > 25) versions.splice(versions.indexOf(autos[0]), 1); persistVersions(); emit(el, 'vx:version', { action: 'save', version: { id: v.id, name: v.name, time: v.time, auto: v.auto } }); drawVersions(); return v; }
    var vp = ed.panel('versions', 'Version history', function (c) {
      var nm = h('input', { class: 'vx-input', placeholder: 'Name this version (optional)', 'aria-label': 'Version name' }), sv2 = h('button', { type: 'button', class: 'vx-btn vx-btn-primary vx-btn-sm', text: 'Save version' });
      vlist = h('div', { class: 'vx-editor-versions' }); vprev = h('div', { class: 'vx-editor-diff', hidden: true });
      c.appendChild(h('div', { class: 'vx-editor-row' }, [nm, sv2])); c.appendChild(vprev); c.appendChild(vlist);
      sv2.addEventListener('click', function () { var v = saveVersion(nm.value.trim(), false); if (!v) ed.toast('Nothing has changed since the last version.'); nm.value = ''; });
      vlist.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-do]'); if (!b) return; var v = versions.filter(function (x) { return x.id === b.dataset.id; })[0]; if (!v) return;
        if (b.dataset.do === 'compare') {
          var d = diffText(plainText(v.html), plainText(ed.html()));
          vprev.hidden = false; vprev.innerHTML = '<div class="vx-editor-diff-head"><strong>' + escHtml(v.name || new Date(v.time).toLocaleString()) + ' → now</strong> <span class="vx-diff-ins">+' + d.added + '</span> <span class="vx-diff-del">−' + d.removed + '</span> <button type="button" class="vx-btn vx-btn-ghost vx-btn-sm" data-close="1">Close</button></div><div class="vx-editor-diff-body">' + d.html.replace(/\n/g, '<br>') + '</div>';
        } else if (b.dataset.do === 'restore') { saveVersion('Before restoring', true); ed.setHTML(v.html); emit(el, 'vx:version', { action: 'restore', version: { id: v.id, name: v.name } }); ed.toast('Version restored'); }
        else if (b.dataset.do === 'rename') { ed.dialog('Rename version', [{ name: 'n', label: 'Name', value: v.name }], function (r) { v.name = r.n.slice(0, 80); v.auto = false; persistVersions(); drawVersions(); }); }
        else if (b.dataset.do === 'delete') { versions = versions.filter(function (x) { return x !== v; }); persistVersions(); drawVersions(); }
      });
      vprev.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) vprev.hidden = true; });
    }, function () { drawVersions(); });
    function drawVersions() {
      if (!vlist) return; vlist.innerHTML = ''; if (!versions.length) vlist.appendChild(h('p', { class: 'vx-editor-empty', text: 'No versions yet. Save one to compare or restore later.' }));
      versions.slice().reverse().forEach(function (v) { vlist.appendChild(h('div', { class: 'vx-editor-ver' + (v.auto ? ' auto' : '') }, [h('div', null, [h('strong', { text: v.name || (v.auto ? 'Auto-saved' : 'Version') }), h('small', { text: ' ' + ago(v.time) + ' · ' + v.author })]), h('div', { class: 'vx-editor-row' }, ['compare', 'restore', 'rename', 'delete'].map(function (d) { return h('button', { type: 'button', class: 'vx-btn vx-btn-ghost vx-btn-sm', 'data-do': d, 'data-id': v.id, text: d[0].toUpperCase() + d.slice(1) }); }))])); });
    }
    ed.panelButton('versions', '🕘', 'Versions');
    var vint = +(ds.versionInterval || 300); if (vint > 0) setInterval(function () { if (ed.statsData && ed.statsData.words > 0 && body.isConnected) saveVersion('', true); }, vint * 1000);
    if (!versions.length) setTimeout(function () { if (ed.statsData && ed.statsData.words > 0) saveVersion('Initial', true); }, 500);
    ed.api.versions = function () { return versions; }; ed.api.saveVersion = function (n) { return saveVersion(n, false); };

    // ================= suggestion mode (track changes, text edits) =================
    function mkSug(tag) { var e = doc.createElement(tag); e.className = 'vx-sug'; e.setAttribute('data-author', user.replace(/[^\w .@-]/g, '')); e.setAttribute('data-time', String(Date.now())); return e; }
    function markDelete(r) {
      var rt = r.commonAncestorContainer, nodes = [], made = [];
      if (rt.nodeType === 3) nodes = [rt]; else { var w = doc.createTreeWalker(rt, NodeFilter.SHOW_TEXT, null), n; while ((n = w.nextNode())) if (r.intersectsNode(n)) nodes.push(n); }
      var segs = nodes.map(function (t) { return { t: t, s: t === r.startContainer ? r.startOffset : 0, e: t === r.endContainer ? r.endOffset : t.nodeValue.length }; }).filter(function (x) { return x.e > x.s && !x.t.parentNode.closest('del.vx-sug,.vx-ui') && !(!/\S/.test(x.t.nodeValue.slice(x.s, x.e)) && /^(UL|OL|TABLE|TBODY|TR|FIGURE|DIV)$/.test(x.t.parentNode.tagName)); });
      segs.reverse().forEach(function (g) {
        var t = g.t, ins = t.parentNode.closest('ins.vx-sug');
        if (ins) { t.nodeValue = t.nodeValue.slice(0, g.s) + t.nodeValue.slice(g.e); if (!ins.textContent) ins.remove(); return; }
        if (g.e < t.nodeValue.length) t.splitText(g.e); var mid = g.s > 0 ? t.splitText(g.s) : t, d = mkSug('del'); mid.parentNode.insertBefore(d, mid); d.appendChild(mid); made.unshift(d);
      });
      return made;
    }
    ed.on('beforeinput', function (e) {
      if (ed.mode !== 'suggest') return false;
      var t = e.inputType, s = doc.getSelection(); if (!s.rangeCount) return false; var r = s.getRangeAt(0);
      if (t === 'insertText' && e.data) {
        if (!r.collapsed) { var m = markDelete(r); var cr = doc.createRange(); if (m.length) { cr.setStartAfter(m[m.length - 1]); cr.collapse(true); s.removeAllRanges(); s.addRange(cr); r = cr; } }
        var n = r.startContainer, par = n.nodeType === 3 ? n.parentNode : n;
        if (par.closest && par.closest('ins.vx-sug')) return false;
        var ins = mkSug('ins'), tn = doc.createTextNode(e.data); ins.appendChild(tn); r.insertNode(ins); var c2 = doc.createRange(); c2.setStart(tn, tn.nodeValue.length); c2.collapse(true); s.removeAllRanges(); s.addRange(c2); ed.change(); return true;
      }
      if (/^delete/.test(t)) {
        var dir = /Backward/.test(t) ? 'backward' : 'forward';
        if (r.collapsed) { s.modify('extend', dir, /Word/.test(t) ? 'word' : 'character'); r = s.getRangeAt(0); if (r.collapsed) return false; }
        var made = markDelete(r), c3 = doc.createRange();
        if (!made.length) { s.collapse(dir === 'backward' ? s.anchorNode : s.focusNode, dir === 'backward' ? s.anchorOffset : s.focusOffset); return true; }
        if (dir === 'backward') c3.setStartBefore(made[0]); else c3.setStartAfter(made[made.length - 1]); c3.collapse(true); s.removeAllRanges(); s.addRange(c3); ed.change(); return true;
      }
      return false;
    });
    ed.suggestInsert = function (text) { var s = doc.getSelection(), r = s.getRangeAt(0); if (!r.collapsed) { var m = markDelete(r); if (m.length) { var cr = doc.createRange(); cr.setStartAfter(m[m.length - 1]); cr.collapse(true); s.removeAllRanges(); s.addRange(cr); r = cr; } } var ins = mkSug('ins'), tn = doc.createTextNode(text.replace(/\s*\n\s*/g, ' ')); ins.appendChild(tn); r.insertNode(ins); var c = doc.createRange(); c.setStart(tn, tn.nodeValue.length); c.collapse(true); s.removeAllRanges(); s.addRange(c); ed.change(); };
    var sp = ed.panel('changes', 'Suggestions', function (c) {
      sp.list = h('div', { class: 'vx-editor-changes' }); sp.head = h('div', { class: 'vx-editor-row' }, [h('button', { type: 'button', class: 'vx-btn vx-btn-sm', 'data-do': 'acceptall', text: 'Accept all' }), h('button', { type: 'button', class: 'vx-btn vx-btn-sm', 'data-do': 'rejectall', text: 'Reject all' })]);
      c.appendChild(h('p', { class: 'vx-editor-hint', text: 'Switch the mode to “Suggesting” to propose text edits without changing the original. Formatting changes are not tracked.' })); c.appendChild(sp.head); c.appendChild(sp.list);
      c.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-do]'); var d = b && b.dataset.do; if (!d) { var it = e.target.closest('[data-i]'); if (it) { var x = $$('ins.vx-sug,del.vx-sug', body)[+it.dataset.i]; if (x) { x.scrollIntoView({ block: 'center' }); flash(x); } } return; }
        var all = $$('ins.vx-sug,del.vx-sug', body), list = d === 'acceptall' || d === 'rejectall' ? all : [all[+b.dataset.i]];
        list.forEach(function (n) { if (!n) return; var acc = /accept/.test(d), isIns = n.tagName === 'INS'; if (acc === isIns) unwrap(n); else n.remove(); });
        ed.change(); drawChanges(); emit(el, 'vx:suggestion', { action: d, count: list.length });
      });
    }, function () { drawChanges(); });
    function drawChanges() {
      if (!sp.list || !sp.isOpen()) return; var all = $$('ins.vx-sug,del.vx-sug', body); sp.list.innerHTML = '';
      if (!all.length) sp.list.appendChild(h('p', { class: 'vx-editor-empty', text: 'No pending suggestions.' }));
      all.forEach(function (n, i) { sp.list.appendChild(h('div', { class: 'vx-editor-change ' + n.tagName.toLowerCase(), 'data-i': i }, [h('span', { class: 'vx-editor-chg-t', text: n.tagName === 'INS' ? 'Insert' : 'Delete' }), h('span', { class: 'vx-editor-chg-x', text: n.textContent.slice(0, 80) }), h('small', { text: (n.getAttribute('data-author') || '') + ' · ' + ago(+n.getAttribute('data-time') || Date.now()) }), h('div', { class: 'vx-editor-row' }, [h('button', { type: 'button', class: 'vx-btn vx-btn-sm', 'data-do': 'accept', 'data-i': i, text: 'Accept' }), h('button', { type: 'button', class: 'vx-btn vx-btn-ghost vx-btn-sm', 'data-do': 'reject', 'data-i': i, text: 'Reject' })])])); });
    }
    ed.panelButton('changes', '±', 'Suggestions'); ed.on('change', function () { if (sp.isOpen()) drawChanges(); });

    // ================= accessibility checker =================
    var ap = ed.panel('a11y', 'Accessibility check', function (c) { ap.list = h('div', { class: 'vx-editor-issues' }); ap.sum = h('p', { class: 'vx-editor-hint', 'aria-live': 'polite' }); c.appendChild(ap.sum); c.appendChild(ap.list); c.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (!b) return; var it = ap.issues[+b.dataset.i]; if (it && it.el && it.el.isConnected) { it.el.scrollIntoView({ block: 'center' }); ed.selectNode(it.el); flash(it.el); body.focus({ preventScroll: true }); } }); }, function () { runA11y(); });
    function bgOf(n) { for (var a = n; a && a !== body.parentNode; a = a.parentNode) { var c = parseRgb(getComputedStyle(a).backgroundColor); if (c && c.a > 0.5) return c.c; } return [255, 255, 255]; }
    function runA11y() {
      var out = [], last = 0, h1 = 0;
      $$('img', body).forEach(function (i) { var alt = i.getAttribute('alt'); if (!alt || !alt.trim()) out.push({ s: 'error', m: 'Image has no alternative text.', el: i.closest('figure') || i }); else if (/\.(jpe?g|png|gif|webp)$/i.test(alt) || alt.length > 125) out.push({ s: 'warn', m: 'Alternative text looks like a filename or is very long.', el: i.closest('figure') || i }); });
      $$('h1,h2,h3,h4', body).forEach(function (x) { if (x.closest('.vx-toc')) return; var lv = +x.tagName[1]; if (!x.textContent.trim()) out.push({ s: 'error', m: 'Empty heading.', el: x }); if (lv === 1 && ++h1 > 1) out.push({ s: 'warn', m: 'More than one level-1 heading.', el: x }); if (last && lv > last + 1) out.push({ s: 'warn', m: 'Heading level skips from H' + last + ' to H' + lv + '.', el: x }); last = lv; });
      $$('a[href]', body).forEach(function (a) { if (a.closest('.vx-toc,.vx-footnotes') || a.classList.contains('vx-mention')) return; var t = a.textContent.trim().toLowerCase(); if (!t && !a.querySelector('img')) out.push({ s: 'error', m: 'Link has no text.', el: a }); else if (/^(click here|here|read more|more|link|this)$/.test(t)) out.push({ s: 'warn', m: 'Link text “' + t + '” is not descriptive.', el: a }); });
      $$('table', body).forEach(function (t) { if (!t.querySelector('th')) out.push({ s: 'warn', m: 'Table has no header cells.', el: t.closest('figure') || t }); });
      $$('span[style],mark,font,p[style],td[style],th[style]', body).forEach(function (x) { var cs = getComputedStyle(x), fg = parseRgb(cs.color), bg = bgOf(x); if (fg) { var l1 = lum(fg.c), l2 = lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); if (ratio < 4.5 && x.textContent.trim()) out.push({ s: 'error', m: 'Low text contrast (' + ratio.toFixed(1) + ':1, needs 4.5:1).', el: x }); } if (parseFloat(cs.fontSize) < 12 && x.textContent.trim()) out.push({ s: 'warn', m: 'Text is smaller than 12px.', el: x }); });
      $$('p', body).forEach(function (p) { var t = p.textContent.trim(); if (/^([-•*]|\d+[.)])\s/.test(t) && !p.closest('li')) out.push({ s: 'warn', m: 'Looks like a typed list. Use a real list.', el: p }); if (t.length > 60 && t === t.toUpperCase() && /[A-Z]/.test(t)) out.push({ s: 'warn', m: 'Long text in ALL CAPS is hard to read.', el: p }); });
      ap.issues = out; ap.list.innerHTML = '';
      ap.sum.textContent = out.length ? out.length + ' issue' + (out.length === 1 ? '' : 's') + ' found (' + out.filter(function (x) { return x.s === 'error'; }).length + ' errors).' : 'No issues found by these checks. Manual testing is still recommended.';
      out.forEach(function (it, i) { ap.list.appendChild(h('button', { type: 'button', class: 'vx-editor-issue ' + it.s, 'data-i': i }, [h('b', { text: it.s === 'error' ? 'Error' : 'Warning' }), h('span', { text: it.m })])); });
      if (ed.btns['panel-a11y']) ed.btns['panel-a11y'].dataset.badge = out.length || '';
      emit(el, 'vx:a11y', { issues: out.map(function (x) { return { severity: x.s, message: x.m }; }) });
    }
    ed.panelButton('a11y', '♿', 'Accessibility check'); ed.on('stats', function () { if (ap.isOpen()) runA11y(); });
    ed.api.accessibility = function () { runA11y(); return ap.issues.map(function (x) { return { severity: x.s, message: x.m }; }); };

    // ================= focus / typewriter mode =================
    ed.button('focus', '◎', 'Focus mode', { toggle: true, state: function () { return el.classList.contains('is-focusmode'); } }); ed.cmd('focus', function () { el.classList.toggle('is-focusmode'); }, null, true, true);
    ed.on('selection', function () {
      var r = ed.range(); if (!r) return; var n = r.startContainer; while (n && n.parentNode !== body) n = n.parentNode;
      Array.prototype.forEach.call(body.children, function (b) { b.classList.toggle('is-active', b === n); });
      if (el.classList.contains('is-focusmode') && r.collapsed) { var rc = r.getClientRects()[0]; if (rc) { var br = body.getBoundingClientRect(); body.scrollTop += rc.top - (br.top + br.height / 2); } }
    });

    // ================= AI hook (bring your own model / endpoint) =================
    var aiOn = ds.ai !== undefined || ds.aiUrl || (root.VXPro && typeof root.VXPro.editorAI === 'function');
    if (aiOn) {
      var ai = ed.panel('ai', 'AI assistant', function (c) {
        var acts = [['improve', 'Improve writing'], ['grammar', 'Fix grammar & spelling'], ['shorten', 'Make shorter'], ['expand', 'Make longer'], ['simplify', 'Simplify'], ['summarize', 'Summarise'], ['formal', 'More formal'], ['friendly', 'More friendly'], ['continue', 'Continue writing']];
        var lang = h('select', { class: 'vx-editor-select', 'aria-label': 'Translate to' }, [['', 'Translate to…'], ['English', 'English'], ['Malay', 'Malay'], ['Chinese', 'Chinese'], ['Tamil', 'Tamil'], ['Arabic', 'Arabic'], ['French', 'French'], ['Spanish', 'Spanish']].map(function (x) { return h('option', { value: x[0], text: x[1] }); }));
        var pr = h('textarea', { class: 'vx-input', rows: 2, placeholder: 'Or tell the AI what to do…', 'aria-label': 'Custom instruction' }), run = h('button', { type: 'button', class: 'vx-btn vx-btn-primary vx-btn-sm', text: 'Run' });
        ai.scope = h('p', { class: 'vx-editor-hint' }); ai.out = h('div', { class: 'vx-editor-ai-out', hidden: true });
        c.appendChild(ai.scope); c.appendChild(h('div', { class: 'vx-editor-chips' }, acts.map(function (a) { return h('button', { type: 'button', class: 'vx-editor-chip', 'data-a': a[0], text: a[1] }); }))); c.appendChild(lang); c.appendChild(pr); c.appendChild(run); c.appendChild(ai.out);
        c.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b) go(b.dataset.a); });
        lang.addEventListener('change', function () { if (lang.value) { go('translate', lang.value); lang.value = ''; } });
        run.addEventListener('click', function () { if (pr.value.trim()) go('custom', pr.value.trim()); });
      }, function () { scopeNote(); });
      var scopeNote = function () { var r = ed.range(), sel = r && !r.collapsed ? r.toString().trim() : ''; ai.scope.textContent = sel ? 'Acting on your selection (' + sel.split(/\s+/).length + ' words).' : 'Nothing selected: acting on the whole document.'; };
      ed.on('selection', function () { if (ai.isOpen()) scopeNote(); });
      var go = function (action, arg) {
        var r = ed.range(), sel = r && !r.collapsed ? r : null, text = sel ? sel.toString() : ed.text(), html = sel ? null : ed.html();
        if (!text.trim() && action !== 'continue') { ed.toast('Nothing to work on yet.'); return; }
        var req = { action: action, prompt: action === 'custom' ? arg : '', language: action === 'translate' ? arg : '', text: text, html: html, scope: sel ? 'selection' : 'document', context: ed.text().slice(0, 4000) };
        ai.out.hidden = false; ai.out.innerHTML = '<p class="vx-editor-hint">Working…</p>'; emit(el, 'vx:ai', { request: req });
        var fn = root.VXPro && root.VXPro.editorAI, p;
        if (typeof fn === 'function') p = Promise.resolve(fn(req));
        else if (ds.aiUrl) { var hd = { 'Content-Type': 'application/json' }; try { Object.assign(hd, JSON.parse(ds.aiHeaders || '{}')); } catch (e) { /* ignore */ } p = fetch(ds.aiUrl, { method: 'POST', headers: hd, body: JSON.stringify(req), credentials: 'same-origin' }).then(function (rs) { if (!rs.ok) throw new Error('AI service returned ' + rs.status); return rs.json(); }); }
        else p = Promise.reject(new Error('No AI provider configured'));
        var savedRange = sel ? sel.cloneRange() : null;
        p.then(function (res) {
          var out = typeof res === 'string' ? { text: res } : res || {}, html2 = out.html ? sanitize(out.html) : sanitize(String(out.text || out.result || '').split(/\n{2,}/).map(function (x) { return '<p>' + escHtml(x).replace(/\n/g, '<br>') + '</p>'; }).join(''));
          if (!html2) throw new Error('The AI returned nothing');
          ai.out.innerHTML = ''; ai.out.appendChild(h('div', { class: 'vx-editor-ai-prev vx-prose', html: html2 }));
          var apply = function (mode) {
            if (mode === 'replace') { if (savedRange) { var s = doc.getSelection(); ed.focus(); s.removeAllRanges(); s.addRange(savedRange); var one = /^<p>((?:(?!<\/?p>)[\s\S])*)<\/p>$/.exec(html2); doc.execCommand('insertHTML', false, one ? one[1] : html2); ed.change(); } else ed.setHTML(html2); }
            else { ed.focus(); ed.insertBlock(html2, true); }
            ai.out.hidden = true; ai.out.innerHTML = '';
          };
          ai.out.appendChild(h('div', { class: 'vx-editor-row' }, [h('button', { type: 'button', class: 'vx-btn vx-btn-primary vx-btn-sm', text: sel ? 'Replace selection' : 'Replace document', onclick: function () { apply('replace'); } }), h('button', { type: 'button', class: 'vx-btn vx-btn-sm', text: 'Insert below', onclick: function () { apply('below'); } }), h('button', { type: 'button', class: 'vx-btn vx-btn-ghost vx-btn-sm', text: 'Discard', onclick: function () { ai.out.hidden = true; ai.out.innerHTML = ''; } })]));
        }).catch(function (er) { ai.out.innerHTML = ''; ai.out.appendChild(h('p', { class: 'vx-editor-hint vx-editor-err', text: 'AI request failed: ' + er.message })); });
      };
      ed.panelButton('ai', '✨', 'AI assistant'); ed.slash('Ask AI…', 'Rewrite, summarise, translate', 'ai gpt claude', function () { ai.open(); });
    }

    // ================= editing mode selector =================
    var ms = ed.select('mode', 'Editing mode', [['edit', 'Editing'], ['suggest', 'Suggesting'], ['comment', 'Commenting'], ['view', 'Viewing']], { state: function () { return ed.mode; } }); ms.classList.add('vx-editor-mode');
    ed.cmd('mode', function (v) { ed.setMode(v); ed.updateState(); }, null, true);
    ed.select = ed.select; // (kept for plugin authors)
  });
  // ---- plugin: drag a block (paragraph, heading, list, table, image…) by its handle to reorder; Alt+Shift+Up/Down moves
  //      the current block from the keyboard ----------------------------------------------------------------------
  EDITOR_PLUGINS.push(function (ed) {
    if (ed.level < 2) return;
    var body = ed.body, wrap = ed.wrap, el = ed.el, cur = null, drag = null;
    var handle = h('button', { type: 'button', class: 'vx-editor-bhandle vx-ui', 'aria-label': ed.t('Drag to move block (or Alt+Shift+Up/Down)'), title: ed.t('Drag to move block'), text: '⋮⋮', tabindex: '-1', contenteditable: 'false' });
    var line = h('div', { class: 'vx-editor-dropline vx-ui', 'aria-hidden': 'true' });
    wrap.appendChild(handle); wrap.appendChild(line);
    function topBlock(n) { while (n && n.parentNode !== body) n = n.parentNode; return n && n.nodeType === 1 ? n : null; }
    function place(b) {
      cur = b; if (!b || ed.mode === 'view') { handle.classList.remove('is-on'); return; }
      var wr = wrap.getBoundingClientRect(), br = b.getBoundingClientRect();
      var top = br.top - wr.top + Math.min(4, Math.max(0, br.height / 2 - 14));
      if (br.bottom < wr.top || br.top > wr.bottom) { handle.classList.remove('is-on'); return; }
      handle.style.top = top + 'px'; handle.style.left = Math.max(0, br.left - wr.left - 26) + 'px'; handle.classList.add('is-on');
    }
    body.addEventListener('mousemove', function (e) { if (drag) return; var b = topBlock(e.target); if (b !== cur) place(b); });
    wrap.addEventListener('mouseleave', function () { if (!drag && !handle.matches(':hover')) handle.classList.remove('is-on'); });
    ed.on('selection', function () { if (drag) return; var r = ed.range(); if (!r) return; var b = topBlock(r.startContainer); if (b) place(b); });
    body.addEventListener('scroll', function () { if (cur && !drag) place(cur); });
    handle.addEventListener('mousedown', function (e) { e.preventDefault(); });
    handle.addEventListener('pointerdown', function (e) {
      if (!cur || e.button > 0) return; e.preventDefault();
      drag = { b: cur, id: e.pointerId, y: e.clientY, started: false, at: null, before: null };
      try { handle.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
    });
    handle.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.started) { if (Math.abs(e.clientY - drag.y) < 4) return; drag.started = true; drag.b.classList.add('is-dragging-block'); doc.documentElement.classList.add('vx-dragging'); }
      var kids = Array.prototype.filter.call(body.children, function (c) { return c !== drag.b; }), before = null, wr = wrap.getBoundingClientRect();
      for (var i = 0; i < kids.length; i++) { var r = kids[i].getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { before = kids[i]; break; } }
      drag.before = before;
      var y = before ? before.getBoundingClientRect().top : (kids.length ? kids[kids.length - 1].getBoundingClientRect().bottom : 0), br = body.getBoundingClientRect();
      line.style.display = 'block'; line.style.top = (y - wr.top - 2) + 'px'; line.style.left = (br.left - wr.left + 8) + 'px'; line.style.width = Math.max(40, br.width - 16) + 'px';
      var br2 = body.getBoundingClientRect(); if (e.clientY < br2.top + 40) body.scrollTop -= 10; else if (e.clientY > br2.bottom - 40) body.scrollTop += 10;
      handle.style.top = (e.clientY - wr.top - 14) + 'px';
    });
    function finish(cancel) {
      if (!drag) return; var d = drag; drag = null; line.style.display = 'none'; doc.documentElement.classList.remove('vx-dragging'); d.b.classList.remove('is-dragging-block');
      if (d.started && !cancel) {
        if (d.before !== d.b.nextSibling && d.before !== d.b) { ed.pushHistory(); body.insertBefore(d.b, d.before); ed.change(); ed.announce('Block moved'); }
        else if (!d.before && d.b.nextSibling) { ed.pushHistory(); body.appendChild(d.b); ed.change(); ed.announce('Block moved'); }
      }
      place(d.b); ed.selectNode && d.b.isConnected && d.b.tagName !== 'HR' && ed.selectNode(d.b);
    }
    handle.addEventListener('pointerup', function (e) { if (drag && e.pointerId === drag.id) finish(false); });
    handle.addEventListener('pointercancel', function () { finish(true); });
    doc.addEventListener('keydown', function (e) { if (drag && e.key === 'Escape') finish(true); });
    function moveBlock(dir) {
      var r = ed.range(); var b = r && topBlock(r.startContainer); if (!b) return;
      var other = dir < 0 ? b.previousElementSibling : b.nextElementSibling; if (!other) return;
      var sc = r.startContainer, so = r.startOffset, ec = r.endContainer, eo = r.endOffset; ed.pushHistory();
      if (dir < 0) body.insertBefore(b, other); else body.insertBefore(other, b);
      try { var rg = doc.createRange(); rg.setStart(sc, so); rg.setEnd(ec, eo); var sl = doc.getSelection(); sl.removeAllRanges(); sl.addRange(rg); } catch (er) { /* ok */ } ed.change(); place(b); ed.announce('Block moved ' + (dir < 0 ? 'up' : 'down')); b.scrollIntoView({ block: 'nearest' });
    }
    ed.cmd('blockup', function () { moveBlock(-1); }, 'alt+shift+arrowup'); ed.cmd('blockdown', function () { moveBlock(1); }, 'alt+shift+arrowdown');
  });
  // =========================================================================
  // Editor plugin: "3D model" block  ->  <figure class="vx-model" data-model-src|shape|color|poster|height>
  // The editor shows a placeholder; public pages mount a live viewer with VXPro.models().
  // =========================================================================
  EDITOR_PLUGINS.push(function (ed) {
    ed.button('model3d', '⬢', '3D model');
    ed.cmd('model3d', function () {
      ed.dialog('Insert 3D model', [
        { name: 'src', label: 'Model file (.glb / .gltf)', placeholder: 'https://… or /uploads/chair.glb', hint: 'Leave empty to use a built-in shape instead.' },
        { name: 'shape', label: 'Built-in shape (when no file)', type: 'select', options: [['torus', 'Torus'], ['box', 'Box'], ['sphere', 'Sphere'], ['cylinder', 'Cylinder'], ['cone', 'Cone']], value: 'torus' },
        { name: 'color', label: 'Colour', value: '#6d5dfc' },
        { name: 'height', label: 'Height in px', value: '320' },
        { name: 'poster', label: 'Poster image (optional)', placeholder: 'https://… shown until the 3D loads' },
        { name: 'caption', label: 'Caption (optional)' }
      ], function (v) {
        var src = (v.src || '').trim(), q = '';
        if (src && !/^(https:\/\/|\/(?!\/)|(?![a-z][a-z0-9+.-]*:))[^\s<>"'\\]+\.(glb|gltf)(\?[^\s<>"'\\]*)?$/i.test(src)) { ed.toast('Use a .glb or .gltf address (https:// or a site path).'); return; }
        var col = /^#[0-9a-f]{6}$/i.test(v.color || '') ? v.color : '#6d5dfc', hh = Math.min(900, Math.max(120, parseInt(v.height, 10) || 320)), po = (v.poster || '').trim();
        var a = src ? ' data-model-src="' + escHtml(src) + '"' : ' data-model-shape="' + escHtml(/^(box|sphere|torus|cylinder|cone)$/.test(v.shape) ? v.shape : 'torus') + '"';
        a += ' data-model-color="' + col + '" data-model-height="' + hh + '"' + (po && safeSrc(po) && !/^data:/i.test(po) ? ' data-model-poster="' + escHtml(po) + '"' : '');
        ed.insertBlock('<figure class="vx-model"' + a + '>' + (v.caption ? '<figcaption>' + escHtml(v.caption) + '</figcaption>' : '') + '</figure>', true);
      }, { okText: 'Insert' });
    });
    ed.slash('3D model', '.glb / .gltf or a shape', 'three d model glb webgl', function () { ed.run('model3d'); });
    ed.decorators.push(function (b) {
      $$('figure.vx-model', b).forEach(function (f) {
        f.contentEditable = 'false';
        if (!$('.vx-model-ph', f)) f.insertBefore(h('div', { class: 'vx-ui vx-model-ph', text: '⬢ 3D model — ' + (f.getAttribute('data-model-src') || f.getAttribute('data-model-shape') || 'shape') + ' (live on the published page)', style: 'height:' + Math.min(240, +f.getAttribute('data-model-height') || 200) + 'px;border-color:' + (f.getAttribute('data-model-color') || '#6d5dfc') }), f.firstChild);
      });
    });
  });

  /** Replace {{field}} merge-field chips in saved HTML with real values (server-less helper). */
  function mergeFields(html, values) { var d = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html').body; $$('.vx-merge[data-merge]', d).forEach(function (m) { var k = m.getAttribute('data-merge'); m.replaceWith(doc.createTextNode(values && values[k] !== undefined ? String(values[k]) : '')); }); return d.innerHTML; }

  // =========================================================================
  // MORE KITS (all in this one file, no outside libraries)
  //   data-vx-reveal=up|down|left|right|zoom|fade  [data-delay=ms] [data-duration=ms] [data-repeat]   animate in on scroll (parent: data-vx-reveal-stagger)
  //   data-vx-parallax [data-speed=0.3] [data-axis=x]                                                 drift while scrolling
  //   data-vx-spark="1,4,2,8" [data-type=line|area|bar] [data-color]                                  tiny inline chart
  //   data-vx-filter="#list"   live fuzzy filter for a list / grid / table body      VXPro.fuzzy(q, items, key)
  //   data-vx-code [data-lang=js] [data-lines] [data-copy]   syntax highlighting      VXPro.highlight(code, lang)
  //   data-vx-codeedit [data-lang] [data-lines]   a small code editor on a textarea
  //   data-vx-md   render the text inside as Markdown      VXPro.md(text)
  //   data-vx-smooth (on <html>) eased wheel scrolling (off for touch, reduced motion, inner scrollers)
  // =========================================================================
  var RMq = function () { return root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  // ---------------- reveal on scroll ----------------
  register('[data-vx-reveal]', function (el) {
    if (el.__vxRv) return; el.__vxRv = 1;
    var dir = el.getAttribute('data-vx-reveal') || 'up';
    if (['up', 'down', 'left', 'right', 'zoom', 'fade'].indexOf(dir) < 0) dir = 'up';
    el.classList.add('vx-rv', 'vx-rv-' + dir);
    var d = parseFloat(el.getAttribute('data-delay')) || 0, du = parseFloat(el.getAttribute('data-duration'));
    var par = el.parentElement;
    if (par && par.hasAttribute('data-vx-reveal-stagger')) { var st = parseFloat(par.getAttribute('data-vx-reveal-stagger')) || 80; d += st * Array.prototype.indexOf.call(par.children, el); }
    if (d) el.style.setProperty('--vx-rv-delay', d + 'ms');
    if (du) el.style.setProperty('--vx-rv-dur', du + 'ms');
    var repeat = el.hasAttribute('data-repeat');
    if (RMq() || !root.IntersectionObserver) { el.classList.add('is-in'); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (e.isIntersecting) { el.classList.add('is-in'); emit(el, 'vx:reveal', { visible: true }); if (!repeat) io.disconnect(); }
        else if (repeat) el.classList.remove('is-in');
      });
    }, { threshold: parseFloat(el.getAttribute('data-threshold')) || 0.12, rootMargin: '0px 0px -6% 0px' });
    io.observe(el);
    return function () { io.disconnect(); };
  });

  // ---------------- parallax ----------------
  register('[data-vx-parallax]', function (el) {
    if (RMq()) return;
    var sp = parseFloat(el.getAttribute('data-speed') || el.getAttribute('data-vx-parallax')); if (isNaN(sp)) sp = 0.3;
    var axis = el.getAttribute('data-axis') === 'x' ? 'x' : 'y', raf = 0, on = true;
    function frame() { raf = 0; if (!on) return; var r = el.getBoundingClientRect(), mid = r.top + r.height / 2 - root.innerHeight / 2, v = -mid * sp; el.style.translate = axis === 'x' ? v + 'px 0' : '0 ' + v + 'px'; }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    root.addEventListener('scroll', kick, { passive: true }); root.addEventListener('resize', kick);
    var io = root.IntersectionObserver ? new IntersectionObserver(function (en) { on = en[en.length - 1].isIntersecting; if (on) kick(); }, { rootMargin: '200px' }) : null; if (io) io.observe(el);
    kick();
    return function () { root.removeEventListener('scroll', kick); root.removeEventListener('resize', kick); if (io) io.disconnect(); };
  });

  // ---------------- sparkline ----------------
  function sparkDraw(el) {
    var raw = el.getAttribute('data-vx-spark') || el.getAttribute('data-values') || '';
    var vals = raw.split(/[ ,;]+/).map(parseFloat).filter(function (v) { return !isNaN(v); });
    var w = parseFloat(el.getAttribute('data-width')) || 120, hh = parseFloat(el.getAttribute('data-height')) || 32, type = el.getAttribute('data-type') || 'line';
    var color = el.getAttribute('data-color') || 'currentColor', NS = 'http://www.w3.org/2000/svg';
    el.textContent = '';
    var svg = doc.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 ' + w + ' ' + hh); svg.setAttribute('width', w); svg.setAttribute('height', hh); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', el.getAttribute('aria-label') || 'Trend: ' + vals.join(', '));
    if (!vals.length) { el.appendChild(svg); return; }
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), rg = mx - mn || 1, pad = 2, n = vals.length;
    function X(i) { return n === 1 ? w / 2 : pad + i * (w - pad * 2) / (n - 1); }
    function Y(v) { return hh - pad - (v - mn) / rg * (hh - pad * 2); }
    if (type === 'bar') {
      var bw = (w - pad * 2) / n;
      vals.forEach(function (v, i) { var r = doc.createElementNS(NS, 'rect'), y = Y(v); r.setAttribute('x', pad + i * bw + bw * .15); r.setAttribute('width', bw * .7); r.setAttribute('y', y); r.setAttribute('height', Math.max(1, hh - pad - y)); r.setAttribute('rx', 1); r.setAttribute('fill', color); r.setAttribute('opacity', i === n - 1 ? 1 : .55); svg.appendChild(r); });
    } else {
      var pts = vals.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' ');
      if (type === 'area') { var a = doc.createElementNS(NS, 'polygon'); a.setAttribute('points', X(0).toFixed(1) + ',' + (hh - pad) + ' ' + pts + ' ' + X(n - 1).toFixed(1) + ',' + (hh - pad)); a.setAttribute('fill', color); a.setAttribute('opacity', '.18'); svg.appendChild(a); }
      var p = doc.createElementNS(NS, 'polyline'); p.setAttribute('points', pts); p.setAttribute('fill', 'none'); p.setAttribute('stroke', color); p.setAttribute('stroke-width', '1.8'); p.setAttribute('stroke-linejoin', 'round'); p.setAttribute('stroke-linecap', 'round'); svg.appendChild(p);
      var c = doc.createElementNS(NS, 'circle'); c.setAttribute('cx', X(n - 1)); c.setAttribute('cy', Y(vals[n - 1])); c.setAttribute('r', 2.4); c.setAttribute('fill', color); svg.appendChild(c);
    }
    el.appendChild(svg);
  }
  register('[data-vx-spark]', function (el) {
    el.classList.add('vx-spark'); sparkDraw(el);
    var mo = root.MutationObserver ? new MutationObserver(function () { sparkDraw(el); }) : null; if (mo) mo.observe(el, { attributes: true, attributeFilter: ['data-vx-spark', 'data-values', 'data-type', 'data-color'] });
    return function () { if (mo) mo.disconnect(); };
  });

  // ---------------- fuzzy search + live filter ----------------
  function fuzzyScore(q, text) {
    q = String(q).toLowerCase().trim(); text = String(text).toLowerCase();
    if (!q) return 1;
    var tot = 0;
    var words = q.split(/\s+/);
    for (var w = 0; w < words.length; w++) {
      var s = score(words[w], text); if (!s) return 0; tot += s;
    }
    return tot;
  }
  /** VXPro.fuzzy('jhn', ['John', 'Jane'], function (x) { return x; }) -> items sorted best first (misses removed) */
  function fuzzy(q, items, key) {
    var get = typeof key === 'function' ? key : key ? function (o) { return o[key]; } : function (o) { return o; };
    return items.map(function (it) { return { it: it, s: fuzzyScore(q, get(it)) }; }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).map(function (x) { return x.it; });
  }
  register('[data-vx-filter]', function (inp) {
    var sel = inp.getAttribute('data-vx-filter'), box = sel ? $(sel) : null; if (!box) return;
    var items = function () { return box.tagName === 'TABLE' ? $$('tbody tr', box) : [].slice.call(box.children).filter(function (c) { return !c.hasAttribute('data-vx-empty'); }); };
    var empty = $('[data-vx-empty]', box.parentNode) || $('[data-vx-empty]', box), sortIt = inp.hasAttribute('data-sort');
    function run() {
      var q = inp.value, list = items(), shown = 0, scored = list.map(function (it) { var s = fuzzyScore(q, it.getAttribute('data-filter-text') || it.textContent); it.hidden = !s; if (s) shown++; return { it: it, s: s }; });
      if (sortIt && q) scored.filter(function (x) { return x.s; }).sort(function (a, b) { return b.s - a.s; }).forEach(function (x) { x.it.parentNode.appendChild(x.it); });
      if (empty) empty.hidden = shown > 0;
      emit(inp, 'vx:filter', { query: q, shown: shown, total: list.length });
    }
    inp.addEventListener('input', run); run();
    return function () { inp.removeEventListener('input', run); };
  });

  // ---------------- syntax highlighting ----------------
  var HL_KW = {
    js: 'async await break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while with yield true false null undefined NaN Infinity',
    py: 'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self print',
    php: 'abstract and array as break case catch class clone const continue declare default do echo else elseif empty extends final finally fn for foreach function global if implements include include_once instanceof interface isset list namespace new or private protected public readonly require require_once return static switch this throw trait try unset use var while yield true false null',
    sql: 'select from where and or not insert into values update set delete create table alter drop index join left right inner outer on group by order having limit offset as distinct union all null is in like between exists primary key foreign references default unique count sum avg min max case when then else end asc desc',
    bash: 'if then else elif fi for while do done case esac function in echo cd ls cat grep sed awk export source sudo npm npx git php node python pip curl wget mkdir rm cp mv chmod',
    go: 'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var true false nil',
    rust: 'as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while',
    java: 'abstract boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long new package private protected public return short static super switch this throw throws try void volatile while true false null var',
    c: 'auto break case char const continue default do double else enum extern float for goto if inline int long register return short signed sizeof static struct switch typedef union unsigned void volatile while NULL true false class public private protected namespace using template new delete bool string'
  };
  var HL_ALIAS = { javascript: 'js', jsx: 'js', ts: 'js', typescript: 'js', tsx: 'js', json: 'js', python: 'py', shell: 'bash', sh: 'bash', zsh: 'bash', mysql: 'sql', sqlite: 'sql', golang: 'go', cpp: 'c', csharp: 'java', cs: 'java', kotlin: 'java', htm: 'html', xml: 'html', vue: 'html', yml: 'yaml', md: 'markdown' };
  var HL_SET = {};
  Object.keys(HL_KW).forEach(function (k) { var o = {}; HL_KW[k].split(' ').forEach(function (w) { o[k === 'sql' ? w.toLowerCase() : w] = 1; }); HL_SET[k] = o; });
  function hlTag(t, c) { return '<span class="vx-tk-' + t + '">' + escHtml(c) + '</span>'; }
  function highlight(code, lang) {
    lang = String(lang || '').toLowerCase(); lang = HL_ALIAS[lang] || lang;
    code = String(code);
    if (lang === 'html') {
      return escHtml(code).replace(/(&lt;!--[\s\S]*?--&gt;)|(&lt;\/?)([\w:-]+)((?:\s[^&]*?|&(?!gt;)[^&]*?)*?)(\/?&gt;)/g, function (m, cm, o, tag, attrs, c) {
        if (cm) return '<span class="vx-tk-c">' + cm + '</span>';
        attrs = attrs.replace(/([\w:@.-]+)(=)(&quot;[^&]*?&quot;|'[^']*?')/g, '<span class="vx-tk-a">$1</span>$2<span class="vx-tk-s">$3</span>').replace(/(\s)([\w:@.-]+)(?=\s|$)/g, '$1<span class="vx-tk-a">$2</span>');
        return '<span class="vx-tk-p">' + o + '</span><span class="vx-tk-k">' + tag + '</span>' + attrs + '<span class="vx-tk-p">' + c + '</span>';
      });
    }
    if (lang === 'markdown' || lang === 'yaml' || lang === 'css' || HL_SET[lang]) { /* handled below */ } else if (lang !== 'plain' && lang !== 'text' && lang) { lang = 'js'; } else if (!lang) { return escHtml(code); }
    var out = '', i = 0, n = code.length, kw = HL_SET[lang] || {}, isSql = lang === 'sql', cd = 0;
    var lineC = lang === 'py' || lang === 'bash' || lang === 'yaml' ? '#' : lang === 'sql' ? '--' : '//';
    if (lang === 'markdown') {
      return escHtml(code).split('\n').map(function (l) { return /^#{1,6}\s/.test(l) ? '<span class="vx-tk-k">' + l + '</span>' : /^\s*([-*+]|\d+\.)\s/.test(l) ? l.replace(/^(\s*)([-*+]|\d+\.)/, '$1<span class="vx-tk-p">$2</span>') : /^&gt;/.test(l) ? '<span class="vx-tk-c">' + l + '</span>' : l.replace(/(`[^`]+`)/g, '<span class="vx-tk-s">$1</span>').replace(/(\*\*[^*]+\*\*)/g, '<span class="vx-tk-n">$1</span>'); }).join('\n');
    }
    while (i < n) {
      var c = code[i], two = code.substr(i, 2), m;
      if (lang === 'css') {
        if (two === '/*') { var e = code.indexOf('*/', i + 2); e = e < 0 ? n : e + 2; out += hlTag('c', code.slice(i, e)); i = e; continue; }
        if (c === '"' || c === "'") { var q = c, j = i + 1; while (j < n && code[j] !== q) { if (code[j] === '\\') j++; j++; } out += hlTag('s', code.slice(i, j + 1)); i = j + 1; continue; }
        if (c === '{') cd++; else if (c === '}') cd = Math.max(0, cd - 1);
        if (cd > 0 && /[\w-]/.test(c) && !/[\w-]/.test(code[i - 1] || ' ')) { m = /^[\w-]+(?=\s*:)/.exec(code.slice(i, i + 60)); if (m) { out += hlTag('a', m[0]); i += m[0].length; continue; } }
        if (cd > 0 && c === ':') { out += ':'; i++; continue; }
        m = /^#[0-9a-fA-F]{3,8}\b|^-?\d*\.?\d+(?:px|rem|em|%|vh|vw|s|ms|deg|fr)?\b/.exec(code.slice(i, i + 30)); if (m) { out += hlTag('n', m[0]); i += m[0].length; continue; }
        m = /^[.#][\w-]+|^@[\w-]+|^::?[\w-]+/.exec(code.slice(i, i + 60)); if (m) { out += hlTag('k', m[0]); i += m[0].length; continue; }
        out += escHtml(c); i++; continue;
      }
      if (lang === 'yaml') {
        m = /^[ \t]*[\w.-]+(?=:)/.exec(code.slice(i, i + 80)); if (m && (i === 0 || code[i - 1] === '\n')) { out += hlTag('a', m[0]); i += m[0].length; continue; }
      }
      if (two === '/*' && lang !== 'py' && lang !== 'bash' && lang !== 'yaml') { var e2 = code.indexOf('*/', i + 2); e2 = e2 < 0 ? n : e2 + 2; out += hlTag('c', code.slice(i, e2)); i = e2; continue; }
      if (code.substr(i, lineC.length) === lineC || (lang === 'php' && c === '#')) { var e3 = code.indexOf('\n', i); e3 = e3 < 0 ? n : e3; out += hlTag('c', code.slice(i, e3)); i = e3; continue; }
      if (c === '"' || c === "'" || c === '`') { var q2 = c, j2 = i + 1; while (j2 < n && code[j2] !== q2) { if (code[j2] === '\\') j2++; if (q2 !== '`' && code[j2] === '\n') break; j2++; } out += hlTag('s', code.slice(i, j2 + 1)); i = j2 + 1; continue; }
      m = /^(?:0x[\da-fA-F]+|\d+\.?\d*(?:e[+-]?\d+)?)\b/.exec(code.slice(i, i + 40)); if (m && !/[\w$]/.test(code[i - 1] || ' ')) { out += hlTag('n', m[0]); i += m[0].length; continue; }
      if ((lang === 'php' || lang === 'bash') && c === '$') { m = /^\$[\w{]+}?/.exec(code.slice(i, i + 40)); if (m) { out += hlTag('v', m[0]); i += m[0].length; continue; } }
      m = /^[A-Za-z_$][\w$]*/.exec(code.slice(i, i + 60));
      if (m) {
        var wd = m[0], key = isSql ? wd.toLowerCase() : wd, after = code.slice(i + wd.length, i + wd.length + 1);
        if (kw[key]) out += hlTag('k', wd); else if (after === '(') out += hlTag('f', wd); else if (/^[A-Z]/.test(wd) && lang !== 'sql') out += hlTag('t', wd); else out += escHtml(wd);
        i += wd.length; continue;
      }
      out += escHtml(c); i++;
    }
    return out;
  }
  function codeLang(el) { var l = el.getAttribute('data-lang'); if (l) return l; var c = (el.querySelector('code') || el).className || ''; var m = /(?:language|lang)-([\w-]+)/.exec(c); return m ? m[1] : ''; }
  register('[data-vx-code]', function (pre) {
    if (pre.classList.contains('vx-code-done')) return;
    var codeEl = pre.tagName === 'PRE' ? (pre.querySelector('code') || pre) : pre, lang = codeLang(pre);
    var src = codeEl.textContent.replace(/^\n/, '').replace(/\s+$/, '');
    var ind = Math.min.apply(null, src.split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return l.match(/^\s*/)[0].length; }));
    if (ind > 0 && isFinite(ind)) src = src.split('\n').map(function (l) { return l.slice(ind); }).join('\n');
    var html = highlight(src, lang);
    if (pre.hasAttribute('data-lines')) html = html.split('\n').map(function (l) { return '<span class="vx-ln">' + (l || ' ') + '</span>'; }).join('');
    codeEl.innerHTML = html; pre.classList.add('vx-hl', 'vx-code-done'); if (pre.hasAttribute('data-lines')) pre.classList.add('vx-code-lines');
    if (lang) pre.setAttribute('data-lang', lang);
    if (pre.hasAttribute('data-copy')) {
      var wrap = h('div', { class: 'vx-code-wrap' }); pre.parentNode.insertBefore(wrap, pre); wrap.appendChild(pre);
      var b = h('button', { type: 'button', class: 'vx-code-copy', 'aria-label': 'Copy code', text: 'Copy' });
      b.addEventListener('click', function () { var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1400); }; if (navigator.clipboard) navigator.clipboard.writeText(src).then(done, done); else done(); });
      wrap.appendChild(b);
    }
  });

  // ---------------- code editor ----------------
  register('textarea[data-vx-codeedit]', function (ta) {
    var lang = ta.getAttribute('data-lang') || 'js', lines = ta.hasAttribute('data-lines');
    var wrap = h('div', { class: 'vx-codeedit' + (lines ? ' has-lines' : '') }), gut = lines ? h('div', { class: 'vx-codeedit-gutter', 'aria-hidden': 'true' }) : null;
    var pre = h('pre', { class: 'vx-codeedit-hl', 'aria-hidden': 'true' }), code = h('code'); pre.appendChild(code);
    ta.parentNode.insertBefore(wrap, ta); if (gut) wrap.appendChild(gut); wrap.appendChild(pre); wrap.appendChild(ta); ta.classList.add('vx-codeedit-ta');
    ta.spellcheck = false; ta.setAttribute('autocapitalize', 'off'); ta.setAttribute('autocomplete', 'off'); ta.wrap = 'off';
    var TAB = '  ';
    function paint() {
      var v = ta.value; code.innerHTML = highlight(v, lang) + '\n';
      if (gut) { var n = v.split('\n').length, s = ''; for (var i = 1; i <= n; i++) s += i + '\n'; gut.textContent = s; }
      sync();
    }
    function sync() { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; if (gut) gut.scrollTop = ta.scrollTop; }
    function ins(txt, selStart, selEnd) { ta.focus(); if (!doc.execCommand || !doc.execCommand('insertText', false, txt)) { var s = ta.selectionStart; ta.setRangeText(txt, s, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input', { bubbles: true })); } if (selStart !== undefined) ta.setSelectionRange(selStart, selEnd === undefined ? selStart : selEnd); }
    var pairs = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
    ta.addEventListener('keydown', function (e) {
      if (e.isComposing) return;
      var s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
      if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (s !== en && v.slice(s, en).indexOf('\n') > -1) {
          var ls = v.lastIndexOf('\n', s - 1) + 1, block = v.slice(ls, en), res = e.shiftKey ? block.replace(/^( {1,2}|\t)/gm, '') : block.replace(/^/gm, TAB);
          ta.setSelectionRange(ls, en); ins(res); ta.setSelectionRange(ls, ls + res.length);
        } else if (e.shiftKey) { var ls2 = v.lastIndexOf('\n', s - 1) + 1, m = /^( {1,2}|\t)/.exec(v.slice(ls2)); if (m) { ta.setSelectionRange(ls2, ls2 + m[0].length); ins(''); } }
        else ins(TAB);
      } else if (e.key === 'Enter') {
        var ls3 = v.lastIndexOf('\n', s - 1) + 1, indent = /^[ \t]*/.exec(v.slice(ls3, s))[0], prev = v.slice(ls3, s).trim().slice(-1), nxt = v.charAt(en);
        e.preventDefault();
        if ((prev === '{' || prev === '(' || prev === '[') && (nxt === '}' || nxt === ')' || nxt === ']')) { ins('\n' + indent + TAB + '\n' + indent); var pos = s + 1 + indent.length + TAB.length; ta.setSelectionRange(pos, pos); }
        else ins('\n' + indent + (prev === '{' || prev === ':' || prev === '(' ? TAB : ''));
      } else if (pairs[e.key] && !e.ctrlKey && !e.metaKey) {
        if (s !== en) { e.preventDefault(); var sel = v.slice(s, en); ins(e.key + sel + pairs[e.key]); ta.setSelectionRange(s + 1, s + 1 + sel.length); }
        else if ((e.key === '"' || e.key === "'" || e.key === '`') && (v.charAt(s) === e.key)) { e.preventDefault(); ta.setSelectionRange(s + 1, s + 1); }
        else if (!/[\w]/.test(v.charAt(s - 1) || ' ') || e.key === '(' || e.key === '[' || e.key === '{') { if (!/\w/.test(v.charAt(s))) { e.preventDefault(); ins(e.key + pairs[e.key]); ta.setSelectionRange(s + 1, s + 1); } }
      } else if ((e.key === ')' || e.key === ']' || e.key === '}') && v.charAt(s) === e.key && s === en) { e.preventDefault(); ta.setSelectionRange(s + 1, s + 1); }
      else if (e.key === '/' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault(); var c = lang === 'py' || lang === 'bash' || lang === 'yaml' ? '# ' : lang === 'sql' ? '-- ' : '// ';
        var a = v.lastIndexOf('\n', s - 1) + 1, bEnd = v.indexOf('\n', en); bEnd = bEnd < 0 ? v.length : bEnd, blk = v.slice(a, bEnd), all = blk.split('\n').every(function (l) { return !l.trim() || l.trim().indexOf(c.trim()) === 0; });
        var r = blk.split('\n').map(function (l) { return all ? l.replace(c, '').replace(c.trim(), '') : (l.trim() ? l.replace(/^(\s*)/, '$1' + c) : l); }).join('\n');
        ta.setSelectionRange(a, bEnd); ins(r); ta.setSelectionRange(a, a + r.length);
      }
    });
    ta.addEventListener('input', function () { paint(); emit(ta, 'vx:code', { value: ta.value }); });
    ta.addEventListener('scroll', sync);
    paint();
    var api = { get value() { return ta.value; }, set value(x) { ta.value = x; paint(); }, setLang: function (l) { lang = l; paint(); } };
    ta.__vxCodeEdit = api;
    return function () { if (wrap.parentNode) { wrap.parentNode.insertBefore(ta, wrap); wrap.remove(); } };
  });

  // ---------------- markdown element ----------------
  register('[data-vx-md]', function (el) {
    var src = el.hasAttribute('data-src') ? null : el.textContent.replace(/^\n/, ''), ind = Math.min.apply(null, (src || '').split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return l.match(/^\s*/)[0].length; }));
    function put(t) { if (isFinite(ind) && ind > 0) t = t.split('\n').map(function (l) { return l.slice(ind); }).join('\n'); el.innerHTML = sanitize(mdToHtml(t)); el.classList.add('vx-md'); $$('pre code', el).forEach(function (c) { var m = /lang(?:uage)?-(\w+)/.exec(c.className); c.parentNode.setAttribute('data-vx-code', ''); if (m) c.parentNode.setAttribute('data-lang', m[1]); }); init(el); }
    if (src !== null) put(src);
    else fetch(el.getAttribute('data-src'), { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (t) { ind = 0; put(t); });
  });

  // ---------------- smooth scrolling (opt in on <html>) ----------------
  (function () {
    if (!doc.documentElement.hasAttribute('data-vx-smooth') || RMq() || (root.matchMedia && root.matchMedia('(pointer:coarse)').matches)) return;
    var target = root.scrollY, cur = root.scrollY, raf = 0, ease = parseFloat(doc.documentElement.getAttribute('data-vx-smooth')) || 0.12;
    function max() { return doc.documentElement.scrollHeight - root.innerHeight; }
    function step() { cur += (target - cur) * ease; if (Math.abs(target - cur) < 0.4) { cur = target; raf = 0; root.scrollTo(0, cur); return; } root.scrollTo(0, cur); raf = requestAnimationFrame(step); }
    function innerScroller(n) { while (n && n !== doc.body && n !== doc.documentElement) { if (n.nodeType === 1) { var st = getComputedStyle(n); if (/(auto|scroll)/.test(st.overflowY) && n.scrollHeight > n.clientHeight + 1) return true; } n = n.parentNode; } return false; }
    root.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.defaultPrevented || e.deltaMode !== 0 && e.deltaMode !== 1 || innerScroller(e.target)) return;
      e.preventDefault(); if (!raf) { cur = root.scrollY; target = cur; }
      target = Math.max(0, Math.min(max(), target + e.deltaY * (e.deltaMode === 1 ? 32 : 1))); if (!raf) raf = requestAnimationFrame(step);
    }, { passive: false });
    root.addEventListener('keydown', function () { target = root.scrollY; cur = target; });
  })();

  // =========================================================================
  // MEDIA, LAYOUT AND DATA KITS
  //   video/audio[data-vx-player]       styled player (play, seek, volume, speed, captions, fullscreen, picture-in-picture)
  //   data-vx-grid [data-persist=key]   dashboard grid: drag widgets to reorder, drag the corner to resize
  //   data-vx-masonry [data-cols|data-min=220] [data-gap=16]    masonry columns
  //   data-vx-gestures   emits vx:swipe / vx:tap / vx:doubletap / vx:longpress / vx:pinch     VXPro.gesture(el, handlers)
  //   data-vx-map data-lat data-lng data-zoom data-markers='[...]'   map with OpenStreetMap-style tiles
  //   data-vx-pdf data-src      PDF viewer shell (uses the browser's own PDF engine)
  //   data-vx-export=csv|xls|json|html|png|print data-target=#el     VXPro.exporter(el, 'csv', 'name')
  //   VXPro.animate(targets, props, opts)  /  VXPro.timeline()        small animation engine on the Web Animations API
  // =========================================================================

  // ---------------- media player ----------------
  function fmtT(s) { if (!isFinite(s)) return '0:00'; s = Math.max(0, Math.floor(s)); var m = Math.floor(s / 60), x = s % 60, hr = Math.floor(m / 60); if (hr) { m = m % 60; return hr + ':' + pad(m) + ':' + pad(x); } return m + ':' + pad(x); }
  register('video[data-vx-player], audio[data-vx-player]', function (m) {
    var isVideo = m.tagName === 'VIDEO'; m.controls = false; m.removeAttribute('controls');
    var wrap = h('div', { class: 'vx-player' + (isVideo ? '' : ' is-audio'), tabindex: '0', role: 'group', 'aria-label': m.getAttribute('aria-label') || (isVideo ? 'Video player' : 'Audio player') });
    m.parentNode.insertBefore(wrap, m); wrap.appendChild(m);
    var big = isVideo ? h('button', { type: 'button', class: 'vx-player-big', 'aria-label': 'Play' }) : null;
    var bPlay = h('button', { type: 'button', class: 'vx-player-btn', 'aria-label': 'Play', html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>' });
    var cur = h('span', { class: 'vx-player-time', text: '0:00' }), dur = h('span', { class: 'vx-player-time', text: '0:00' });
    var seek = h('input', { type: 'range', class: 'vx-player-seek', min: 0, max: 1000, value: 0, step: 1, 'aria-label': 'Seek' });
    var bMute = h('button', { type: 'button', class: 'vx-player-btn', 'aria-label': 'Mute', html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z"/></svg>' });
    var vol = h('input', { type: 'range', class: 'vx-player-vol', min: 0, max: 1, step: 0.05, value: 1, 'aria-label': 'Volume' });
    var spd = h('button', { type: 'button', class: 'vx-player-btn vx-player-speed', 'aria-label': 'Playback speed', text: '1×' });
    var bPip = isVideo && doc.pictureInPictureEnabled ? h('button', { type: 'button', class: 'vx-player-btn', 'aria-label': 'Picture in picture', html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M19 7H5v10h14V7zm2-2v14H3V5h18zm-4 6h-5v4h5v-4z"/></svg>' }) : null;
    var bFs = isVideo ? h('button', { type: 'button', class: 'vx-player-btn', 'aria-label': 'Fullscreen', html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>' }) : null;
    var bar = h('div', { class: 'vx-player-bar' }, [bPlay, cur, seek, dur, bMute, vol, spd, bPip, bFs]);
    if (big) wrap.appendChild(big); wrap.appendChild(bar);
    var P = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>', Q = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';
    function toggle() { if (m.paused) { var p = m.play(); if (p && p.catch) p.catch(function () {}); } else m.pause(); }
    function sync() { var pl = !m.paused && !m.ended; wrap.classList.toggle('is-playing', pl); bPlay.innerHTML = pl ? Q : P; bPlay.setAttribute('aria-label', pl ? 'Pause' : 'Play'); if (big) big.setAttribute('aria-label', pl ? 'Pause' : 'Play'); }
    bPlay.addEventListener('click', toggle); if (big) big.addEventListener('click', toggle); if (isVideo) m.addEventListener('click', toggle);
    ['play', 'pause', 'ended'].forEach(function (ev) { m.addEventListener(ev, sync); });
    m.addEventListener('timeupdate', function () { if (!seek.__drag) seek.value = m.duration ? m.currentTime / m.duration * 1000 : 0; cur.textContent = fmtT(m.currentTime); seek.style.setProperty('--p', (seek.value / 10) + '%'); });
    m.addEventListener('loadedmetadata', function () { dur.textContent = fmtT(m.duration); });
    m.addEventListener('progress', function () { try { if (m.buffered.length) wrap.style.setProperty('--vx-buf', (m.buffered.end(m.buffered.length - 1) / (m.duration || 1) * 100) + '%'); } catch (e) {} });
    seek.addEventListener('input', function () { seek.__drag = 1; if (m.duration) m.currentTime = seek.value / 1000 * m.duration; });
    seek.addEventListener('change', function () { seek.__drag = 0; });
    vol.addEventListener('input', function () { m.volume = +vol.value; m.muted = m.volume === 0; });
    bMute.addEventListener('click', function () { m.muted = !m.muted; bMute.setAttribute('aria-pressed', m.muted); wrap.classList.toggle('is-muted', m.muted); });
    var speeds = [1, 1.25, 1.5, 2, 0.5, 0.75], si = 0; spd.addEventListener('click', function () { si = (si + 1) % speeds.length; m.playbackRate = speeds[si]; spd.textContent = speeds[si] + '×'; });
    if (bPip) bPip.addEventListener('click', function () { if (doc.pictureInPictureElement) doc.exitPictureInPicture(); else m.requestPictureInPicture && m.requestPictureInPicture(); });
    if (bFs) bFs.addEventListener('click', function () { if (doc.fullscreenElement) doc.exitFullscreen(); else if (wrap.requestFullscreen) wrap.requestFullscreen(); });
    wrap.addEventListener('keydown', function (e) {
      if (e.target.tagName === 'INPUT' && e.key !== 'm' && e.key !== 'f') return;
      var k = e.key, used = true;
      if (k === ' ' || k === 'k') { if (e.target.tagName === 'BUTTON' && k === ' ') return; toggle(); }
      else if (k === 'ArrowRight') m.currentTime = Math.min(m.duration || 0, m.currentTime + 5);
      else if (k === 'ArrowLeft') m.currentTime = Math.max(0, m.currentTime - 5);
      else if (k === 'ArrowUp') { m.volume = Math.min(1, m.volume + 0.1); vol.value = m.volume; }
      else if (k === 'ArrowDown') { m.volume = Math.max(0, m.volume - 0.1); vol.value = m.volume; }
      else if (k === 'm') bMute.click(); else if (k === 'f' && bFs) bFs.click(); else used = false;
      if (used) e.preventDefault();
    });
    var hideT = 0; wrap.addEventListener('pointermove', function () { wrap.classList.add('is-active'); clearTimeout(hideT); hideT = setTimeout(function () { wrap.classList.remove('is-active'); }, 2200); });
    sync(); if (m.readyState > 0) { dur.textContent = fmtT(m.duration); }
  });

  // ---------------- dashboard grid ----------------
  register('[data-vx-grid]', function (g) {
    var persist = g.getAttribute('data-persist'), unit = parseFloat(g.getAttribute('data-row')) || 80, cols = parseInt(g.getAttribute('data-cols'), 10) || 12, gap = parseFloat(g.getAttribute('data-gap'));
    g.classList.add('vx-grid-board'); g.style.setProperty('--vx-gc', cols); g.style.setProperty('--vx-gr', unit + 'px'); if (!isNaN(gap)) g.style.setProperty('--vx-gg', gap + 'px');
    function items() { return [].slice.call(g.children).filter(function (c) { return c.classList.contains('vx-widget'); }); }
    function span(w) { w.style.gridColumn = 'span ' + Math.min(cols, Math.max(1, +w.getAttribute('data-w') || 4)); w.style.gridRow = 'span ' + Math.max(1, +w.getAttribute('data-h') || 2); }
    function ids() { return items().map(function (w, i) { return w.id || w.getAttribute('data-id') || ('w' + i); }); }
    function save() { if (!persist) return; try { localStorage.setItem('vx-grid-' + persist, JSON.stringify(items().map(function (w, i) { return { id: ids()[i], w: +w.getAttribute('data-w') || 4, h: +w.getAttribute('data-h') || 2 }; }))); } catch (e) {} }
    function load() {
      if (!persist) return; var d; try { d = JSON.parse(localStorage.getItem('vx-grid-' + persist) || 'null'); } catch (e) {} if (!d) return;
      var by = {}; items().forEach(function (w, i) { by[ids()[i]] = w; });
      d.forEach(function (o) { var w = by[o.id]; if (!w) return; w.setAttribute('data-w', o.w); w.setAttribute('data-h', o.h); g.appendChild(w); });
    }
    function prep(w) {
      if (w.__vxGw) return; w.__vxGw = 1; span(w); w.tabIndex = 0;
      if (!w.hasAttribute('data-fixed')) {
        w.classList.add('is-movable');
        if (!$('.vx-widget-resize', w)) w.appendChild(h('span', { class: 'vx-widget-resize', 'aria-hidden': 'true' }));
      }
    }
    load(); items().forEach(prep);
    var drag = null;
    g.addEventListener('pointerdown', function (e) {
      var w = e.target.closest('.vx-widget'); if (!w || w.parentNode !== g || w.hasAttribute('data-fixed') || e.button > 0) return;
      var rs = e.target.closest('.vx-widget-resize'), hd = $('.vx-widget-handle', w);
      if (!rs && hd && !e.target.closest('.vx-widget-handle')) return;
      if (!rs && e.target.closest('a,button,input,select,textarea,[contenteditable]') && !e.target.closest('.vx-widget-handle')) return;
      e.preventDefault(); var r = w.getBoundingClientRect(), gr = g.getBoundingClientRect();
      drag = { w: w, mode: rs ? 'size' : 'move', sx: e.clientX, sy: e.clientY, ow: +w.getAttribute('data-w') || 4, oh: +w.getAttribute('data-h') || 2, cw: (gr.width) / cols, id: e.pointerId, r: r };
      w.classList.add('is-dragging'); try { w.setPointerCapture(e.pointerId); } catch (x) {}
    });
    g.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (drag.mode === 'size') {
        var nw = Math.min(cols, Math.max(1, Math.round(drag.ow + dx / drag.cw))), nh = Math.max(1, Math.round(drag.oh + dy / (unit + 16)));
        if (nw !== +drag.w.getAttribute('data-w') || nh !== +drag.w.getAttribute('data-h')) { drag.w.setAttribute('data-w', nw); drag.w.setAttribute('data-h', nh); span(drag.w); }
      } else {
        drag.w.style.translate = dx + 'px ' + dy + 'px'; drag.w.style.zIndex = 5;
        var el = doc.elementsFromPoint(e.clientX, e.clientY).filter(function (n) { return n !== drag.w && n.classList && n.classList.contains('vx-widget') && n.parentNode === g; })[0];
        if (el && !el.hasAttribute('data-fixed')) {
          var before = drag.w.compareDocumentPosition(el) & 4;
          g.insertBefore(drag.w, before ? el.nextSibling : el);
          drag.w.style.translate = '0px 0px'; drag.sx = e.clientX; drag.sy = e.clientY;
        }
      }
    });
    function end(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return; var w = drag.w; w.classList.remove('is-dragging'); w.style.translate = ''; w.style.zIndex = '';
      try { w.releasePointerCapture(drag.id); } catch (x) {} var mode = drag.mode; drag = null; save(); emit(g, 'vx:grid', { action: mode === 'size' ? 'resize' : 'move', layout: items().map(function (it, i) { return { id: ids()[i], w: +it.getAttribute('data-w'), h: +it.getAttribute('data-h') }; }) });
    }
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    g.addEventListener('keydown', function (e) {
      var w = e.target.closest && e.target.closest('.vx-widget'); if (!w || w.parentNode !== g || w.hasAttribute('data-fixed') || e.target !== w) return;
      var list = items(), i = list.indexOf(w), k = e.key;
      if (e.altKey && (k === 'ArrowLeft' || k === 'ArrowUp') && i > 0) { g.insertBefore(w, list[i - 1]); w.focus(); save(); emit(g, 'vx:grid', { action: 'move' }); e.preventDefault(); }
      else if (e.altKey && (k === 'ArrowRight' || k === 'ArrowDown') && i < list.length - 1) { g.insertBefore(list[i + 1], w); w.focus(); save(); emit(g, 'vx:grid', { action: 'move' }); e.preventDefault(); }
      else if (e.shiftKey && (k === 'ArrowRight' || k === 'ArrowLeft')) { w.setAttribute('data-w', Math.min(cols, Math.max(1, (+w.getAttribute('data-w') || 4) + (k === 'ArrowRight' ? 1 : -1)))); span(w); save(); emit(g, 'vx:grid', { action: 'resize' }); e.preventDefault(); }
      else if (e.shiftKey && (k === 'ArrowDown' || k === 'ArrowUp')) { w.setAttribute('data-h', Math.max(1, (+w.getAttribute('data-h') || 2) + (k === 'ArrowDown' ? 1 : -1))); span(w); save(); emit(g, 'vx:grid', { action: 'resize' }); e.preventDefault(); }
    });
    var mo = new MutationObserver(function () { items().forEach(prep); }); mo.observe(g, { childList: true });
    g.__vxGrid = { reset: function () { try { localStorage.removeItem('vx-grid-' + persist); } catch (e) {} }, layout: function () { return items().map(function (it, i) { return { id: ids()[i], w: +it.getAttribute('data-w'), h: +it.getAttribute('data-h') }; }); } };
    return function () { mo.disconnect(); };
  });

  // ---------------- masonry ----------------
  register('[data-vx-masonry]', function (el) {
    var gap = parseFloat(el.getAttribute('data-gap')); if (isNaN(gap)) gap = 16;
    el.classList.add('vx-masonry'); el.style.setProperty('--vx-mg', gap + 'px');
    function lay() {
      var min = parseFloat(el.getAttribute('data-min')) || 220, fixed = parseInt(el.getAttribute('data-cols'), 10), w = el.clientWidth;
      var cols = fixed || Math.max(1, Math.floor((w + gap) / (min + gap))); el.style.setProperty('--vx-mc', cols);
      [].slice.call(el.children).forEach(function (c) { c.style.gridRowEnd = ''; var hgt = c.getBoundingClientRect().height; c.style.gridRowEnd = 'span ' + Math.max(1, Math.ceil((hgt + gap) / (1 + 0))); });
    }
    var ro = root.ResizeObserver ? new ResizeObserver(function () { lay(); }) : null;
    function watch() { if (ro) { ro.disconnect(); ro.observe(el); [].slice.call(el.children).forEach(function (c) { ro.observe(c); }); } }
    el.addEventListener('load', lay, true); var mo = new MutationObserver(function () { watch(); lay(); }); mo.observe(el, { childList: true });
    watch(); lay(); if (!ro) root.addEventListener('resize', lay);
    return function () { if (ro) ro.disconnect(); mo.disconnect(); root.removeEventListener('resize', lay); };
  });

  // ---------------- gestures ----------------
  function gesture(el, o) {
    o = o || {}; var pts = {}, start = null, lpT = 0, lastTap = 0, pinch0 = 0, moved = false;
    function dist() { var k = Object.keys(pts); if (k.length < 2) return 0; var a = pts[k[0]], b = pts[k[1]]; return Math.hypot(a.x - b.x, a.y - b.y); }
    function down(e) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }; moved = false;
      if (Object.keys(pts).length === 1) { start = { x: e.clientX, y: e.clientY, t: Date.now() }; clearTimeout(lpT); lpT = setTimeout(function () { if (!moved && start) { start = null; o.longpress && o.longpress({ x: e.clientX, y: e.clientY, target: e.target }); } }, o.longpressMs || 520); }
      else if (Object.keys(pts).length === 2) { pinch0 = dist(); clearTimeout(lpT); start = null; }
    }
    function move(e) {
      if (!pts[e.pointerId]) return; pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) { moved = true; clearTimeout(lpT); }
      if (Object.keys(pts).length === 2 && pinch0 && o.pinch) { o.pinch({ scale: dist() / pinch0 }); }
    }
    function up(e) {
      var wasPinch = Object.keys(pts).length === 2; delete pts[e.pointerId]; clearTimeout(lpT);
      if (wasPinch) { pinch0 = 0; return; }
      if (!start) return; var dx = e.clientX - start.x, dy = e.clientY - start.y, dt = Date.now() - start.t, ax = Math.abs(dx), ay = Math.abs(dy), s = start; start = null;
      var min = o.swipeMin || 40;
      if (Math.max(ax, ay) >= min && dt < (o.swipeMs || 700)) { var dir = ax > ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); o.swipe && o.swipe({ direction: dir, dx: dx, dy: dy, velocity: Math.max(ax, ay) / Math.max(dt, 1), target: e.target }); return; }
      if (Math.max(ax, ay) < 10 && dt < 400) {
        var now = Date.now(); if (now - lastTap < 320) { lastTap = 0; o.doubletap && o.doubletap({ x: e.clientX, y: e.clientY, target: e.target }); } else { lastTap = now; o.tap && o.tap({ x: e.clientX, y: e.clientY, target: e.target }); }
      }
    }
    function cancel(e) { delete pts[e.pointerId]; clearTimeout(lpT); start = null; }
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', cancel);
    if (o.pinch) el.style.touchAction = el.style.touchAction || 'pan-x pan-y';
    return function () { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', cancel); clearTimeout(lpT); };
  }
  register('[data-vx-gestures]', function (el) {
    return gesture(el, {
      swipe: function (d) { emit(el, 'vx:swipe', d); }, tap: function (d) { emit(el, 'vx:tap', d); }, doubletap: function (d) { emit(el, 'vx:doubletap', d); },
      longpress: function (d) { emit(el, 'vx:longpress', d); }, pinch: function (d) { emit(el, 'vx:pinch', d); }
    });
  });

  // ---------------- map ----------------
  register('[data-vx-map]', function (el) {
    var TS = 256, tiles = el.getAttribute('data-tiles') || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attrib = el.getAttribute('data-attribution') || '&copy; OpenStreetMap contributors';
    var minZ = +el.getAttribute('data-min-zoom') || 1, maxZ = +el.getAttribute('data-max-zoom') || 18;
    var lat = parseFloat(el.getAttribute('data-lat')), lng = parseFloat(el.getAttribute('data-lng')), z = parseInt(el.getAttribute('data-zoom'), 10);
    if (isNaN(lat)) lat = 3.139; if (isNaN(lng)) lng = 101.6869; if (isNaN(z)) z = 12;
    el.classList.add('vx-map'); el.tabIndex = 0; el.setAttribute('role', 'application'); if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', 'Map. Drag to move, plus and minus to zoom.');
    var pane = h('div', { class: 'vx-map-tiles' }), mk = h('div', { class: 'vx-map-markers' }), ctrl = h('div', { class: 'vx-map-ctrl' }), at = h('div', { class: 'vx-map-attr', html: attrib });
    var bIn = h('button', { type: 'button', 'aria-label': 'Zoom in', text: '+' }), bOut = h('button', { type: 'button', 'aria-label': 'Zoom out', text: '−' });
    ctrl.appendChild(bIn); ctrl.appendChild(bOut); el.appendChild(pane); el.appendChild(mk); el.appendChild(ctrl); el.appendChild(at);
    var markers = [], popup = null, cache = {};
    function lat2y(la, zz) { var s = Math.sin(la * Math.PI / 180); s = Math.min(Math.max(s, -0.9999), 0.9999); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TS * Math.pow(2, zz); }
    function lng2x(ln, zz) { return (ln + 180) / 360 * TS * Math.pow(2, zz); }
    function y2lat(y, zz) { var n = Math.PI - 2 * Math.PI * y / (TS * Math.pow(2, zz)); return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); }
    function x2lng(x, zz) { return x / (TS * Math.pow(2, zz)) * 360 - 180; }
    var cx = lng2x(lng, z), cy = lat2y(lat, z), raf = 0;
    function size() { return { w: el.clientWidth || 300, h: el.clientHeight || 300 }; }
    function render() {
      raf = 0; var s = size(), x0 = cx - s.w / 2, y0 = cy - s.h / 2, n = Math.pow(2, z), keep = {};
      var tx0 = Math.floor(x0 / TS), tx1 = Math.floor((x0 + s.w) / TS), ty0 = Math.max(0, Math.floor(y0 / TS)), ty1 = Math.min(n - 1, Math.floor((y0 + s.h) / TS));
      for (var tx = tx0; tx <= tx1; tx++) for (var ty = ty0; ty <= ty1; ty++) {
        var wx = ((tx % n) + n) % n, key = z + '/' + tx + '/' + ty, im = cache[key];
        if (!im) { im = new Image(); im.className = 'vx-map-tile'; im.alt = ''; im.draggable = false; im.decoding = 'async'; im.referrerPolicy = 'strict-origin-when-cross-origin'; im.src = tiles.replace('{z}', z).replace('{x}', wx).replace('{y}', ty).replace('{s}', 'abc'[(wx + ty) % 3]); pane.appendChild(im); cache[key] = im; }
        im.style.transform = 'translate(' + Math.round(tx * TS - x0) + 'px,' + Math.round(ty * TS - y0) + 'px)'; keep[key] = 1;
      }
      Object.keys(cache).forEach(function (k) { if (!keep[k]) { cache[k].remove(); delete cache[k]; } });
      markers.forEach(function (m) { var px = lng2x(m.lng, z) - x0, py = lat2y(m.lat, z) - y0; m.el.style.transform = 'translate(' + px + 'px,' + py + 'px)'; });
      if (popup) { var pm = popup.m, qx = lng2x(pm.lng, z) - x0, qy = lat2y(pm.lat, z) - y0; popup.el.style.transform = 'translate(' + qx + 'px,' + (qy - 38) + 'px)'; }
      bIn.disabled = z >= maxZ; bOut.disabled = z <= minZ;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(render); }
    function setView(la, ln, zz) { if (zz !== undefined) z = Math.max(minZ, Math.min(maxZ, Math.round(zz))); cx = lng2x(ln, z); cy = lat2y(la, z); kick(); fire(); }
    function zoomAt(dz, px, py) {
      var nz = Math.max(minZ, Math.min(maxZ, z + dz)); if (nz === z) return; var s = size(); px = px === undefined ? s.w / 2 : px; py = py === undefined ? s.h / 2 : py;
      var gx = cx - s.w / 2 + px, gy = cy - s.h / 2 + py, f = Math.pow(2, nz - z); z = nz; cx = gx * f - px + s.w / 2; cy = gy * f - py + s.h / 2; kick(); fire();
    }
    function fire() { emit(el, 'vx:map', { lat: y2lat(cy, z), lng: x2lng(cx, z), zoom: z }); }
    function clearPopup() { if (popup) { popup.el.remove(); popup = null; } }
    function addMarker(o) {
      var m = { lat: +o.lat, lng: +o.lng, title: o.title || '', popup: o.popup || '', el: h('button', { type: 'button', class: 'vx-map-pin', 'aria-label': o.title || 'Marker', style: o.color ? '--pin:' + o.color : null, html: '<svg viewBox="0 0 24 32" width="26" height="34" aria-hidden="true"><path d="M12 0C5.4 0 0 5.2 0 11.7 0 20 12 32 12 32s12-12 12-20.3C24 5.2 18.6 0 12 0z" fill="currentColor"/><circle cx="12" cy="11.5" r="4.2" fill="#fff"/></svg>' }) };
      m.el.addEventListener('click', function (e) { e.stopPropagation(); clearPopup(); if (m.popup || m.title) { var pe = h('div', { class: 'vx-map-popup', role: 'dialog' }); pe.innerHTML = sanitize(m.popup || ('<strong>' + escHtml(m.title) + '</strong>')); mk.appendChild(pe); popup = { el: pe, m: m }; kick(); } emit(el, 'vx:marker', { marker: o }); });
      mk.appendChild(m.el); markers.push(m); kick(); return m;
    }
    json(el.getAttribute('data-markers'), []).forEach(addMarker);
    var drag = null;
    el.addEventListener('pointerdown', function (e) { if (e.target.closest('.vx-map-ctrl,.vx-map-pin,.vx-map-popup,.vx-map-attr a')) return; drag = { x: e.clientX, y: e.clientY, cx: cx, cy: cy, id: e.pointerId, moved: false }; try { el.setPointerCapture(e.pointerId); } catch (x) {} el.classList.add('is-grab'); });
    el.addEventListener('pointermove', function (e) { if (!drag || e.pointerId !== drag.id) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true; cx = drag.cx - dx; cy = drag.cy - dy; kick(); });
    function endDrag(e) { if (!drag || e.pointerId !== drag.id) return; var mv = drag.moved; drag = null; el.classList.remove('is-grab'); if (mv) fire(); else clearPopup(); }
    el.addEventListener('pointerup', endDrag); el.addEventListener('pointercancel', endDrag);
    el.addEventListener('dblclick', function (e) { if (e.target.closest('.vx-map-ctrl,.vx-map-pin')) return; var r = el.getBoundingClientRect(); zoomAt(1, e.clientX - r.left, e.clientY - r.top); });
    var wt = 0; el.addEventListener('wheel', function (e) { if (!e.ctrlKey && !el.hasAttribute('data-wheel')) return; e.preventDefault(); var now = Date.now(); if (now - wt < 220) return; wt = now; var r = el.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1 : -1, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    bIn.addEventListener('click', function () { zoomAt(1); }); bOut.addEventListener('click', function () { zoomAt(-1); });
    el.addEventListener('keydown', function (e) { var st = 60, k = e.key; if (k === 'ArrowLeft') cx -= st; else if (k === 'ArrowRight') cx += st; else if (k === 'ArrowUp') cy -= st; else if (k === 'ArrowDown') cy += st; else if (k === '+' || k === '=') { zoomAt(1); return; } else if (k === '-') { zoomAt(-1); return; } else if (k === 'Escape') { clearPopup(); return; } else return; e.preventDefault(); kick(); });
    var ro = root.ResizeObserver ? new ResizeObserver(kick) : null; if (ro) ro.observe(el);
    el.__vxMap = {
      setView: setView, zoomIn: function () { zoomAt(1); }, zoomOut: function () { zoomAt(-1); }, addMarker: addMarker, clearMarkers: function () { markers.forEach(function (m) { m.el.remove(); }); markers = []; clearPopup(); },
      center: function () { return { lat: y2lat(cy, z), lng: x2lng(cx, z), zoom: z }; },
      fitBounds: function (list) { if (!list || !list.length) return; var s = size(), la0 = 90, la1 = -90, ln0 = 180, ln1 = -180; list.forEach(function (p) { la0 = Math.min(la0, p.lat); la1 = Math.max(la1, p.lat); ln0 = Math.min(ln0, p.lng); ln1 = Math.max(ln1, p.lng); }); var zz = maxZ; while (zz > minZ && (Math.abs(lng2x(ln1, zz) - lng2x(ln0, zz)) > s.w - 80 || Math.abs(lat2y(la0, zz) - lat2y(la1, zz)) > s.h - 80)) zz--; setView((la0 + la1) / 2, (ln0 + ln1) / 2, zz); }
    };
    if (el.hasAttribute('data-fit') && markers.length > 1) el.__vxMap.fitBounds(markers); else render();
    return function () { if (ro) ro.disconnect(); };
  });

  // ---------------- PDF viewer shell ----------------
  register('[data-vx-pdf]', function (el) {
    var src = el.getAttribute('data-src') || el.getAttribute('data-vx-pdf'); if (!src) return;
    var page = 1, zoom = 'page-width', frame = h('iframe', { class: 'vx-pdf-frame', title: el.getAttribute('aria-label') || 'PDF document', loading: 'lazy' });
    var pg = h('input', { type: 'number', min: 1, value: 1, 'aria-label': 'Page', class: 'vx-pdf-page' });
    var zs = h('select', { 'aria-label': 'Zoom', class: 'vx-pdf-zoom' }, [['page-width', 'Fit width'], ['page-fit', 'Fit page'], ['75', '75%'], ['100', '100%'], ['150', '150%'], ['200', '200%']].map(function (o) { return h('option', { value: o[0], text: o[1] }); }));
    var bp = h('button', { type: 'button', 'aria-label': 'Previous page', text: '‹' }), bn = h('button', { type: 'button', 'aria-label': 'Next page', text: '›' });
    var dl = h('a', { class: 'vx-pdf-dl', href: src, download: '', text: 'Download' }), op = h('a', { class: 'vx-pdf-dl', href: src, target: '_blank', rel: 'noopener', text: 'Open' });
    var bar = h('div', { class: 'vx-pdf-bar' }, [bp, pg, bn, zs, h('span', { class: 'vx-pdf-sp' }), dl, op]);
    el.classList.add('vx-pdf'); el.appendChild(bar); el.appendChild(frame);
    function go() { frame.src = src.split('#')[0] + '#page=' + page + '&zoom=' + zoom + '&toolbar=0&navpanes=0'; emit(el, 'vx:pdf', { page: page, zoom: zoom }); }
    bp.addEventListener('click', function () { page = Math.max(1, page - 1); pg.value = page; go(); }); bn.addEventListener('click', function () { page++; pg.value = page; go(); });
    pg.addEventListener('change', function () { page = Math.max(1, parseInt(pg.value, 10) || 1); go(); }); zs.addEventListener('change', function () { zoom = zs.value; go(); });
    go();
  });

  // ---------------- export (CSV, Excel, JSON, HTML, PNG, print) ----------------
  function tableRows(t) { return $$('tr', t).map(function (tr) { return $$('th,td', tr).map(function (c) { return (c.getAttribute('data-export') || c.textContent).replace(/\s+/g, ' ').trim(); }); }); }
  function csvCell(v) { v = String(v); return /[",\n\r;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function nodeToPng(node, name, scale) {
    scale = scale || 2; var r = node.getBoundingClientRect(), w = Math.ceil(r.width), hh = Math.ceil(r.height);
    var clone = node.cloneNode(true);
    (function copy(src, dst) { var cs = getComputedStyle(src), txt = ''; for (var i = 0; i < cs.length; i++) txt += cs[i] + ':' + cs.getPropertyValue(cs[i]) + ';'; dst.setAttribute('style', txt); for (var k = 0; k < src.children.length; k++) if (dst.children[k]) copy(src.children[k], dst.children[k]); })(node, clone);
    $$('script,iframe,video,audio,canvas', clone).forEach(function (n) { n.remove(); });
    var xml = new XMLSerializer().serializeToString(clone);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + hh + '"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">' + xml + '</div></foreignObject></svg>';
    return new Promise(function (res, rej) {
      var img = new Image(); img.onload = function () { var c = h('canvas'); c.width = w * scale; c.height = hh * scale; var x = c.getContext('2d'); x.scale(scale, scale); x.drawImage(img, 0, 0); c.toBlob(function (b) { if (!b) { rej(new Error('canvas blocked')); return; } var a = h('a', { href: URL.createObjectURL(b), download: name + '.png' }); doc.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); res(b); }, 'image/png'); };
      img.onerror = rej; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  function exporter(target, fmt, name) {
    var t = typeof target === 'string' ? $(target) : target; if (!t) return Promise.reject(new Error('no target'));
    name = name || t.getAttribute('data-filename') || 'export'; fmt = String(fmt).toLowerCase();
    var table = t.tagName === 'TABLE' ? t : $('table', t), rows = table ? tableRows(table) : [];
    if (fmt === 'csv') { download(name + '.csv', 'text/csv;charset=utf-8', '﻿' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n')); return Promise.resolve(); }
    if (fmt === 'json') { var hd = rows[0] || [], data = rows.slice(1).map(function (r) { var o = {}; r.forEach(function (v, i) { o[hd[i] || 'col' + (i + 1)] = v; }); return o; }); download(name + '.json', 'application/json', JSON.stringify(data, null, 2)); return Promise.resolve(); }
    if (fmt === 'xls' || fmt === 'excel') { var th = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1">' + rows.map(function (r, i) { return '<tr>' + r.map(function (c) { return '<' + (i ? 'td' : 'th') + '>' + escHtml(c) + '</' + (i ? 'td' : 'th') + '>'; }).join('') + '</tr>'; }).join('') + '</table></body></html>'; download(name + '.xls', 'application/vnd.ms-excel', th); return Promise.resolve(); }
    if (fmt === 'html') { download(name + '.html', 'text/html', '<!doctype html><meta charset="utf-8">' + t.outerHTML); return Promise.resolve(); }
    if (fmt === 'png') return nodeToPng(t, name);
    if (fmt === 'print' || fmt === 'pdf') { t.classList.add('vx-print-target'); doc.documentElement.classList.add('vx-printing'); var done = function () { t.classList.remove('vx-print-target'); doc.documentElement.classList.remove('vx-printing'); root.removeEventListener('afterprint', done); }; root.addEventListener('afterprint', done); setTimeout(function () { root.print(); }, 30); return Promise.resolve(); }
    return Promise.reject(new Error('unknown format ' + fmt));
  }
  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-vx-export]'); if (!b) return;
    e.preventDefault(); var fmt = b.getAttribute('data-vx-export'), sel = b.getAttribute('data-target');
    exporter(sel || b.closest('[data-exportable]') || 'table', fmt, b.getAttribute('data-filename')).then(function () { emit(b, 'vx:export', { format: fmt }); }, function (er) { emit(b, 'vx:export', { format: fmt, error: String(er) }); });
  });

  // ---------------- animate (Web Animations API) ----------------
  var EASE = { linear: 'linear', ease: 'ease', in: 'ease-in', out: 'ease-out', inout: 'ease-in-out', spring: 'cubic-bezier(.34,1.56,.64,1)', bounce: 'cubic-bezier(.68,-.55,.27,1.55)', smooth: 'cubic-bezier(.22,1,.36,1)' };
  var TRK = { x: 'translateX', y: 'translateY', z: 'translateZ', scale: 'scale', scaleX: 'scaleX', scaleY: 'scaleY', rotate: 'rotate', rotateX: 'rotateX', rotateY: 'rotateY', skewX: 'skewX', skewY: 'skewY' };
  var TUNIT = { x: 'px', y: 'px', z: 'px', rotate: 'deg', rotateX: 'deg', rotateY: 'deg', skewX: 'deg', skewY: 'deg' };
  function toEls(t) { return typeof t === 'string' ? $$(t) : t && t.nodeType ? [t] : t && t.length !== undefined ? [].slice.call(t) : []; }
  function animate(targets, props, opts) {
    opts = opts || {}; var els = toEls(targets), anims = [];
    var keys = Object.keys(props || {}), tkeys = keys.filter(function (k) { return TRK[k]; }), other = keys.filter(function (k) { return !TRK[k]; });
    var fromTo = function (v) { return Array.isArray(v) ? v : [undefined, v]; };
    els.forEach(function (el, i) {
      var f0 = {}, f1 = {}, ft = [], tt = [];
      other.forEach(function (k) { var a = fromTo(typeof props[k] === 'function' ? props[k](el, i) : props[k]); if (a[0] !== undefined) f0[k] = a[0]; f1[k] = a[a.length - 1]; });
      tkeys.forEach(function (k) { var a = fromTo(typeof props[k] === 'function' ? props[k](el, i) : props[k]), u = TUNIT[k] || ''; if (a[0] !== undefined) ft.push(TRK[k] + '(' + a[0] + (typeof a[0] === 'number' ? u : '') + ')'); tt.push(TRK[k] + '(' + a[a.length - 1] + (typeof a[a.length - 1] === 'number' ? u : '') + ')'); });
      if (tkeys.length) { if (ft.length) f0.transform = ft.join(' '); f1.transform = tt.join(' '); }
      var delay = typeof opts.delay === 'function' ? opts.delay(el, i) : (opts.delay || 0); if (opts.stagger) delay += (typeof opts.stagger === 'number' ? opts.stagger : opts.stagger.each || 60) * (opts.stagger.from === 'end' ? els.length - 1 - i : i);
      var kf = Object.keys(f0).length || ft.length ? [f0, f1] : [f1];
      if (RMq()) { Object.keys(f1).forEach(function (k) { el.style[k] = f1[k]; }); return; }
      var a = el.animate(kf, { duration: opts.duration === undefined ? 600 : opts.duration, delay: delay, easing: EASE[opts.easing] || opts.easing || 'ease-out', fill: opts.fill || 'both', iterations: opts.loop === true ? Infinity : (opts.loop || 1), direction: opts.alternate ? 'alternate' : 'normal' });
      anims.push(a);
    });
    var fin = Promise.all(anims.map(function (a) { return a.finished.catch(function () {}); }));
    return { animations: anims, finished: fin, then: function (f, r) { return fin.then(f, r); }, pause: function () { anims.forEach(function (a) { a.pause(); }); }, play: function () { anims.forEach(function (a) { a.play(); }); }, cancel: function () { anims.forEach(function (a) { a.cancel(); }); }, reverse: function () { anims.forEach(function (a) { a.reverse(); }); }, finish: function () { anims.forEach(function (a) { try { a.finish(); } catch (e) {} }); } };
  }
  function timeline() {
    var steps = [], tl = {
      add: function (t, p, o, at) { steps.push({ t: t, p: p, o: o, at: at }); return tl; },
      play: function () { var chain = Promise.resolve(), cursor = 0; steps.forEach(function (s) { chain = chain.then(function () { var o = Object.assign({}, s.o || {}); if (typeof s.at === 'number') o.delay = (o.delay || 0) + s.at; return animate(s.t, s.p, o).finished; }); }); return chain; }
    };
    return tl;
  }

  // Keep components alive in single-page apps (React, Vue, htmx, Turbo ...): mount what is added, clean up what is removed.
  var obs = null, pending = [], sched = 0;
  function inUi(n) { return !!(n.closest && n.closest('.vx-ui, .vx-editor-body, [data-vx-ignore]')); }
  function flushMutations() {
    sched = 0; var nodes = pending; pending = [];
    var tops = nodes.filter(function (n) { return n.isConnected && !nodes.some(function (o) { return o !== n && o.contains && o.contains(n); }); });
    tops.forEach(function (n) { if (!inUi(n)) init(n); });
    sweep();
  }
  function observe(on) {
    if (on === false) { if (obs) { obs.disconnect(); obs = null; } return; }
    if (obs || !root.MutationObserver) return;
    obs = new MutationObserver(function (list) {
      var any = false;
      list.forEach(function (m) {
        for (var i = 0; i < m.addedNodes.length; i++) { var n = m.addedNodes[i]; if (n.nodeType === 1) { pending.push(n); any = true; } }
        if (m.removedNodes.length) any = true;
      });
      if (any && !sched) sched = (root.requestAnimationFrame || root.setTimeout)(flushMutations, 16);
    });
    obs.observe(doc.documentElement, { childList: true, subtree: true });
  }
  function boot() { init(doc); observe(true); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
  root.VXPro = { fuzzy: fuzzy, highlight: highlight, md: function (t) { return sanitize(mdToHtml(t)); }, gesture: gesture, exporter: exporter, animate: animate, timeline: timeline, toPng: nodeToPng, support: SUP, place: vxPlace, stagger: stagger, tour: TOUR, reveal: vxReveal, checklist: checklist, color: COLOR, pwa: PWA, notify: NOTIFY, transition: transition, shortcuts: SC, radial: RADIAL_API, forms: FORMKIT, virtual: virtual, chart: chart, qr: qrMake, ajax: AJ, cleanFragment: cleanFragment, init: init, mount: init, destroy: sweep, observe: observe, sanitize: sanitize, closePopover: closePop, version: '0.4.0', i18n: I18N,
    editor: { use: function (fn) { EDITOR_PLUGINS.push(fn); }, mdToHtml: mdToHtml, htmlToMd: htmlToMd, diff: diffText, readability: readability, docxToHtml: docxToHtml },
    embeds: renderEmbeds, models: mountModels, diagrams: renderDiagrams, math: renderMath, mergeFields: mergeFields };
})(window);
