---
title: Form validation and autosave
desc: Friendly messages next to each field, from the attributes you already write.
group: Forms
kit: Forms kit
order: 10
---
Add `data-vx-validate` to a form. vx reads native attributes (`required`, `type`, `minlength`, `pattern` …) plus a `data-rule` list, and shows messages next to each field when the person leaves it or submits.

```example block
<form data-vx-validate novalidate data-vx-autosave="docs-signup" class="vx-card vx-card-body grid md:grid-cols-2 gap-4" onsubmit="event.preventDefault();VXUI.toast('Form is valid',{type:'success'})">
  <div class="vx-field"><label class="vx-label" for="v-name">Full name</label><input class="vx-input" id="v-name" name="name" required minlength="3" data-rule="alpha"></div>
  <div class="vx-field"><label class="vx-label" for="v-mail">Email</label><input class="vx-input" id="v-mail" name="email" type="email" required></div>
  <div class="vx-field"><label class="vx-label" for="v-pass">Password</label><input class="vx-input" id="v-pass" name="password" type="password" required data-rule="password"></div>
  <div class="vx-field"><label class="vx-label" for="v-pass2">Repeat password</label><input class="vx-input" id="v-pass2" name="password2" type="password" required data-rule="match:#v-pass" data-msg-match="The passwords are not the same."></div>
  <div class="md:col-span-2"><button class="vx-btn vx-btn-primary">Create account</button></div>
</form>
```

Try submitting the empty form. Fill it in and reload the page: `data-vx-autosave` restores what you typed.

## Rules for `data-rule`

Separate several rules with `|`: `data-rule="alpha|minlength:3"`.

| Rule | Passes when |
|---|---|
| `email`, `url`, `phone` | A valid email, web address or phone number |
| `int`, `number` | A whole number, or any number |
| `alpha` | Letters only (spaces, `'` and `-` allowed) |
| `alnum` | Letters and numbers only |
| `slug` | `lowercase-words-with-dashes` |
| `password` | 8 or more characters with upper case, lower case and a number |
| `date` | A date the browser understands |
| `match:#selector` | Same value as another field |
| `min:5`, `max:9` | Number limits |
| `minlength:3`, `maxlength:20` | Length limits |

## Your own messages

| Attribute | Where | Meaning |
|---|---|---|
| `data-msg="…"` | On a field | One message for any error on that field |
| `data-msg-required="…"` | On a field or the form | Message for one kind of error (`required`, `email`, `match`, `minlength` …) |

## Autosave

`data-vx-autosave="key"` on a form saves a draft in the browser as the person types, and restores it on return. Event: `vx:autosave` with `{ key }`. The draft is cleared after a successful submit.

## Events

| Event | On | `detail` |
|---|---|---|
| `vx:validate` | the form | `{ errors }` (list of `{ el, message }`) |
| `vx:invalid`, `vx:valid` | a field | `{ field, message }` |

::: warn Always validate on the server too
Browser checks help people. They do not protect your data. Check everything again in PHP, Node or Python.
:::
