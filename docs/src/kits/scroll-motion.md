---
title: Scroll effects, animation and gestures
desc: Reveal on scroll, parallax, smooth scrolling, a small animation engine and touch gestures, all in the one vx.pro.js file.
group: Media and content
order: 16
---
These come with `vx.pro.js`, so there is nothing else to install. All of them respect the visitor's reduced-motion setting.

## Reveal on scroll

Add `data-vx-reveal` with a direction: `up` (default), `down`, `left`, `right`, `zoom` or `fade`. The element animates in when it scrolls into view. `data-delay` and `data-duration` are in milliseconds, and `data-repeat` plays it again every time it re-enters.

```example block
<div class="grid grid-cols-3 gap-3">
  <div data-vx-reveal="up" class="p-4 rounded-xl bg-primary text-primary-fg text-center">Up</div>
  <div data-vx-reveal="zoom" data-delay="120" class="p-4 rounded-xl bg-accent text-accent-fg text-center">Zoom</div>
  <div data-vx-reveal="left" data-delay="240" class="p-4 rounded-xl bg-success text-success-fg text-center">Left</div>
</div>
```

Put `data-vx-reveal-stagger="100"` on the parent and the children arrive one after another, 100 ms apart.

```example block
<ul data-vx-reveal-stagger="120" class="grid gap-2">
  <li data-vx-reveal="left" class="p-3 rounded-lg bg-muted">First</li>
  <li data-vx-reveal="left" class="p-3 rounded-lg bg-muted">Second</li>
  <li data-vx-reveal="left" class="p-3 rounded-lg bg-muted">Third</li>
</ul>
```

## Parallax

`data-vx-parallax` makes an element drift as you scroll. `data-speed` is how strongly (0.3 by default, negative reverses it) and `data-axis="x"` moves it sideways.

```example block
<div class="overflow-hidden rounded-xl h-40 bg-muted">
  <div data-vx-parallax data-speed="0.25" class="p-6 text-2xl font-bold">Drifts as you scroll</div>
</div>
```

## Smooth scrolling

Add `data-vx-smooth` to the `<html>` element for eased mouse-wheel scrolling. It switches itself off on touch screens, with reduced motion, and inside inner scroll areas. A number sets the softness: `data-vx-smooth="0.08"` is slower.

## Animation engine

`VXPro.animate(targets, props, options)` is a small layer over the browser's Web Animations API. Props use `[from, to]` pairs. `x`, `y`, `scale`, `rotate` and similar become transforms.

```js
VXPro.animate('.card', { opacity: [0, 1], y: [24, 0], scale: [0.96, 1] },
              { duration: 600, stagger: 80, easing: 'smooth' });

VXPro.timeline()
  .add('.title', { opacity: [0, 1], y: [20, 0] }, { duration: 400 })
  .add('.card',  { opacity: [0, 1] }, { duration: 400, stagger: 60 })
  .play();
```

Options: `duration`, `delay`, `stagger` (number or `{each, from:'end'}`), `easing` (`linear`, `ease`, `in`, `out`, `inout`, `spring`, `bounce`, `smooth` or any CSS easing), `loop` (`true` or a count), `alternate`, `fill`. The result has `finished` (a promise), `pause()`, `play()`, `reverse()`, `cancel()`, `finish()`.

## Gestures

`data-vx-gestures` turns an element into a touch surface that fires `vx:swipe` (with `detail.direction`), `vx:tap`, `vx:doubletap`, `vx:longpress` and `vx:pinch` (`detail.scale`). It uses pointer events, so mouse, finger and pen all work.

```js
el.addEventListener('vx:swipe', e => console.log(e.detail.direction));
// or, from code:
const stop = VXPro.gesture(el, { swipe: d => {}, pinch: d => {}, longpress: d => {} });
```
