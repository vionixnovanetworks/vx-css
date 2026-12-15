# Changelog

## 0.4.0-beta.5 (2026-12-16)
- Fix: a short project `vx.config.json` no longer wipes the built-in theme. The `theme` in your file is now merged over the built-in one (both engines), so a file with only `{"theme":{"colors":{"primary":"#e11d48"}}}` keeps `text-4xl`, `bg-rose-500` and every other token. Before, the shorter `theme` replaced the whole thing and those classes were silently missing. Lists (a font size `[size, line-height]`) replace as a whole; `content`, `output` and the other keys are not inherited. New test `tests/config-merge-test.js` (PHP and Node give the same result).
- Fix (Composer / PHP, development mode): the stylesheet is now rebuilt when a page, `input.css`, `vx.config.json` or the vx-css files themselves changed. It used to compare file times only, so a page replaced by a copy with an older time, a changed config, or an updated package left a stale stylesheet. The check now uses a fingerprint (path, time, size) kept in `.vx-sig` next to the output.
- The CodeIgniter welcome page is rewritten with vx classes as a demo of the Composer route.

## 0.4.0-beta.4 (2026-12-13)
- Theme bundles: nine ready-made themes (`slate`, `ocean`, `forest`, `indigo`, `rose`, `teal`, `sunset`, `violet`, `citrus`), each with a light and a dark palette, grouped by colour harmony (calm, balanced, vibrant). `data-theme="ocean"` plus the `dark` class gives Ocean's dark colours; `darkMode: "media"` works too. Palettes were picked in OKLCH and checked for WCAG 2.2 AA in light and dark (4.5:1 text and button labels, 3:1 focus ring); `tests/theme-contrast.js` fails the build if one slips. `node tools/make-themes.js` regenerates `themes/bundles.json`.
- Add the themes you want with `@theme ocean forest;` in `input.css` (npm and Composer routes, same result), `@theme all;` for every one, or `"bundles": [...]` in `vx.config.json`. A project now gets only the default palette and `dark` unless it asks for more (the prebuilt `dist/vx.min.css` still contains every theme). `ocean`, `sunset` and `forest` are no longer always on: list them with `@theme`.
- A theme you define yourself can carry its own `dark` section (`theme.themes.<name>.dark.colors`). A theme of your own with the same name as a ready-made one wins.
- The built-in `dark` theme now passes AA: a lighter primary with dark text on it, plus dark versions of the success, warning, danger and info colours. This changes how the default dark mode looks. The old ocean, sunset and forest colours (white text on a mid-tone fill, 3.3 to 3.7:1) were replaced with accessible ones.
- `vx native` writes `<name>` and `<name>Dark` for the themes you include. `--bundles=all` (or `--bundles=a,b`) on both CLIs. New tests `tests/theme-test.js` (PHP and Node give the same stylesheet, class and media dark modes) and `tests/theme-contrast.js`.

## 0.4.0-beta.3 (2026-12-12)
- Composer / PHP side: the PHP engine reads the same `input.css` as the npm tools (`@import "vx-css"`, your own CSS, `@source`, `@source not`; the combined file is still one stylesheet and one tag). New settings in `vx.config.json`: `input` (where your stylesheet is) and `inject: false` (turn the automatic tags off; also `VX_INJECT=0`). If the public output folder cannot be written, pages get the prebuilt stylesheet inline and the reason goes to the PHP error log. New test `tests/composer-test.js`, including a check that PHP and Node give the same stylesheet for the same `input.css`.
- Docs say `composer require vionix/vx-css:@beta` while only betas exist.

## 0.4.0-beta.2 (2026-12-12)
- Public text no longer names or compares other frameworks. The migration page is now "Layout and component names".

## 0.4.0-beta.1 (2026-12-12)
- Version labels fixed (the CSS header and `Engine::VERSION` said 0.1.0). `.gitattributes` keeps examples, docs, tests and the full-CSS files out of the Composer package. The `vx.php` fallback is now `vx.min.css`. Docs no longer point CDN links at the full CSS, which is not in the npm package. README status section added.
- New npm flow: `@import "vx-css"` in an input file, `npx vx-css -i input.css -o output.css [--watch] [--minify]`, automatic source detection (no `content` list needed; skips node_modules, vendor, build folders and .gitignore), `@source` / `@source not`, a Vite plugin (`vx-css/vite`) and a PostCSS plugin (`vx-css/postcss`), and package `exports` (`vx-css/ui`, `vx-css/pro`, `vx-css/css`). The big `vx.full*.css` files no longer ship in the npm package.
- Zero-setup mode: `vx_auto()` / `vx-auto.php` (plain PHP), a CodeIgniter 4 filter, helper and `vx:build` command that register themselves through Composer, a Laravel service provider and middleware found by auto-discovery, and automatic tag injection in the Express middleware. Pages get the CSS and JS tags without editing layouts.
- `vx_publish_js()` copies the minified `vx.ui.js` and `vx.pro.js` next to the CSS on first use. The Node CLI now publishes the minified builds too.
- `vx_inject()` adds the pro script only when a page uses a behaviour that lives there.

## 0.4.0 (2026-12-11)
- Utility class coverage: 23,285 of 23,286 classes (the last one, `container`, is in CSS). 16 new colour families, masks, transforms, shadow colours, logical properties, container scales.
- About 585 components added: grid (`vx-row`/`vx-col-*`), button groups, forms, list group, navbar, dropdown directions, modal and drawer sizes, progress/spinner/skeleton variants. New page: "Layout and component names".
- Sidebar family (`vx-sidebar-*`) and styled scrollbars (`vx-scrollbar-*`).
- Slider: `data-vx-carousel` is now a full slider (several slides per view, breakpoints, fade, coverflow, cards, vertical, thumbnails, lazy loading, auto height, touch drag).
- New JavaScript kits, all inside `vx.pro.js`: reveal on scroll, parallax, smooth scroll, sparklines, fuzzy live filter, syntax highlighting, code editor, markdown element, media player, dashboard grid, masonry, gestures, tile map, PDF viewer shell, export (CSV, Excel, JSON, HTML, PNG, print), animation engine (`VXPro.animate`, `VXPro.timeline`).
- Minified JavaScript builds: `node tools/minify-js.js` writes `dist/*.min.js` (needs esbuild).
- Docs: slider, scroll effects, code, data tools and layout/media pages. Catalog (`example/catalog`), showcase (`example/showcase.html`) and JavaScript showcase (`example/showcase_java.html`).
- Tests: 198 cases, PHP and Node builds identical.

## 0.1.0
- First internal build.
