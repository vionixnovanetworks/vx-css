---
title: Date picker
desc: Single date or date range, with limits, formats and keyboard control.
group: Data
kit: Data kit
order: 50
---
```example block
<div class="grid md:grid-cols-3 gap-4">
  <div class="vx-field"><label class="vx-label" for="dp1">Single date</label><input id="dp1" class="vx-input" data-vx-datepicker placeholder="Pick a date" data-format="DD MMM YYYY"></div>
  <div class="vx-field"><label class="vx-label" for="dp2">Date range</label><input id="dp2" class="vx-input" data-vx-datepicker data-range placeholder="Start – end"></div>
  <div class="vx-field"><label class="vx-label" for="dp3">Limited to December 2026</label><input id="dp3" class="vx-input" data-vx-datepicker data-min="2026-12-05" data-max="2026-12-28" data-format="DD/MM/YYYY" placeholder="DD/MM/YYYY"></div>
</div>
```

| Attribute | Meaning |
|---|---|
| `data-vx-datepicker` | On an `<input>` |
| `data-range` | Pick a start and an end |
| `data-min`, `data-max` | Earliest and latest date (`YYYY-MM-DD`) |
| `data-format` | How the date is shown, for example `DD MMM YYYY` |
| `data-week-start` | `0` Sunday, `1` Monday |
| `data-locale` | Language for month and day names |

## Event

`vx:change` fires on the input with `{ start, end, value }` (dates as `YYYY-MM-DD`).

## Keyboard

Arrow keys move by day or week. **PageUp** and **PageDown** change month. **Home** and **End** jump to the week edges. You can also type a date.
