---
title: Your first page
desc: A complete page in 30 lines, then how each part works.
group: Get started
order: 20
---
Copy this into a file called `index.html` next to `vx.full.min.css` and `vx.ui.js`, then open it in a browser.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>My first vx-css page</title>
  <link rel="stylesheet" href="vx.full.min.css">
  <script src="vx.ui.js" defer></script>
</head>
<body>
  <header class="vx-navbar">
    <a class="font-bold" href="#">My site</a>
    <button class="vx-btn vx-btn-ghost ml-auto" data-vx-dark-toggle>Dark mode</button>
  </header>

  <main class="vx-container py-10 space-y-6">
    <h1 class="text-3xl font-bold">Hello, vx-css</h1>
    <div class="grid md:grid-cols-3 gap-4">
      <div class="vx-card vx-card-body">One</div>
      <div class="vx-card vx-card-body">Two</div>
      <div class="vx-card vx-card-body">Three</div>
    </div>
    <button class="vx-btn vx-btn-primary" data-vx-toast="It works!">Click me</button>
  </main>
</body>
</html>
```

## What each part does

| Part | Why |
|---|---|
| `vx.full.min.css` | All the styles |
| `vx.ui.js` with `defer` | Makes `data-vx-toast` and `data-vx-dark-toggle` work |
| `vx-navbar`, `vx-card`, `vx-btn` | **Components**: finished looks |
| `vx-container py-10 space-y-6` | A centred column, vertical padding, and space between children |
| `grid md:grid-cols-3 gap-4` | One column on phones, three columns from the `md` size up |
| `data-vx-toast="…"` | **Behaviour** from an attribute. No script written |

## Reading a class name

Most class names follow one pattern. Once you see it, you can guess the rest.

```text
md:hover:bg-primary/20
│   │     │  │       └─ opacity: 20 percent
│   │     │  └───────── value: the "primary" theme colour
│   │     └──────────── property: background
│   └────────────────── state: only on hover
└────────────────────── screen size: from the md breakpoint up
```

Read more in [How class names work](../utilities/naming.html).

## Next

- Use [the class finder](../utilities/finder.html) to look up any class.
- Browse [Components](../components/buttons.html) for ready-made pieces.
- Meet the [kits](../kits/overview.html) when you need a calendar, chart or editor.
