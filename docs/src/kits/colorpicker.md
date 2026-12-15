---
title: OKLCH colour picker
desc: Pick colours by lightness, chroma and hue. Perceptually even, with a gamut warning.
group: Media
kit: Creative kit
order: 40
---
```example block
<div class="grid md:grid-cols-2 gap-4 max-w-xl">
  <div class="vx-field"><label class="vx-label" for="docs-cp1">Brand colour (hex)</label><input id="docs-cp1" class="vx-input" data-vx-colorpicker value="#4f46e5"></div>
  <div class="vx-field"><label class="vx-label" for="docs-cp2">Overlay (OKLCH with alpha)</label><input id="docs-cp2" class="vx-input" data-vx-colorpicker data-format="oklch" data-alpha value="oklch(0.62 0.2 265)"></div>
</div>
```

OKLCH separates **lightness**, **chroma** (how vivid) and **hue**. Changing the hue keeps the same perceived brightness, which makes it easy to build matching palettes.

| Attribute | Meaning |
|---|---|
| `data-vx-colorpicker` | On an `<input>`. The input keeps the chosen value as text |
| `data-format` | Output: `hex` (default), `oklch`, `rgb` or `hsl` |
| `data-alpha` | Add an opacity slider |
| `data-swatches` | Your own swatch list |

The panel shows a warning when a colour is outside what screens can display, a set of lighter and darker shades, and an eyedropper where the browser supports it.

Event: `vx:color` with `{ hex, oklch, rgb, inGamut }`.

From JavaScript, the colour maths is available:

```js
const c = VXPro.color.parse('#4f46e5');          // { L, C, h, a }  (L 0 to 1, C about 0 to 0.4, h 0 to 360)
VXPro.color.format(c, 'oklch');                  // "oklch(0.51 0.23 277)"
VXPro.color.contrast('#ffffff', '#4f46e5');      // WCAG contrast ratio, such as 6.3
```
