---
title: Layout and component names
desc: How the spacing scale works and the vx class names for the grid, forms, navigation, dialogs and feedback components.
group: Get started
order: 60
---
Components keep a `vx-` prefix, so they never clash with your own classes. Utilities have no prefix.

## Spacing and sizes

Spacing steps are a **0.25rem scale**: `p-4` is 1rem, `p-6` is 1.5rem, `m-2` is 0.5rem. Rounding and type sizes use names: `rounded-lg`, `text-4xl`, `font-bold`. Flex helpers use the short CSS value: `flex`, `justify-between`, `items-center`. Breakpoints are `sm`, `md`, `lg`, `xl` and `2xl`.

For a button with text colour on a coloured background use two classes: `bg-primary text-primary-fg`. Soft backgrounds use `bg-primary-subtle`.

## Components at a glance

| Part | Classes |
|---|---|
| Containers | `container`, `vx-container-fluid`, `vx-container-md` |
| Grid | `vx-row`, `vx-col-md-6`, `vx-offset-md-2`, `vx-g-3` |
| Buttons | `vx-btn`, `vx-btn-outline-primary`, `vx-btn-group`, `vx-btn-close` |
| Forms | `vx-field`, `vx-label`, `vx-input`, `vx-input-lg`, `vx-floating`, `vx-was-validated` |
| Lists | `vx-list-group`, `vx-list-group-item-action` |
| Navigation | `vx-navbar`, `vx-navbar-expand-lg`, `vx-navbar-toggler` |
| Dialogs | `vx-modal`, `vx-modal-xl`, `vx-modal-fullscreen` |
| Side panels | `dialog.vx-drawer-end` (also `-start`, `-top`, `-bottom`) |
| Progress | `vx-progress`, `vx-progress-striped` |
| Spinners | `vx-spinner`, `vx-spinner-sm`, `vx-spinner-grow` |
| Aspect ratio | `vx-ratio vx-ratio-16x9` |

## Good to know

- Behaviour uses `data-vx-*` attributes, for example `data-vx-modal-open` and `data-vx-tabs`.
- The carousel is a full slider (see [Slider](../kits/slider.html)). Tooltip and popover placement is handled by vx itself.
- The largest breakpoint is `2xl`.
