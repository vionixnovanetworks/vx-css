'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), assert = require('assert');
const vx = require('./vx-express');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vxe-')); fs.mkdirSync(path.join(tmp, 'views'));
fs.writeFileSync(path.join(tmp, 'views', 'a.ejs'), '<div class="p-4 m-7"></div>');
fs.writeFileSync(path.join(tmp, 'vx.config.json'), JSON.stringify({ content: ['views/**/*.ejs'], output: 'public/css/vx.css' }));
const mw = vx({ root: tmp, scan: ['views/**/*.ejs'], dev: true, checkEvery: 0 });
const res = {}; let called = 0; mw({}, res, () => { called++; });
assert.strictEqual(called, 1); assert.ok(res.locals.vx);
const link = res.locals.vx.css(); const cssPath = path.join(tmp, 'public/css/vx.css');
assert.ok(fs.existsSync(cssPath), 'built on first use'); assert.ok(/m-7/.test(fs.readFileSync(cssPath, 'utf8').replace(/\\/g, '')));
assert.ok(/^<link rel="stylesheet" href="\/css\/vx\.css\?v=\d+">$/.test(link), link);
setTimeout(() => {
  fs.writeFileSync(path.join(tmp, 'views', 'b.ejs'), '<p class="mt-11"></p>'); res.locals.vx.css();
  assert.ok(/mt-11/.test(fs.readFileSync(cssPath, 'utf8').replace(/\\/g, '')), 'rebuilt after change');
  const prod = vx({ root: tmp, scan: ['views/**/*.ejs'], dev: false }); fs.writeFileSync(path.join(tmp, 'views', 'c.ejs'), '<p class="mb-13"></p>');
  setTimeout(() => {
    prod.api.css(); assert.ok(!/mb-13/.test(fs.readFileSync(cssPath, 'utf8').replace(/\\/g, '')), 'production never rebuilds');
    const f = res.locals.vx.field('email', { label: 'Email', type: 'email', value: 'a"b', error: 'Bad <x>', required: true, maxLength: 50 });
    assert.ok(f.includes('value="a&quot;b"') && f.includes('Bad &lt;x&gt;') && f.includes('aria-invalid="true"') && f.includes('max-length="50"'), f);
    assert.deepStrictEqual(res.locals.vx.errorsJson({ a: 'x' }).errors, { a: ['x'] });
    // plain http server
    const srv = http.createServer((q, s) => mw(q, s, () => { s.setHeader('content-type', 'text/html'); s.end('<!doctype html>' + s.locals.vx.css()); }));
    srv.listen(0, () => { http.get({ port: srv.address().port }, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => { assert.ok(b.includes('/css/vx.css?v=')); srv.close(); console.log('node package: all checks passed'); }); }); });
  }, 1100);
}, 1100);
// auto-inject (no template changes needed)
{
  const t2 = fs.mkdtempSync(path.join(os.tmpdir(), 'vxi-')); fs.mkdirSync(path.join(t2, 'views'));
  fs.writeFileSync(path.join(t2, 'views', 'a.ejs'), '<div class="p-4 bg-primary"></div>');
  fs.writeFileSync(path.join(t2, 'vx.config.json'), JSON.stringify({ content: ['views/**/*.ejs'], output: 'public/css/vx.css' }));
  const m2 = vx({ root: t2, scan: ['views/**/*.ejs'], dev: false });
  const sent = []; const r2 = { send(b) { sent.push(b); return this; }, get() { return 'text/html'; } };
  m2({}, r2, () => {});
  r2.send('<html><head></head><body><div data-vx-reveal="up"></div></body></html>');
  const html = sent[0];
  assert.ok(html.includes('<link rel="stylesheet" href="/css/vx.css?v=') && html.includes('/css/vx.ui.js') && html.includes('/css/vx.pro.js'), html);
  assert.ok(fs.existsSync(path.join(t2, 'public/css/vx.ui.js')) && fs.existsSync(path.join(t2, 'public/css/vx.pro.js')), 'scripts published');
  r2.send('{"a":"</head>"}'); r2.get = () => 'application/json'; r2.send('<head></head>');
  assert.strictEqual(sent[2], '<head></head>');
  console.log('node auto-inject: passed');
}
