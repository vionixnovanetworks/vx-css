---
title: Modern CSS
desc: Scroll animations, entrance animations, anchoring and other new browser features.
group: Reference
order: 140
---
These classes use newer CSS. They fall back gracefully, and the [Modern kit](../kits/modern.html) adds small scripts for browsers that do not support them yet.

```example block
<div class="grid grid-cols-3 gap-2 stagger">
  <div class="p-4 rounded-lg bg-primary/15 animate-slide-up">1</div>
  <div class="p-4 rounded-lg bg-primary/15 animate-slide-up">2</div>
  <div class="p-4 rounded-lg bg-primary/15 animate-slide-up">3</div>
</div>
```

{{utilities:modern}}


## Safe areas, colour scheme and render skipping

| Class | What it does | Why |
|---|---|---|
| `pt-safe`, `pb-safe`, `pl-safe`, `pr-safe`, `px-safe` | Padding equal to the phone's safe area (notch, home bar) | Fixed bars on iPhones no longer sit under the home indicator. Needs `viewport-fit=cover` in the viewport meta tag |
| `scheme-light`, `scheme-dark`, `scheme-light-dark`, `scheme-normal` | Sets `color-scheme` | Scrollbars, form controls and the page background follow dark mode instead of staying light |
| `cv-auto`, `cv-visible`, `cv-hidden` | `content-visibility` | `cv-auto` lets the browser skip drawing sections that are off screen. Good for long pages |
