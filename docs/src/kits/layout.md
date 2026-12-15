---
title: Drawer, splitter, stepper
desc: Side panels, resizable panes and step-by-step forms.
group: Layout
kit: Layout kit
order: 10
---
## Drawer

A drawer is a panel that slides in from an edge. It is a native `<dialog>`, so Esc, focus trapping and returning focus all work.

```example
<button class="vx-btn vx-btn-primary" data-vx-drawer-open="#docs-drawer-r">Right</button>
<button class="vx-btn" data-vx-drawer-open="#docs-drawer-b">Bottom sheet</button>
<dialog id="docs-drawer-r" class="vx-drawer" data-side="right">
  <div class="vx-drawer-head"><h3 class="font-semibold">Settings</h3><button class="vx-btn vx-btn-ghost" data-vx-drawer-close aria-label="Close">×</button></div>
  <div class="vx-drawer-body space-y-3"><p>Esc, the close button, or a click outside closes it.</p></div>
</dialog>
<dialog id="docs-drawer-b" class="vx-drawer" data-side="bottom">
  <div class="vx-drawer-head"><h3 class="font-semibold">Share</h3><button class="vx-btn vx-btn-ghost" data-vx-drawer-close aria-label="Close">×</button></div>
  <div class="vx-drawer-body"><p>Bottom sheets suit phones.</p></div>
</dialog>
```

| Attribute | Meaning |
|---|---|
| `data-vx-drawer-open="#id"` | On any button. Opens that drawer |
| `data-vx-drawer-close` | Inside the drawer. Closes it |
| `data-side` | `right` (default), `left`, `top` or `bottom` |

Event: `vx:drawer` with `{ open }`.

## Splitter

Two panes with a draggable bar between them. The bar also works with arrow keys.

```example block
<div data-vx-split="horizontal" class="h-48 border border-border rounded-xl">
  <div class="p-3"><p>Left pane</p></div>
  <div class="p-3"><p>Right pane</p></div>
</div>
```

Use `data-vx-split="vertical"` to stack the panes. Event: `vx:split` with `{ sizes }`.

## Stepper

A wizard. Each `data-step` panel is one step and its value is the step title. A step with invalid fields cannot be left until it is fixed.

```example block
<div data-vx-stepper class="vx-card p-6">
  <div data-step="Account"><div class="vx-field"><label class="vx-label" for="stp-email">Email</label><input class="vx-input" id="stp-email" name="stp_email" type="email" required></div></div>
  <div data-step="Profile"><div class="vx-field"><label class="vx-label" for="stp-name">Display name</label><input class="vx-input" id="stp-name" name="stp_name" required minlength="2"></div></div>
  <div data-step="Done"><p>All set. Thanks for filling in the steps.</p></div>
  <div class="flex gap-2 mt-4">
    <button type="button" class="vx-btn" data-step-prev>Back</button>
    <button type="button" class="vx-btn vx-btn-primary" data-step-next>Next</button>
    <button type="button" class="vx-btn vx-btn-primary" data-step-finish hidden>Finish</button>
  </div>
</div>
```

| Attribute | Meaning |
|---|---|
| `data-vx-stepper` | On the wrapper |
| `data-step="Title"` | Marks a step panel |
| `data-step-prev`, `data-step-next`, `data-step-finish` | Navigation buttons |
| `data-free` | Allow jumping to any step |

Events: `vx:step` with `{ index, last }`, and `vx:stepchange` with `{ from, to }`.
