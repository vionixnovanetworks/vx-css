---
title: Buttons
desc: vx-btn and its colours, sizes and styles.
group: Basics
order: 10
---
## Colours

```example
<button class="vx-btn">Default</button>
<button class="vx-btn vx-btn-primary">Primary</button>
<button class="vx-btn vx-btn-secondary">Secondary</button>
<button class="vx-btn vx-btn-accent">Accent</button>
<button class="vx-btn vx-btn-success">Success</button>
<button class="vx-btn vx-btn-warning">Warning</button>
<button class="vx-btn vx-btn-danger">Danger</button>
```

## Styles

```example
<button class="vx-btn vx-btn-outline">Outline</button>
<button class="vx-btn vx-btn-soft">Soft</button>
<button class="vx-btn vx-btn-ghost">Ghost</button>
<button class="vx-btn vx-btn-glow">Glow</button>
<button class="vx-btn vx-btn-primary" disabled>Disabled</button>
```

## Sizes

```example
<button class="vx-btn vx-btn-sm">Small</button>
<button class="vx-btn">Normal</button>
<button class="vx-btn vx-btn-lg">Large</button>
```

## Full width and icon buttons

```example block
<button class="vx-btn vx-btn-primary vx-btn-block">Full width (vx-btn-block)</button>
<button class="vx-btn vx-btn-icon vx-btn-soft mt-3" aria-label="Add">+</button>
```

## Classes

| Class | What it does |
|---|---|
| `vx-btn` | Base button. Works on `<button>` and `<a>` |
| `vx-btn-primary` `-secondary` `-accent` `-success` `-warning` `-danger` | Fill colour |
| `vx-btn-outline` `-soft` `-ghost` | Less heavy styles |
| `vx-btn-glow` | Adds a glow |
| `vx-btn-sm` `-lg` | Sizes |
| `vx-btn-block` | Fills the row |
| `vx-btn-icon` | Square button for one icon or symbol |

::: tip Accessible by default
Use a real `<button>` for actions and `<a>` for links. Give icon-only buttons an `aria-label`.
:::
