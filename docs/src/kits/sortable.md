---
title: Sortable lists and kanban
desc: Reorder lists and move cards between columns with mouse, touch or keyboard.
group: Data
kit: Data kit
order: 20
---
## Sortable list

```example
<ul class="vx-sortable-list w-full max-w-sm" data-vx-sortable data-group="docs-todo" data-handle=".vx-handle">
  <li class="flex items-center gap-3"><span class="vx-handle" aria-hidden="true">⋮⋮</span> Buy milk</li>
  <li class="flex items-center gap-3"><span class="vx-handle" aria-hidden="true">⋮⋮</span> Review pull request</li>
  <li class="flex items-center gap-3"><span class="vx-handle" aria-hidden="true">⋮⋮</span> Call the client</li>
</ul>
```

Drag the handle. On touch screens a handle is best, so the list can still scroll.

## Kanban board

Lists that share the same `data-group` accept cards from each other.

```example block
<div class="vx-kanban">
  <section class="vx-kanban-col"><header>To do <span data-count>0</span></header>
    <div class="vx-kanban-list" data-vx-sortable data-group="docs-board">
      <article class="vx-kanban-card"><h4>Design login page</h4><span class="vx-badge vx-badge-info">Design</span></article>
      <article class="vx-kanban-card"><h4>Write API docs</h4><span class="vx-badge vx-badge-neutral">Docs</span></article>
    </div></section>
  <section class="vx-kanban-col"><header>In progress <span data-count>0</span></header>
    <div class="vx-kanban-list" data-vx-sortable data-group="docs-board">
      <article class="vx-kanban-card"><h4>Installer wizard</h4><span class="vx-badge vx-badge-warning">Backend</span></article>
    </div></section>
  <section class="vx-kanban-col"><header>Done <span data-count>0</span></header>
    <div class="vx-kanban-list" data-vx-sortable data-group="docs-board"></div></section>
</div>
```

| Attribute | Meaning |
|---|---|
| `data-vx-sortable` | On the list that holds the items |
| `data-group="name"` | Lists with the same name can swap items |
| `data-handle=".selector"` | Only drag by this part |
| `<span data-count>` | Inside a column header: shows how many cards are in the column |

## Event

`vx:sort` fires on the destination list with `{ item, from, to, index, fromIndex }`. Save the new order to your server here.

```js
document.addEventListener('vx:sort', (e) => {
  fetch('/api/move', { method: 'POST', body: JSON.stringify({ id: e.detail.item.id, to: e.detail.to.id, index: e.detail.index }) });
});
```

## Keyboard

Focus an item, press **Space** or **Enter** to pick it up, use the arrow keys to move it (left and right switch lists), then **Space** or **Enter** to drop. **Esc** cancels. Screen readers hear each move announced.

For free-form dragging to any place, see [Drag and drop](dragdrop.html).
