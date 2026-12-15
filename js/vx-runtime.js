/*!
 * vx-runtime.js - the browser runtime ("Browser runtime" distribution).
 *
 * `vx build` bundles vx-core.js + this file + your rules and tokens into dist/vx.runtime.js.
 * Include that one file in <head> and every utility class on the page works, including
 * classes added later by scripts. Meant for prototyping; use dist/vx.min.css in production.
 *
 *   <script src="vx.runtime.js"></script>
 *   <script src="vx.runtime.js" data-export></script>        shows an "Export CSS" button
 *
 * Script options (data attributes): data-export, data-manual (no automatic scanning)
 */
var currentScript = (typeof document !== 'undefined') ? document.currentScript : null;

var VX = (function () {
  'use strict';

  var cfg = null;
  var engine = null;
  var baseStyle = null;
  var utilStyle = null;
  var seen = new Set();
  var valid = new Set();
  var dirty = false;
  var observer = null;
  var options = {
    exportButton: !!(currentScript && currentScript.hasAttribute('data-export')),
    manual: !!(currentScript && currentScript.hasAttribute('data-manual'))
  };

  function addClasses(str) {
    if (!str) return;
    var parts = String(str).split(/\s+/);
    for (var i = 0; i < parts.length; i++) {
      var c = parts[i];
      if (c === '' || seen.has(c)) continue;
      seen.add(c);
      if (engine.isValid(c)) { valid.add(c); dirty = true; }
    }
  }

  function scanNode(node) {
    if (!node || node.nodeType !== 1) return;
    addClasses(node.getAttribute('class'));
    var list = node.querySelectorAll('[class]');
    for (var i = 0; i < list.length; i++) addClasses(list[i].getAttribute('class'));
  }

  function flush() {
    if (!dirty) return;
    dirty = false;
    utilStyle.textContent = engine.utilities(Array.from(valid), true);
    if (typeof CustomEvent === 'function') document.dispatchEvent(new CustomEvent('vx:update', { detail: { count: valid.size } }));
    updateExportButton();
  }

  var pending = false;
  var queue = [];
  function onMutations(records) {
    for (var i = 0; i < records.length; i++) queue.push(records[i]);
    if (pending) return;
    pending = true;
    (window.requestAnimationFrame || setTimeout)(function () {
      pending = false;
      var q = queue; queue = [];
      for (var i = 0; i < q.length; i++) {
        var m = q[i];
        if (m.type === 'attributes') addClasses(m.target.getAttribute('class'));
        else for (var j = 0; j < m.addedNodes.length; j++) scanNode(m.addedNodes[j]);
      }
      flush();
    });
  }

  function refresh() {
    scanNode(document.documentElement);
    flush();
  }

  function sheet(minify) {
    var util = engine.utilities(Array.from(valid), !!minify);
    var head = minify ? '' : '/* vx-css ' + cfg.version + ' - exported from the browser runtime, ' + valid.size + ' classes */\n';
    return head + cfg.baseCss + (minify ? '' : '\n') + util;
  }

  function download(filename, minify) {
    var blob = new Blob([sheet(!!minify)], { type: 'text/css' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename || (minify ? 'vx.min.css' : 'vx.css');
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }

  var exportButton = null;
  function updateExportButton() {
    if (exportButton) exportButton.textContent = 'Export CSS (' + valid.size + ' classes)';
  }
  function makeExportButton() {
    exportButton = document.createElement('button');
    exportButton.type = 'button';
    exportButton.id = 'vx-export';
    exportButton.setAttribute('style', 'position:fixed;right:16px;bottom:16px;z-index:2147483647;padding:10px 16px;border:0;border-radius:999px;' +
      'background:#4f46e5;color:#fff;font:600 13px/1 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer');
    exportButton.addEventListener('click', function () { download('vx.css', false); });
    document.body.appendChild(exportButton);
    updateExportButton();
  }

  function configure(c) {
    cfg = c;
    engine = VXCore.createEngine({ rules: c.rules, theme: c.theme, darkMode: c.darkMode, classPrefix: c.classPrefix, layers: c.layers });
    baseStyle = document.createElement('style');
    baseStyle.id = 'vx-base';
    baseStyle.textContent = c.baseCss;
    utilStyle = document.createElement('style');
    utilStyle.id = 'vx-utilities';
    var head = document.head || document.documentElement;
    head.insertBefore(utilStyle, head.firstChild);
    head.insertBefore(baseStyle, head.firstChild);

    if (!options.manual) {
      refresh();
      observer = new MutationObserver(onMutations);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh);
    }
    if (options.exportButton) {
      if (document.body) makeExportButton();
      else document.addEventListener('DOMContentLoaded', makeExportButton);
    }
    api.engine = engine;
    api.version = c.version;
  }

  var api = {
    configure: configure,
    refresh: refresh,
    /** Full stylesheet (base + components + utilities) for every class currently on the page. */
    css: function (opts) { return sheet(opts && opts.minify); },
    /** Only the utilities, for the classes found so far or for a list you pass in. */
    utilities: function (list, opts) {
      var arr = list === undefined ? Array.from(valid) : (Array.isArray(list) ? list : String(list).split(/\s+/).filter(Boolean));
      return engine.utilities(arr, !!(opts && opts.minify));
    },
    classes: function () { return Array.from(valid).sort(); },
    isValid: function (cls) { return engine.isValid(cls); },
    download: download,
    version: ''
  };
  return api;
})();

root.VX = VX;
