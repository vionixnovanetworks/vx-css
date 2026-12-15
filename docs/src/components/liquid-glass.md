---
title: Liquid glass
desc: Frosted, glowing, bouncy surfaces for buttons, navigation and cards.
group: Basics
order: 110
---
Liquid glass needs something colourful **behind** it. Place it over an image or gradient.

```example
<div class="relative p-8 rounded-2xl bg-gradient-aurora flex flex-wrap items-center gap-4 w-full">
  <div class="vx-liquid vx-liquid-nav"><a aria-current="page" href="#">Home</a><a href="#">Music</a><a href="#">Photos</a></div>
  <button class="vx-liquid vx-liquid-btn vx-liquid-interactive text-white">Liquid button</button>
  <div class="vx-liquid vx-liquid-pill px-4 py-2 text-white">Pill</div>
</div>
```

| Class | What it does |
|---|---|
| `vx-liquid` | The glass surface: blur, rim light, moving sheen |
| `vx-liquid-dark` | Darker glass for light backgrounds |
| `vx-liquid-tint` | Slight colour tint |
| `vx-liquid-pill` | Fully rounded |
| `vx-liquid-btn` | Button sizing and spacing |
| `vx-liquid-nav` | A floating navigation bar. Mark the current item with `aria-current="page"` |
| `vx-liquid-interactive` | Squishes when pressed and follows the pointer with a sheen |

The simpler utilities `glass`, `glass-strong`, `liquid-glass`, `liquid-glass-clear`, `liquid-glass-dark` and `liquid-glass-tint` are on the [Glass utilities page](../utilities/glass.html). `liquid-refract` adds true edge refraction in Chromium browsers and falls back to a blur elsewhere.
