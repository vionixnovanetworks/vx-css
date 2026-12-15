# vx-css

Utility classes with more built in, so people never write their own CSS.
The engine is **PHP 8** (runs on any cPanel / CyberPanel host, no Node needed) and an identical **JS engine** for the browser. Both read one rule file (`rules/rules.json`), and the tests prove their output is byte-identical.

## Status: beta

This is a beta release (`0.4.0-beta.3`). The engines, tests and most kits are solid, but these parts have **not** been verified in real conditions yet, so try them in a test project first:

- The CodeIgniter 4 and Laravel automatic setup (tested against stand-in framework classes only).
- The Vite and PostCSS plugins (tested against stand-ins, not inside Vite or Next.js).
- Firefox, Safari and real phones (kits were run in Chromium only).
- No full accessibility audit has been run, and the HTML sanitiser, markdown renderer and exporters have had no independent security review. Do not feed untrusted content to them in a high-risk setting yet.
- The Flutter, Android and iOS token files are generated but were never compiled.
- `vx.pro.js` is one 147 KB (gzip) file; a per-kit split is planned.

Please report problems with the exact error and your framework version.

## Try it in 30 seconds

```
php bin/vx build --full
```

Then open `example/index.html` (prebuilt CSS) or `example/playground.html` (live, in-browser engine) in a browser.

## Three ways to use it

| Way | How | Best for |
|---|---|---|
| Prebuilt file | `<link rel="stylesheet" href="dist/vx.css">` after `php bin/vx build` (only the classes you use) | Production |
| Full file | `dist/vx.full.css` (about 7.9 MB, every class; zip download only) | Quick demos |
| Browser runtime | `<script src="dist/vx.runtime.js" data-export></script>` | Prototyping. `data-export` adds an "Export CSS" button |

Optional behaviours (tabs, modal, dropdown, toast, theme switch): `<script src="dist/vx.ui.js" defer></script>`. Pro components: `dist/vx.pro.js` (below).

## Use it from any stack (PHP, Node, Python, React, Vue, plain HTML, mobile web views)

The CSS and the `data-*` components are plain files, so any stack can use them. Pick the way that fits:

| Your project | What to do |
|---|---|
| **Plain HTML** (any language) | `<link rel="stylesheet" href="vx.full.min.css">` (every class, no build) and `<script src="vx.ui.js" defer></script>` / `vx.pro.js` |
| **Plain PHP** (index.php, no framework) | Copy this folder in, then add `require __DIR__ . '/vx-css/vx-auto.php';` to `index.php` (or use `auto_prepend_file`). Tags are added to every page by themselves. See below |
| **CodeIgniter 4** | `composer require vionix/vx-css:@beta`. Nothing else: filter, helper and tags register themselves. Your own CSS goes in `input.css` |
| **Laravel** | `composer require vionix/vx-css:@beta`. Nothing else: the service provider is auto-discovered. Your own CSS goes in `input.css` |
| **Express / Node servers** | `app.use(require('vx-css/packages/node/vx-express')({...}))`. Tags are added to every HTML page |
| **Any project, no PHP** (Python, Django, Flask, Rails, React, Vue, Svelte, Express ...) | `npx vx-css init` then `npx vx-css build` (or `npx vx-css watch`). Needs Node 16+ only and gives byte-identical CSS to the PHP engine |
| **Single-page apps** (React, Vue, Svelte, htmx, Turbo) | Load `vx.pro.js` once. Components in elements you add later mount by themselves and clean up when removed |

### `vx.php` drop-in (plain PHP, no command line)

```php
<?php require __DIR__ . '/vx-css/vx-auto.php'; ?>   <!-- that is all: tags are added to every HTML page -->
```

Prefer to place the tags yourself? Use `require .../vx.php`, then `<?= vx_css() ?>` in `<head>` and `<?= vx_js('ui', 'pro') ?>` before `</body>`. A page that already prints them is left alone.

- On localhost, `*.test` and `*.local` (or `VX_DEV=1`) it checks your pages and rebuilds the CSS when one changed, so there is no command to run.
- On a live site it only prints the link (set `VX_DEV=0` or `vx_config(['dev' => false])` to force it). Upload the built `dist/vx.css` with your site.
- Options through `vx_config([...])`: `scan` (which files to read), `root`, `output`, `url`, `hash` (write `vx-<hash>.css` and a manifest for permanent caching), `config` (your own theme file).
- It never breaks a page: if it cannot write the CSS it uses the existing file, or the prebuilt `vx.min.css`.

