---
title: Prose, container, keys
desc: Style long text, centre your page, and show keyboard keys.
group: Basics
order: 100
---
## Prose

Wrap article text coming from a CMS or Markdown in `vx-prose`. It styles headings, paragraphs, lists, links, quotes and code without extra classes.

```example block
<article class="vx-prose">
  <h3>An article</h3>
  <p>Plain HTML gets good typography. <a href="#">Links</a>, <strong>bold</strong> and <code>code</code> all look right.</p>
  <ul><li>Lists</li><li>Just work</li></ul>
</article>
```

## Container

`vx-container` centres the page, caps its width at 80rem and adds side padding that grows with the screen.

```html
<main class="vx-container py-8">…</main>
```

## Keyboard keys and code

```example
<span class="vx-kbd">Ctrl</span> + <span class="vx-kbd">K</span>
<code class="vx-code">npm run build</code>
```

## Screen-reader only text

`sr-only` (or `vx-sr-only`) hides text visually but keeps it for screen readers. Use it for labels on icon buttons.

```html
<button class="vx-btn"><span class="sr-only">Close</span>×</button>
```
