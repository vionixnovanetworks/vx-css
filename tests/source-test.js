'use strict';
// Tests for the input file, automatic source detection, and the Vite / PostCSS plugins (with small stand-ins).
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), cp = require('child_process');
const { detectSources, parseInput, compileInput } = require('../js/vx-source.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vxs-'));
const w = (rel, text) => { const f = path.join(tmp, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); return f; };
w('src/page.html', '<div class="p-4 bg-primary"></div>');
w('app/Views/a.php', '<p class="mt-13"></p>');
w('node_modules/x/i.html', '<i class="mb-17"></i>');
w('vendor/v.php', '<i class="mt-31"></i>');
w('secret.html', '<i class="ml-19"></i>');
w('docs/ignored.html', '<i class="mr-23"></i>');
w('public/vx.ui.js', 'var a="mr-29"');
w('logo.png', 'x\u0000y'); fs.writeFileSync(path.join(tmp, 'img.html'), Buffer.from([0x3c, 0, 0x3e]));
w('.gitignore', '# c\nsecret.html\ndocs/\n');
w('input.css', '@import "vx-css";\n@source "vendor";\n@source not "app";\n.mine{color:red}\n');

const rel = (list) => list.map((f) => path.relative(tmp, f).split(path.sep).join('/'));
let got = rel(detectSources(tmp));
assert.deepStrictEqual(got, ['app/Views/a.php', 'src/page.html'], 'default detection: ' + got);
got = rel(detectSources(tmp, { include: ['vendor', 'secret.html'], exclude: ['app'] }));
assert.deepStrictEqual(got, ['secret.html', 'src/page.html', 'vendor/v.php'], 'include/exclude: ' + got);

const p = parseInput(fs.readFileSync(path.join(tmp, 'input.css'), 'utf8'));
assert.ok(p.hasImport && p.include[0] === 'vendor' && p.exclude[0] === 'app' && p.rest.includes('.mine'));

const r = compileInput({ input: path.join(tmp, 'input.css'), cwd: tmp });
assert.ok(r.hadImport && /\.p-4/.test(r.css) && /\.mt-31/.test(r.css) && /\.mine\{color:red\}/.test(r.css), 'compile');
assert.ok(!/\.mt-13/.test(r.css) && !/\.mb-17/.test(r.css) && !/\.ml-19/.test(r.css), 'excluded sources stay out');
assert.ok(r.css.indexOf('@layer vx.base') < r.css.indexOf('.mine'), 'own css comes after the framework');

// an explicit content list in the project's vx.config.json wins over detection
w('vx.config.json', JSON.stringify(Object.assign(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vx.config.json'), 'utf8')), { content: ['app/**/*.php'] })));
const r2 = compileInput({ input: path.join(tmp, 'input.css'), cwd: tmp });
assert.ok(/\.mt-13/.test(r2.css) && !/\.p-4\b/.test(r2.css.split('@layer vx.utilities')[1] || ''), 'config content respected');
fs.unlinkSync(path.join(tmp, 'vx.config.json'));

// CLI
const out = path.join(tmp, 'public/out.css');
const run = cp.spawnSync(process.execPath, [path.join(__dirname, '..', 'bin', 'vx.js'), '-i', 'input.css', '-o', 'public/out.css'], { cwd: tmp, encoding: 'utf8' });
assert.strictEqual(run.status, 0, run.stderr);
assert.ok(/\.p-4/.test(fs.readFileSync(out, 'utf8')) && fs.existsSync(path.join(tmp, 'public/vx.ui.js')), 'cli wrote css and scripts');

// Vite plugin (stand-in context)
const vite = require('../js/vx-vite.js')();
vite.configResolved({ root: tmp });
const watched = []; const ctx = { addWatchFile: (f) => watched.push(f) };
const t = vite.transform.call(ctx, '@import "vx-css";\n.z{top:0}', path.join(tmp, 'main.css'));
assert.ok(t && /\.p-4/.test(t.code) && /\.z\{top:0\}/.test(t.code) && watched.length > 0, 'vite transform');
assert.strictEqual(vite.transform.call(ctx, '.a{b:c}', path.join(tmp, 'x.css')), null, 'vite ignores css without the import');
assert.strictEqual(vite.transform.call(ctx, '@import "vx-css";', path.join(tmp, 'x.js')), null, 'vite ignores non-css files');
const invalid = []; const mod = { id: 'm' };
const hot = vite.handleHotUpdate({ file: path.join(tmp, 'src/page.html'), modules: [], server: { moduleGraph: { getModulesByFile: () => [mod], invalidateModule: (m) => invalid.push(m) } } });
assert.ok(hot && hot[0] === mod && invalid.length === 1, 'vite hot update invalidates the stylesheet');

// PostCSS plugin (stand-in for the PostCSS API)
const plugin = require('../js/vx-postcss.js')({ root: tmp });
assert.ok(plugin.postcssPlugin === 'vx-css' && require('../js/vx-postcss.js').postcss === true);
const node = { params: '"vx-css"', replaced: null, replaceWith(n) { this.replaced = n; } };
const src = []; 
const fakeRoot = { walkAtRules(name, cb) { if (name === 'import') cb(node); } };
const messages = [];
plugin.Once(fakeRoot, { result: { opts: { from: path.join(tmp, 'input.css') }, messages }, postcss: { parse: (css) => ({ nodes: [{ css }] }) } });
assert.ok(node.replaced && /\.p-4/.test(node.replaced[0].css) && messages[0].type === 'dir-dependency', 'postcss plugin');

fs.rmSync(tmp, { recursive: true, force: true });
console.log('source detection, input file, CLI, Vite and PostCSS stand-in tests: passed');