### Node CLI

```
npx vx-css init            create vx.config.json in your project (edit "content" and "output")
npx vx-css build [--full]  write the CSS and scripts
npx vx-css watch           rebuild on every change
npx vx-css css "md:p-4 hover:bg-primary"
```

`tests/parity-build.js` checks that the Node and PHP builds are identical.

### Single-page apps

`vx.pro.js` watches the page: anything added gets mounted, anything removed gets cleaned up (3D viewers free their GPU memory). `VXPro.mount(el)`, `VXPro.destroy()` and `VXPro.observe(false)` give manual control. Add `data-vx-ignore` to a subtree to leave it alone.

## Documentation

A full HTML documentation site lives in `docs/`: every utility class, component and kit, with live examples, a class finder and search.

```bash
node docs/build.js          # writes docs/site/ (open docs/site/index.html through any web server)
node docs/check-classes.js  # checks every class used in the examples is valid
```

Pages are Markdown files in `docs/src/`. The class tables are generated from `rules/rules.json`, so they never go out of date.

## Commands

```
php bin/vx build            scan content files, write dist/vx.css, vx.min.css, vx.runtime.js, vx.ui.js
php bin/vx build --full     also write vx.full.css / vx.full.min.css
php bin/vx watch            rebuild when content, rules or css change
php bin/vx css "md:p-4 hover:bg-primary"    print CSS for some classes
php bin/vx check            validate rules.json and the config
```

## Configuration: `vx.config.json`

- `content`: globs to scan for class names (HTML, PHP, JS, Blade, anything text).
- `output`, `minify`, `layers` (wrap output in `@layer vx.base, vx.components, vx.utilities`), `darkMode` (`"class"` or `"media"`), `classPrefix`, `safelist`.
- `theme`: all design tokens. Each becomes a CSS variable (`--vx-color-primary`, `--vx-space`, ...). Change a token and every class follows. Themes only override variables, so they switch at runtime with `data-theme="ocean"` and `class="dark"`. Nine ready-made themes (`slate`, `ocean`, `forest`, `indigo`, `rose`, `teal`, `sunset`, `violet`, `citrus`) each have a light and a dark palette that pass WCAG AA. Add the ones you want with `@theme ocean forest;` in `input.css`, or `"bundles": ["ocean"]` in the config.
- `bundles`: names of ready-made themes to include (`"all"` for every one). Same as `@theme` in an input file.

## The classes

Short, familiar class names: `flex items-center gap-4 p-6 md:grid-cols-3 text-xl font-bold bg-primary/20 hover:bg-accent dark:bg-surface rounded-xl shadow-lg`.

Arbitrary values go in brackets: `w-[37px]`, `bg-[#0f0]`, `grid-cols-[1fr_2fr]`, `top-[calc(100%-2rem)]`.
Values are sanitised (no `url()`, `;`, `{}`, quotes, comments), so user-edited content cannot inject CSS.

Extras:

- **Fluid sizing**: `text-fluid-lg`, `p-fluid-md` scale with the viewport.
- **Auto grids**: `grid-fit-48`, `grid-fill-48` (columns as wide as 12rem, no breakpoints).
- **Glass**: `glass`, `glass-strong`.
- **Liquid glass**: utilities `liquid-glass`, `liquid-glass-clear`, `liquid-glass-dark`, `liquid-glass-tint`, plus `liquid-refract` (real edge refraction via an SVG filter that `vx-ui.js` injects; Chromium only, other browsers fall back to blur). Component `vx-liquid` (+ `-dark -tint -pill -interactive -btn -nav`) adds a rim light, a sheen that follows the pointer and a squish on press. Use it over a colourful background.
- **Presets**: `center`, `stack-4`, `hstack-4`, `text-gradient`, `bg-dots`, `bg-grid`.
- **Glow shadows**: `shadow-glow`, `shadow-glow-lg`.
- **Animations**: `animate-spin|ping|pulse|bounce|fade-in|slide-up|zoom-in|wiggle|float|shimmer`. Keyframes are only emitted when used.
- **Variants**: `hover: focus: active: disabled: group-hover: peer-checked: aria-selected: aria-pressed: open: dark: rtl: print: motion-safe:`, breakpoints `sm..2xl`, `max-*`, container queries `@xs..@2xl`, and `!` for important.

