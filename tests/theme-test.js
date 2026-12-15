'use strict';
// Theme bundles: `@theme` in input.css, the "bundles" config key, light + dark rules, class and media dark modes,
// and the same stylesheet from the PHP and Node engines.
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), cp = require('child_process');
const root = path.join(__dirname, '..');
const { compileInput, parseInput } = require('../js/vx-source.js');
const { Engine } = require('../js/vx-node.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vxt-'));
const w = (rel, t) => { const f = path.join(tmp, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); };
const lib = JSON.parse(fs.readFileSync(path.join(root, 'themes', 'bundles.json'), 'utf8')).bundles;
const names = Object.keys(lib);
const php = (code) => { const r = cp.spawnSync('php', ['-r', 'require ' + JSON.stringify(path.join(root, 'vx.php')) + ';' + code], { encoding: 'utf8' }); assert.strictEqual(r.status, 0, r.stderr + r.stdout); return r.stdout; };
const project = (extra) => { const c = JSON.parse(fs.readFileSync(path.join(root, 'vx.config.json'), 'utf8')); c.content = ['views/**/*.html']; Object.assign(c, extra || {}); w('vx.config.json', JSON.stringify(c)); };
const phpCfg = (extra) => "vx_config(json_decode(base64_decode('" + Buffer.from(JSON.stringify(Object.assign({ root: tmp, scan: ['views/**/*.html'], output: path.join(tmp, 'out/vx.css'), url: '/out/vx.css', config: path.join(tmp, 'vx.config.json'), dev: true }, extra))).toString('base64') + "'), true));";
w('views/a.html', '<div class="p-4 bg-primary"></div>');

// 1. the parser: names split by spaces or commas, a CSS `@theme { }` block is left alone
const p = parseInput('@import "vx-css";\n@theme ocean forest;\n@theme rose, teal\n@theme {\n--x:1;\n}\n.a{top:0}\n');
assert.deepStrictEqual(p.themes, ['ocean', 'forest', 'rose', 'teal']);
assert.ok(p.rest.includes('@theme {') && !p.rest.includes('@theme ocean'), 'only name lists are taken out');

// 2. nothing asked for: no bundle in the stylesheet (only the default and dark)
project();
w('input.css', '@import "vx-css";\n');
let css = compileInput({ input: path.join(tmp, 'input.css'), cwd: tmp, minify: true }).css;
assert.ok(css.includes('[data-theme=dark]') && !css.includes('[data-theme=ocean]'), 'default build has no extra bundles');

// 3. @theme in input.css adds exactly those bundles, with light and dark rules
w('input.css', '@import "vx-css";\n@theme ocean forest;\n.mine{color:red}\n');
let r = compileInput({ input: path.join(tmp, 'input.css'), cwd: tmp, minify: true });
css = r.css;
for (const n of ['ocean', 'forest']) {
  assert.ok(css.includes('[data-theme=' + n + ']{--vx-color-'), n + ' light rule');
  assert.ok(css.includes('.dark[data-theme=' + n + '],.dark [data-theme=' + n + '],[data-theme=' + n + '] .dark{color-scheme:dark;'), n + ' dark rule');
  assert.ok(css.includes('--vx-color-primary:' + lib[n].colors.primary + ';'), n + ' light primary');
  assert.ok(css.includes('--vx-color-primary:' + lib[n].dark.colors.primary + ';'), n + ' dark primary');
}
assert.ok(!css.includes('[data-theme=rose]'), 'unlisted bundles stay out');
assert.ok(!css.includes('@theme'), 'the @theme line is removed from the output');
assert.ok(css.includes('.mine{color:red}'), 'own css kept');
assert.ok(css.indexOf('[data-theme=ocean]') < css.indexOf('.dark[data-theme=ocean]'), 'dark rule comes after the light rule');
assert.deepStrictEqual(r.unknownThemes, []);

// 4. unknown names are reported
w('input.css', '@import "vx-css";\n@theme ocean nope;\n');
r = compileInput({ input: path.join(tmp, 'input.css'), cwd: tmp, minify: true });
assert.deepStrictEqual(r.unknownThemes, ['nope']);
assert.ok(!r.css.includes('[data-theme=nope]'));

