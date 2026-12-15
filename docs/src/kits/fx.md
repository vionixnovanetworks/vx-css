---
title: Effects (FX)
desc: Neon, aurora, animated borders, magnetic buttons, progress rings, speed-dial buttons and page transitions.
group: Creative effects
kit: Creative kit
order: 20
---
## Backgrounds and borders

```example block
<div class="grid md:grid-cols-2 gap-4 text-white">
  <div class="vx-aurora-bg vx-noise rounded-xl p-8 font-bold">vx-aurora-bg vx-noise</div>
  <div class="vx-gradient-anim rounded-xl p-8 font-bold">vx-gradient-anim</div>
  <div class="vx-border-spin p-8 font-bold text-fg rounded-xl">vx-border-spin</div>
  <div class="rounded-xl p-8 bg-black flex items-center gap-4"><button class="vx-btn vx-neon vx-neon-cyan">Neon</button><span class="vx-neon-text vx-neon-pink text-2xl font-bold">Neon text</span></div>
</div>
```

| Class | Effect |
|---|---|
| `vx-noise`, `-strong`, `-soft` | Film-grain texture on any surface |
| `vx-aurora-bg` | Slowly moving soft colour blobs |
| `vx-gradient-anim`, `-fast`, `-slow` | An animated gradient |
| `vx-border-spin`, `-fast`, `-slow` | A border with a spinning highlight |
| `vx-neon` + `vx-neon-{cyan,pink,green,amber,violet,accent,secondary}` | Neon glow on a button or box. Add `vx-neon-pulse` to pulse |
| `vx-neon-text` + a colour | Neon glow on text |

## Magnetic button

The button leans towards the pointer.

```example
<button class="vx-btn vx-btn-primary" data-vx-magnetic data-strength=".35" data-radius="90">Magnetic</button>
```

## Progress ring

```example
<div data-vx-ring data-value="72" data-size="7rem" aria-label="Disk usage"></div>
```

Options: `data-value` (0 to 100), `data-size`, `data-stroke`, `data-color`, `data-label`. Prefer no JavaScript? `vx-ring-css` draws a CSS-only ring from the variable `--vx-p` (set it with a class such as `[--vx-p:64]`).

## Floating action button (speed dial)

```example block
<div class="relative h-56 vx-card">
  <div data-vx-fab class="vx-fab-contained">
    <div class="vx-fab-actions"><button class="vx-fab-label" type="button">Add note</button><button class="vx-fab-label" type="button">Upload</button></div>
    <button class="vx-fab vx-fab-main" type="button" aria-label="Quick actions"><span class="vx-fab-icon" aria-hidden="true">+</span></button>
  </div>
</div>
```

By default the button is fixed to the corner of the screen. Add `vx-fab-contained` to the `data-vx-fab` element to anchor it to the nearest `relative` parent instead (the example above). Event: `vx:fab` with `{ open }`.

## Page transitions

Smooth animated changes between states, using the browser's View Transitions where available.

```js
VXPro.transition(() => { document.querySelector('#view').innerHTML = html; }, 'slide');
```

Types: `fade`, `blur`, `slide`, `slide-back`, `scale`. Add `data-vx-transition="fade"` to a link to use it between pages. Browsers without support just change instantly.