## Components (`vx-` prefix)

`vx-btn` (+ `-primary -secondary -accent -success -danger -outline -soft -ghost -sm -lg -block -glow`), `vx-card`, `vx-badge`, `vx-alert`, `vx-input / -select / -textarea / -check / -switch`, `vx-table`, `vx-modal`, `vx-tabs`, `vx-dropdown`, `vx-accordion`, `vx-navbar`, `vx-sidebar`, `vx-breadcrumb`, `vx-pagination`, `vx-progress`, `vx-skeleton`, `vx-spinner`, `vx-toast`, `vx-prose`, `vx-container`.
Components sit in a lower layer, so any utility overrides them: `<button class="vx-btn rounded-full px-8">`.

## Pro components (`dist/vx.pro.js`, the paid tier)

Add `<script src="dist/vx.pro.js" defer></script>`. Everything starts from HTML attributes, works with keyboard and screen readers, follows your theme and dark mode, and fires `vx:*` events. See `example/pro.html`.

| Component | Markup |
|---|---|
| Date picker / range | `<input class="vx-input" data-vx-datepicker [data-range] [data-min] [data-max] [data-format="DD MMM YYYY"]>` |
| Combobox / multi-select / async | `<input data-vx-combobox name="x" data-options='[...]' [data-multiple] [data-create] [data-source="/api?q="]>` |
| Data table | `<table data-vx-datatable data-page-size="10" data-selectable data-resizable data-search="#q">`, with `<th data-sort>` and `<th data-pin>` |
| Sortable lists / kanban | `<div data-vx-sortable data-group="board">` (cards inside; `vx-kanban` classes for columns) |
| Event calendar | `<div data-vx-calendar data-events='[{"date":"2026-12-09","title":"Exam","color":"danger"}]'>` |
| Gantt | `<div data-vx-gantt data-tasks='[{"name":"Design","start":"2026-12-01","end":"2026-12-08","progress":60}]'>` |
| Context menu | `data-vx-contextmenu="#menu"` on any element, plus a `.vx-menu` |
| Command palette | `<dialog class="vx-command" data-vx-command>`, opens with Ctrl/Cmd+K |
| File manager | `<div data-vx-filemanager data-files='[...]'>` |
| Rich text editor | `<div data-vx-editor><textarea name="body"></textarea></div>` |

Call `VXPro.init(element)` after inserting markup dynamically. The editor cleans HTML in the browser with an allow-list, but always sanitise on your server as well.

## Rich text editor (`dist/vx.pro.js`, paid tier)

Demo: `example/editor.html`. Markup: `<div data-vx-editor data-preset="full" name="body">...</div>`.

**Everything in CKEditor 5's browser-side feature list:** bold/italic/underline/strike/sub/sup/code, font family/size/colour/highlight, headings, alignment, indent, RTL, lists (bulleted, numbered, to-do, start/type), links with bookmarks, block quote, code blocks with language, tables (merge/split, header, caption, colours, column resize), images (upload with client-side resize, paste/drop, caption, align, resize, alt), media embeds, special characters, emoji, find and replace (regex), paste from Word/Google Docs cleanup, Markdown autoformat, autolink, `/` slash commands, `@` mentions, `:emoji`, TOC, footnotes, page break, templates, merge fields, restricted editing, source editing (HTML and Markdown), fullscreen, word/character count, autosave, import (.docx, Markdown, HTML, txt), export (HTML, Markdown, txt, Word, print/PDF).

**Beyond CKEditor, no server needed:** comment threads, named versions with word diff and restore, suggestion (track-changes) mode, accessibility checker, readability score and reading time, word-count goal, document minimap, focus/typewriter mode, offline draft recovery, and an AI panel that talks to your own provider.

**Options (data attributes):** `data-preset` basic|standard|full, `data-title`, `data-autosave="key"`, `data-autosave-url`, `data-upload-url`, `data-goal`, `data-minimap`, `data-user`, `data-mentions`, `data-fields`, `data-field-samples`, `data-templates`, `data-ai` / `data-ai-url`.

