---
title: Slider and carousel
desc: One slider for everything: several slides per view, breakpoints, fade, coverflow, cards, vertical, thumbnails, autoplay and touch drag.
group: Media and content
order: 15
---
`data-vx-carousel` is vx-css's slider. It lives in the same `vx.pro.js` file as the other kits, so there is nothing extra to install. Put the slides inside as direct children, and set options with `data-` attributes.

## Basic

Drag or swipe, use the arrows, dots or the keyboard. `data-loop` wraps around and `data-autoplay="3000"` advances every 3 seconds (it pauses on hover and focus).

```example block
<div data-vx-carousel data-loop data-autoplay="4000" class="h-48" aria-label="Basic slider">
  <div class="bg-primary text-primary-fg flex items-center justify-center text-2xl font-bold">Slide 1</div>
  <div class="bg-accent text-accent-fg flex items-center justify-center text-2xl font-bold">Slide 2</div>
  <div class="bg-success text-success-fg flex items-center justify-center text-2xl font-bold">Slide 3</div>
  <div class="bg-warning text-warning-fg flex items-center justify-center text-2xl font-bold">Slide 4</div>
</div>
```

## Several slides at once, and breakpoints

`data-per-view="3"` shows three slides. `data-breakpoints="640:2,1024:3"` changes the number as the window grows (from that width up). `data-gap` is in pixels.

```example block
<div data-vx-carousel data-per-view="1" data-breakpoints="640:2,1024:3" data-gap="16" class="h-40" aria-label="Cards">
  <div class="bg-primary text-primary-fg flex items-center justify-center rounded-xl">1</div>
  <div class="bg-accent text-accent-fg flex items-center justify-center rounded-xl">2</div>
  <div class="bg-success text-success-fg flex items-center justify-center rounded-xl">3</div>
  <div class="bg-danger text-danger-fg flex items-center justify-center rounded-xl">4</div>
  <div class="bg-info text-info-fg flex items-center justify-center rounded-xl">5</div>
  <div class="bg-warning text-warning-fg flex items-center justify-center rounded-xl">6</div>
</div>
```

With several slides per view, `data-loop` rewinds to the start instead of cloning slides. `data-per-view="auto"` keeps each slide at its own width. `data-center` centres the active slide.

## Effects

`data-effect` is `slide` (default), `fade`, `coverflow` or `cards`.

```example block
<div data-vx-carousel data-effect="fade" data-loop data-autoplay="3500" class="h-44" aria-label="Fade">
  <div class="bg-primary text-primary-fg flex items-center justify-center text-xl font-bold">Fade 1</div>
  <div class="bg-accent text-accent-fg flex items-center justify-center text-xl font-bold">Fade 2</div>
  <div class="bg-success text-success-fg flex items-center justify-center text-xl font-bold">Fade 3</div>
</div>
```

```example block
<div data-vx-carousel data-effect="coverflow" data-per-view="3" data-pagination="none" class="h-48 py-4" aria-label="Coverflow">
  <div class="bg-primary text-primary-fg flex items-center justify-center rounded-xl">1</div>
  <div class="bg-accent text-accent-fg flex items-center justify-center rounded-xl">2</div>
  <div class="bg-success text-success-fg flex items-center justify-center rounded-xl">3</div>
  <div class="bg-danger text-danger-fg flex items-center justify-center rounded-xl">4</div>
  <div class="bg-info text-info-fg flex items-center justify-center rounded-xl">5</div>
</div>
```

```example block
<div data-vx-carousel data-effect="cards" data-pagination="fraction" class="h-44" aria-label="Cards stack">
  <div class="bg-primary text-primary-fg flex items-center justify-center text-xl font-bold">Card 1</div>
  <div class="bg-accent text-accent-fg flex items-center justify-center text-xl font-bold">Card 2</div>
  <div class="bg-success text-success-fg flex items-center justify-center text-xl font-bold">Card 3</div>
  <div class="bg-danger text-danger-fg flex items-center justify-center text-xl font-bold">Card 4</div>
</div>
```

## Vertical, and pagination styles

`data-direction="vertical"` needs a fixed height on the element. `data-pagination` is `dots` (default), `fraction`, `progress` or `none`.

```example block
<div data-vx-carousel data-direction="vertical" data-pagination="progress" class="h-44" aria-label="Vertical">
  <div class="bg-primary text-primary-fg flex items-center justify-center text-xl font-bold">Up 1</div>
  <div class="bg-accent text-accent-fg flex items-center justify-center text-xl font-bold">Up 2</div>
  <div class="bg-success text-success-fg flex items-center justify-center text-xl font-bold">Up 3</div>
</div>
```

## Thumbnails

Point `data-thumbs` at another element. Its children become the thumbnails, in the same order.

```example block
<div data-vx-carousel data-thumbs="#slider-thumbs" class="h-44" aria-label="With thumbnails">
  <div class="bg-primary text-primary-fg flex items-center justify-center text-xl font-bold">One</div>
  <div class="bg-accent text-accent-fg flex items-center justify-center text-xl font-bold">Two</div>
  <div class="bg-success text-success-fg flex items-center justify-center text-xl font-bold">Three</div>
</div>
<div id="slider-thumbs"><div class="bg-primary text-primary-fg flex items-center justify-center">1</div><div class="bg-accent text-accent-fg flex items-center justify-center">2</div><div class="bg-success text-success-fg flex items-center justify-center">3</div></div>
```

## Options

| Attribute | Value | What it does |
|---|---|---|
| `data-loop` | flag | Wrap around (rewinds when several slides are shown) |
| `data-autoplay` | milliseconds | Advance automatically; pauses on hover, focus and when the tab is hidden |
| `data-speed` | milliseconds | Slide speed, default 450 |
| `data-start` | number | First slide |
| `data-per-view` | number or `auto` | Slides shown at once |
| `data-breakpoints` | `640:2,1024:3` | Slides per view from each window width up |
| `data-gap` | pixels | Space between slides |
| `data-center` | flag | Centre the active slide |
| `data-effect` | `slide`, `fade`, `coverflow`, `cards` | Transition style |
| `data-direction` | `vertical` | Slide up and down |
| `data-pagination` | `dots`, `fraction`, `progress`, `none` | Position indicator |
| `data-arrows` | `false` | Hide the arrows |
| `data-thumbs` | CSS selector | Thumbnail strip |
| `data-autoheight` | flag | Follow the height of the active slide |
| `data-lazy` | flag | Load `img[data-src]` when a slide is close |

## From JavaScript

```js
const s = document.querySelector('#hero').__vxCarousel;
s.go(2); s.next(); s.prev();
s.index();   // current slide
s.pages();   // number of stops
s.update();  // measure again after changing slides or size
```

Event `vx:slide` fires on the element with `{ index, pages }`.

::: note Related
For a lighter slider that uses native scroll-snapping, see the [Modern kit](modern.html#snap-carousel). For a 3D ring, see the [3D kit](3d.html#ring-carousel).
:::
