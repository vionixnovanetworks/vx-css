---
title: Grid and containers
desc: Containers, the 12-column row and col system, gutters and offsets.
group: Layout
order: 5
---
## Containers

`container` is a centred, responsive max-width box. `vx-container-fluid` is always full width, and `vx-container-md` (and sm, lg, xl, 2xl) is full width until that breakpoint.

```example block
<div class="vx-container-fluid bg-surface-2 p-3 rounded-lg text-center">vx-container-fluid: full width</div>
<div class="vx-container-md bg-surface-2 p-3 rounded-lg text-center mt-2">vx-container-md: capped from 768px up</div>
```

## Rows and columns

A `vx-row` holds up to 12 columns. `vx-col` shares space equally, `vx-col-6` takes 6 of 12, `vx-col-auto` fits its content.

```example block
<div class="vx-row vx-g-2 text-center">
  <div class="vx-col"><div class="p-3 rounded-lg bg-primary text-primary-fg">vx-col</div></div>
  <div class="vx-col"><div class="p-3 rounded-lg bg-primary text-primary-fg">vx-col</div></div>
  <div class="vx-col"><div class="p-3 rounded-lg bg-primary text-primary-fg">vx-col</div></div>
</div>
<div class="vx-row vx-g-2 text-center mt-2">
  <div class="vx-col-8"><div class="p-3 rounded-lg bg-accent text-accent-fg">vx-col-8</div></div>
  <div class="vx-col-4"><div class="p-3 rounded-lg bg-success text-success-fg">vx-col-4</div></div>
</div>
<div class="vx-row vx-g-2 text-center mt-2">
  <div class="vx-col-auto"><div class="p-3 rounded-lg bg-warning text-warning-fg">vx-col-auto</div></div>
  <div class="vx-col"><div class="p-3 rounded-lg bg-info text-info-fg">vx-col (fills the rest)</div></div>
</div>
```

## Responsive columns

Add a breakpoint: `vx-col-md-6` is full width on phones and half width from 768px up. Resize the window to watch it change.

```example block
<div class="vx-row vx-g-2 text-center">
  <div class="vx-col-12 vx-col-md-6 vx-col-lg-3"><div class="p-3 rounded-lg bg-surface-2">1</div></div>
  <div class="vx-col-12 vx-col-md-6 vx-col-lg-3"><div class="p-3 rounded-lg bg-surface-2">2</div></div>
  <div class="vx-col-12 vx-col-md-6 vx-col-lg-3"><div class="p-3 rounded-lg bg-surface-2">3</div></div>
  <div class="vx-col-12 vx-col-md-6 vx-col-lg-3"><div class="p-3 rounded-lg bg-surface-2">4</div></div>
</div>
```

## Columns per row, offsets and gutters

`vx-row-cols-3` makes every child one third wide. `vx-offset-2` pushes a column right. `vx-g-0` to `vx-g-5` set the gap, with `vx-gx-*` and `vx-gy-*` for one direction.

```example block
<div class="vx-row vx-row-cols-3 vx-g-3 text-center">
  <div class="vx-col"><div class="p-2 rounded-lg bg-surface-2">A</div></div>
  <div class="vx-col"><div class="p-2 rounded-lg bg-surface-2">B</div></div>
  <div class="vx-col"><div class="p-2 rounded-lg bg-surface-2">C</div></div>
  <div class="vx-col"><div class="p-2 rounded-lg bg-surface-2">D</div></div>
</div>
<div class="vx-row vx-g-0 text-center mt-3">
  <div class="vx-col-4 vx-offset-4"><div class="p-2 rounded-lg bg-accent text-accent-fg">vx-offset-4</div></div>
</div>
```

Plain utility layout works too: `grid grid-cols-3 gap-4` and `flex gap-4`. See [Flexbox and grid](../utilities/flex-grid.html).