**JS:** `el.__vxEditor` has `html, set, text, markdown, setMarkdown, undo, redo, command, mode, insertHTML, exportHTML, exportMarkdown, importDocx, comments, versions, saveVersion, accessibility`. Extend with `VXPro.editor.use(function (ed) { ... })`. Events: `vx:change`, `vx:comment`, `vx:version`, and more. On public pages call `VXPro.embeds()` and `VXPro.mergeFields()`.

**Always sanitise on the server too.** Use `\Vx\HtmlSanitizer::clean($_POST['body'])` (`src/HtmlSanitizer.php`, tested by `php tests/html_sanitizer.php`). The browser sanitiser is for editing, not for security.

**Honest limits:** real-time multi-user collaboration and server-side Word/PDF conversion are not included (they need a server; hooks and events are provided). Spell-check is the browser's own. Math and Mermaid previews need you to load KaTeX / Mermaid. Suggestion mode tracks text edits, not formatting. The AI panel ships no model: set `VXPro.editorAI` or `data-ai-url`; the demo uses a mock. `vx.pro.js` is about 260 KB unminified.

## Drag and drop (`dist/vx.pro.js`, paid tier)

Demo: `example/dnd.html`. No JavaScript needed; mouse, touch (press and hold) and keyboard (Space to pick up, arrows to choose a zone, Enter to drop, Esc to cancel) all work, with screen-reader announcements.

```html
<span data-vx-draggable data-drag-group="fruit" data-drag-data='{"id":7}'>Apple</span>
<div data-vx-drop data-accept="fruit" data-max="2" data-drop-mode="append">…</div>
```

- **Draggable:** `data-drag-group`, `data-drag-data` (JSON payload), `data-handle=".grip"`, `data-drag-mode="ghost|move"`, `data-drag-clone` (palette items that leave the original behind), `data-drag-free` (just moves, kept inside `data-bounds`), `data-drag-fixed`.
- **Drop zone:** `data-accept` (groups), `data-max`, `data-drop-axis="x|y"`, and `data-drop-mode`: `append` (default, inserted where you let go), `copy`, `swap`, `free` (lands at the pointer), `remove` (a bin), `none` (you handle it).
- **Events:** `vx:dragstart`, `vx:dragend`, `vx:dragenter`, `vx:dragleave`, `vx:beforedrop` (call `preventDefault()` to refuse), `vx:drop {item, zone, data, from, index, x, y}`, `vx:dropreject {reason}`, `vx:move`.
- **File drop zone:** `<div data-vx-dropfiles data-accept="image/*" data-max-size="2" data-max-files="4" data-preview data-paste data-name="photos[]">`. Click, drop or paste; type, size and count are checked; previews with remove buttons; files go into a real `<input type=file>` so plain form posts work; add `data-upload-url` for uploads with progress. Events `vx:files`, `vx:filesremove`, `vx:upload`; API `el.__vxFiles`.
- **In the rich text editor:** a ⋮⋮ handle beside every block lets you drag to reorder it, and Alt+Shift+Up/Down moves the current block.
- **Limits:** folder drops are not expanded, and reordering lists is handled by `data-vx-sortable`, not by this.

## Platform integration (PHP)

```php
$vx = Vx\Engine::fromFile(__DIR__ . '/vx-css/vx.config.json');
// when a page, plugin or theme changes:
$file = $vx->regenerate([$pageHtml, $pluginHtml], __DIR__ . '/public/assets');   // vx-a81f3c2e.css
```

The file name is a content hash, so browsers cache it forever and a change gives a new URL. Old files are pruned (last 3 kept).

## Tests

```
php tests/run.php && node tests/run.js && php tests/parity.php
```
131 hand-checked cases (including hostile inputs) and a parity test over about 28,000 classes in three modes: PHP and JS must match exactly.

## Roadmap

Arbitrary breakpoints (`min-[900px]:`), safe `url()` support, VS Code extension, online builder, standalone phar CLI, premium components and themes (the paid tier).

## 3D (pro pack)

Demo: `example/3d.html`. Two layers, both driven by classes and `data-*` attributes.

