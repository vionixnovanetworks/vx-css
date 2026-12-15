---
title: Lifecycle and dynamic content
desc: How components start, how to add or remove them from JavaScript, and how to clean up.
group: JavaScript
order: 10
---
Components start by themselves when the page loads, and again whenever new HTML with `data-vx-*` attributes is added to the page. You normally write nothing.

## Add content after load

Content added with `innerHTML`, [AJAX](../kits/ajax.html) or a framework is found and started automatically (a MutationObserver watches the page).

If you want to be sure, start a section yourself:

```js
VXPro.mount(document.querySelector('#new-section'));
```

## Remove content

When an element is removed, its listeners, timers and observers are cleaned up. To clean up on purpose:

```js
VXPro.destroy(document.querySelector('#old-section'));
```

## Leave something alone

Add `data-vx-ignore` to an element and vx will not start anything inside it. Useful for code samples and for areas managed by another library.

## Turn the auto-watch off

```js
VXPro.observe(false);    // stop watching; call VXPro.mount(el) yourself
```

## Load order

```html
<link rel="stylesheet" href="vx.css">
<link rel="stylesheet" href="pro.css">   <!-- only if you use kits -->
<script src="vx.ui.js" defer></script>   <!-- modal, tabs, toast, dark mode -->
<script src="vx.pro.js" defer></script>  <!-- kits -->
```

Use `defer`. Both scripts start when the page is ready.

## Frameworks (React, Vue, Svelte)

Put the attribute on an element and mount after render. The packages in `packages/react`, `packages/vue` and `packages/svelte` do this for you with a small wrapper. Call `VXPro.destroy(el)` when the component is removed.
