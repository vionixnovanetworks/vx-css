---
title: Player, dashboard grid, masonry and map
desc: A styled audio and video player, draggable and resizable dashboard widgets, masonry columns and a tile map.
group: Media and content
order: 19
---
## Audio and video player

Add `data-vx-player` to a `<video>` or `<audio>` element. It gets a play button, seek bar, volume, speed, picture-in-picture and fullscreen. Space, K, arrows, M and F work when it has focus.

```example block
<video data-vx-player controls src="/media/intro.mp4" poster="/media/intro.jpg"></video>
```

## Dashboard grid

`data-vx-grid` makes a 12-column board. Each `.vx-widget` gets `data-w` (columns) and `data-h` (rows). Drag a widget to reorder, drag its bottom-right corner to resize. From the keyboard, focus a widget and press Alt+arrows to move or Shift+arrows to resize. Add `data-persist="name"` to remember the layout, `data-fixed` to lock a widget, and a `.vx-widget-handle` inside to drag only by that part.

```example block
<div data-vx-grid data-persist="docs-demo">
  <div class="vx-widget" id="dg-a" data-w="6" data-h="2"><strong>Sales</strong></div>
  <div class="vx-widget" id="dg-b" data-w="6" data-h="2"><strong>Visitors</strong></div>
  <div class="vx-widget" id="dg-c" data-w="4" data-h="2"><strong>Tasks</strong></div>
</div>
```

Event `vx:grid` with `{action, layout}`. `el.__vxGrid.layout()` returns the current layout, `.reset()` forgets the saved one. Under 720 px it falls back to two columns.

## Masonry

`data-vx-masonry` lays uneven items out in columns with no gaps. `data-min` is the smallest column width (default 220), or force a count with `data-cols`. `data-gap` is in pixels.

```example block
<div data-vx-masonry data-min="140" data-gap="12">
  <div class="p-4 rounded-lg bg-primary text-primary-fg h-24">1</div>
  <div class="p-4 rounded-lg bg-accent text-accent-fg h-40">2</div>
  <div class="p-4 rounded-lg bg-success text-success-fg h-28">3</div>
  <div class="p-4 rounded-lg bg-warning text-warning-fg h-32">4</div>
  <div class="p-4 rounded-lg bg-danger text-danger-fg h-20">5</div>
</div>
```

## Map

`data-vx-map` is a pan-and-zoom map. It needs no library, only tile images. By default it asks OpenStreetMap's tile server. That is fine for demos and small sites, but check [their tile policy](https://operations.osmfoundation.org/policies/tiles/) for anything busy, or set `data-tiles` to your own provider (`{z}/{x}/{y}` placeholders).

Drag to pan, double-click or the buttons to zoom, arrow keys and +/- from the keyboard. Add `data-wheel` to zoom with the plain mouse wheel (the default needs Ctrl, so it doesn't trap page scrolling).

```example block
<div data-vx-map data-lat="3.139" data-lng="101.6869" data-zoom="12"
     data-markers='[{"lat":3.139,"lng":101.6869,"title":"Kuala Lumpur","popup":"<b>Kuala Lumpur</b><br>Malaysia"}]'></div>
```

From code: `map.__vxMap.setView(lat, lng, zoom)`, `.addMarker({lat, lng, title, popup})`, `.fitBounds([...])`, `.center()`. `data-fit` fits all markers. Events: `vx:map` and `vx:marker`.

::: note What this map doesn't do
No vector tiles, routing, clustering or drawing tools. For those, add a dedicated mapping library next to vx.
:::
