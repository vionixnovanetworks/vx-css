---
title: Special inputs
desc: Masks, one-time codes, tags, password strength, ratings and sliders.
group: Forms
kit: Forms kit
order: 20
---
## Input mask

`0` is a digit, `A` a letter, `*` anything. Other characters are filled in for you.

```example
<div class="vx-field"><label class="vx-label" for="in-card">Card number</label><input id="in-card" class="vx-input" data-vx-mask="0000 0000 0000 0000" placeholder="1234 5678 9012 3456" inputmode="numeric"></div>
```

Event: `vx:mask` with `{ value, raw }`. `raw` is the value without the filled-in characters.

## One-time code

```example
<div data-vx-otp data-length="6" data-name="code"></div>
```

Pasting a code fills every box. Events: `vx:otp` with `{ value, complete }` on every change, and `vx:otpcomplete` with `{ value }` when the last digit is typed.

## Tags

```example block
<div class="vx-field max-w-md"><label class="vx-label" for="in-tags">Skills</label><input id="in-tags" class="vx-input" data-vx-tags value="php,css" data-max="5" data-unique placeholder="Type and press Enter"></div>
```

Options: `data-max` (most tags), `data-unique` (no duplicates). Event: `vx:tags` with `{ tags }`.

## Password strength

```example block
<div class="vx-field max-w-md"><label class="vx-label" for="in-pw">Password</label><input id="in-pw" type="password" class="vx-input" data-vx-strength></div>
```

Shows a meter and a show/hide button. Event: `vx:strength` with `{ score, label }`.

## Rating

```example
<div data-vx-rating data-name="stars" data-value="3"></div>
```

Event: `vx:rating` with `{ value }`. The value is also sent with the form under `data-name`.

## Slider and range

```example block
<div class="space-y-6 max-w-md">
  <input type="range" data-vx-slider min="0" max="100" value="40" aria-label="Volume">
  <div data-vx-range data-min="0" data-max="100" data-from="20" data-to="80" data-name="price"></div>
</div>
```

`data-vx-slider` goes on a normal range input and adds a filled track and a value bubble. `data-vx-range` makes a two-handle range; event `vx:range` gives `{ from, to }`.

## Attribute summary

| Attribute | Element | Options |
|---|---|---|
| `data-vx-mask="pattern"` | `input` | |
| `data-vx-otp` | `div` | `data-length`, `data-name` |
| `data-vx-tags` | `input` | `data-max`, `data-unique` |
| `data-vx-strength` | `input[type=password]` | |
| `data-vx-rating` | `div` | `data-name`, `data-value` |
| `data-vx-slider` | `input[type=range]` | |
| `data-vx-range` | `div` | `data-min`, `data-max`, `data-from`, `data-to`, `data-name`, `data-step` |
