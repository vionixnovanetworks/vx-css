#!/usr/bin/env node
'use strict';
/**
 * vx (Node edition) - same commands and output as `php bin/vx`, for projects without PHP.
 *   npx vx-css -i input.css -o output.css [--watch] [--minify]   input-file mode: input.css holds @import "vx-css"; sources are found by themselves
 *   npx vx-css build [--full]      scan content files, write dist/vx.css, vx.min.css, vx.runtime.js, vx.ui.js, vx.pro.js
 *   npx vx-css watch               rebuild when content, rules or css change
 *   npx vx-css css "md:p-4 hover:bg-primary"
 *   npx vx-css check
 *   npx vx-css init                create a vx.config.json in the current folder
 */
const fs = require('fs');
const path = require('path');
const { Engine, VERSION } = require('../js/vx-node.js');

const out = (s) => process.stdout.write(s + '\n');
const fail = (s) => { process.stderr.write('vx: ' + s + '\n'); process.exit(1); };
const args = process.argv.slice(2); const opts = {}; const pos = [];
for (let k = 0; k < args.length; k++) {
  const a = args[k];
  if (a === '-i' || a === '--input') opts.i = args[++k];
  else if (a === '-o' || a === '--output') opts.o = args[++k];
  else if (a === '-w') opts.watch = true;
  else if (a === '-m') opts.minify = true;
  else if (a.startsWith('--')) { const kv = a.slice(2).split('='); opts[kv[0]] = kv.length > 1 ? kv.slice(1).join('=') : true; } else pos.push(a);
}
const cmd = pos[0] || (opts.i ? 'compile' : 'help');
let configPath = opts.config ? path.resolve(String(opts.config)) : path.join(process.cwd(), 'vx.config.json');
if (!fs.existsSync(configPath)) configPath = path.join(__dirname, '..', 'vx.config.json');

const cwd0 = process.cwd();
const projectHasContent = () => { try { const j = JSON.parse(fs.readFileSync(path.join(cwd0, 'vx.config.json'), 'utf8')); return Array.isArray(j.content) && j.content.length > 0; } catch (e) { return false; } };
/** Loads the engine. With no "content" list in your own vx.config.json, source files are found by themselves. */
function load() {
  const vx = Engine.fromFile(configPath);
  if (opts.bundles) vx.useBundles(opts.bundles === true ? ['all'] : String(opts.bundles).split(','));
  if (!(opts.config ? true : projectHasContent())) {
    const { detectSources } = require('../js/vx-source.js');
    vx.contentFiles = () => detectSources(cwd0, { skipFiles: [vx.path(vx.config.output)] });
  }
  return vx;
}
const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(1) + ' KB';
function write(p, data) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); }
const pad = (n, w) => (n + ' '.repeat(w)).slice(0, w);

function build(vx, o) {
  const t = Date.now();
  const files = vx.contentFiles(); const classes = vx.scanContent();
  const outPath = vx.path(vx.config.output); const min = outPath.replace(/\.css$/, '.min.css'); const dir = path.dirname(outPath);
  const css = vx.build(classes, false); const cssMin = vx.build(classes, true);
  write(outPath, css); write(min, cssMin);
  out('  ' + pad(path.basename(outPath), 26) + kb(css).padStart(9) + '  (' + files.length + ' files scanned)');
  out('  ' + pad(path.basename(min), 26) + kb(cssMin).padStart(9));
  if (o.full) {
    const full = Array.from(new Set(vx.commonClasses().concat(classes)));
    const f = vx.build(full, false); const fm = vx.build(full, true);
    write(path.join(dir, 'vx.full.css'), f); write(path.join(dir, 'vx.full.min.css'), fm);
    out('  ' + pad('vx.full.css', 26) + kb(f).padStart(9) + '  (' + full.length + ' classes)');
    out('  ' + pad('vx.full.min.css', 26) + kb(fm).padStart(9));
  }
  const rt = vx.runtimeJs(); write(path.join(dir, 'vx.runtime.js'), rt); out('  ' + pad('vx.runtime.js', 26) + kb(rt).padStart(9));
  for (const [src, name] of [['js/vx-ui.js', 'vx.ui.js'], ['js/vx-pro.js', 'vx.pro.js']]) {
    // publish the minified build when the package has one
    const minF = vx.res('dist/' + name.replace(/\.js$/, '.min.js'));
    const f = fs.existsSync(minF) ? minF : vx.res(src);
    if (fs.existsSync(f)) { const d = fs.readFileSync(f, 'utf8'); write(path.join(dir, name), d); out('  ' + pad(name, 26) + kb(d).padStart(9)); }
  }
  out('done in ' + (Date.now() - t) + ' ms, ' + classes.length + ' class candidates');
}

function sig(vx) {
  const list = vx.contentFiles().concat(
    fs.existsSync(vx.res('css')) ? fs.readdirSync(vx.res('css')).filter((f) => f.endsWith('.css')).map((f) => path.join(vx.res('css'), f)) : [],
    [vx.res(vx.config.rules), configPath]);
  return list.map((f) => { try { return f + fs.statSync(f).mtimeMs; } catch (e) { return f; } }).join(';');
}

