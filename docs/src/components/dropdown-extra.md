---
title: Dropdown, modal and drawer variants
desc: Dropdown directions, dark menus, modal sizes and drawer sides.
group: Overlays
order: 12
---
## Dropdown directions

```example
<div data-vx-dropdown class="vx-dropdown"><button class="vx-btn vx-dropdown-toggle" data-vx-dropdown-trigger aria-expanded="false">Down</button><div class="vx-dropdown-menu"><div class="vx-dropdown-header">Header</div><a class="vx-dropdown-item" href="#">Action</a><a class="vx-dropdown-item" href="#">Another</a><div class="vx-dropdown-sep"></div><span class="vx-dropdown-item-text">Plain text</span></div></div>
<div data-vx-dropdown class="vx-dropdown vx-dropup"><button class="vx-btn vx-dropdown-toggle" data-vx-dropdown-trigger aria-expanded="false">Up</button><div class="vx-dropdown-menu"><a class="vx-dropdown-item" href="#">Action</a><a class="vx-dropdown-item" href="#">Another</a></div></div>
<div data-vx-dropdown class="vx-dropdown"><button class="vx-btn vx-dropdown-toggle" data-vx-dropdown-trigger aria-expanded="false">Dark menu</button><div class="vx-dropdown-menu vx-dropdown-menu-dark"><a class="vx-dropdown-item" href="#">Action</a><a class="vx-dropdown-item" href="#">Another</a></div></div>
```

## Modal sizes

The size classes go on the dialog. Fullscreen variants fill the screen.

```example
<button class="vx-btn" data-vx-modal-open="#m-sm">Small</button>
<button class="vx-btn" data-vx-modal-open="#m-xl">Extra large</button>
<button class="vx-btn" data-vx-modal-open="#m-full">Fullscreen</button>
<dialog class="vx-modal vx-modal-sm" id="m-sm"><div class="vx-modal-header"><strong>Small</strong><button class="vx-btn-close" data-vx-modal-close aria-label="Close"></button></div><div class="vx-modal-body">vx-modal-sm</div></dialog>
<dialog class="vx-modal vx-modal-xl" id="m-xl"><div class="vx-modal-header"><strong>Extra large</strong><button class="vx-btn-close" data-vx-modal-close aria-label="Close"></button></div><div class="vx-modal-body">vx-modal-xl</div></dialog>
<dialog class="vx-modal vx-modal-fullscreen" id="m-full"><div class="vx-modal-header"><strong>Fullscreen</strong><button class="vx-btn-close" data-vx-modal-close aria-label="Close"></button></div><div class="vx-modal-body">vx-modal-fullscreen</div><div class="vx-modal-footer"><button class="vx-btn" data-vx-modal-close>Close</button></div></dialog>
```
