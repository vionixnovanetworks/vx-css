---
title: Installation
desc: Install with npm or npx, Composer, pip, a CDN, or plain files. Every way gives you the same classes.
group: Get started
order: 10
---
Pick the row that matches your project, then follow its section. After that, go to [Your first page](first-page.html).

| You use | Install with |
|---|---|
| Any website, you have Node | [npm / npx](#npm-and-npx-recommended) |
| PHP only (cPanel, CyberPanel, no Node on the server) | [Composer or a plain folder](#php-composer-or-plain-folder) |
| Python (Django, Flask, FastAPI) | [pip plus npx](#python-pip) |
| Only want to try it | [One CSS file](#one-css-file-fastest) or a [CDN](#cdn) |
| React, Vue, Svelte, Angular | [Frameworks](stacks.html#frameworks) |
| Mobile app | [Mobile and native](native.html) |

::: note What gets installed
The package contains the **build tool** (`vx`), the ready-made **JavaScript** (`vx.ui.js`, `vx.pro.js`) and the **rules** that define every class. Your own CSS file is then *generated* from the classes in your HTML, so it only contains what you use.
:::

## npm and npx (recommended)

You need [Node.js](https://nodejs.org) 16 or newer. Check with `node -v`.

### Option A: install in your project (the recommended way)

```bash
npm install vx-css
```

Create a stylesheet, for example `src/input.css`, with one line in it:

```css
@import "vx-css";
```

Then run the build. It finds your pages by itself (no list of files to write), skips `node_modules`, `vendor`, build folders and anything in `.gitignore`, and writes the stylesheet:

```bash
npx vx-css -i src/input.css -o public/css/vx.css --watch
```

Drop `--watch` for a single build, and add `--minify` for the live site. The scripts `vx.ui.js` and `vx.pro.js` are copied next to the CSS. Link them:

```html
<link rel="stylesheet" href="/css/vx.css">
<script src="/css/vx.ui.js" defer></script>
```

Your own CSS can go in the same input file, below the import. Optional lines control which files are read and which ready-made themes are added:

```css
@import "vx-css";
@source "../shared/templates";   /* also read this folder, even if .gitignore hides it */
@source not "legacy";            /* never read this folder */
@theme ocean forest;             /* add these light + dark themes (see Dark mode and themes) */
```

Shortcuts for `package.json`:

```json
{ "scripts": { "dev": "vx-css -i src/input.css -o public/css/vx.css --watch",
               "build": "vx-css -i src/input.css -o public/css/vx.css --minify" } }
```

Colours, fonts and other theme values go in `vx.config.json` (`npx vx-css init` creates one). If you put a `content` list in it, only those files are read.

#### With Vite (Vite, SvelteKit, Astro, Nuxt, Laravel Vite)

```js
// vite.config.js
import vx from 'vx-css/vite';
export default { plugins: [vx()] };
```

```css
/* main.css */
@import "vx-css";
```

```js
// main.js
import './main.css';
import 'vx-css/ui';      // behaviours; add import 'vx-css/pro' for the pro kits
```

#### With PostCSS (Next.js, webpack, Parcel, Gulp)

```js
// postcss.config.js
module.exports = { plugins: { 'vx-css/postcss': {} } };
```

Put `@import "vx-css";` in your main stylesheet, and `import 'vx-css/ui'` in your app.

#### The older commands

`npx vx-css init`, `npx vx-css build` and `npx vx-css watch` still work. They read the `content` and `output` settings from `vx.config.json` and write `dist/vx.css`.

### Option B: npx with nothing installed

`npx` downloads the tool, runs it once and throws it away. Good for a quick start or a build server.

```bash
npx vx-css init
npx vx-css build
npx vx-css css "md:p-4 hover:bg-primary"     # print the CSS for a few classes
```

::: warn Use vx-css, not vx
The command is `npx vx-css …`. If you type `npx vx` you will get a different package with a similar name. Inside a project where vx-css is installed, the short command `vx` also works in `package.json` scripts.
:::

### Option C: install the command globally

```bash
npm install -g vx-css
vx build
```

### What the build makes

| File | Use |
|---|---|
| `dist/vx.css`, `dist/vx.min.css` | Your CSS with only the classes you use |
| `dist/vx.ui.js` | Modal, dropdown, tabs, accordion, toast, dark mode (about 11 KB) |
| `dist/vx.pro.js` and `css/pro.css` | The kits. Load only on pages that use a kit |
| `dist/vx.runtime.js` | Runs the engine in the browser, for prototypes only |

`--full` also writes `vx.full.css`, a file with **every** class (about 7.9 MB).

### Update and remove

```bash
npm update vx-css           # newest version allowed by your package.json
npm install vx-css@latest   # jump to the newest
npm uninstall vx-css
```

## PHP: Composer or plain folder

You do not need Node. The PHP build produces **exactly the same CSS** as the Node build.

### With Composer

```bash
composer require vionix/vx-css:@beta
```

(`:@beta` is needed while the only releases are betas. After the first stable release, plain `composer require vionix/vx-css` works.)

- **CodeIgniter 4 and Laravel** need nothing more. The package registers itself, builds the CSS from your views and adds the tags to every HTML page. See [Use it with your language](stacks.html#php).
- **Any other PHP project:** `php vendor/vionix/vx-css/bin/vx init` and `php vendor/vionix/vx-css/bin/vx build`, or use the drop-in below.
- **Your own CSS:** create `input.css` in the project root, the same file the npm route uses (see the next part). No extra link tag is needed.

### Without Composer (plain folder, good for cPanel)

1. Download the zip and unzip it.
2. Upload the folder to your site, for example `public_html/vx-css/`. (In cPanel use **File Manager → Upload**, then **Extract**.)
3. Build once (SSH, or the cPanel Terminal): `php vx-css/bin/vx build`.

Or skip the command line entirely with the drop-in:

```php
<?php require __DIR__ . '/vx-css/vx-auto.php'; ?>
```

That one line adds the stylesheet and scripts to every HTML page. If you would rather place the tags yourself, load `vx.php` instead and print `<?= vx_css() ?>` in `<head>` and `<?= vx_js('ui', 'pro') ?>` before `</body>`. In development the stylesheet rebuilds the file when your pages change. On a live site set it to production mode so it only prints the `<link>`. See [Use it with your language](stacks.html#php).

## Python (pip)

```bash
pip install vx-css          # the helpers for Django, Flask and FastAPI
npm install vx-css --save-dev   # the build tool (or use npx vx-css build)
```

The Python package prints the right `<link>` and `<script>` tags, builds the CSS in development, and cleans HTML. The CSS itself is made by the same `vx` command, so Node is needed **on your computer or build server**, not on the live server. Details: [Python section](stacks.html#python).

## One CSS file (fastest)

Take `vx.full.min.css` from the zip download (every class, about 7.9 MB, about 390 KB when the server compresses it) and link it. It is not in the npm or Composer package. Good for learning and demos. Not for production, where the build is much smaller. If you want a smaller file with no build, use `vx.min.css` (about 350 KB, 57 KB compressed): components and the common classes.

```html
<link rel="stylesheet" href="vx.full.min.css">
<script src="vx.ui.js" defer></script>
```

## CDN

Once the package is published to npm, public CDNs serve its files with no install:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/vx-css@0.4.0/dist/vx.min.css">
<script src="https://cdn.jsdelivr.net/npm/vx-css@0.4.0/dist/vx.ui.min.js" defer></script>
```

Always put a version number in the link. A CDN link is for trying things. A production site should use its own built file.

## Check that it works

Make `index.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="stylesheet" href="dist/vx.css">
</head>
<body class="p-8">
  <button class="vx-btn vx-btn-primary">It works</button>
</body>
</html>
```

Run `npx vx-css build` and open the file. If the button is styled, you are done. If not, see [Troubleshooting](../reference/faq.html).

## Files that matter

| File | Purpose |
|---|---|
| `vx.config.json` | Where your HTML is, where the CSS goes, your colours. See [Configuration](configuration.html) |
| `dist/vx.css` | The file you link. Rebuilt by the command. Do not edit by hand |
| `rules/rules.json` | The list of all classes. Normally you never touch it |
