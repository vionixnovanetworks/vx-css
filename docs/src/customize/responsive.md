---
title: Responsive design
desc: Change anything at different screen sizes, or by the size of a parent box.
group: Customize
order: 30
---
Put a breakpoint name in front of a class and it applies **from that width up**. Start with the phone layout, then add what changes on bigger screens.

| Prefix | Starts at | Where it is set |
|---|---|---|
| (none) | 0 | Phones |
| `sm:` | 640px | `theme.breakpoints.sm` |
| `md:` | 768px | `theme.breakpoints.md` |
| `lg:` | 1024px | `theme.breakpoints.lg` |
| `xl:` | 1280px | `theme.breakpoints.xl` |
| `2xl:` | 1536px | `theme.breakpoints['2xl']` |

```example block
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
  <div class="p-4 rounded-lg bg-primary text-primary-fg">1</div>
  <div class="p-4 rounded-lg bg-secondary text-secondary-fg">2</div>
  <div class="p-4 rounded-lg bg-accent text-accent-fg">3</div>
  <div class="p-4 rounded-lg bg-success text-success-fg">4</div>
</div>
```

Resize the window: one column, then two, then four.

## Only below a size

Use `max-md:` to apply a class **below** a breakpoint.

```html
<nav class="max-md:hidden">Desktop menu</nav>
<button class="md:hidden">Phone menu button</button>
```

## Container queries

Components can respond to the width of their **parent** instead of the screen. Mark the parent with a container class and use `@xs:` to `@2xl:` prefixes inside.

```html
<div class="@container">
  <div class="grid @md:grid-cols-2 gap-4">…</div>
</div>
```

Use container queries for cards and widgets that appear in both a narrow sidebar and a wide page.

## Fluid sizes (no breakpoints)

Fluid classes scale smoothly with the screen width, so you do not need `md:` and `lg:` variants.

```example block
<div class="space-y-2">
  <p class="text-fluid-2xl font-bold">Fluid heading</p>
  <div class="grid-fit-48 gap-fluid-md">
    <div class="p-fluid-md bg-surface-2 rounded-lg">Auto grid</div>
    <div class="p-fluid-md bg-surface-2 rounded-lg">columns are</div>
    <div class="p-fluid-md bg-surface-2 rounded-lg">at least 12rem</div>
  </div>
</div>
```

| Class | What it does |
|---|---|
| `text-fluid-{size}` | Font size that grows with the screen |
| `p-fluid-{size}`, `gap-fluid-{size}` | Spacing that grows with the screen |
| `grid-fit-{n}`, `grid-fill-{n}` | As many columns as fit, each at least `n` steps wide |

## Change the breakpoints

Edit `theme.breakpoints` in the config and rebuild.

```json
{ "theme": { "breakpoints": { "sm": 600, "md": 900, "lg": 1200 } } }
```
