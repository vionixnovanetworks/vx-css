'use strict';
/**
 * vx-source.js - input file (`@import "vx-css"`) and automatic source detection for the Node tools
 * (CLI `vx-css -i input.css -o output.css`, the Vite plugin and the PostCSS plugin).
 *
 *   input.css:   @import "vx-css";            <- replaced by the generated stylesheet
 *                @source "../shared/views";    <- also scan this folder (even if it is git-ignored)
 *                @source not "legacy";         <- never scan this folder
 *                ...your own CSS below...
 *
 * Without a "content" list in vx.config.json, every source file of the project is found by itself: it skips
 * node_modules, vendor, .git, build output, files named in .gitignore, binary files and the generated CSS.
 */
const fs = require('fs');
const path = require('path');

const SOURCE_EXT = new Set(['html', 'htm', 'php', 'phtml', 'twig', 'js', 'jsx', 'mjs', 'cjs', 'ts', 'tsx', 'vue', 'svelte', 'astro',
  'md', 'mdx', 'erb', 'ejs', 'pug', 'hbs', 'handlebars', 'njk', 'liquid', 'jinja', 'j2', 'py', 'rb', 'razor', 'cshtml', 'json']);
const SKIP_DIRS = new Set(['node_modules', 'vendor', '.git', '.svn', '.hg', 'dist', 'build', '.next', '.nuxt', '.output', '.svelte-kit',
  '.cache', '.turbo', 'coverage', 'storage', 'writable', 'bootstrap', '__pycache__', '.venv', 'venv', '.idea', '.vscode']);
const SKIP_FILES = new Set(['vx.ui.js', 'vx.pro.js', 'vx.runtime.js', 'package-lock.json', 'composer.lock', 'yarn.lock', 'pnpm-lock.yaml', 'composer.json', 'package.json', 'vx.config.json', 'tsconfig.json']);
const MAX_BYTES = 1024 * 1024;

function globToRegex(g) {
  g = g.replace(/\\/g, '/').replace(/^\.\//, '');
  let re = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*' && g[i + 1] === '*') { re += '.*'; i++; if (g[i + 1] === '/') i++; }
    else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return re;
}

/** A small .gitignore reader: handles comments, negation is ignored, trailing / (folders), * and ** patterns. */
function readIgnore(root) {
  const rules = [];
  let text = '';
  try { text = fs.readFileSync(path.join(root, '.gitignore'), 'utf8'); } catch (e) { return rules; }
  for (let line of text.split(/\r?\n/)) {
    line = line.trim();
    if (!line || line[0] === '#' || line[0] === '!') continue;
    const dirOnly = line.endsWith('/');
    line = line.replace(/\/+$/, '');
    const anchored = line.includes('/');
    line = line.replace(/^\//, '');
    const body = globToRegex(line);
    rules.push({ dirOnly, re: new RegExp(anchored ? '^' + body + '$' : '(?:^|/)' + body + '$') });
  }
  return rules;
}

function isBinary(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(512);
    const n = fs.readSync(fd, buf, 0, 512, 0);
    for (let i = 0; i < n; i++) if (buf[i] === 0) return true;
    return false;
  } catch (e) { return true; } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch (e) { /* ignore */ } }
}

/**
 * @param {string} root         project folder to search
 * @param {object} o            { include:[folders or files], exclude:[folders or files], skipFiles:[absolute paths] }
 * @returns {string[]}          absolute paths of source files, sorted
 */
