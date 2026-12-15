---
title: JavaScript API
desc: The VXUI and VXPro objects, and every function they export.
group: JavaScript
order: 20
---
You can use everything through HTML attributes. The JavaScript API is for the times you want to open, create or listen from code.

## VXUI (core components)

From `vx.ui.js`.

| Function | Does |
|---|---|
| `VXUI.openModal(idOrEl)` | Open a [modal](../components/modal.html) |
| `VXUI.closeModal(idOrEl)` | Close it |
| `VXUI.toast(message, options)` | Show a [toast](../components/feedback.html#toast). Options: `type` (`info`, `success`, `warning`, `danger`), `duration` in ms (`0` stays until closed), `progress` |
| `VXUI.setTheme(name)` | Switch theme, such as `ocean` |
| `VXUI.setDark(true or false)` | Switch dark mode |
| `VXUI.isDark()` | Is dark mode on? |
| `VXUI.init(root)` | Start components inside a new section |

```js
VXUI.toast('Saved', { type: 'success', duration: 2000 });
VXUI.setDark(true);
```

## VXPro (kits)

From `vx.pro.js`.

| Name | Purpose | Page |
|---|---|---|
| `VXPro.version` | Version string | |
| `VXPro.mount(el)`, `destroy(el)`, `observe(bool)` | Lifecycle | [Lifecycle](lifecycle.html) |
| `VXPro.support` | Browser feature report | [Modern](../kits/modern.html) |
| `VXPro.place(anchor, floating, placement)` | Position a floating element | [Modern](../kits/modern.html) |
| `VXPro.stagger` | Stagger helper | [Modern](../kits/modern.html) |
| `VXPro.tour`, `reveal`, `checklist` | Onboarding, scroll to element | [Tour](../kits/tour.html) |
| `VXPro.color` | Colour maths | [Colour picker](../kits/colorpicker.html) |
| `VXPro.pwa` | Offline queue and install | [PWA](../kits/pwa.html) |
| `VXPro.notify` | Notification centre | [Notifications](../kits/notify.html) |
| `VXPro.transition(fn, type)` | Animated change | [FX](../kits/fx.html) |
| `VXPro.shortcuts` | Keyboard shortcuts | [Shortcuts](../kits/shortcuts.html) |
| `VXPro.radial` | Radial menu | [Radial](../kits/radial.html) |
| `VXPro.forms` | Validation helpers | [Validation](../kits/validation.html) |
| `VXPro.virtual` | Virtual lists | [Tree and virtual list](../kits/tree-virtual.html) |
| `VXPro.chart` | Charts | [Charts](../kits/charts.html) |
| `VXPro.qr(text, opts)` | QR code | [QR](../kits/qr.html) |
| `VXPro.ajax`, `cleanFragment` | Requests and HTML cleaning | [AJAX](../kits/ajax.html) |
| `VXPro.sanitize(html)` | Clean HTML | [Security](security.html) |
| `VXPro.closePopover()` | Close open popovers | |
| `VXPro.i18n` | Editor translations | below |

## Language

`VXPro.i18n` is a set of translations for the editor, keyed by language code (the editor ships with `ms`). Add your own and set the language on the editor:

```js
VXPro.i18n.fr = { 'Bold': 'Gras', 'Italic': 'Italique' };
```

## Run without a build

`vx.runtime.js` runs the same engine in the browser. It generates CSS from the classes it finds, which is handy for prototypes and for the [class finder](../utilities/finder.html). For a real site, build the CSS file (see [CLI](../start/cli.html)) and skip the runtime.
