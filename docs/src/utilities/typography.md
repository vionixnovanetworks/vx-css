---
title: Typography
desc: Font size, weight, colour, alignment, spacing and decoration.
group: Reference
order: 50
---
Sizes come in named steps (`text-sm`, `text-xl`) and each one sets a matching line height. `text-` is also used for colour: `text-primary`.

```example block
<div class="space-y-1">
  <p class="text-3xl font-extrabold tracking-tight">Big and tight</p>
  <p class="text-base leading-relaxed text-muted-fg">A comfortable paragraph with relaxed line height, for long reading.</p>
  <p class="text-sm uppercase tracking-widest font-semibold text-primary">Small caps label</p>
  <p class="truncate w-56">This long sentence is cut off with three dots at the end of the line</p>
  <p class="text-gradient text-2xl font-bold">Gradient text</p>
</div>
```

{{utilities:typography}}
