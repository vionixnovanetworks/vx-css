---
title: Transforms
desc: Move, rotate, scale and skew.
group: Reference
order: 110
---
Transforms do not move neighbours, so they are good for hover effects.

```example
<div class="flex flex-wrap gap-6 p-4">
  <div class="size-14 rounded-lg bg-primary rotate-12"></div>
  <div class="size-14 rounded-lg bg-secondary scale-125"></div>
  <div class="size-14 rounded-lg bg-accent translate-x-4 -translate-y-1"></div>
  <div class="size-14 rounded-lg bg-success skew-x-12"></div>
</div>
```

{{utilities:transforms}}
