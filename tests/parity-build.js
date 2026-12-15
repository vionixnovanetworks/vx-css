// Proves the Node build engine writes exactly the same stylesheets as the PHP engine did (compares with dist/).
// Run after `php bin/vx build --full`:  node tests/parity-build.js
const fs = require('fs'); const path = require('path');
const { Engine } = require('../js/vx-node.js');
const root = path.join(__dirname, '..');
const vx = Engine.fromFile(path.join(root, 'vx.config.json'));
vx.useBundles(['all']); // the published dist files are built with every theme bundle (npm run build)
const classes = vx.scanContent();
const full = Array.from(new Set(vx.commonClasses().concat(classes)));
const checks = { 'vx.css': vx.build(classes, false), 'vx.min.css': vx.build(classes, true), 'vx.full.css': vx.build(full, false), 'vx.full.min.css': vx.build(full, true), 'vx.runtime.js': vx.runtimeJs() };
let bad = 0;
for (const [f, data] of Object.entries(checks)) {
  const p = path.join(root, 'dist', f);
  if (!fs.existsSync(p)) { console.log('skip (missing)', f); continue; }
  const same = fs.readFileSync(p, 'utf8') === data;
  console.log((same ? 'same      ' : 'DIFFERENT ') + f); if (!same) bad++;
}
console.log(bad ? bad + ' file(s) differ' : 'node build matches the php build');
process.exit(bad ? 1 : 0);
