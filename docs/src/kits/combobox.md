---
title: Combobox and multi-select
desc: Search a list, choose several, create new items, or load options from your server.
group: Data
kit: Data kit
order: 60
---
```example block
<div class="grid md:grid-cols-2 gap-4">
  <div class="vx-field"><label class="vx-label" for="cb1">Country</label>
    <input id="cb1" name="country" data-vx-combobox placeholder="Search…" data-value="MY" data-options='[{"value":"MY","label":"Malaysia","group":"Asia"},{"value":"SG","label":"Singapore","group":"Asia"},{"value":"GB","label":"United Kingdom","group":"Europe"},{"value":"FR","label":"France","group":"Europe"}]'></div>
  <div class="vx-field"><label class="vx-label" for="cb2">Skills (several, can create)</label>
    <input id="cb2" name="skills" data-vx-combobox data-multiple data-create placeholder="Add skills" data-value="PHP,MySQL" data-options='["PHP","Laravel","CodeIgniter","MySQL","JavaScript"]'></div>
</div>
```

It submits normal form values, so a plain `<form>` works without JavaScript.

| Attribute | Meaning |
|---|---|
| `data-vx-combobox` | On an `<input>` with a `name` |
| `data-options` | JSON: strings, or `{ value, label, group }` |
| `data-value` | Starting value. Separate several with commas |
| `data-multiple` | Allow choosing more than one |
| `data-create` | Let people add an item that is not in the list |
| `data-source="/api?q="` | Load options from your server. The typed text is added to the end of the URL. Return a JSON array in the same shape as `data-options` |

## Event

`vx:change` with `{ value }` (an array when `data-multiple` is on).
