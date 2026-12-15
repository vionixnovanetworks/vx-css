---
title: Forms
desc: Inputs, selects, checkboxes, switches and field layout.
group: Basics
order: 40
---
Wrap each control in `vx-field` with a `vx-label` and an optional `vx-hint`.

```example block
<form class="vx-card vx-card-body space-y-4 max-w-md" onsubmit="return false">
  <div class="vx-field"><label class="vx-label" for="f-name">Name</label><input id="f-name" class="vx-input" placeholder="Ada Lovelace"></div>
  <div class="vx-field"><label class="vx-label" for="f-mail">Email</label><input id="f-mail" type="email" class="vx-input" placeholder="you@example.com"><span class="vx-hint">We never share it.</span></div>
  <div class="vx-field"><label class="vx-label" for="f-plan">Plan</label><select id="f-plan" class="vx-select"><option>Free</option><option>Pro</option></select></div>
  <div class="vx-field"><label class="vx-label" for="f-msg">Message</label><textarea id="f-msg" class="vx-textarea" rows="3"></textarea></div>
  <label class="vx-check"><input type="checkbox" checked> Subscribe to the newsletter</label>
  <label class="vx-check">Notifications <input type="checkbox" class="vx-switch" checked></label>
  <button class="vx-btn vx-btn-primary">Create account</button>
</form>
```

## Error state

Add `vx-input-error` to the control and put the message in a `vx-hint`.

```example block
<div class="vx-field max-w-sm"><label class="vx-label" for="f-err">Email</label><input id="f-err" class="vx-input vx-input-error" value="not-an-email"><span class="vx-hint text-danger">Enter a valid email address.</span></div>
```

## Input group

Join an input and a button into one control.

```example block
<div class="vx-input-group max-w-sm"><input class="vx-input" placeholder="Search…" aria-label="Search"><button class="vx-btn vx-btn-primary">Go</button></div>
```

| Class | Use |
|---|---|
| `vx-field`, `vx-label`, `vx-hint` | Layout around a control |
| `vx-input`, `vx-select`, `vx-textarea` | Text controls |
| `vx-input-error` | Error styling |
| `vx-check` | Label for a checkbox or radio |
| `vx-switch` | Add to `<input type="checkbox">` for an on/off switch |
| `vx-input-group` | Joined controls |

Need validation, masks, one-time codes, tags, ratings or sliders? See the [Form kit](../kits/validation.html).
