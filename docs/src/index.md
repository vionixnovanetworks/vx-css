---
title: vx-css documentation
desc: Utility classes and ready-made components. Write HTML, never write CSS.
order: 1
group: Start here
---
## What is vx-css?

vx-css is a CSS framework with short utility classes, plus ready-made components, built-in effects and "kits" for hard things like data tables, calendars, charts and rich text editors.

You style with class names, you get behaviour with `data-` attributes, and you never write your own CSS or JavaScript for common work.

```example
<div class="flex items-center gap-4 p-4 rounded-xl bg-surface shadow-md">
  <span class="vx-badge vx-badge-success">New</span>
  <p class="text-sm">Classes style it. Attributes make it work.</p>
  <button class="vx-btn vx-btn-primary" data-vx-toast="Hello from vx-css">Say hello</button>
</div>
```

## How to find what you need

| You want to… | Go to |
|---|---|
| Install it and make a first page | [Installation](start/installation.html) and [Your first page](start/first-page.html) |
| Know what a class does, or find one | [Class finder](utilities/finder.html) or press `/` to search |
| Add a button, card, form or table | [Components](components/buttons.html) |
| Add a calendar, chart, editor or data table | [Kits](kits/overview.html) |
| Change colours, fonts or spacing | [Theme and tokens](customize/theme.html) |
| Run code from JavaScript | [JavaScript](js/lifecycle.html) |

## Four ideas that explain everything

1. **Utility classes** change one thing each: `p-4` is padding, `bg-primary` is a background colour. Combine them.
2. **Components** are classes that start with `vx-` and give you a finished look: `vx-btn`, `vx-card`, `vx-modal`.
3. **Behaviour** comes from `data-vx-*` attributes: `data-vx-datepicker`, `data-vx-tour`. No script to write.
4. **Everything reads your theme.** Change a token once and every class and component follows.

::: tip Reading tip
Every example on these pages is live. Try it, then press **Copy** to take the code.
:::
