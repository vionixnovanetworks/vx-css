---
title: Dark mode and themes
desc: Switch light and dark, or swap the whole palette, at runtime.
group: Customize
order: 20
---
Dark mode and themes only change CSS variables. Nothing reloads and nothing is rebuilt.

## Dark mode

By default (`darkMode: "class"`) the page is dark when `<html>` has the class `dark`. The `dark:` prefix works on any utility.

```example
<div class="p-4 rounded-xl bg-primary/10 text-fg dark:bg-surface-2">
  <p class="font-semibold">I react to dark mode</p>
  <p class="text-sm text-muted-fg">Press the button to try it.</p>
  <button class="vx-btn vx-btn-outline vx-btn-sm mt-3" data-vx-dark-toggle>Toggle dark mode</button>
</div>
```

| You want | Do this |
|---|---|
| A toggle button | `<button data-vx-dark-toggle>`. The choice is remembered |
| Follow the visitor's system on first visit | Add `data-vx-dark-auto` to `<html>` |
| Switch from JavaScript | `VXUI.setDark(true)` |
| Always follow the system, no class | Set `"darkMode": "media"` in the config |

::: tip Avoid a white flash on load
Add this tiny script in `<head>` before your CSS, so the class is set before the first paint:

```html
<script>try{var d=localStorage.getItem("vx-dark");if(d==="1"||(d===null&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}</script>
```
:::

## Themes

A theme is a ready-made palette with a **light** and a **dark** version. Nine come with the framework, grouped by how their colours relate on the colour wheel:

| Name | Family | How the colours are chosen |
|---|---|---|
| `slate` | Calm | monochromatic |
| `ocean` | Calm | analogous |
| `forest` | Calm | analogous |
| `indigo` | Balanced | default palette |
| `rose` | Balanced | split-complementary |
| `teal` | Balanced | split-complementary |
| `sunset` | Vibrant | complementary |
| `violet` | Vibrant | triadic |
| `citrus` | Vibrant | triadic |

`indigo` is the default palette, so `data-theme="indigo"` takes a page back to it. Every theme meets WCAG 2.2 AA in both modes: 4.5:1 for text and button labels, 3:1 for the focus ring. A test checks all of them on every release.

### Add the themes you want

List them in your `input.css`. Only the themes you list are added to the stylesheet, so unused ones cost nothing:

```css
@import "vx-css";
@theme ocean forest rose;
```

`@theme all;` adds every theme. Without a `@theme` line you get the default palette and `dark`. If you do not use an input file, put the names in `vx.config.json` instead: `"bundles": ["ocean", "forest"]`.

```example
<div class="flex flex-wrap gap-2">
  <button class="vx-btn vx-btn-outline" data-vx-theme="">Default</button>
  <button class="vx-btn vx-btn-outline" data-vx-theme="slate">Slate</button>
  <button class="vx-btn vx-btn-outline" data-vx-theme="ocean">Ocean</button>
  <button class="vx-btn vx-btn-outline" data-vx-theme="forest">Forest</button>
  <button class="vx-btn vx-btn-outline" data-vx-theme="indigo">Indigo</button>
  <button class="vx-btn vx-btn-outline" data-vx-theme="rose">Rose</button>
  <button class="vx-btn vx-btn-outline" data-vx-theme="teal">Teal</button>
  <button class="vx-btn vx-btn-outline" data-vx-theme="sunset">Sunset</button>
  <button class="vx-btn vx-btn-outline" data-vx-theme="violet">Violet</button>
  <button class="vx-btn vx-btn-outline" data-vx-theme="citrus">Citrus</button>
</div>
```

Set a theme in markup with `<html data-theme="ocean">` or in code with `VXUI.setTheme("ocean")`. The choice is remembered. Pass an empty name to go back to the default.

## Light and dark together

A theme and dark mode combine. `data-theme="ocean"` with the `dark` class gives Ocean's dark colours: lighter brand colours with dark text on them, and dark surfaces that carry a hint of the theme's hue. The page needs no extra code. The `dark` class can sit on `<html>` or on any container, so one section of a page can be dark.

With `"darkMode": "media"` the dark colours follow the visitor's system setting instead of a class.

## Make your own theme

Add it to `theme.themes` in `vx.config.json`. A theme has `colors` for light mode and, if you want a dark version, a `dark` section with its own `colors`:

```json
{
  "theme": {
    "themes": {
      "brand": {
        "colors": { "primary": "#be123c", "primary-fg": "#ffffff", "ring": "#e11d48" },
        "dark":   { "colors": { "primary": "#fb7185", "primary-fg": "#1c0709", "ring": "#fb7185" } }
      }
    }
  }
}
```

After a rebuild, `data-theme="brand"` works, and with the `dark` class it switches to the dark values. A theme you define yourself is always included, and if it has the same name as a ready-made theme, yours is used.

::: tip Check the contrast
Write the dark colours as lighter versions of the brand colours, with dark text on them. Aim for 4.5:1 between a colour and the text on it. The theme builder in the download (`example/theme-builder.html`) shows the contrast for your light colours as you pick them.
:::

::: tip Leave nothing out in a dark section
A colour you set in a theme's light section but not in its `dark` section keeps its light value in dark mode. A colour the theme does not mention at all follows the default dark palette. So if your light section changes the surface colours (`bg`, `surface`, `surface-2`, `fg`, `muted`, `muted-fg`, `border`), give the `dark` section dark versions of them too, as the ready-made themes do.
:::
