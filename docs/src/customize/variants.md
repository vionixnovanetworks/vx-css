---
title: State variants
desc: Apply a class only on hover, focus, dark mode, print and more.
group: Customize
order: 40
---
A **variant** is a prefix ending in a colon. It limits when a class applies. Variants can be stacked: `md:hover:bg-primary`.

```example
<button class="vx-btn bg-surface-2 text-fg hover:bg-primary hover:text-primary-fg active:scale-95 focus-visible:ring-2 transition">Hover, press, tab to me</button>
```

## Pointer and focus states

| Prefix | When |
|---|---|
| `hover:` | Pointer is over it |
| `focus:` `focus-visible:` `focus-within:` | It (or a child) has focus |
| `active:` | Being pressed |
| `disabled:` | The element is disabled |
| `visited:` `target:` | Link visited, or `:target` of the URL |

## Position in a group

| Prefix | When |
|---|---|
| `first:` `last:` `only:` | First, last or only child |
| `odd:` `even:` | Odd or even child |
| `empty:` | No content |
| `first-of-type:` | First of its tag |

## Group and peer: react to another element

Mark a parent with `group` and use `group-hover:` on children. Mark a sibling with `peer` and use `peer-checked:` after it.

```example
<label class="group flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:border-primary">
  <input type="checkbox" class="peer vx-check">
  <span class="text-sm peer-checked:text-primary peer-checked:font-semibold group-hover:underline">Tick me, or just hover the row</span>
</label>
```

## State from attributes

| Prefix | Matches |
|---|---|
| `open:` | `[open]` (for `<details>` and `<dialog>`) |
| `aria-expanded:` | `aria-expanded="true"` |
| `aria-pressed:` | `aria-pressed="true"` |
| `aria-selected:` | `aria-selected="true"` |
| `popover-open:` `modal:` `fullscreen:` | Popover shown, modal dialog, fullscreen |
| `user-invalid:` `user-valid:` | Form field after the person has touched it |
| `inert:` `paused:` `playing:` | Inert element, paused or playing media |

## Negate and look inside

| Prefix | Meaning |
|---|---|
| `not-hover:`, `not-focus:`, `not-disabled:` … | When the state is **not** true |
| `in-hover:`, `in-focus:`, `in-open:` … | When any **ancestor** has that state, with no `group` needed |

## Environment

| Prefix | When |
|---|---|
| `dark:` | Dark mode is on |
| `rtl:` `ltr:` | Text direction |
| `print:` | Printing |
| `portrait:` `landscape:` | Screen orientation |
| `motion-safe:` `motion-reduce:` | Reduced-motion preference |
| `contrast-more:` | Higher contrast requested |

## Text parts

| Prefix | Targets |
|---|---|
| `before:` `after:` | The `::before` and `::after` elements. `content:""` is added for you, so they show up |
| `placeholder:` | The placeholder text |
| `file:` | The button of a file input |
| `marker:` | List bullets |
| `selection:` | Selected text |

## Newer browser features

| Prefix | Applies when |
|---|---|
| `starting:` | The element first appears (`@starting-style`), for entrance animations |
| `supports-anchor:` `no-supports-anchor:` | The browser supports (or does not support) anchor positioning |
| `supports-scroll-timeline:` `no-supports-scroll-timeline:` | Scroll-driven animations are available (or not) |
| `supports-base-select:` | Styleable `<select>` is available |
| `supports-sibling-index:` | `sibling-index()` is available |
| `supports-subgrid:` | Subgrid is available |

## Important

Put `!` in front of a class to make it `!important`: `!p-0`.
