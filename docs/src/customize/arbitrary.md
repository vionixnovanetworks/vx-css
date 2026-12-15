---
title: Arbitrary values
desc: Use any value that is not in your theme, safely.
group: Customize
order: 50
---
When a value is not in the scale, put it in square brackets. No config change is needed.

```example
<div class="grid grid-cols-[1fr_2fr] gap-[10px] w-full">
  <div class="p-[13px] bg-[#fde68a] text-black rounded-[14px]">p-[13px]</div>
  <div class="p-3 bg-primary text-primary-fg rounded-[2px] top-[calc(100%-2rem)]">grid-cols-[1fr_2fr]</div>
</div>
```

| Class | Result |
|---|---|
| `w-[37px]` | `width:37px` |
| `bg-[#0f0]` | `background-color:#0f0` |
| `grid-cols-[1fr_2fr]` | `grid-template-columns:1fr 2fr` (underscores become spaces) |
| `top-[calc(100%-2rem)]` | `top:calc(100% - 2rem)` |
| `aspect-[16/9]` | `aspect-ratio:16/9` |

## Colours with opacity

Add `/` and a number from 5 to 95: `bg-primary/20`, `text-fg/70`, `border-danger/40`.

## Safety

Arbitrary values are cleaned, so content typed by visitors cannot inject CSS. These are rejected: `url()`, `;`, `{ }`, quotes and comments. Use a real class or write the CSS yourself for those cases.

## Negative values

Put a `-` in front: `-mt-4`, `-translate-x-2`, `-rotate-6`. It works for spacing, inset, `z`, `order`, rotation and similar classes. The class tables mark which ones allow it.
