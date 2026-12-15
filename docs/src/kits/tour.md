---
title: Product tour and onboarding
desc: Spotlight steps, pulsing hints and a getting-started checklist.
group: Experience
kit: Experience kit
order: 20
---
A tour dims the page, lights up one element at a time, and shows a card that explains it.

```example block
<div class="flex flex-wrap items-center gap-3">
  <input id="docs-t-search" class="vx-input max-w-xs" placeholder="Search…" aria-label="Search">
  <button id="docs-t-new" class="vx-btn vx-btn-primary">New report</button>
  <button id="docs-t-alerts" class="vx-btn vx-btn-outline" data-vx-beacon data-persist="docs-beacon">Alerts</button>
  <button class="vx-btn vx-btn-soft" data-vx-tour-start="#docs-tour">Take the tour</button>
</div>
<ol hidden id="docs-tour" data-vx-tour>
  <li data-title="Welcome">This short tour shows you around.</li>
  <li data-target="#docs-t-search" data-title="Search" data-placement="bottom">Press / anywhere to search.</li>
  <li data-target="#docs-t-new" data-title="Create" data-placement="bottom">Start a new report here.</li>
</ol>
```

A step without `data-target` is shown in the centre of the screen.

## Markup

| Attribute | On | Meaning |
|---|---|---|
| `data-vx-tour` | `<ol>` | The list of steps. Hide it with `hidden` |
| `data-target="#id"` | `<li>` | The element to light up. Missing targets are skipped |
| `data-title` | `<li>` | Card heading. The step text is the content of the `<li>` |
| `data-placement` | `<li>` | `top`, `bottom`, `left` or `right`. It flips when there is no room |
| `data-persist="key"` | `<ol>` | Remember that the tour was done, so it does not show again |
| `data-autostart` | `<ol>` | Start when the page loads (once, with `data-persist`) |
| `data-vx-tour-start="#id"` | button | Starts that tour |

The card has **Back**, **Next** and **Skip**, step dots, and works with **←**, **→** and **Esc**. Focus stays inside the card.

## Beacon

`data-vx-beacon` adds a pulsing dot to a button to say "new here". Clicking removes it. With `data-persist` it stays gone. Event: `vx:beacon`.

## Checklist

```example block
<div data-vx-checklist data-persist="docs-onboard" class="vx-card p-4 space-y-2 max-w-sm">
  <p class="font-semibold">Get started</p>
  <label class="vx-check"><input type="checkbox" data-key="profile"> Complete your profile</label>
  <label class="vx-check"><input type="checkbox" data-key="project"> Create a project</label>
</div>
```

The checklist remembers what is ticked and fires `vx:checklist`. It can also tick items for you: `data-complete-on="tour:finish:docs-tour"` completes an item when a tour finishes, and `data-complete-on="click:#docs-t-new"` when a button is clicked.

## From JavaScript

```js
VXPro.tour.start('#docs-tour');                         // an existing list
VXPro.tour.start([{ target: '#a', title: 'A', text: 'First' }, { title: 'Done', text: 'Bye' }], { id: 'my-tour' });
VXPro.tour.reset('docs-tour');                          // forget that it was done
```

Event `vx:tour` has `{ action, index, id }` where `action` is `start`, `step`, `finish` or `skip`.

::: tip It scrolls for you, even in an embedded page
When a step is off screen the page scrolls to it. If the page is shown inside a frame that cannot scroll itself, the tour moves the page content so the target is still visible.
:::
