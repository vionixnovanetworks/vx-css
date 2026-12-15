'use strict';
const fs = require('fs'), path = require('path'), { clean } = require('./vx-sanitize');
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'tests', 'sanitizer-corpus.json'), 'utf8')).cases;
let fail = 0;
cases.forEach((t, i) => {
  const o = clean(t.in), lo = o.toLowerCase();
  (t.has || []).forEach(h => { if (!lo.includes(h.toLowerCase())) { fail++; console.log('FAIL #' + i + ' missing ' + JSON.stringify(h) + '\n  in:  ' + t.in + '\n  out: ' + o); } });
  (t.not || []).forEach(x => { if (lo.includes(x.toLowerCase())) { fail++; console.log('FAIL #' + i + ' contains ' + JSON.stringify(x) + '\n  in:  ' + t.in + '\n  out: ' + o); } });
});
console.log(cases.length + ' cases, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
