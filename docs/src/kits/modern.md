---
title: Modern CSS kit
desc: Anchored popovers, scroll animations, stagger and scroll-snap carousels, with fallbacks for older browsers.
group: Experience
kit: Experience kit
order: 10
---
These use new browser features when they exist, and a small script when they do not. Check what the browser supports with `VXPro.support`.

```js
VXPro.support;   // { anchor, scrollTimeline, siblingIndex, baseSelect, popover, startingStyle, viewTransition, containerQueries, has }
```

## Anchored popover

A popover that sits next to its button, flips when there is no room, and closes with Esc or an outside click.

```example
<button class="vx-btn vx-btn-primary" popovertarget="docs-anch" data-vx-anchor="docs-anch">Open</button>
<div popover id="docs-anch" class="vx-anchored vx-card p-4" data-placement="bottom-start">
  <strong>Anchored</strong>
  <p class="text-sm text-muted-fg">Positioned by CSS anchor positioning, or by a script where that is missing.</p>
</div>
```

`data-placement` is `top`, `bottom`, `left` or `right`, plus `-start` or `-end` (for example `bottom-end`).

## Stagger

Children appear one after another. Put a stagger class on each child (or `data-vx-stagger` on the parent).

```example block
<div class="grid grid-cols-3 gap-2" data-vx-stagger>
  <div class="p-4 rounded-lg bg-primary/15 animate-slide-up">1</div>
  <div class="p-4 rounded-lg bg-primary/15 animate-slide-up">2</div>
  <div class="p-4 rounded-lg bg-primary/15 animate-slide-up">3</div>
</div>
```

Classes: `stagger`, `stagger-fast`, `stagger-slow` (the delay between items). Each child gets an index in `--vx-i`.

## Scroll reveal and scroll progress

```html
<section class="scroll-reveal">Fades in as it scrolls into view</section>
<div class="scroll-reveal-x">From the side</div>
<div class="scroll-reveal-scale">Grows into place</div>
<div class="scroll-progress"></div>      <!-- a bar that fills as the page scrolls -->
<div class="vx-scroll-progress" data-vx-scroll-progress aria-label="Reading progress"></div>
```

`data-vx-scroll-progress` also sets `aria-valuenow`, and `data-target="#scroller"` follows a scrolling box instead of the page. The script fallback runs only when the browser lacks scroll-driven animations.

## Snap carousel

A lightweight carousel built on native scroll snapping.

```example block
<div data-vx-snap class="vx-snap">
  <div class="grid place-items-center h-32 bg-primary text-primary-fg font-bold rounded-lg">One</div>
  <div class="grid place-items-center h-32 bg-secondary text-secondary-fg font-bold rounded-lg">Two</div>
  <div class="grid place-items-center h-32 bg-accent text-accent-fg font-bold rounded-lg">Three</div>
</div>
```

It has dots, arrows, arrow-key control and `data-autoplay="4000"`. Event: `vx:snap` with `{ index }`.

::: note Two carousels
`data-vx-carousel` (see [Media](media.html#carousel)) moves slides with a transform and can loop. `data-vx-snap` is plain scroll-snap, so it is smoother on touch and lighter, but does not loop.
:::

## Other modern helpers

| Class | What it does |
|---|---|
| `select-base` | Style a `<select>` fully (where supported) |
| `field-sizing-content` | A textarea that grows as you type |
| `transition-discrete` | Animate `display` and `overlay` changes |
| `text-trim` | Trim the extra space above and below text |
| `anchor-center`, `overlay-auto` | Anchor and top-layer helpers |

Variants for new features: `starting:`, `supports-anchor:`, `no-supports-anchor:`, `supports-scroll-timeline:` and more. See [State variants](../customize/variants.html).
