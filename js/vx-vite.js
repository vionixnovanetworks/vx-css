'use strict';
/**
 * Vite plugin for vx-css (works with Vite 4, 5, 6 and tools built on it: SvelteKit, Astro, Nuxt, Laravel Vite, Remix).
 *
 *   // vite.config.js
 *   import vx from 'vx-css/vite';
 *   export default { plugins: [vx()] };
 *
 *   /* main.css *\/   @import "vx-css";
 *   // main.js        import './main.css'; import 'vx-css/ui';
 *
 * The stylesheet is made from your own source files (found by themselves) and refreshes when one of them changes.
 */
const path = require('path');
const { compileInput, SOURCE_EXT } = require('./vx-source.js');

const IMPORT_RE = /@import\s+(?:url\()?["']vx-css["']\)?/;

function vx(options) {
  options = options || {};
  let root = process.cwd();
  const cssIds = new Set();      // stylesheet files that use @import "vx-css"
  let sources = new Set();        // source files seen at the last build

  return {
    name: 'vx-css',
    enforce: 'pre',
    configResolved(cfg) { root = cfg.root || root; },
    transform(code, id) {
      const file = id.split('?')[0];
      if (!/\.(css|pcss|postcss)$/i.test(file) || !IMPORT_RE.test(code)) return null;
      cssIds.add(file);
      const r = compileInput({ inputText: code, input: file, cwd: options.root || root, config: options.config, minify: options.minify });
      sources = new Set(r.files);
      if (typeof this.addWatchFile === 'function') for (const f of r.files) this.addWatchFile(f);
      return { code: r.css, map: null };
    },
    // a source file changed: rebuild every stylesheet that uses vx-css
    handleHotUpdate(ctx) {
      const ext = path.extname(ctx.file).slice(1).toLowerCase();
      if (!SOURCE_EXT.has(ext) || ctx.file === undefined) return;
      const mods = [];
      for (const id of cssIds) for (const m of ctx.server.moduleGraph.getModulesByFile(id) || []) {
        ctx.server.moduleGraph.invalidateModule(m);
        mods.push(m);
      }
      return mods.length ? ctx.modules.concat(mods) : undefined;
    },
  };
}

module.exports = vx;
module.exports.default = vx;
module.exports.vx = vx;