**CSS 3D layer** (no WebGL): `vx-3d-scene`, `data-vx-tilt` (pointer tilt, `data-tilt-glare`, `data-tilt-max`), `vx-3d-flip` (+ `vx-3d-flip-click` for click/Enter), `vx-3d-cube` + `vx-3d-face`, `vx-3d-spin`, `vx-3d-float`, `vx-3d-layers`, `data-vx-orbit` (drag/keys rotate), `data-vx-ring` (3D carousel with buttons, keys, swipe, autoplay), and `data-scroll-scrub="rotateY:0deg>360deg opacity:0>1"` which binds transforms to scroll (`--vx-p` is set too).

**WebGL viewer** (small built-in engine, no extra library):
- `<div data-vx-model src="chair.glb" data-controls>` loads a `.glb`/`.gltf`; `data-shape="box|sphere|torus|cylinder|cone"` draws a built-in shape.
- `<div data-vx-scene>` with children `<i data-3d="box|sphere|plane|cylinder|cone|torus|model" data-pos data-rot data-scale data-size data-color data-metal data-rough data-opacity data-spin data-float>` and `<i data-light="point|dir|ambient">`.
- Options: `data-auto-rotate`, `data-env="studio|sunset|night"`, `data-camera="yaw pitch"`, `data-fov`, `data-exposure`, `data-background`, `data-shadow="off"`, `data-poster`, `data-alt`, `data-eager`, `data-max-dpr`, `data-zoom-range`.
- Hotspots: child `data-hotspot="x y z"` (model fits a -1..1 box). Colour buttons: `data-model-color` + `data-for="#id"` (+ `data-model-material`).
- Events `vx:3dready`, `vx:3derror`, `vx:3dprogress`; API on `el.__vx3d`.
- Loads only when near the viewport, pauses off-screen and in hidden tabs, lowers resolution if frames are slow, recovers from lost GPU context, shows `[data-fallback]` content or the poster when WebGL or the file fails, and a "Load 3D view" button on data-saver or 2G connections.
- Accessibility: `role="img"` with `data-alt`, focusable with arrow keys, `+`/`-`, Home; reduced motion disables auto-rotate, spin, float and tilt, and scroll-scrub jumps to its end state.

**Editor**: a "3D model" block (toolbar or `/`). Stored as `figure.vx-model` with validated `data-model-*` attributes (both sanitisers), mounted on public pages with `VXPro.models()`.

**Limits**: static glTF only. Base-colour textures yes; normal/roughness maps, skinning, animations, morph targets and Draco/Meshopt/KTX2 compressed files no (a clear error is raised and the fallback shows). Shadow is a soft ground shadow. Device tilt is not implemented. Not tested on real phones or low-power GPUs.


## Forms, media, charts and QR (pro pack)
Form kit (masks, validators, OTP, rating, tags, stepper), carousel, lightbox, compare slider, signature pad, copy button, countdown, counters, JSON viewer, tooltip/popover, colour and time pickers, marquee, SVG charts (`data-vx-chart="line|area|bar|hbar|stacked|pie|donut|spark|gauge|heat"`) and a built-in QR encoder (`data-vx-qr`, `VXPro.qr()`). See `example/media.html` and `example/components.html`.

## Declarative AJAX
`data-get/post/put/patch/delete` with `data-target`, `data-swap`, `data-trigger`, `data-confirm`, `data-indicator`, `data-success-toast`, `data-redirect`, `data-close` and more. Same-origin only, CSRF header read from `<meta name="csrf-token">`, and every HTML response is sanitised. A 422 JSON reply with `errors` shows messages under the fields. Try it: `php -S localhost:8000` in this folder, then open `/example/admin.html`.

## Admin kit and page blocks
`.vx-admin` shell (collapsible sidebar, off-canvas on mobile) and 13 copy-paste blocks in `blocks/` (login, register, forgot, OTP, hero, features, pricing, 404, 500, settings, footer, empty state, stat row). Gallery: `example/blocks.html`.

## CRUD generator
`node bin/vx.js crud --sql schema.sql --target php|ci4|laravel|html --out dir`. Generates list with infinite scroll, search, drawer form, validation, prepared statements and CSRF. The plain PHP target was run end to end against SQLite. The CI4 and Laravel targets are syntax-checked only; try them in a real project before relying on them.

## Stack packages (`packages/`)
Node/Express middleware, Python (core, Flask, Django tags, Jinja), React, Vue, Svelte, web components, CodeIgniter 4 and Laravel helpers, and HTML sanitisers in PHP, Node and Python that pass one shared 36-case corpus. Python core and Jinja were tested for real; Django, React and Vue were tested against stubs only; CI4 and Laravel were only syntax-checked.

