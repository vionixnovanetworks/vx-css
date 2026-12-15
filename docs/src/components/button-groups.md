---
title: Button groups and close button
desc: Joined buttons, toolbars, outline buttons, toggle buttons and the close button.
group: Basics
order: 11
---
## Button groups

```example
<div class="vx-btn-group"><button class="vx-btn vx-btn-primary">Left</button><button class="vx-btn vx-btn-primary">Middle</button><button class="vx-btn vx-btn-primary">Right</button></div>
<div class="vx-btn-group vx-btn-group-sm"><button class="vx-btn">Small</button><button class="vx-btn">Group</button></div>
<div class="vx-btn-group vx-btn-group-lg"><button class="vx-btn">Large</button><button class="vx-btn">Group</button></div>
<div class="vx-btn-group-vertical"><button class="vx-btn">Top</button><button class="vx-btn">Middle</button><button class="vx-btn">Bottom</button></div>
```

## Toolbar

```example
<div class="vx-btn-toolbar">
  <div class="vx-btn-group"><button class="vx-btn">1</button><button class="vx-btn">2</button><button class="vx-btn">3</button></div>
  <div class="vx-btn-group"><button class="vx-btn">4</button><button class="vx-btn">5</button></div>
</div>
```

## Toggle buttons

A hidden checkbox or radio with `vx-btn-check` styles the button that follows it.

```example
<input type="checkbox" class="vx-btn-check" id="bc1"><label class="vx-btn vx-btn-outline-primary" for="bc1">Toggle me</label>
<input type="radio" class="vx-btn-check" name="bcr" id="bc2" checked><label class="vx-btn vx-btn-outline-success" for="bc2">One</label>
<input type="radio" class="vx-btn-check" name="bcr" id="bc3"><label class="vx-btn vx-btn-outline-success" for="bc3">Two</label>
```

## Outline buttons in every colour

```example
<button class="vx-btn vx-btn-outline-primary">Primary</button>
<button class="vx-btn vx-btn-outline-secondary">Secondary</button>
<button class="vx-btn vx-btn-outline-success">Success</button>
<button class="vx-btn vx-btn-outline-danger">Danger</button>
<button class="vx-btn vx-btn-outline-warning">Warning</button>
<button class="vx-btn vx-btn-outline-info">Info</button>
<button class="vx-btn vx-btn-outline-dark">Dark</button>
```

## More colours and link buttons

```example
<button class="vx-btn vx-btn-info">Info</button>
<button class="vx-btn vx-btn-light">Light</button>
<button class="vx-btn vx-btn-dark">Dark</button>
<button class="vx-btn vx-btn-link">Link button</button>
```

## Close button

```example
<button class="vx-btn-close" aria-label="Close"></button>
<div class="vx-alert vx-alert-info vx-alert-dismissible">An alert with a close button<button class="vx-btn-close" aria-label="Close"></button></div>
```
