'use strict';
// Composer side: input.css in the PHP engine (same output as the Node tools), the off switch, and the unwritable-folder fallback.
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), cp = require('child_process');
const root = path.join(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vxc-'));
const w = (rel, t) => { const f = path.join(tmp, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); };
const theme = JSON.parse(fs.readFileSync(path.join(root, 'vx.config.json'), 'utf8'));
theme.content = ['views/**/*.html', 'extra/**/*.html'];
w('vx.config.json', JSON.stringify(theme));
w('views/a.html', '<div class="p-4 bg-primary mt-13"></div>');
w('extra/b.html', '<div class="mb-17"></div>');
w('hidden/c.html', '<div class="ml-19"></div>');
const php = (code) => { const r = cp.spawnSync('php', ['-r', 'require ' + JSON.stringify(path.join(root, 'vx.php')) + ';' + code], { encoding: 'utf8' }); assert.strictEqual(r.status, 0, r.stderr + r.stdout); return r.stdout; };
const cfg = (extra) => "vx_config(json_decode(base64_decode('" + Buffer.from(JSON.stringify(Object.assign({ root: tmp, scan: ['views/**/*.html'], output: path.join(tmp, 'out/vx.css'), url: '/out/vx.css', config: path.join(tmp, 'vx.config.json'), dev: true }, extra))).toString('base64') + "'), true));";

// 1. no input.css: plain generated stylesheet
let out = php(cfg({}) + 'echo vx_build();');
let css = fs.readFileSync(path.join(tmp, 'out/vx.css'), 'utf8');
assert.ok(/\.mt-13/.test(css) && !/\.mb-17/.test(css), 'default scan list');

// 2. input.css with @import, own CSS, @source
w('input.css', '@import "vx-css";\n@source "extra";\n@source not "views";\n.mine{color:red}\n');
php(cfg({}) + 'echo vx_build(true);');
css = fs.readFileSync(path.join(tmp, 'out/vx.css'), 'utf8');
assert.ok(/\.mb-17/.test(css), '@source adds a folder');
assert.ok(!/\.mt-13/.test(css), '@source not removes a folder');
assert.ok(/\.mine\{color:red\}/.test(css) && css.indexOf('@layer vx.base') < css.indexOf('.mine'), 'own css kept after the framework');

// 3. same result as the Node tools for the same input (explicit file lists on both sides)
w('input.css', '@import "vx-css";\n.mine{color:red}\n.also{top:0}\n');
php(cfg({ scan: ['views/**/*.html', 'extra/**/*.html'] }) + 'echo vx_build(true);');
const phpCss = fs.readFileSync(path.join(tmp, 'out/vx.css'), 'utf8');
const { compileInput } = require('../js/vx-source.js');
const nodeCss = compileInput({ input: path.join(tmp, 'input.css'), cwd: tmp, minify: true }).css;
assert.strictEqual(phpCss, nodeCss, 'PHP and Node give the same stylesheet for the same input.css');

// 4. a file changing is noticed (input.css mtime)
const before = fs.statSync(path.join(tmp, 'out/vx.css')).mtimeMs;
const later = new Date(Date.now() + 5000); w('input.css', '@import "vx-css";\n.changed{top:1px}\n'); fs.utimesSync(path.join(tmp, 'input.css'), later, later);
php(cfg({ scan: ['views/**/*.html'], check_every: 0 }) + 'vx_build();');
assert.ok(/\.changed\{top:1px\}/.test(fs.readFileSync(path.join(tmp, 'out/vx.css'), 'utf8')), 'input.css change rebuilds');

// 5. off switch
const html = '<html><head></head><body><p class="p-4">x</p></body></html>';
const on = php(cfg({}) + "echo vx_inject(base64_decode('" + Buffer.from(html).toString('base64') + "'));");
assert.ok(on.includes('<link rel="stylesheet"'), 'inject adds the link');
assert.strictEqual(php(cfg({ inject: false }) + 'var_dump(vx_injecting());').trim(), 'bool(false)');
assert.strictEqual(php(cfg({}) + 'var_dump(vx_injecting());').trim(), 'bool(true)');
const env = cp.spawnSync('php', ['-r', 'require ' + JSON.stringify(path.join(root, 'vx.php')) + ';' + cfg({}) + 'var_dump(vx_injecting());'], { encoding: 'utf8', env: Object.assign({}, process.env, { VX_INJECT: '0' }) });
assert.strictEqual(env.stdout.trim(), 'bool(false)', 'VX_INJECT=0');

// 6. a folder that cannot be created (its parent is a plain file): the page still gets a stylesheet (inline fallback)
w('blocked', 'not a folder');
const tag = php(cfg({ output: path.join(tmp, 'blocked', 'sub', 'vx.css') }) + 'echo vx_css();');
assert.ok(tag.includes('data-vx-fallback') && tag.length > 100000, 'fallback when the output folder cannot be created');
const none = php(cfg({}) + 'echo vx_css();');
assert.ok(none.startsWith('<link rel="stylesheet"'), 'normal case still links the file');

// 7. a replaced file whose time is OLDER than the build is still noticed (fingerprint, not just time)
w('input.css', '@import "vx-css";\n');
php(cfg({ scan: ['views/**/*.html'], check_every: 0 }) + 'vx_build(true);');
w('views/a.html', '<div class="p-4 bg-primary mt-13 pt-29"></div>');
const old = new Date(Date.now() - 3600 * 1000); fs.utimesSync(path.join(tmp, 'views/a.html'), old, old);
php(cfg({ scan: ['views/**/*.html'], check_every: 0 }) + 'vx_build();');
assert.ok(/\.pt-29/.test(fs.readFileSync(path.join(tmp, 'out/vx.css'), 'utf8')), 'a replaced page with an old time rebuilds');
// 8. changing vx.config.json rebuilds
const conf = JSON.parse(fs.readFileSync(path.join(tmp, 'vx.config.json'), 'utf8')); conf.theme.colors.zzz = '#123456';
w('vx.config.json', JSON.stringify(conf)); fs.utimesSync(path.join(tmp, 'vx.config.json'), old, old);
php(cfg({ scan: ['views/**/*.html'], check_every: 0 }) + 'vx_build();');
assert.ok(/--vx-color-zzz:#123456/.test(fs.readFileSync(path.join(tmp, 'out/vx.css'), 'utf8')), 'a changed vx.config.json rebuilds');

fs.rmSync(tmp, { recursive: true, force: true });
console.log('composer side (input.css, parity with Node, off switch, fallback): passed');
