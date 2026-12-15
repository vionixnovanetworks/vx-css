---
title: Colours
desc: Every colour in the theme. Click one to copy its name.
group: Find a class
order: 3
---
Colour classes use the **colour name** after the property: `bg-primary`, `text-danger`, `border-gray-300`, `ring-accent`. Add `/` and an opacity for see-through colours: `bg-primary/20`.

```example
<div class="flex flex-wrap gap-2">
  <span class="px-3 py-1 rounded bg-primary text-primary-fg text-sm">bg-primary text-primary-fg</span>
  <span class="px-3 py-1 rounded bg-danger/15 text-danger text-sm">bg-danger/15 text-danger</span>
  <span class="px-3 py-1 rounded border border-success text-success text-sm">border-success</span>
</div>
```

Colour classes: `bg-`, `text-`, `border-`, `ring-`, `outline-`, `decoration-`, `accent-`, `fill-`, `stroke-`, `from-`, `via-`, `to-`, `divide-`.

{{colors}}

Change any of these in [Theme and tokens](../customize/theme.html).
