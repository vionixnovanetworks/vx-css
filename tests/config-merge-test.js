'use strict';
// A short project vx.config.json (only the tokens you change) keeps every built-in token, in both engines.
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), cp = require('child_process');
const root = path.join(__dirname, '..');
const run = (cmd, args, cwd) => { const r = cp.spawnSync(cmd, args, { cwd, encoding: 'utf8' }); assert.strictEqual(r.status, 0, r.stderr + r.stdout); return r.stdout; };
const list = 'text-4xl bg-rose-500 bg-primary p-4 md:grid-cols-3 text-primary';
const cases = {
  'primary only': { theme: { colors: { primary: '#e11d48' } } },
  'empty object': {},
  'own token next to built-in ones': { theme: { colors: { brand: '#123456' }, fontSize: { '4xl': ['3rem', '1'] } } },
};
for (const [name, conf] of Object.entries(cases)) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vxm-'));
  fs.writeFileSync(path.join(dir, 'vx.config.json'), JSON.stringify(conf));
  const php = run('php', [path.join(root, 'bin/vx'), 'css', list + (conf.theme && conf.theme.colors.brand ? ' bg-brand' : '')], dir);
  const node = run('node', [path.join(root, 'bin/vx.js'), 'css', list + (conf.theme && conf.theme.colors.brand ? ' bg-brand' : '')], dir);
  assert.strictEqual(php, node, name + ': PHP and Node give the same CSS');
  for (const c of ['text-4xl', 'bg-rose-500', 'bg-primary', 'p-4', 'grid-cols-3']) assert.ok(php.includes(c), name + ': ' + c + ' is still generated');
  // the token values live in the variables block of the static css
  const vNode = run('node', ['-e', "process.stdout.write(require(" + JSON.stringify(path.join(root, 'js/vx-node.js')) + ").Engine.fromFile('vx.config.json').staticCss(true))"], dir);
  const vPhp = run('php', ['-r', "require " + JSON.stringify(path.join(root, 'vx.php')) + "; echo \\Vx\\Engine::fromFile('vx.config.json')->staticCss(true);"], dir);
  assert.strictEqual(vPhp, vNode, name + ': PHP and Node give the same variables');
  if (name === 'primary only') assert.ok(/--vx-color-primary:#e11d48/i.test(vNode), 'own primary is used');
  if (name.startsWith('own')) { assert.ok(/--vx-color-brand:#123456/.test(vNode), 'own colour added'); assert.ok(/3rem/.test(vNode), 'own font size replaces the built-in one'); assert.ok(/--vx-color-rose-500/.test(vNode), 'built-in colours stay'); }
}
console.log('short vx.config.json merges over the built-in theme: passed (PHP = Node)');
