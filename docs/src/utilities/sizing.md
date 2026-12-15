---
title: Sizing
desc: Width, height, minimum and maximum sizes.
group: Reference
order: 40
---
Use a step (`w-64`), a fraction (`w-1/2`), a keyword (`w-full`, `h-screen`) or a custom value (`w-[37px]`). `size-8` sets width and height together.

```example block
<div class="space-y-2">
  <div class="w-1/2 p-2 rounded bg-primary/20 text-sm">w-1/2</div>
  <div class="w-3/4 p-2 rounded bg-primary/20 text-sm">w-3/4</div>
  <div class="w-full max-w-xs p-2 rounded bg-primary/20 text-sm">w-full max-w-xs</div>
  <div class="size-10 rounded-full bg-accent"></div>
</div>
```

{{utilities:sizing}}