function detectSources(root, o) {
  o = o || {};
  root = path.resolve(root);
  const ignore = readIgnore(root);
  const excl = (o.exclude || []).map((p) => path.resolve(root, p));
  const skipFiles = new Set((o.skipFiles || []).map((p) => path.resolve(p)));
  const out = new Set();
  const rel = (p) => path.relative(root, p).split(path.sep).join('/');
  const ignored = (p, isDir) => ignore.some((r) => (!r.dirOnly || isDir) && r.re.test(rel(p)));
  const excluded = (p) => excl.some((e) => p === e || p.startsWith(e + path.sep));

  const walk = (dir, forced, depth) => {
    if (depth > 12) return;
    let list;
    try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
    for (const d of list) {
      const p = path.join(dir, d.name);
      if (excluded(p)) continue;
      if (d.isDirectory()) {
        if (!forced && (SKIP_DIRS.has(d.name) || ignored(p, true))) continue;
        if (d.name === '.git') continue;
        walk(p, forced, depth + 1);
      } else if (d.isFile()) {
        if (skipFiles.has(p) || SKIP_FILES.has(d.name)) continue;
        if (!forced && ignored(p, false)) continue;
        const ext = path.extname(d.name).slice(1).toLowerCase();
        if (!SOURCE_EXT.has(ext) || d.name.endsWith('.min.js')) continue;
        let st;
        try { st = fs.statSync(p); } catch (e) { continue; }
        if (st.size > MAX_BYTES || isBinary(p)) continue;
        out.add(p);
      }
    }
  };
  walk(root, false, 0);
  for (const extra of o.include || []) {
    const abs = path.resolve(root, extra);
    let st;
    try { st = fs.statSync(abs); } catch (e) { continue; }
    if (st.isDirectory()) walk(abs, true, 0); else if (st.isFile() && !excluded(abs)) out.add(abs);
  }
  return Array.from(out).sort();
}

/** Pulls `@import "vx-css"`, `@source` and `@theme` lines out of an input stylesheet. */
function parseInput(text) {
  const include = [], exclude = [], themes = [];
  let hasImport = false;
  let rest = text.replace(/^[ \t]*@source\s+(not\s+)?(["'])(.+?)\2\s*;?[ \t]*\r?\n?/gm, (m, not, q, p) => { (not ? exclude : include).push(p); return ''; });
  rest = rest.replace(/^[ \t]*@theme[ \t]+([A-Za-z0-9_\-, \t]+?)[ \t]*(?:;|(?=\r?\n|$))[ \t]*\r?\n?/gm, (m, list) => { for (const n of list.split(/[\s,]+/)) if (n) themes.push(n); return ''; });
  rest = rest.replace(/^[ \t]*@import\s+(?:url\()?(["'])vx-css\1\)?\s*;?[ \t]*(?:\r?\n|$)/m, () => { hasImport = true; return '\u0000VX\u0000\n'; });
  return { rest, include, exclude, themes, hasImport };
}

/**
 * Builds the stylesheet for an input file.
 * @returns {{css:string, files:string[], root:string}}
 */
function compileInput(opts) {
  const { Engine, scanFiles } = require('./vx-node.js');
  const cwd = path.resolve(opts.cwd || process.cwd());
  const inputText = opts.inputText !== undefined ? opts.inputText : fs.readFileSync(opts.input, 'utf8');
  const inputDir = opts.input ? path.dirname(path.resolve(opts.input)) : cwd;
  const parsed = parseInput(inputText);

  let cfgPath = opts.config ? path.resolve(opts.config) : path.join(cwd, 'vx.config.json');
  const projectConfig = fs.existsSync(cfgPath);
  if (!projectConfig) cfgPath = path.join(__dirname, '..', 'vx.config.json');
  const vx = Engine.fromFile(cfgPath);
  if (opts.bundles) vx.useBundles(opts.bundles === true ? ['all'] : String(opts.bundles).split(','));
  vx.useBundles(parsed.themes);

  let files;
  const ownContent = projectConfig && Array.isArray(vx.config.content) && vx.config.content.length > 0;
  if (ownContent) {
    files = vx.contentFiles();
  } else {
    files = detectSources(cwd, {
      include: parsed.include.map((p) => path.resolve(inputDir, p)),
      exclude: parsed.exclude.map((p) => path.resolve(inputDir, p)),
      skipFiles: [opts.output, opts.input].filter(Boolean),
    });
  }
  const css = vx.build(scanFiles(files), opts.minify === undefined ? undefined : !!opts.minify);
  const body = parsed.hasImport ? parsed.rest.replace('\u0000VX\u0000', () => css) : css + '\n' + parsed.rest;
  return { css: body, files, root: cwd, engine: vx, hadImport: parsed.hasImport, unknownThemes: vx.unknownBundles() };
}

module.exports = { detectSources, parseInput, compileInput, SOURCE_EXT };
