---
title: Modal
desc: A dialog built on the native dialog element. Focus trap and Esc come free.
group: Basics
order: 60
---
```example
<button class="vx-btn vx-btn-primary" data-vx-modal-open="#demo-modal">Open modal</button>
<dialog id="demo-modal" class="vx-modal">
  <div class="vx-modal-body">
    <h2 class="vx-modal-title">Delete this item?</h2>
    <p>This cannot be undone.</p>
  </div>
  <div class="vx-modal-actions">
    <button class="vx-btn vx-btn-ghost" data-vx-modal-close>Cancel</button>
    <button class="vx-btn vx-btn-danger" data-vx-modal-close data-vx-toast="Deleted" data-vx-toast-type="danger">Delete</button>
  </div>
</dialog>
```

| Part | Role |
|---|---|
| `data-vx-modal-open="#id"` | On any button. Opens the dialog with that id |
| `<dialog class="vx-modal">` | The dialog |
| `vx-modal-body`, `vx-modal-title`, `vx-modal-actions` | Content sections |
| `data-vx-modal-close` | Closes the dialog the button is in |

From JavaScript: `VXUI.openModal('#demo-modal')` and `VXUI.closeModal('#demo-modal')`.

::: note Accessibility
Because it is a real `<dialog>`, the page behind is inert, **Esc** closes it, and focus returns to the button that opened it.
:::

Looking for a side panel instead? See [Drawer](../kits/layout.html#drawer).
