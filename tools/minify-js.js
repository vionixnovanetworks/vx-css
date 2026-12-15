// Writes dist/vx.ui.min.js, dist/vx.pro.min.js and dist/vx.runtime.min.js next to the readable builds.
// Uses esbuild when it is installed (npm i -D esbuild, or ESBUILD=/path/to/esbuild); the vx build itself needs no packages.
// Usage: node tools/minify-js.js
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), DIST = path.join(ROOT, 'dist');
const cands = [process.env.ESBUILD, path.join(ROOT, 'node_modules/.bin/esbuild'), '/opt/npm-tools/node_modules/.bin/esbuild', 'esbuild'].filter(Boolean);
const bin = cands.find((c) => spawnSync(c, ['--version'], { encoding: 'utf8' }).status === 0);
if (!bin) { console.error('esbuild not found. Install it (npm i -D esbuild) or set ESBUILD=/path/to/esbuild.'); process.exit(1); }
const kb = (n) => (n / 1024).toFixed(1).padStart(7) + ' KB';
for (const name of ['vx.ui', 'vx.pro', 'vx.runtime']) {
  const src = path.join(DIST, name + '.js'), out = path.join(DIST, name + '.min.js');
  const r = spawnSync(bin, [src, '--minify', '--target=es2018', '--legal-comments=none', '--outfile=' + out, '--log-level=warning'], { encoding: 'utf8' });
  if (r.status) { console.error(r.stderr); process.exit(1); }
  const a = fs.readFileSync(src), b = fs.readFileSync(out);
  console.log(name.padEnd(12), 'source', kb(a.length), '-> min', kb(b.length), ' gzip', kb(zlib.gzipSync(b).length));
}
