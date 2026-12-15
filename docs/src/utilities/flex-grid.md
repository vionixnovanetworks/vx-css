---
title: Flexbox and grid
desc: Rows, columns, alignment and gaps.
group: Reference
order: 20
---
Use `flex` for a single row or column, and `grid` for rows and columns together.

```example block
<div class="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface-2">
  <span class="font-semibold">Logo</span>
  <span class="text-sm text-muted-fg">pushed to the other end with justify-between</span>
  <button class="vx-btn vx-btn-sm">Action</button>
</div>
<div class="grid grid-cols-3 gap-2 mt-3 text-center text-sm">
  <div class="p-3 rounded bg-primary/15">1</div><div class="p-3 rounded bg-primary/15 col-span-2">col-span-2</div>
  <div class="p-3 rounded bg-primary/15 col-span-2">col-span-2</div><div class="p-3 rounded bg-primary/15">1</div>
</div>
```

{{utilities:flex-grid}}
