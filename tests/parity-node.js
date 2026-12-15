// Helper for tests/parity.php: reads a corpus (one class per line) and prints JSON {class: css, "": all}.
const fs = require('fs');
const path = require('path');
const VXCore = require('../js/vx-core.js');

const root = path.join(__dirname, '..');
const rules = JSON.parse(fs.readFileSync(path.join(root, 'rules/rules.json'), 'utf8'));
const config = JSON.parse(fs.readFileSync(path.join(root, 'vx.config.json'), 'utf8'));
const mode = process.argv[3] || config.darkMode;
const prefix = process.argv[4] || '';
const engine = VXCore.createEngine({ rules, theme: config.theme, darkMode: mode, classPrefix: prefix, layers: true });
const classes = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter((s) => s !== '');

const out = { all: engine.utilities(classes, false, true), each: {} };
for (const c of classes) out.each[c] = engine.utilities([c], true, false);
process.stdout.write(JSON.stringify(out));
