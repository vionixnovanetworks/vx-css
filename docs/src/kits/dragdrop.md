---
title: Drag and drop
desc: Move anything to anywhere, plus a file drop zone with previews and upload.
group: Interaction
kit: Interaction kit
order: 10
---
Add `data-vx-draggable` to the thing you pick up and `data-vx-drop` to where it can land. Mouse, touch (press and hold) and keyboard all work.

```example block
<div class="grid grid-cols-2 gap-4">
  <div data-vx-drop data-accept="docs-cards" data-drop-mode="append" class="vx-card p-3 min-h-32 space-y-2">
    <p class="text-sm text-muted-fg">Zone A</p>
    <div data-vx-draggable data-drag-group="docs-cards" class="vx-card vx-card-body p-2">Card 1</div>
    <div data-vx-draggable data-drag-group="docs-cards" class="vx-card vx-card-body p-2">Card 2</div>
  </div>
  <div data-vx-drop data-accept="docs-cards" data-drop-mode="append" class="vx-card p-3 min-h-32 space-y-2">
    <p class="text-sm text-muted-fg">Zone B</p>
  </div>
</div>
```

## Draggable options

| Attribute | Meaning |
|---|---|
| `data-vx-draggable` | Makes it draggable |
| `data-drag-group="name"` | Which zones accept it |
| `data-drag-data='{"id":7}'` | Data sent with the events |
| `data-handle=".grip"` | Only drag by this part |
| `data-drag-mode="ghost"` or `"move"` | A copy follows the pointer (ghost), or the item itself moves |
| `data-drag-free` | No zones. It just moves, inside `data-bounds="parent"` or a selector |
| `data-drag-fixed` | Cannot be dragged |
| `data-drag-clone` | A copy is dropped and the original stays (palettes, toolboxes) |

## Drop zone options

| Attribute | Meaning |
|---|---|
| `data-vx-drop` | Makes it a zone |
| `data-accept="group1 group2"` | Groups it accepts (default: any) |
| `data-drop-mode` | `append` (default), `copy`, `swap`, `free`, `remove` or `none` |
| `data-max="3"` | Most items allowed |
| `data-drop-axis="y"` or `"x"` | Where inside a list the item is inserted |

## Events

They bubble from the element, so you can listen on `document`.

| Event | `detail` |
|---|---|
| `vx:dragstart` | `{ item, data }` |
| `vx:dragend` | `{ item, dropped }` |
| `vx:dragenter`, `vx:dragleave` | `{ item, zone }` |
| `vx:beforedrop` (cancelable) | `{ item, zone, data }`. Call `preventDefault()` to refuse |
| `vx:drop` | `{ item, zone, data, from, mode, index, x, y }` |
| `vx:dropreject` | `{ item, zone, reason }` |
| `vx:move` | `{ item, x, y }` (free items) |

## Keyboard

Focus an item. **Space** picks it up. Arrow keys (or Tab) choose a zone. **Enter** or **Space** drops. **Esc** cancels. Moves are announced to screen readers.

## File drop zone

```example block
<div data-vx-dropfiles data-accept="image/*,.pdf" data-max-size="5" data-max-files="4" data-preview data-name="files[]">Drop files here, click to choose, or paste</div>
```

| Attribute | Meaning |
|---|---|
| `data-vx-dropfiles` | Makes the zone |
| `data-accept` | Allowed types, like `image/*,.pdf` |
| `data-max-size` | Megabytes per file |
| `data-max-files` | Most files |
| `data-upload-url="/up"` | Upload each file as soon as it is added |
| `data-preview` | Show thumbnails |
| `data-name="files[]"` | Name of the file input, so a normal form submit uploads them |
| `data-paste` | Allow pasting images |

Events: `vx:files` `{ files, rejected }`, `vx:filesremove` `{ file }`, `vx:upload` `{ file, status, progress, response }`. The element has `el.__vxFiles` with `files()`, `add(list)` and `clear()`.
