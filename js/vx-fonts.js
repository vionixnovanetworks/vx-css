'use strict';
/**
 * vx fonts: bundled open-licence (OFL) web fonts, no downloads from third parties.
 *   vx fonts                      list the families
 *   vx fonts add inter poppins    copy those families + a vx-fonts.css into your project
 *   vx fonts add all              copy every family
 *   options: --out public/fonts   (default "public/fonts")
 */
const fs = require('fs'); const path = require('path');
const ROOT = path.join(__dirname, '..', 'fonts');
function list() { return JSON.parse(fs.readFileSync(path.join(ROOT, 'fonts.json'), 'utf8')); }
function cli(args, say) {
  say = say || ((s) => process.stdout.write(s + '\n'));
  let out = 'public/fonts'; const pos = [];
  for (let i = 0; i < args.length; i++) { if (args[i] === '--out') out = args[++i]; else pos.push(args[i]); }
  const all = list(), sub = pos[0] || 'list';
  if (sub === 'list') {
    say('family          class                 type     weights        size');
    all.forEach((f) => say(f.name.padEnd(15) + ' font-' + f.key.padEnd(16) + f.category.padEnd(8) + ' ' + f.weights.map((w) => w.replace(' ', '-')).join(',').padEnd(14) + ' ' + f.kb + ' KB'));
    say('\nvx fonts add <class names>   e.g.  vx fonts add inter poppins   (or: add all)');
    return 0;
  }
  if (sub !== 'add') { say('usage: vx fonts [list | add <names...|all> [--out dir]]'); return 1; }
  const want = pos.slice(1); if (!want.length) { say('name at least one family, or "all". See: vx fonts list'); return 1; }
  const pick = want.indexOf('all') >= 0 ? all : want.map((n) => { const f = all.filter((x) => x.key === n.replace(/^font-/, ''))[0]; if (!f) throw new Error('unknown font "' + n + '" (see: vx fonts list)'); return f; });
  const dest = path.resolve(out); fs.mkdirSync(path.join(dest, 'files'), { recursive: true }); fs.mkdirSync(path.join(dest, 'licenses'), { recursive: true });
  const css = ['/* vx fonts: ' + pick.map((f) => f.name).join(', ') + ' (SIL Open Font License) */']; let kb = 0;
  pick.forEach((f) => {
    fs.readFileSync(path.join(ROOT, 'css', f.key + '.css'), 'utf8').trim().split('\n').forEach((l) => css.push(l.replace('../files/', 'files/')));
    fs.readdirSync(path.join(ROOT, 'files')).filter((n) => n.indexOf(f.key + '-') === 0).forEach((n) => fs.copyFileSync(path.join(ROOT, 'files', n), path.join(dest, 'files', n)));
    fs.copyFileSync(path.join(ROOT, 'licenses', f.key + '.txt'), path.join(dest, 'licenses', f.key + '.txt')); kb += f.kb;
  });
  fs.copyFileSync(path.join(ROOT, 'licenses', 'OFL.txt'), path.join(dest, 'licenses', 'OFL.txt'));
  fs.writeFileSync(path.join(dest, 'vx-fonts.css'), css.join('\n') + '\n');
  say('copied ' + pick.length + ' famil' + (pick.length === 1 ? 'y' : 'ies') + ' (' + kb + ' KB) to ' + path.relative(process.cwd(), dest));
  say('add to <head>:  <link rel="stylesheet" href="/' + path.relative(process.cwd(), path.join(dest, 'vx-fonts.css')).replace(/\\/g, '/').replace(/^public\//, '') + '">');
  say('then use:       ' + pick.map((f) => 'font-' + f.key).join('  '));
  return 0;
}
module.exports = { cli, list };
