// Unit tests for the JS engine: same cases as tests/run.php.   Run: node tests/run.js
const fs = require('fs');
const path = require('path');
const VXCore = require('../js/vx-core.js');

const root = path.join(__dirname, '..');
const rules = JSON.parse(fs.readFileSync(path.join(root, 'rules/rules.json'), 'utf8'));
const config = JSON.parse(fs.readFileSync(path.join(root, 'vx.config.json'), 'utf8'));
const engine = VXCore.createEngine({ rules, theme: config.theme, darkMode: config.darkMode, classPrefix: config.classPrefix, layers: config.layers });
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'cases.json'), 'utf8'));

let fail = 0;
for (const [cls, expected] of cases) {
  const actual = engine.utilities([cls], true, false);
  if (actual !== expected) {
    fail++;
    console.log(`FAIL  ${cls}\n  expected: ${expected}\n  actual:   ${actual}`);
  }
}
console.log(`js:  ${cases.length} cases, ${fail} failed`);
process.exit(fail ? 1 : 0);
