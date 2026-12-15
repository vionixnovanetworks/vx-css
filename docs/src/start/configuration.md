---
title: Configuration
desc: Every option in vx.config.json.
group: Get started
order: 40
---
`vx.config.json` sits in your project root. Both engines read it. Write only what you change: the `theme` you give is merged over the built-in one, so `{ "theme": { "colors": { "primary": "#e11d48" } } }` is a complete file and every other token (font sizes, colour scales, spacing) stays. A list such as a font size `["1rem", "1.5"]` is replaced as a whole.

```json
{
  "content": ["**/*.html", "**/*.php", "**/*.js"],
  "output": "dist/vx.css",
  "minify": false,
  "layers": true,
  "darkMode": "class",
  "classPrefix": "",
  "safelist": [],
  "theme": { "colors": { "primary": "#4f46e5" } }
}
```

| Option | Default | What it does |
|---|---|---|
| `content` | – | Globs of files to scan for class names. HTML, PHP, JS, Blade, Vue, anything text |
| `output` | `dist/vx.css` | Where to write the CSS. Other files are written next to it |
| `minify` | `false` | Minify `output`. A `.min.css` copy is always written too |
| `layers` | `true` | Wrap the CSS in `@layer vx.base, vx.components, vx.utilities` so utilities always win over components |
| `darkMode` | `"class"` | `"class"`: dark when `<html class="dark">`. `"media"`: follow the visitor's system |
| `classPrefix` | `""` | Add a prefix to every utility, for example `tw-` |
| `safelist` | `[]` | Classes to always include, for example ones built in JavaScript like `"bg-" + colour` |
| `theme` | built-in | All design tokens. See [Theme and tokens](../customize/theme.html) |
| `pwa` | – | Name, colours and cache list for the [PWA kit](../kits/pwa.html) |

::: tip Why a safelist?
The build only finds classes it can **read** in your files. If you assemble a class name in code (`'bg-' + colour`), the scanner never sees the full name. Write it out in full somewhere, or list it in `safelist`.
:::

## The `pwa` section

| Key | Example |
|---|---|
| `name` | `"vx app"` |
| `shortName` | `"vx"` |
| `themeColor` | `"#4f46e5"` |
| `backgroundColor` | `"#ffffff"` |
| `precache` | `["/", "/dist/vx.css", "/dist/vx.pro.js"]` |
| `offlinePage` | `"/offline.html"` |

## The `vx.php` options

When you use the PHP drop-in, pass options with `vx_config([...])`:

| Option | What it does |
|---|---|
| `scan` | Which files to read |
| `root`, `output`, `url` | Where your site is, where to write CSS, and the public URL |
| `hash` | Write `vx-<hash>.css` plus a manifest for permanent browser caching |
| `config` | Path to your own theme file |
| `dev` | Force development mode on or off (`VX_DEV=1` or `0` also works) |
