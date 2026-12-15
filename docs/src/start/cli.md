---
title: Commands (CLI)
desc: Build, watch, check and generate things from the command line.
group: Get started
order: 30
---
Both editions have the same commands. Use `php bin/vx …` or `npx vx-css …` (also `node bin/vx.js …`).

| Command | What it does |
|---|---|
| `build` | Scan your pages, write `dist/vx.css` and `vx.min.css`, plus `vx.runtime.js`, `vx.ui.js`, `vx.pro.js` |
| `build --full` | Also write `vx.full.css` and `vx.full.min.css` (every class) |
| `watch` | Rebuild whenever a page, the rules or the CSS changes |
| `css "md:p-4 hover:bg-primary"` | Print the CSS for the classes you type. Great for learning |
| `check` | Check `rules.json` and the config for mistakes |
| `init` | (Node) Create a `vx.config.json` in the current folder |
| `pwa` | Make the manifest, service worker and icons. See [PWA kit](../kits/pwa.html) |
| `native` | Make design tokens for React Native, Flutter, Android and iOS. See [Mobile and native](native.html) |
| `crud` | Generate a working admin screen from a table. See [CRUD generator](../kits/crud.html) |

## Try `css` first

```bash
php bin/vx css "p-4 md:hover:bg-primary/20 w-1/2"
```

```css
.p-4{padding:calc(var(--vx-space)*4)}
.w-1\/2{width:calc(1 / 2 * 100%)}
@media (min-width:768px){
.md\:hover\:bg-primary\/20:hover{background-color:color-mix(in srgb,var(--vx-color-primary) 20%,transparent)}
}
```

## Choosing a config file

By default the CLI reads `vx.config.json` in the current folder. Use another one with `--config`:

```bash
npx vx-css build --config=site/vx.config.json
```
