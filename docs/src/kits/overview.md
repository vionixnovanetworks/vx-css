---
title: Kits overview
desc: What each kit contains, and where to find every attribute and event.
group: Overview
kit: All kits
order: 0
---
The **Core** (utilities and components) is what most pages need. **Kits** add behaviour on top, through `data-vx-*` attributes. Load `vx.pro.js` and `pro.css` to use them. Everything is plain HTML, and no build step is needed.

::: note Grouping is not final
The groups below are how the docs are organised today. How the kits are packaged and sold is decided later, so this page may change.
:::

{{kits}}

## All attributes

Every `data-vx-*` attribute, with the kit page that explains it.

{{attrs}}

## All events

Components tell your code what happened with events that start with `vx:`. They bubble, so listen on `document`.

{{events}}
