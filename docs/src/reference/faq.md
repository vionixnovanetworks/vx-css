---
title: FAQ and troubleshooting
desc: Answers to the questions that come up most.
group: Quick reference
order: 20
---
## My class does nothing

1. Is the class valid? Paste it in the [class finder](../utilities/finder.html). Names follow the [naming rules](../utilities/naming.html).
2. Did you rebuild? The CSS only contains classes found in the files listed in `content` of `vx.config.json`. Run `php bin/vx build` (or `watch`).
3. Is the class built from JavaScript text, such as `'p-' + n`? The scanner cannot see it. Write the whole class somewhere, or add it to `safelist` in the [config](../start/configuration.html).

## A component does not start

- Is `vx.ui.js` (core) or `vx.pro.js` (kits) loaded, after the CSS?
- Open the console. A typo in an attribute name (`data-vx-tooltip` instead of `data-vx-tip`) fails silently. Check the kit page.
- If you added the HTML later, call `VXPro.mount(el)`. See [Lifecycle](../js/lifecycle.html).

## `before:` or `after:` shows nothing

These variants add `content: ""` for you. Make sure the element has a size (such as `block h-2 w-2`), because an empty pseudo-element has none by default.

## Dark mode does not change

The config has `"darkMode": "class"` by default, so `dark:` classes apply when `<html>` has the `dark` class. Toggle with `data-vx-dark-toggle`, or follow the system with `data-vx-dark-auto` on `<html>`. Your own colours need a `dark:` version too.

## The tour does not scroll on my phone

Update to the latest `vx.pro.js`. The tour now moves the page itself when the host page cannot scroll.

## Can I use it with WordPress, CodeIgniter, Laravel, React?

Yes. The output is a plain CSS file and plain JavaScript. See [Stacks](../start/stacks.html) for the helpers.

## How big is the CSS?

Only the classes you use are generated, so it is usually 10 to 40 KB before compression.

## Do I need Node or PHP?

You need one of them to build the CSS file: either the PHP build or the Node build. They produce identical files. You do not need either on your live server.

## Is it accessible?

Yes by design. See [Accessibility](../js/a11y.html).

## Where do I report a bug?

Write down the page, the browser, the HTML and what you expected, and send it to the maintainers.