// 5. "all", and the "bundles" key in vx.config.json
w('input.css', '@import "vx-css";\n@theme all;\n');
css = compileInput({ input: path.join(tmp, 'input.css'), cwd: tmp, minify: true }).css;
for (const n of names) assert.ok(css.includes('[data-theme=' + n + ']{'), 'all includes ' + n);
project({ bundles: ['rose'] });
w('input.css', '@import "vx-css";\n');
css = compileInput({ input: path.join(tmp, 'input.css'), cwd: tmp, minify: true }).css;
assert.ok(css.includes('[data-theme=rose]{') && !css.includes('[data-theme=ocean]{'), 'bundles key');

// 6. dark mode "media": the dark colours sit in a prefers-color-scheme block
project({ darkMode: 'media' });
w('input.css', '@import "vx-css";\n@theme teal;\n');
css = compileInput({ input: path.join(tmp, 'input.css'), cwd: tmp, minify: true }).css;
assert.ok(css.includes('@media (prefers-color-scheme:dark){[data-theme=teal]{color-scheme:dark;'), 'media dark rule');
assert.ok(!css.includes('.dark[data-theme=teal]'), 'no class rule in media mode');

// 7. your own theme with its own dark colours; a theme of your own with a bundle's name wins
project({ theme: Object.assign(JSON.parse(fs.readFileSync(path.join(root, 'vx.config.json'), 'utf8')).theme, {}) });
{
  const c = JSON.parse(fs.readFileSync(path.join(tmp, 'vx.config.json'), 'utf8'));
  c.theme.themes.brand = { colors: { primary: '#123456' }, dark: { colors: { primary: '#abcdef' } } };
  c.theme.themes.ocean = { colors: { primary: '#111111' } };
  w('vx.config.json', JSON.stringify(c));
}
w('input.css', '@import "vx-css";\n@theme ocean;\n');
css = compileInput({ input: path.join(tmp, 'input.css'), cwd: tmp, minify: true }).css;
assert.ok(css.includes('[data-theme=brand]{--vx-color-primary:#123456;}'), 'own theme light');
assert.ok(css.includes('.dark[data-theme=brand],.dark [data-theme=brand],[data-theme=brand] .dark{color-scheme:dark;--vx-color-primary:#abcdef;}'), 'own theme dark');
assert.ok(css.includes('[data-theme=ocean]{--vx-color-primary:#111111;}') && !css.includes(lib.ocean.colors.primary), 'your own theme beats the bundle of the same name');

// 8. PHP gives the same stylesheet as Node (class mode and media mode, input.css and config key)
for (const mode of ['class', 'media']) {
  project({ darkMode: mode, bundles: ['slate'] });
  w('input.css', '@import "vx-css";\n@theme ocean\n@theme citrus violet;\n.mine{color:red}\n');
  php(phpCfg({}) + 'echo vx_build(true);');
  const phpCss = fs.readFileSync(path.join(tmp, 'out/vx.css'), 'utf8');
  const nodeCss = compileInput({ input: path.join(tmp, 'input.css'), cwd: tmp, minify: true }).css;
  assert.strictEqual(phpCss, nodeCss, 'PHP and Node match (' + mode + ')');
  for (const n of ['slate', 'ocean', 'citrus', 'violet']) assert.ok(phpCss.includes('[data-theme=' + n + ']{'), 'php has ' + n);
}

// 9. engine API
const e = Engine.fromFile(path.join(root, 'vx.config.json'));
assert.deepStrictEqual(Object.keys(e.themeBundles()), []);
e.useBundles(['violet', 'ocean']);
assert.deepStrictEqual(Object.keys(e.themeBundles()), names.filter((n) => n === 'ocean' || n === 'violet'), 'library order');

fs.rmSync(tmp, { recursive: true, force: true });
console.log('themes (@theme, bundles key, light + dark, class + media, PHP = Node): passed');
