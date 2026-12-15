---
title: Workspace and windows
desc: Draggable panels that remember their place, and floating windows with a taskbar.
group: Interaction
kit: Interaction kit
order: 30
---
## Workspace panels

Panels can be moved and resized. With `data-persist`, the layout is saved in the browser.

```example block
<div data-vx-workspace data-persist="docs-ws" data-grid="20" class="h-72 vx-card">
  <div data-panel="stats" data-title="Stats" data-x="20" data-y="20" data-w="240" data-h="130"><p class="text-3xl font-bold">2,840</p><p class="text-sm text-muted-fg">Total users</p></div>
  <div data-panel="notes" data-title="Notes" data-x="280" data-y="20" data-w="240" data-h="130"><p class="text-sm">Drag the title or resize the corner. Focus a title and use the arrow keys.</p></div>
</div>
```

| Attribute | On | Meaning |
|---|---|---|
| `data-vx-workspace` | wrapper | Makes a workspace. Give it a height |
| `data-persist="key"` | wrapper | Save the layout under this key |
| `data-grid="20"` | wrapper | Snap to a grid of this many pixels |
| `data-panel="id"` | panel | A panel and its id |
| `data-title` | panel | Title in the panel bar |
| `data-x` `data-y` `data-w` `data-h` | panel | Starting position and size in pixels |
| `data-min-w` `data-min-h` | panel | Smallest size |
| `data-closable` | panel | Show a close button |

Events: `vx:layout` with `{ layout }` after a change, and `vx:layouts` with `{ names }` when saved layouts change.

## Windows

The same panels, as desktop-style windows: minimise, maximise, snap to an edge, restore, with a taskbar.

```example block
<div data-vx-windows class="h-80 vx-card">
  <div data-panel="files" data-title="Files" data-x="20" data-y="20" data-w="260" data-h="170"><p class="text-sm">Drag me to the left, right or top edge to snap.</p></div>
  <div data-panel="term" data-title="Terminal" data-x="300" data-y="60" data-w="260" data-h="160"><pre class="text-sm">$ vx build</pre></div>
</div>
```

Event: `vx:window` with `{ id, action }` where action is `open`, `close`, `minimize`, `maximize`, `restore`, `snap-left`, `snap-right` or `snap-top`. `vx:windowclose` with `{ id }` fires on close.
