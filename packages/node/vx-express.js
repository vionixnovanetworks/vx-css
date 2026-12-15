'use strict';
/**
 * vx for Express, Fastify (via middie), Koa-style stacks, or plain http:
 *
 *   const vx = require('vx-css/packages/node/vx-express');
 *   app.use(vx({ root: __dirname, scan: ['views/**\/*.ejs'], output: 'public/css/vx.css', url: '/css/vx.css' }));
 *
 * That is all: every HTML page gets the CSS and JS tags by itself (pass inject:false to turn that off).
 * Optional, if you want the tags somewhere special (EJS, Pug, Handlebars, Nunjucks ...):
 *   <%- vx.css() %>   <%- vx.js() %>   <%- vx.field('email', { type: 'email', error: errors.email }) %>
 * In development (NODE_ENV !== 'production') the CSS is rebuilt when a scanned file changes.
 */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function globToRegex(g) {
  let re = '', i = 0;
  while (i < g.length) {
    const c = g[i];
    if (c === '*' && g[i + 1] === '*') { if (g[i + 2] === '/') { re += '(?:.*/)?'; i += 3; } else { re += '.*'; i += 2; } }
    else if (c === '*') { re += '[^/]*'; i++; }
    else if (c === '?') { re += '[^/]'; i++; }
    else { re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&'); i++; }
  }
  return new RegExp('^' + re + '$');
}
function walk(dir, out, depth) {
  if (depth > 8) return out;
  let list; try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return out; }
  for (const d of list) {
    if (d.name === 'node_modules' || d.name === '.git') continue;
    const p = path.join(dir, d.name);
    if (d.isDirectory()) walk(p, out, depth + 1); else out.push(p);
  }
  return out;
}

function create(opts) {
  opts = opts || {};
  const root = path.resolve(opts.root || process.cwd());
  const scan = (opts.scan || ['views/**/*', 'templates/**/*', 'public/**/*.html']).map(globToRegex);
  const output = path.join(root, opts.output || 'public/css/vx.css');
  const url = opts.url || '/css/vx.css', jsUrl = (opts.jsUrl || url.replace(/[^/]*$/, '')).replace(/\/?$/, '/');
  const dev = opts.dev !== undefined ? !!opts.dev : process.env.NODE_ENV !== 'production';
  const every = opts.checkEvery === undefined ? 1000 : opts.checkEvery;
  const home = opts.vxHome || path.join(__dirname, '..', '..');
  let last = 0;

  const api = {
    files() { return walk(root, [], 0).filter(f => { const rel = path.relative(root, f).split(path.sep).join('/'); return scan.some(r => r.test(rel)); }); },
    stale() {
      let outM; try { outM = fs.statSync(output).mtimeMs; } catch (e) { return true; }
      return api.files().some(f => { try { return fs.statSync(f).mtimeMs > outM; } catch (e) { return false; } });
    },
    build() {
      const cfg = path.join(root, 'vx.config.json');
      const r = cp.spawnSync(process.execPath, [path.join(home, 'bin', 'vx.js'), 'build'].concat(fs.existsSync(cfg) ? ['--config=' + cfg] : []), { cwd: root, encoding: 'utf8' });
      return r.status === 0 && fs.existsSync(output);
    },
    cssUrl() {
      if (!fs.existsSync(output)) api.build(); // first visit on a fresh deploy: build once, even in production
      else if (dev && Date.now() - last >= every) { last = Date.now(); if (api.stale()) api.build(); }
      let v = ''; try { v = '?v=' + Math.floor(fs.statSync(output).mtimeMs); } catch (e) { /* not built yet */ }
      return url + v;
    },
    css() { return '<link rel="stylesheet" href="' + esc(api.cssUrl()) + '">'; },
    js(...which) { const m = { ui: 'vx.ui.js', pro: 'vx.pro.js' }; return (which.length ? which : ['ui', 'pro']).filter(k => m[k]).map(k => '<script src="' + esc(jsUrl) + m[k] + '" defer></script>').join(''); },
    field(name, o) {
      o = o || {}; const id = o.id || 'f-' + name, eid = id + '-error', err = o.error ? String(o.error) : '';
      const extra = Object.keys(o).filter(k => !['id', 'label', 'type', 'value', 'error', 'required'].includes(k) && o[k] !== false && o[k] != null).map(k => ' ' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase()) + '="' + esc(o[k]) + '"').join('');
      const inv = err ? ' aria-invalid="true" aria-describedby="' + eid + '"' : '', req = o.required ? ' required' : '';
      const ctl = o.type === 'textarea' ? '<textarea class="vx-input" id="' + id + '" name="' + esc(name) + '"' + req + inv + extra + '>' + esc(o.value == null ? '' : o.value) + '</textarea>'
        : '<input class="vx-input" id="' + id + '" name="' + esc(name) + '" type="' + esc(o.type || 'text') + '" value="' + esc(o.value == null ? '' : o.value) + '"' + req + inv + extra + '>';
      return '<div class="vx-field' + (err ? ' has-error' : '') + '"><label class="vx-label" for="' + id + '">' + esc(o.label || name.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase())) + '</label>' + ctl + (err ? '<div class="vx-field-error" id="' + eid + '" role="alert">' + esc(err) + '</div>' : '') + '</div>';
    },
    /** Adds the stylesheet before </head> and the scripts before </body>. Pages that already have them are left alone. */
    inject(html) {
      if (typeof html !== 'string' || !/<\/head>/i.test(html)) return html;
      let out = html;
      if (html.indexOf(url) === -1) out = out.replace(/<\/head>/i, () => api.css() + '\n</head>');
      const parts = ['ui'];
      if (/data-vx-(?!collapse|dark|dropdown|modal|tab|theme|toast|accordion|panel)[a-z]/i.test(html)) parts.push('pro');
      const tags = parts.filter(k => html.indexOf(jsUrl + 'vx.' + k + '.js') === -1).map(k => api.js(k)).join('\n');
      if (tags) out = /<\/body>/i.test(out) ? out.replace(/<\/body>(?![\s\S]*<\/body>)/i, () => tags + '\n</body>') : out + tags;
      return out;
    },
    errorsJson(errors) { const e = {}; Object.keys(errors).forEach(k => { e[k] = Array.isArray(errors[k]) ? errors[k] : [String(errors[k])]; }); return { message: 'Please fix the highlighted fields.', errors: e }; }
  };
  const auto = opts.inject !== false;
  const mw = function vxMiddleware(req, res, next) {
    res.locals = res.locals || {}; res.locals.vx = api; req.vx = api;
    if (auto && typeof res.send === 'function') {
      const send = res.send.bind(res);
      // every HTML page gets the tags by itself; JSON, files and partial HTML are untouched
      res.send = function (body) {
        try {
          const t = typeof res.get === 'function' ? String(res.get('Content-Type') || '') : '';
          if (typeof body === 'string' && (t === '' || /html/i.test(t))) body = api.inject(body);
        } catch (e) { /* never break the page */ }
        return send(body);
      };
    }
    if (typeof next === 'function') next();
  };
  mw.api = api; return mw;
}
module.exports = create; module.exports.create = create;
