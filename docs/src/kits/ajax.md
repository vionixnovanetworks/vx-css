---
title: Declarative AJAX
desc: Load, send and update parts of the page with attributes. No JavaScript to write.
group: Experience
kit: Experience kit
order: 50
---
Add `data-get`, `data-post` (or `put`, `patch`, `delete`) with a URL. The response replaces part of the page.

```example block
<button class="vx-btn vx-btn-primary" data-get="../assets/demo-fragment.html" data-target="#docs-ajax-out" data-indicator="this">Load content</button>
<div id="docs-ajax-out" class="mt-3"></div>
```

## Load when something happens

```html
<div data-get="/stats" data-trigger="every:5s"></div>          <!-- refresh every 5 seconds -->
<div data-get="/more" data-trigger="revealed"></div>            <!-- load when scrolled into view -->
<input name="q" data-get="/search" data-trigger="input:300" data-target="#results">   <!-- live search -->
<form data-post="/save" data-swap="none" data-success-toast="Saved">…</form>          <!-- submit without reload -->
```

## Attributes

| Attribute | Meaning |
|---|---|
| `data-get`, `data-post`, `data-put`, `data-patch`, `data-delete` | The URL to call |
| `data-target` | CSS selector, `this`, or `closest <selector>`. Default is the element itself |
| `data-swap` | How to place the result: `inner` (default), `outer`, `append`, `prepend`, `before`, `after`, `text`, `none` |
| `data-trigger` | `click`, `submit`, `change`, `input[:ms]`, `keyup[:ms]`, `load`, `revealed`, `every:N[s\|ms]` |
| `data-confirm="Sure?"` | Ask before sending |
| `data-indicator` | Selector that gets the class `is-loading` while waiting (`this` for the element) |
| `data-select` | Use only part of the response |
| `data-include` | Selector of extra fields to send |
| `data-params`, `data-json`, `data-headers` | Extra data, send as JSON, extra headers (all JSON) |
| `data-retry="3"` | Retry on failure |
| `data-close` | Close a dialog or drawer after success |
| `data-success-toast="Saved"` | Show a toast on success |
| `data-reset`, `data-redirect="/done"` | Reset the form, or go to a page |
| `data-quiet` | No error toast |
| `data-trust` | Skip HTML cleaning for the response (only for your own trusted server) |

## What the server can send back

An **HTML fragment**, or JSON:

```json
{ "html": "<p>Saved</p>", "toast": "Saved", "toastType": "success", "redirect": "/done",
  "errors": { "email": ["Already used"] }, "reload": false, "target": "#list", "swap": "inner" }
```

`errors` are shown next to the matching form fields.

## Events

| Event | When |
|---|---|
| `vx:ajaxbefore` | Before sending. `preventDefault()` cancels it |
| `vx:ajaxsuccess`, `vx:ajaxerror`, `vx:ajaxend` | After the call |
| `vx:swapped` | After the page was updated |

::: warn HTML from the server is cleaned
Fragments are run through a sanitiser (scripts and event attributes are removed). Do not turn this off unless you trust the source. Always check permissions on the server too.
:::
