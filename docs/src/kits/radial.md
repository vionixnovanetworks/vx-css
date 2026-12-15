---
title: Radial menu
desc: A circular context menu with five visual styles.
group: Interaction
kit: Interaction kit
order: 40
---
Right-click (or long-press on a phone) inside the box, slide to an item and release.

```example block
<div data-vx-radial='[{"id":"copy","label":"Copy","icon":"copy"},{"id":"share","label":"Share","icon":"share"},{"id":"star","label":"Favourite","icon":"star"},{"id":"trash","label":"Delete","icon":"trash"},{"id":"mail","label":"Email","icon":"mail"}]' data-style="pie" class="vx-card p-10 text-center text-muted-fg">Right-click or long-press here</div>
```

## Styles

Set `data-style` to one of:

| Style | Look |
|---|---|
| `pie` | Segments of a circle |
| `liquid` | Glass bubbles that merge like drops |
| `fan` | An arc of buttons |
| `radar` | Dots on a radar sweep |
| `rings` | Two levels. Used automatically when an item has a `sub` list |

## Items

Each item is `{ "id", "label", "icon" }`. Built-in icons: `copy`, `edit`, `share`, `star`, `trash`, `mail`, `archive`, `duplicate`, `plus`, `folder`, `user`, `refresh`, `pin`. An item can also have `"sub": [ …items ]` for a second ring.

You can also point at items stored elsewhere: `data-vx-radial="#menuId"`.

## Event and API

```js
document.addEventListener('vx:radial', (e) => console.log(e.detail.id, e.detail.label));
VXPro.radial.open(x, y, items, triggerElement, { style: 'fan' });
VXPro.radial.close();
```

`vx:radial` has `{ id, label, item, parent }`.

## Keyboard

Arrow keys move between items, **Enter** chooses, **Esc** closes.
