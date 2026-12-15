---
title: Components overview
desc: Ready-made pieces. Classes start with vx-. Utilities always win over them.
group: Basics
order: 1
---
A component is a class that starts with `vx-`. It gives you a finished look in one word, and you adjust it with utilities.

```example
<button class="vx-btn vx-btn-primary rounded-full px-8">A button, rounder and wider</button>
```

## Why utilities win

Components live in a lower CSS layer (`vx.components`) than utilities (`vx.utilities`), so `rounded-full` and `px-8` above replace the button's own radius and padding. You never need `!important`.

## Naming

| Pattern | Meaning | Example |
|---|---|---|
| `vx-name` | The component | `vx-btn` |
| `vx-name-variant` | A colour or style | `vx-btn-primary`, `vx-btn-outline` |
| `vx-name-size` | A size | `vx-btn-sm`, `vx-btn-lg` |
| `vx-name-part` | A piece inside | `vx-card-body`, `vx-card-footer` |

## Behaviour comes from attributes

Interactive components use `data-vx-*` attributes and the small `vx.ui.js` file. No JavaScript to write:

| Component | Attributes |
|---|---|
| Modal | `data-vx-modal-open`, `data-vx-modal-close` |
| Dropdown | `data-vx-dropdown`, `data-vx-dropdown-trigger` |
| Tabs | `data-vx-tabs`, `data-vx-tab` |
| Collapse and accordion | `data-vx-collapse`, `data-vx-accordion` |
| Toast | `data-vx-toast`, `data-vx-toast-type` |
| Theme and dark mode | `data-vx-theme`, `data-vx-dark-toggle` |

## All core components

| Need | Page |
|---|---|
| Buttons | [Buttons](buttons.html) |
| Badge, avatar, alert | [Badges, avatars, alerts](badges-alerts.html) |
| Card | [Cards](cards.html) |
| Inputs, select, checkbox, switch | [Forms](forms.html) |
| Table | [Tables](tables.html) |
| Dialogs | [Modal](modal.html) |
| Tabs, dropdown, accordion | [Tabs, dropdown, accordion](disclosure.html) |
| Navigation | [Navbar, sidebar, breadcrumb, pagination](navigation.html) |
| Loading and messages | [Progress, skeleton, spinner, toast](feedback.html) |
| Long text and layout | [Prose, container, keyboard keys](content.html) |
| Frosted glass UI | [Liquid glass](liquid-glass.html) |

For bigger pieces (data tables, calendars, charts, editors) see the [kits](../kits/overview.html).
