---
title: Theme and tokens
desc: Change colours, fonts, spacing and more in one place. Every class follows.
group: Customize
order: 10
---
vx-css keeps all its design decisions as **tokens** in `vx.config.json` under `theme`. At build time every token becomes a CSS variable (for example `--vx-color-primary`), and every class reads those variables. Change a token once and the whole site follows, including components and kits.

## Change a colour

Add the keys you want to change. Everything you leave out keeps its default.

```json
{
  "theme": {
    "colors": {
      "primary": "#0ea5e9",
      "primary-fg": "#ffffff"
    }
  }
}
```

Rebuild (`php bin/vx build`) and every `bg-primary`, `text-primary`, `vx-btn-primary` and focus ring now uses your blue.

::: tip The "-fg" colours
Colours with `-fg` (like `primary-fg`) are the text colour **on top of** that colour. Keep them readable. The [accessibility checker](../js/a11y.html) tells you when contrast is too low.
:::

## Semantic colours

Use these names in your pages instead of fixed colours like `indigo-600`. Then a theme or dark mode can change them.

| Name | Used for |
|---|---|
| `primary`, `secondary`, `accent` | Brand colours |
| `success`, `warning`, `danger`, `info` | Status colours |
| `bg`, `surface`, `surface-2` | Page background and raised surfaces |
| `fg`, `muted-fg` | Main text and quieter text |
| `muted`, `border`, `ring` | Soft fills, lines, focus rings |

Every one has a matching `-fg` colour where text sits on top. Full list: [Colours](../utilities/colors.html).

## Use a token in your own CSS

The tokens are CSS variables, so anything can use them:

```css
.my-banner { background: var(--vx-color-primary); border-radius: var(--vx-radius-xl); }
```

| Token group | Variable pattern | Example |
|---|---|---|
| Colours | `--vx-color-<name>` | `--vx-color-primary` |
| Spacing step | `--vx-space` (one step) | `calc(var(--vx-space) * 4)` |
| Radius | `--vx-radius-<key>` | `--vx-radius-lg` |
| Shadow | `--vx-shadow-<key>` | `--vx-shadow-md` |
| Font families | `--vx-font-<key>` | `--vx-font-sans` |
| Easing | `--vx-ease-<key>` | `--vx-ease-out` |
| Layers | `--vx-z-<key>` | `--vx-z-toast` |

## All tokens

These are the defaults, read from the real configuration.

{{tokens}}
