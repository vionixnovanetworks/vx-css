---
title: Borders and outlines
desc: Border width and colour, rounded corners, rings, outlines and dividers.
group: Reference
order: 70
---
Corners use named steps (`rounded-lg`, `rounded-full`). A **ring** is an outline drawn with a shadow, so it follows rounded corners and does not move the layout.

```example
<div class="flex flex-wrap items-center gap-4">
  <div class="px-4 py-2 border-2 border-primary rounded-lg">border-2</div>
  <div class="px-4 py-2 ring-2 ring-accent rounded-full">ring-2</div>
  <div class="px-4 py-2 rounded-tl-3xl rounded-br-3xl bg-surface-2">asymmetric</div>
</div>
<div class="divide-y divide-border border border-border rounded-lg w-full mt-3">
  <div class="p-2 text-sm">One</div><div class="p-2 text-sm">Two</div><div class="p-2 text-sm">divide-y between rows</div>
</div>
```

{{utilities:borders}}
