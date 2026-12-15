---
title: List group
desc: Lists of items with active, disabled, linked, numbered and coloured styles.
group: Content
order: 12
---
## Basic and active

```example block
<ul class="vx-list-group">
  <li class="vx-list-group-item is-active">An active item</li>
  <li class="vx-list-group-item">A second item</li>
  <li class="vx-list-group-item is-disabled">A disabled item</li>
</ul>
```

## Linked items

```example block
<div class="vx-list-group">
  <a href="#" class="vx-list-group-item vx-list-group-item-action">Clickable item one</a>
  <a href="#" class="vx-list-group-item vx-list-group-item-action">Clickable item two</a>
  <button class="vx-list-group-item vx-list-group-item-action">A button item</button>
</div>
```

## Flush, numbered and horizontal

```example block
<ul class="vx-list-group vx-list-group-flush"><li class="vx-list-group-item">Flush one</li><li class="vx-list-group-item">Flush two</li></ul>
<ol class="vx-list-group vx-list-group-numbered mt-3"><li class="vx-list-group-item">First</li><li class="vx-list-group-item">Second</li></ol>
<ul class="vx-list-group vx-list-group-horizontal mt-3"><li class="vx-list-group-item">One</li><li class="vx-list-group-item">Two</li><li class="vx-list-group-item">Three</li></ul>
```

## Colours

```example block
<ul class="vx-list-group">
  <li class="vx-list-group-item vx-list-group-item-primary">Primary</li>
  <li class="vx-list-group-item vx-list-group-item-success">Success</li>
  <li class="vx-list-group-item vx-list-group-item-warning">Warning</li>
  <li class="vx-list-group-item vx-list-group-item-danger">Danger</li>
</ul>
```
