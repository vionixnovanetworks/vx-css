'use strict';
/**
 * PostCSS plugin for vx-css: Next.js, webpack, Parcel, Gulp and anything else that runs PostCSS.
 * (Vite users: use 'vx-css/vite' instead, because Vite resolves @import before PostCSS plugins run.)
 *
 *   // postcss.config.js
 *   module.exports = { plugins: { 'vx-css/postcss': {} } };
 *
 *   /* globals.css *\/   @import "vx-css";
 */
const path = require('path');
const { compileInput } = require('./vx-source.js');

const creator = (opts) => {
  opts = opts || {};
  return {
    postcssPlugin: 'vx-css',
    Once(root, helpers) {
      const result = helpers.result; const postcss = helpers.postcss;
      let target = null;
      root.walkAtRules('import', (rule) => { if (!target && /^\s*(?:url\()?["']vx-css["']\)?\s*$/.test(rule.params)) target = rule; });
      if (!target) return;
      const from = (result.opts && result.opts.from) || path.join(opts.root || process.cwd(), 'input.css');
      // pass the @source lines in the same file along
      const lines = [];
      root.walkAtRules('source', (rule) => { lines.push('@source ' + rule.params + ';'); rule.remove(); });
      const r = compileInput({ inputText: '@import "vx-css";\n' + lines.join('\n'), input: from, cwd: opts.root || process.cwd(), config: opts.config, minify: opts.minify });
      const parsed = postcss.parse(r.css, { from: undefined });
      target.replaceWith(parsed.nodes);
      // ask the build tool to watch the project folder
      result.messages.push({ type: 'dir-dependency', plugin: 'vx-css', dir: r.root, glob: '**/*.{html,htm,php,phtml,twig,js,jsx,ts,tsx,vue,svelte,astro,md,mdx,ejs,erb,pug,hbs,njk}', parent: from });
    },
  };
};
creator.postcss = true;
module.exports = creator;
module.exports.default = creator;
