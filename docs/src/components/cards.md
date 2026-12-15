---
title: Cards
desc: A box with header, body and footer.
group: Basics
order: 30
---
```example block
<div class="vx-card">
  <div class="vx-card-header">Sign up</div>
  <div class="vx-card-body space-y-2">
    <h3 class="vx-card-title">Create your account</h3>
    <p class="vx-card-text">It takes less than a minute.</p>
  </div>
  <div class="vx-card-footer flex justify-end gap-2">
    <button class="vx-btn vx-btn-ghost">Cancel</button>
    <button class="vx-btn vx-btn-primary">Create</button>
  </div>
</div>
```

## Hover effect

Add `vx-card-hover` to lift a card when the pointer is over it, for clickable cards.

```example
<a href="#" class="vx-card vx-card-body vx-card-hover w-64">
  <h3 class="vx-card-title">Clickable card</h3>
  <p class="vx-card-text">Hover to lift.</p>
</a>
```

| Class | Use |
|---|---|
| `vx-card` | The box |
| `vx-card-header`, `vx-card-body`, `vx-card-footer` | Sections (use any you need) |
| `vx-card-title`, `vx-card-text` | Heading and text styling |
| `vx-card-hover` | Lift on hover |
