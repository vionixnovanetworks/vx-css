---
title: Media and display
desc: Carousel, lightbox, before/after, signature pad, counters, tooltips and more.
group: Media
kit: Creative kit
order: 10
---
## Carousel

Each child is a slide. Swipe, use the arrow keys, dots or buttons.

```example block
<div data-vx-carousel data-loop aria-label="Featured">
  <div class="grid place-items-center h-40 bg-primary text-primary-fg text-xl font-bold">Slide 1</div>
  <div class="grid place-items-center h-40 bg-secondary text-secondary-fg text-xl font-bold">Slide 2</div>
  <div class="grid place-items-center h-40 bg-accent text-accent-fg text-xl font-bold">Slide 3</div>
</div>
```

| Attribute | Meaning |
|---|---|
| `data-vx-carousel` | Turns the element into a carousel |
| `data-loop` | Go from the last slide back to the first |
| `data-autoplay="4000"` | Move on by itself every 4000 ms. It stops on hover and focus |

Event: `vx:slide` with `{ index }`. The carousel is a full slider (several slides per view, fade, coverflow, vertical, thumbnails): see [Slider](slider.html). For a lighter CSS scroll-snap carousel, see [Modern kit](modern.html#snap-carousel).

## Lightbox

Click any image in the group to open a full-screen viewer with next and previous.

```example block
<div data-vx-lightbox class="grid grid-cols-3 gap-3">
  <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='300'%3E%3Crect width='600' height='300' fill='%236366f1'/%3E%3Ctext x='300' y='160' font-size='42' fill='white' text-anchor='middle' font-family='sans-serif'%3EOne%3C/text%3E%3C/svg%3E" alt="First picture" class="rounded-lg cursor-zoom-in">
  <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='300'%3E%3Crect width='600' height='300' fill='%230ea5e9'/%3E%3Ctext x='300' y='160' font-size='42' fill='white' text-anchor='middle' font-family='sans-serif'%3ETwo%3C/text%3E%3C/svg%3E" alt="Second picture" class="rounded-lg cursor-zoom-in">
  <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='300'%3E%3Crect width='600' height='300' fill='%23db2777'/%3E%3Ctext x='300' y='160' font-size='42' fill='white' text-anchor='middle' font-family='sans-serif'%3EThree%3C/text%3E%3C/svg%3E" alt="Third picture" class="rounded-lg cursor-zoom-in">
</div>
```

The image's `alt` text is shown as the caption.

## Before and after

Two images. Drag the handle, click, or use the arrow keys.

```example block
<div data-vx-compare data-start="50" class="max-w-md">
  <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='300'%3E%3Crect width='600' height='300' fill='%236366f1'/%3E%3Ctext x='300' y='160' font-size='42' fill='white' text-anchor='middle' font-family='sans-serif'%3EOne%3C/text%3E%3C/svg%3E" alt="Before">
  <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='300'%3E%3Crect width='600' height='300' fill='%230ea5e9'/%3E%3Ctext x='300' y='160' font-size='42' fill='white' text-anchor='middle' font-family='sans-serif'%3ETwo%3C/text%3E%3C/svg%3E" alt="After">
</div>
```

Event: `vx:compare` with `{ value }` (0 to 100).

## Signature pad

```example block
<canvas data-vx-signature width="360" height="140" data-clear="#docs-sig-clear" data-target="#docs-sig-val" aria-label="Signature pad" class="border border-border rounded-lg bg-white"></canvas>
<input type="hidden" id="docs-sig-val"><button class="vx-btn mt-2" id="docs-sig-clear" type="button">Clear</button>
```

`data-target` is the input that receives the signature as a PNG data URL. `data-clear` is the button that clears it. Event: `vx:signature` with `{ empty }`.

## Copy to clipboard

```example
<input class="vx-input max-w-xs" id="docs-copy-src" value="npm i vx-css" readonly>
<button class="vx-btn vx-btn-primary" data-vx-copy="#docs-copy-src" type="button">Copy</button>
<button class="vx-btn" data-vx-copy data-text="Any text you like" data-done="Done!" type="button">Copy text</button>
```

`data-vx-copy="#selector"` copies the value of that element. Or give the text with `data-text`. `data-done` changes the "Copied" label. Event: `vx:copy` with `{ text }`.

## Counter and countdown

```example
<div class="vx-stat"><span class="vx-stat-label">Revenue</span><span class="vx-stat-value" data-vx-counter="48200" data-prefix="RM ">0</span><span class="vx-stat-delta is-up">+12.4%</span></div>
<div class="vx-stat"><span class="vx-stat-label">Churn</span><span class="vx-stat-value" data-vx-counter="2.4" data-decimals="1" data-suffix="%">0</span></div>
<div>Offer ends in <b data-vx-countdown="2099-01-01T00:00:00Z"></b></div>
```

| Attribute | Meaning |
|---|---|
| `data-vx-counter="48200"` | Counts up to this number when it scrolls into view |
| `data-prefix`, `data-suffix`, `data-decimals`, `data-duration` | Text around the number, decimal places, milliseconds |
| `data-vx-countdown="ISO date"` | Counts down to that moment. Add `data-up` to count up from it |

Countdown fires `vx:countdown` with `{ done: true }` at zero. The counter shows the final number at once for people who prefer reduced motion.

## Marquee

```example block
<div data-vx-marquee="18" class="py-2 text-muted-fg"><span class="mx-4">Free core</span><span class="mx-4">Liquid glass</span><span class="mx-4">3D layer</span><span class="mx-4">Rich editor</span></div>
```

The number is the seconds for one loop. It pauses for reduced motion.

## JSON viewer

```example block
<pre data-vx-json data-open="2" class="vx-json">{"name":"vx-css","tags":["css","ui"],"engine":{"php":true,"node":true},"ok":true,"next":null}</pre>
```

`data-open="2"` opens the first two levels.

## Tooltip and popover

```example
<button class="vx-btn vx-btn-soft" data-vx-tip="Saves the draft" data-side="top">Hover or focus me</button>
<button class="vx-btn" data-vx-popover="#docs-pop" aria-expanded="false" type="button">Open popover</button>
<div id="docs-pop" hidden><strong>Popover</strong><p class="text-sm">Any content goes here. Esc or an outside click closes it.</p></div>
```

`data-vx-tip="text"` shows a tooltip. `data-side` is `top`, `bottom`, `left` or `right`. `data-vx-popover="#id"` opens the element with that id next to the button.

## Simple colour and time pickers

```example block
<div class="grid md:grid-cols-2 gap-4">
  <div class="vx-field"><label class="vx-label" for="docs-col">Colour</label><input class="vx-input" id="docs-col" data-vx-color value="#6366f1"></div>
  <div class="vx-field"><label class="vx-label" for="docs-tm">Time</label><input class="vx-input" id="docs-tm" data-vx-time="12" data-step="30" value="09:30"></div>
</div>
```

`data-vx-color` gives swatches (`data-swatches` sets your own). `data-vx-time="12"` uses a 12-hour clock (leave the value off or use `24` for 24 hours); `data-step` is the minutes step. Events: `vx:color` and `vx:time` with `{ value }`. For a full-featured colour tool, see the [OKLCH colour picker](colorpicker.html).
