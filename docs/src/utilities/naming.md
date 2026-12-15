---
title: How class names work
desc: Learn the pattern once, then guess the class you need.
group: Find a class
order: 1
---
You do not need to memorise 4,000 classes. They follow a pattern.

## The pattern

```text
[screen:][state:]property-value[/opacity]
```

| Part | Example | Meaning |
|---|---|---|
| Screen size | `md:` | From 768px wide and up. See [Responsive](../customize/responsive.html) |
| State | `hover:` `dark:` | Only in that state. See [State variants](../customize/variants.html) |
| Property | `bg` `p` `text` `w` | What it changes |
| Value | `primary` `4` `xl` | One value from your theme |
| Opacity | `/20` | For colours: 20 percent |

## Property names (first part)

| Starts with | Changes | Example |
|---|---|---|
| `p`, `px`, `py`, `pt` `pr` `pb` `pl` | Padding (all, x-axis, y-axis, one side) | `px-4` |
| `m`, `mx`, `my`, `mt` … | Margin | `mt-8`, `mx-auto` |
| `w`, `h`, `min-w`, `max-w`, `size` | Width and height | `w-1/2`, `max-w-xl` |
| `gap`, `space-x`, `space-y` | Space between children | `gap-4` |
| `text` | Font size **or** text colour | `text-xl`, `text-primary` |
| `font` | Weight or family | `font-bold`, `font-mono` |
| `bg` | Background | `bg-surface`, `bg-gradient-brand` |
| `border`, `rounded`, `ring`, `outline` | Borders, corners, rings | `border-2`, `rounded-xl` |
| `shadow`, `opacity`, `blur` | Effects | `shadow-lg` |
| `flex`, `grid`, `items`, `justify` | Layout | `flex items-center` |
| `translate`, `rotate`, `scale` | Transforms | `rotate-6` |
| `transition`, `duration`, `animate` | Motion | `animate-pulse` |

## Values

| Kind | Looks like | Where it comes from |
|---|---|---|
| Spacing step | `4` `0.5` `px` | A step is `0.25rem`. `4` is `1rem` |
| Fraction | `1/2` `2/3` | Percentage widths |
| Size name | `sm` `lg` `2xl` | Your theme (`fontSize`, `radius`, `shadow` …) |
| Colour name | `primary` `gray-500` | `theme.colors` |
| Keyword | `auto` `full` `screen` | Fixed words |
| Your own | `[37px]` | See [Arbitrary values](../customize/arbitrary.html) |

## When you cannot find a class

1. Press `/` and type the CSS property or a word (`padding`, `blur`, `center`).
2. Open the [Class finder](finder.html) and filter the list.
3. Try the class in the finder box. It prints the CSS, or tells you it is not a vx class.
4. Still nothing? Use an [arbitrary value](../customize/arbitrary.html) or write a small piece of your own CSS. Components sit in a lower layer, and utilities always win over them.
