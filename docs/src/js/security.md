---
title: Security
desc: How vx handles HTML from servers, what to sanitise yourself, and content security policy.
group: JavaScript
order: 40
---
## Rule one: the server decides

Anything the browser does can be changed by a visitor. Always check permissions, validate input and escape output **on your server**. The kits make forms and pages easier. They do not replace this.

## HTML you receive

[AJAX](../kits/ajax.html) fragments, the [editor](../kits/editor.html) and the notification list all pass HTML through an allow-list cleaner first. Scripts, inline event handlers, `javascript:` links, iframes and unknown tags are removed.

```js
const safe = VXPro.sanitize(untrustedHtml);
```

## Clean it again on the server

| Language | Use |
|---|---|
| PHP | `src/HtmlSanitizer.php` |
| Node | `packages/node/vx-sanitize.js` |
| Python | `packages/python/vx_css` |

Do this before **storing** user HTML and before **showing** it.

## Content Security Policy (CSP)

vx works under a strict policy. It does not use `eval`, and the pages here do not rely on inline `style=""` attributes. Use utility classes (such as `w-[72%]`) or arbitrary values instead. The kits that set styles do it through the CSSOM, which a CSP allows.

A typical policy:

```text
default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:;
```

::: note Runtime and CSP
`vx.runtime.js` adds a stylesheet from script. If your policy blocks this, build the CSS file ahead of time instead.
:::

## Forms and CSRF

The [CRUD generator](../kits/crud.html) adds a CSRF token and prepared statements. In your own forms, send a token with `data-headers='{"X-CSRF-Token":"…"}'` or a hidden field, and check it on the server.

## File uploads

`data-accept` and `data-max-size` on the [file drop](../kits/dragdrop.html#file-drop-zone) are conveniences. Check type, size and content again on the server, and store uploads outside the web root when you can.
