---
title: Use it with your language
desc: Step-by-step setup for PHP, CodeIgniter, Laravel, Node, Python, React, Vue, Svelte, Angular and mobile apps.
group: Get started
order: 20
---
Everything produces the same CSS and the same `data-vx-*` behaviour. What changes is how you print the tags and when you run the build.

**In every setup:** run the build in **development** (watch mode) and once more in your **deploy step**. Do not build on the live server unless you have to.

## PHP

Every PHP setup works the same way: the CSS and JS tags are **added to your pages for you**, the CSS builds itself from your views, and the scripts are copied to a public folder. You do not edit your layouts. (`vx_css()` and `vx_js()` still exist if you want the tags in a special place; a page that already prints them is left alone.)

### CodeIgniter 4

```bash
composer require vionix/vx-css:@beta
```

That is all. CodeIgniter finds the package by itself, loads its filter and helper, builds `public/vx/vx.css` from `app/Views`, copies `vx.ui.js` and `vx.pro.js` next to it and adds the tags to every HTML page. Optional: `php spark vx:build` makes the CSS right away, for example in your deploy script.

The folder `public/vx/` must be writable by PHP. If it is not, pages still get a stylesheet (the prebuilt one, sent inline) and the reason is written to the PHP error log.

### Laravel

```bash
composer require vionix/vx-css:@beta
```

Laravel finds the service provider by itself. It adds a middleware to the `web` group, builds `public/vx/vx.css` from `resources/views`, and the tags appear on every HTML page. `php artisan vx:build` is optional. `@vxCss`, `@vxJs` and `@vxFlash` still work if you want them somewhere special.

### Your own CSS and settings (all PHP setups)

- **Theme values** (colours, fonts, spacing, radii) go in `vx.config.json` in the project root. No CSS needed.
- **Your own CSS:** create `input.css` in the project root. It is the same file the npm route uses:

  ```css
  @import "vx-css";
  .my-banner { background: linear-gradient(135deg, #4f46e5, #0ea5e9); }
  ```

  The generated stylesheet goes where `@import "vx-css"` is, and your rules stay as they are (plain CSS, written after the framework so they win). The tags still point to the one combined file. Changing `input.css` rebuilds it. Use `"input": "path/to/file.css"` in `vx.config.json` to keep it somewhere else.
- **Extra folders:** `@source "folder";` adds a folder inside your project to the scan and `@source not "folder";` leaves one out.
- **Themes:** `@theme ocean forest;` in `input.css` adds those light + dark themes (or `"bundles": ["ocean", "forest"]` in `vx.config.json`). The same line works on the npm route.
- **Different scan list:** add `"content": ["app/Views/**/*.php", "app/Components/**/*.php"]` to `vx.config.json`.
- **Turn the automatic tags off:** `"inject": false` in `vx.config.json` (or the environment setting `VX_INJECT=0`). Then print `vx_css()` and `vx_js('ui', 'pro')` yourself.

Under the PHP route your CSS is passed through as plain CSS. Things a bundler does, such as importing other CSS files and nesting, need the npm route.

### Plain PHP

Copy the `vx-css` folder into your site, then do **one** of these:

- Add this line at the top of your `index.php`: `require __DIR__ . '/vx-css/vx-auto.php';`
- Or add this to `.htaccess` and touch no PHP file at all: `php_value auto_prepend_file "/full/path/to/vx-css/vx-auto.php"`

Every HTML page now gets the stylesheet and the scripts. The CSS rebuilds when a page changes (on localhost, `*.test`, `*.local`). On a live site it is built on the first visit and then reused. Pass options with `vx_auto([...])` (same options as `vx_config`).

### WordPress and other PHP apps

Build the CSS on your computer with `npx vx-css build`, upload `dist/vx.css`, and enqueue it like any stylesheet:

```php
wp_enqueue_style('vx', get_theme_file_uri('dist/vx.css'), [], '1.0');
wp_enqueue_script('vx-ui', get_theme_file_uri('dist/vx.ui.js'), [], '1.0', true);
```

Set `content` in `vx.config.json` to your theme's `**/*.php` files.

## Node

### Express (and EJS, Pug, Handlebars, Nunjucks)

```bash
npm install vx-css
```