## Mobile and native
`node bin/vx.js native` emits React Native, Flutter, Android and iOS tokens. See `docs/NATIVE.md` for the support matrix.

## Dev tools
`js/vx-a11y.js` (`VXA11y.run()`, `VXA11y.overlay()`) checks 15 accessibility rules including contrast; use in development only. `example/theme-builder.html` is a live colour builder with a contrast check that exports config JSON.

## FX pack (`css/pro.css`, `example/fx.html`)
- `vx-noise` (+ `-soft`, `-strong`): grain overlay. `vx-gradient-anim` (+ `-fast`, `-slow`) and `vx-aurora-bg`: moving gradient backgrounds.
- `vx-neon` + colour (`vx-neon-cyan/pink/green/amber/violet/accent`), `vx-neon-text`, `vx-neon-pulse`; set `--vx-neon` for any colour.
- `vx-border-spin`: rotating gradient border (uses `@property`).
- `data-vx-magnetic` (`data-strength`, `data-radius`): buttons follow the cursor.
- `data-vx-ring data-value="72"`: animated SVG progress ring (updates when the attribute changes). `.vx-ring-css` with `--vx-p` is the CSS-only version.
- `.vx-fab` and `data-vx-fab` speed dial (`.vx-fab-main` + `.vx-fab-actions`), keyboard and Esc support.
- Toasts now show a countdown bar that pauses on hover (`progress:false` to hide).
- Transitions: `VXPro.transition(fn, 'fade|blur|slide|slide-back|scale')` for in-page changes. For multi-page sites, add `css/vx-page-transitions.css` to every page and put `data-vx-transition="slide"` on a link or its container. Chromium-based browsers animate; others navigate normally.
- Variants `has-checked:`, `has-invalid:`, `has-focus:`, `has-focus-visible:`, `has-disabled:`, `has-hover:` (CSS `:has()`).
- All effects stop under `prefers-reduced-motion`.

## Desk kit (`example/desk.html`)
- **Radial menu, five styles:** `data-vx-radial='[{"id":"copy","label":"Copy","icon":"copy"}]'` (or `data-vx-radial="#menuId"` using the buttons inside that element; a button can point to a submenu with `data-sub="#otherId"`). Pick the look with `data-style="pie|liquid|fan|radar|rings"` (default `pie`; `VXPro.radial.defaults.style` changes the default). Any item with a `sub` list switches to the two-level `rings` style automatically. Right-click or long-press, slide and release, or tap. Arrow keys, Enter and Esc work. Built-in icon names: `VXPro.radial.icons`; any other text or emoji also works as an icon. Items accept `danger`, `disabled`, `color`. Event: `vx:radial` with `{id, label, item, parent}`.
- **Shortcuts:** `VXPro.shortcuts.register('mod+s', fn, {desc, group})`, sequences like `'g d'`, or `data-vx-shortcut="mod+k"` on a button. `Ctrl+/` or `?` shows an auto-generated list. Plain keys are ignored while typing in fields.
- **Workspace:** `data-vx-workspace data-persist="name" data-grid="20"` with children `data-panel data-title data-x data-y data-w data-h`. Drag titles, resize the corner, arrow keys move and Shift+arrows resize. API on `el.__vxDesk`: `layout() apply() saveAs(name) applyNamed(name) names() reset()`.
- **Windows:** `data-vx-windows` adds minimize, maximize, close, a taskbar, snap to left, right or top edge, double-click title to maximize, and `open({title,text|html})`, `tile()`, `cascade()`.
- **Split view:** `data-vx-split` panes now scroll independently.

## Modern kit (`example/modern.html`)
Everything starts from data attributes. Where the browser has the native feature, vx uses it. Where it does not, a small script gives the same result. `VXPro.support` tells you what this browser has.

