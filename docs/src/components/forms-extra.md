---
title: Form extras
desc: Input sizes, floating labels, input groups, validation feedback and plain text fields.
group: Forms
order: 21
---
## Sizes

```example col
<input class="vx-input vx-input-sm" placeholder="vx-input-sm">
<input class="vx-input" placeholder="Default">
<input class="vx-input vx-input-lg" placeholder="vx-input-lg">
<select class="vx-select vx-select-sm"><option>vx-select-sm</option></select>
<select class="vx-select vx-select-lg"><option>vx-select-lg</option></select>
```

## Floating labels

```example col
<div class="vx-floating"><input class="vx-input" id="fl1" placeholder="Email"><label for="fl1">Email address</label></div>
<div class="vx-floating"><input class="vx-input" id="fl2" type="password" placeholder="Password"><label for="fl2">Password</label></div>
```

## Input groups

```example col
<div class="vx-input-group"><span class="vx-input-group-text">@</span><input class="vx-input" placeholder="Username"></div>
<div class="vx-input-group"><input class="vx-input" placeholder="Search"><button class="vx-btn vx-btn-primary">Go</button></div>
<div class="vx-input-group vx-input-group-sm"><span class="vx-input-group-text">$</span><input class="vx-input" placeholder="Small group"><span class="vx-input-group-text">.00</span></div>
```

## Validation feedback

Add `vx-input-success` or `vx-input-error` to the field, and put a feedback line right after it. `vx-was-validated` on the form turns it on for every field using the browser's own rules.

```example col
<div><input class="vx-input vx-input-success" value="Looks good"><div class="vx-valid-feedback">Nice, that works.</div></div>
<div><input class="vx-input vx-input-error" value="bad"><div class="vx-invalid-feedback">Please enter a valid value.</div></div>
<form class="vx-was-validated"><input class="vx-input" required placeholder="Required field"><div class="vx-invalid-feedback">This field is required.</div></form>
```

## Plain text and checks

```example col
<input class="vx-input-plaintext" readonly value="email@example.com">
<label class="vx-check-inline"><input type="checkbox" checked> Inline check</label>
<label class="vx-check-inline vx-check-reverse"><input type="checkbox"> Label on the left</label>
```
