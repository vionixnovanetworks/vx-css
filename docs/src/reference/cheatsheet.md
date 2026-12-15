---
title: Cheat sheet
desc: The most-used classes and attributes on one page.
group: Quick reference
order: 10
---
## Utilities you will use every day

| Goal | Classes |
|---|---|
| Centre a box | `mx-auto max-w-xl` |
| Row, spaced | `flex items-center gap-4` |
| Space between two sides | `flex justify-between items-center` |
| Responsive grid | `grid grid-cols-1 md:grid-cols-3 gap-4` |
| Stack with gaps | `space-y-4` |
| Padding / margin | `p-4`, `px-6`, `mt-8`, `mb-2` |
| Width / height | `w-full`, `w-1/2`, `h-64`, `min-h-screen` |
| Text | `text-lg font-semibold text-center text-muted-fg` |
| Colour | `bg-primary text-primary-fg`, `bg-primary/15` |
| Border / radius | `border border-border rounded-xl` |
| Shadow | `shadow-md` |
| Hover / focus | `hover:bg-primary`, `focus:ring-2` |
| Dark mode | `dark:bg-black` |
| Breakpoints | `sm:` `md:` `lg:` `xl:` |
| Hide on phones | `hidden md:block` |
| Any value | `w-[72%]`, `bg-[#ff6600]`, `mt-[13px]` |

## Components

`vx-btn` `vx-btn-primary` `vx-btn-outline` `vx-btn-soft` · `vx-card` `vx-card-body` · `vx-badge` · `vx-alert vx-alert-success` · `vx-field` `vx-label` `vx-input` `vx-select` · `vx-table` · `vx-modal` · `vx-tabs` · `vx-dropdown` · `vx-progress` · `vx-spinner` · `vx-skeleton`

## Attributes to remember

| Do this | Add |
|---|---|
| Open a modal | `data-vx-modal-open="#id"` |
| Toggle dark mode | `data-vx-dark-toggle` |
| Show a toast | `data-vx-toast="Saved"` |
| Load content | `data-get="/url" data-target="#box"` |
| Validate a form | `data-vx-validate` on `<form>` |
| Sort a table | `data-vx-datatable` on `<table>` |
| Make draggable / dropzone | `data-vx-draggable` / `data-vx-drop` |
| Tooltip | `data-vx-tip="text"` |
| Copy text | `data-vx-copy="#id"` |
| Animated number | `data-vx-counter="1200"` |
| Product tour | `data-vx-tour` and `data-vx-tour-start` |

## Commands

```bash
php bin/vx build          # build vx.css from your HTML
php bin/vx build --full   # also write the JavaScript files
php bin/vx watch          # rebuild on change
node bin/vx.js build      # same, with Node
php bin/vx crud --sql schema.sql --target php --out generated
php bin/vx pwa --out=public --icon=logo.png
```

See [CLI](../start/cli.html) for all options. Not sure of a class name? Use the [class finder](../utilities/finder.html) or press **Ctrl+K**.