```js
const vx = require('vx-css/packages/node/vx-express');
app.use(vx({ root: __dirname, scan: ['views/**/*.ejs'], output: 'public/css/vx.css', url: '/css/vx.css' }));
```

That is all. Every HTML page that is sent gets the stylesheet and scripts added, so your templates stay as they are. Make sure the folder in `output` is served as static files. In development the CSS rebuilds when a view changes; on the live server (`NODE_ENV=production`) it is built once if it is missing. Want the tags somewhere special? `<%- vx.css() %>` and `<%- vx.js() %>` still work, and `inject: false` turns the automatic version off.

### Any other Node tool

Follow [Installation](installation.html#option-a-install-in-your-project): an `input.css` with `@import "vx-css"` and one command. It has a Vite plugin (`vx-css/vite`) and a PostCSS plugin (`vx-css/postcss`) for Vite, SvelteKit, Astro, Nuxt, Next.js, webpack and Parcel. Your source files are found by themselves.

## Python

```bash
pip install vx-css
npm install vx-css --save-dev        # on your computer / build server, for the build command
```

### Django

```python
# settings.py
INSTALLED_APPS += ["vx_css"]
VX_CSS = {"scan": ["templates/**/*.html"], "output": "static/css/vx.css", "url": "/static/css/vx.css"}
```

```django
{% load vx_css %}
<head>{% vx_css %}</head>
<body>… {% vx_js %}</body>
```

### Flask

```python
from vx_css.flask_ext import init_app
init_app(app, scan=["templates/**/*.html"], output="static/css/vx.css")
```

```jinja
{{ vx.css() | safe }}   {{ vx.js() | safe }}
```

### FastAPI (Jinja2 templates)

```python
from vx_css.flask_ext import register_jinja
register_jinja(templates.env, scan=["templates/**/*.html"], output="static/css/vx.css", url="/static/css/vx.css")
```

### Clean user HTML

```python
from vx_css import sanitize_html
safe = sanitize_html(user_html)
```

::: note Where the build happens
The Python package never needs Node on your live server. In your deploy script run `npx vx-css build`, then deploy `static/css/vx.css`.
:::

## Frameworks

Load `vx.css`, `vx.ui.js` and `vx.pro.js` once (in `index.html` or the root layout). The kits watch the page, so anything the framework renders is started automatically.

### React

```js
import { VxProvider, useVxEvent } from 'vx-css/packages/react';

export default function App() {
  return <VxProvider theme="ocean"><button className="vx-btn vx-btn-primary" data-vx-modal-open="#m">Open</button></VxProvider>;
}
```

Use `className=` in JSX. Everything else is the same attributes as plain HTML. `useVxEvent(ref, 'vx:drop', handler)` listens to vx events.

### Vue 3

```js
import VxCss from 'vx-css/packages/vue';
createApp(App).use(VxCss).mount('#app');
```

Components such as `<VxChart>` and `<VxQr>` are included. Plain vx markup works in templates as is.

### Svelte and SvelteKit

```svelte
<script>
  import { vxChart, vxEvent } from 'vx-css/packages/svelte';
</script>
<div use:vxChart={{ type: 'bar', labels, series }}></div>
```

### Angular, Lit, Solid and others

Use the custom elements:

```html
<script src="vx.pro.js" defer></script>
<script src="vx-elements.js" defer></script>
<vx-chart type="bar" labels='["a","b"]' series='[{"name":"x","values":[1,2]}]'></vx-chart>
<vx-counter value="1200" prefix="RM "></vx-counter>
```

In Angular add `schemas: [CUSTOM_ELEMENTS_SCHEMA]` to your module, and put the CSS and scripts in `angular.json` under `styles` and `scripts`.

### htmx, Turbo, Alpine, Livewire

No setup. New HTML is picked up automatically. Add `data-vx-ignore` to any part you do not want vx to touch.

## Mobile apps

See [Mobile and native](native.html) for web views, React Native, Flutter, Android and iOS.

## Always the same three steps

1. **Install:** `npm install vx-css` (or Composer / pip).
2. **Create `input.css`** with `@import "vx-css";`. Your pages are found by themselves; add `vx.config.json` only for your colours and fonts.
3. **Build:** `npx vx-css -i input.css -o public/css/vx.css --watch` while working, and the same command with `--minify` (no `--watch`) when you deploy.
