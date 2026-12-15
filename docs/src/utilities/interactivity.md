---
title: Interactivity
desc: Cursor, selection, scrolling, snapping and touch behaviour.
group: Reference
order: 120
---
These classes control how the page reacts to the pointer and to scrolling.

```example block
<div class="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 no-scrollbar">
  <div class="snap-center shrink-0 w-40 p-6 rounded-lg bg-primary text-primary-fg">Swipe</div>
  <div class="snap-center shrink-0 w-40 p-6 rounded-lg bg-secondary text-secondary-fg">sideways</div>
  <div class="snap-center shrink-0 w-40 p-6 rounded-lg bg-accent text-accent-fg">snap-x</div>
  <div class="snap-center shrink-0 w-40 p-6 rounded-lg bg-success text-success-fg">snap-center</div>
</div>
```

{{utilities:interactivity}}

## Styled scrollbars

`vx-scrollbar` gives any scrolling box a thin, rounded bar in your theme colours. Add `vx-scrollbar-primary` (or accent, success, danger) for colour, `vx-scrollbar-track` for a visible track, `vx-scrollbar-lg` for a bigger bar, `vx-scrollbar-hover` to show the bar only on hover, and `vx-scrollbar-hide` to hide it while still scrolling. The utilities `scrollbar-thin`, `scrollbar-none`, `scrollbar-thumb-*` and `scrollbar-track-*` work too.

```example block
<div class="vx-scrollbar vx-scrollbar-primary h-24 p-3 rounded-lg border border-border">
  <p>Scroll this box.</p><p class="mt-2">Line two.</p><p class="mt-2">Line three.</p><p class="mt-2">Line four.</p><p class="mt-2">Line five.</p>
</div>
```