try {
  switch (cmd) {
    case 'pwa': { try { process.exitCode = require('../js/vx-pwa.js').cli(process.argv.slice(process.argv.indexOf('pwa') + 1)); } catch (e) { fail(e.message); } break; }
    case 'native': { try { const a = process.argv.slice(process.argv.indexOf('native') + 1); const o = { out: 'native', t: [] }; for (let i = 0; i < a.length; i++) { if (a[i] === '--out') o.out = a[++i]; else if (a[i] === '--target') o.t = a[++i].split(','); } const cfg = JSON.parse(fs.readFileSync(path.resolve('vx.config.json'), 'utf8')); const made = require('../js/vx-native.js').build(cfg, path.resolve(o.out), o.t, path.join(__dirname, '..', 'js', 'native', 'rn-runtime.js')); made.forEach(f => out('wrote ' + path.relative(process.cwd(), f))); } catch (e) { fail(e.message); } break; }
    case 'fonts': { try { process.exitCode = require('../js/vx-fonts.js').cli(process.argv.slice(process.argv.indexOf('fonts') + 1)); } catch (e) { fail(e.message); } break; }
    case 'crud': { try { process.exitCode = require('../js/vx-crud.js').cli(process.argv.slice(process.argv.indexOf('crud') + 1)); } catch (e) { fail(e.message); } break; }
    case 'compile': {
      const { compileInput } = require('../js/vx-source.js');
      if (!opts.i) fail('usage: vx-css -i input.css -o output.css [--watch] [--minify]');
      const input = path.resolve(String(opts.i)); const output = path.resolve(String(opts.o || 'vx-out.css'));
      if (!fs.existsSync(input)) fail('input file not found: ' + input);
      const run = () => {
        const t = Date.now();
        const r = compileInput({ input, output, cwd: cwd0, config: opts.config ? configPath : undefined, minify: opts.minify ? true : undefined, bundles: opts.bundles });
        if (r.unknownThemes && r.unknownThemes.length) process.stderr.write('vx: unknown theme: ' + r.unknownThemes.join(', ') + ' (see themes/bundles.json for the names)\n');
        if (!r.hadImport) process.stderr.write('vx: note: ' + path.basename(input) + ' has no @import "vx-css"; the stylesheet was added at the top\n');
        write(output, r.css);
        if (!opts['no-js']) {
          const dir = path.dirname(output);
          for (const name of ['vx.ui.js', 'vx.pro.js']) {
            const src = [path.join(__dirname, '..', 'dist', name.replace(/\.js$/, '.min.js')), path.join(__dirname, '..', 'js', 'vx-' + name.slice(3))].find((f) => fs.existsSync(f));
            if (src) { const d = fs.readFileSync(src); const dest = path.join(dir, name); if (!fs.existsSync(dest) || !fs.readFileSync(dest).equals(d)) write(dest, d); }
          }
        }
        out('  ' + pad(path.basename(output), 26) + kb(r.css).padStart(9) + '  (' + r.files.length + ' files scanned, ' + (Date.now() - t) + ' ms)');
        return r;
      };
      out('vx ' + (opts.watch ? 'watch (Ctrl+C to stop)' : 'build'));
      let r = run();
      if (opts.watch) {
        const cfgFile = path.join(cwd0, 'vx.config.json');
        const snap = (rr) => rr.files.concat([input, cfgFile]).map((f) => { try { return f + fs.statSync(f).mtimeMs; } catch (e) { return f; } }).join(';');
        let last = snap(r); let n = 0;
        setInterval(() => {
          try {
            if (++n % 3 === 0 && !projectHasContent()) {
              const { detectSources } = require('../js/vx-source.js');
              const now = detectSources(cwd0, { skipFiles: [output, input] });
              if (now.join('|') !== r.files.join('|')) { r = run(); last = snap(r); return; }
            }
            const s = snap(r);
            if (s !== last) { r = run(); last = snap(r); }
          } catch (e) { process.stderr.write('vx: ' + e.message + '\n'); }
        }, 500);
      }
      break;
    }
    case 'build': out('vx build'); build(load(), opts); break;
    case 'watch': {
      out('vx watch (Ctrl+C to stop)');
      let last = '';
      const tick = () => {
        try { const vx = load(); const s = sig(vx); if (s !== last) { last = s; build(vx, opts); } } catch (e) { process.stderr.write('vx: ' + e.message + '\n'); }
      };
      tick(); setInterval(tick, 1000); break;
    }
    case 'css': { const list = pos.slice(1).join(' '); if (!list) fail('usage: vx css "p-4 md:hover:bg-primary"'); process.stdout.write(Engine.fromFile(configPath).explain(list)); break; }
    case 'check': {
      const vx = Engine.fromFile(configPath); const rules = vx.rulesData.rules;
      const st = rules.filter((r) => r.n !== undefined && r.n !== null).length;
      out('ok: ' + rules.length + ' rules (' + st + ' static, ' + (rules.length - st) + ' dynamic), ' + Object.keys(vx.theme.colors || {}).length + ' colours'); break;
    }
    case 'init': {
      const target = path.join(process.cwd(), 'vx.config.json');
      if (fs.existsSync(target)) fail('vx.config.json already exists');
      const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vx.config.json'), 'utf8'));
      base.content = []; // empty = find your source files by themselves (add patterns here to choose them yourself)
      base.output = 'public/css/vx.css';
      fs.writeFileSync(target, JSON.stringify(base, null, 2) + '\n'); out('created vx.config.json (source files are found by themselves; add a "content" list only if you want to choose them)'); break;
    }
    default: out('vx-css ' + VERSION + ' (node)'); out('usage: vx-css -i input.css -o output.css [--watch] [--minify]'); out('commands: build [--full] | watch | css "<classes>" | check | init | fonts [list|add <names>] | crud --sql file.sql --target php|ci4|laravel|html   (option: --config=path)');
  }
} catch (e) { fail(e.message); }
