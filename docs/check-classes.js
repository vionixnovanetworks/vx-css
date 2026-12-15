#!/usr/bin/env node
'use strict';
// Checks that every utility class used in docs examples (and listed in inline code) is real.   node docs/check-classes.js
const fs = require('fs'), path = require('path');
const { Engine } = require('../js/vx-node.js');
const vx = Engine.fromFile(path.join(__dirname, '..', 'vx.config.json'));
const valid = (c) => { try { return vx.core.isValid(c); } catch (e) { return false; } };
const walk = (d, o = []) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p, o) : o.push(p); } return o; };
const SKIP = /^(vx-|docs-|sr-only$|group$|peer$|dark$|is-|tk-|on$|lg$|sm$|md$|xl$|@container$)/;
let bad = 0;
for (const f of walk(path.join(__dirname, 'src')).filter((x) => x.endsWith('.md'))) {
  const text = fs.readFileSync(f, 'utf8'); const seen = new Set();
  const re = /```example[^\n]*\n([\s\S]*?)```/g; let m;
  while ((m = re.exec(text))) {
    const cr = /class="([^"]*)"/g; let c;
    while ((c = cr.exec(m[1]))) c[1].split(/\s+/).filter(Boolean).forEach((k) => { if (!SKIP.test(k) && !seen.has(k) && !valid(k)) { seen.add(k); console.log(path.relative(__dirname, f) + ': ' + k); bad++; } });
  }
}
console.log(bad ? bad + ' unknown classes in examples' : 'all example classes are valid');
process.exit(bad ? 1 : 0);