**Modern CSS layer**
- New variants: `starting:` (enter transitions), `not-hover:` `not-focus:` `not-first:` `not-last:` `not-checked:` `not-disabled:` (and more), `in-hover:` `in-focus:` `in-open:`, `popover-open:`, `user-invalid:`, `inert:`, and `supports-anchor:` `supports-scroll-timeline:` `supports-base-select:` `supports-sibling-index:` (with `no-supports-*:` for the opposite).
- Scroll-driven utilities: `scroll-reveal`, `scroll-reveal-x`, `scroll-reveal-scale`, `scroll-parallax`, `scroll-progress`. Stagger: `stagger`, `stagger-fast`, `stagger-slow` on each child (uses `sibling-index()`, or `data-vx-stagger` on the parent for older browsers). Others: `select-base`, `field-sizing-content`, `transition-discrete`, `text-trim`.
- Anchored popovers: `<button popovertarget="p" data-vx-anchor="p">` and `<div id="p" popover class="vx-anchored" data-placement="bottom-start">`. Placements: bottom/top (+ `-start`, `-end`), left, right. It flips at the screen edge.
- `<select class="vx-select">` is fully styleable where `appearance: base-select` works, and a normal styled select elsewhere.
- `<div data-vx-snap>` is a scroll-snap carousel with dots, arrows and arrow keys (`data-autoplay="4000"` is optional). `<div data-vx-scroll-progress>` is a reading progress bar.

**Product tour** (`vx-tour`)
```html
<button data-vx-tour-start="#tour">Take the tour</button>
<ol hidden id="tour" data-vx-tour data-persist="home" data-autostart>
  <li data-target="#search" data-title="Search" data-placement="bottom">Press / anywhere.</li>
</ol>
<button data-vx-beacon data-persist="alerts">Alerts</button>
<div data-vx-checklist data-persist="onboard"><div data-vx-checklist-bar></div>
  <label><input type="checkbox" data-key="tour" data-complete-on="tour:finish:home"> Take the tour</label></div>
```
Arrow keys and Esc work. Missing targets are skipped. `data-persist` remembers that the user has seen it. API: `VXPro.tour.start('#tour')`, `.seen(id)`, `.reset(id)`. Events: `vx:tour` (`start`, `step`, `finish`, `skip`), `vx:checklist`.

**Image cropper and colour picker**
```html
<div data-vx-cropper data-src="photo.jpg" data-aspect="1" data-ratios="free,1,1.7778,0.8" data-shape="circle" data-input="#file" data-output-width="512"></div>
<script>el.vxCropper.toBlob(function (blob) { /* upload */ }, 'image/jpeg', .9)</script>
<input data-vx-colorpicker data-format="hex|oklch|rgb|hsl" data-alpha data-swatches="#ef4444,#22c55e" value="#4f46e5">
```
The cropper has move, resize, ratios, rotate, flip and keyboard support (arrows move, Alt plus arrows resize). The colour picker works in OKLCH, warns when a colour is outside normal screens, and makes shades. `VXPro.color.parse/format/contrast` are available.

**PWA kit**
`node bin/vx.js pwa --out pwa` (or `php bin/vx pwa --out=pwa`) reads the `pwa` section of `vx.config.json` and writes `manifest.webmanifest`, `sw.js`, `offline.html`, icons and `pwa-snippet.html`. Both commands write identical files. The generated icons are placeholders; pass `--icon logo.png` (square PNG, 512 px or bigger) to use yours. Copy the files to your web root. Then add `data-vx-sw="/sw.js"` on `<html>`, `<button data-vx-install hidden>`, `<div data-vx-offline hidden>` and `<span data-vx-queue-count>`. The worker caches pages and assets, shows the offline page, and saves POST/PUT/PATCH/DELETE requests made offline to replay later. `VXPro.pwa.send(url, opts)` does the same from your own code.

**Notification centre**
`<div data-vx-notify data-src="/api/notes.json" data-poll="30" data-sse="/events" data-persist="notes" data-toast></div>`. Items are `{id, title, text, time, href, type: info|success|warning|danger|message}`. Add them from code with `VXPro.notify.push({...})`. Read state is saved in the browser. Events: `vx:notify` (`push`, `read`, `readall`, `click`, `open`).

## Install

```bash
npm install vx-css --save-dev && npx vx-css init && npx vx-css build   # Node
composer require vionix/vx-css:@beta                                     # PHP
pip install vx-css                                                      # Python helpers
```

Full setup for every language, plus how to publish to npm, Composer and PyPI, is in the documentation (Get started).

## License

MIT. See [LICENSE](LICENSE). The sample fonts in `fonts/` keep their own licences (`fonts/licenses`).
