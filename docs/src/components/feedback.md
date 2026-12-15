---
title: Progress, skeleton, spinner, toast
desc: Show loading and tell the person what happened.
group: Basics
order: 90
---
## Progress

The width of the inner `span` is the value. Set it with a width class such as `w-[72%]`.

```example block
<div class="vx-progress"><span class="w-[72%]"></span></div>
```

For a circular progress ring, see [FX](../kits/fx.html#progress-ring).

## Spinner

```example
<div class="flex items-center gap-3 text-muted-fg"><div class="vx-spinner text-primary"></div> Loading…</div>
```

## Skeleton

A skeleton is a grey placeholder with a shimmer, shown while content loads. Build the shape with width and height classes.

```example block
<div class="space-y-3 max-w-sm">
  <div class="flex items-center gap-3"><div class="vx-skeleton size-12 rounded-full"></div><div class="flex-1 space-y-2"><div class="vx-skeleton h-4 w-2/3"></div><div class="vx-skeleton h-3 w-1/2"></div></div></div>
  <div class="vx-skeleton h-24 w-full rounded-lg"></div>
</div>
```

## Toast

Short messages that float in a corner and disappear. They pause while the pointer is over them.

```example
<button class="vx-btn" data-vx-toast="Saved">Plain</button>
<button class="vx-btn vx-btn-success" data-vx-toast="Saved!" data-vx-toast-type="success">Success</button>
<button class="vx-btn vx-btn-danger" data-vx-toast="Could not save" data-vx-toast-type="danger">Danger</button>
```

From JavaScript:

```js
VXUI.toast('Saved', { type: 'success' });
VXUI.toast('Sticky message', { duration: 0 });      // 0 = stays until closed
VXUI.toast('No bar', { progress: false });
```

| Option | Default | Meaning |
|---|---|---|
| `type` | none | `success` or `danger` (matches `vx-toast-success`, `vx-toast-danger`) |
| `duration` | `3500` | Milliseconds before it leaves. `0` keeps it |
| `progress` | `true` | Show the countdown bar |
