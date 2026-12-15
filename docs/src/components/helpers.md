---
title: Helpers and typography
desc: Ratio, stretched link, focus ring, vertical rule, headings, display text, blockquote and figures.
group: Content
order: 13
---
## Typography helpers

```example block
<p class="vx-h1">vx-h1 looks like a heading</p>
<p class="vx-h3">vx-h3 on a paragraph</p>
<p class="vx-display-4">Display 4</p>
<p>Some text with <mark class="vx-mark">marked words</mark> and an <abbr class="vx-initialism">html</abbr> abbreviation.</p>
<blockquote class="vx-blockquote"><p>A well-known quote goes here.</p><div class="vx-blockquote-footer">Someone famous</div></blockquote>
```

## Lists and images

```example block
<ul class="vx-list-unstyled"><li>No bullets</li><li>No padding</li></ul>
<ul class="vx-list-inline"><li class="vx-list-inline-item">One</li><li class="vx-list-inline-item">Two</li><li class="vx-list-inline-item">Three</li></ul>
<figure class="vx-figure"><div class="vx-figure-img vx-img-thumbnail bg-surface-2 p-6 text-center">image</div><figcaption class="vx-figure-caption">A caption below the figure.</figcaption></figure>
```

## Aspect ratio

```example block
<div class="vx-ratio vx-ratio-16x9 w-1/2"><div class="bg-primary text-primary-fg flex items-center justify-center rounded-lg">16 by 9</div></div>
<div class="vx-ratio vx-ratio-1x1 w-1/4 mt-3"><div class="bg-accent text-accent-fg flex items-center justify-center rounded-lg">1 by 1</div></div>
```

## Focus ring, vertical rule, icon link, stretched link

```example
<button class="vx-btn vx-focus-ring">Focus me with Tab</button>
<button class="vx-btn vx-focus-ring vx-focus-ring-danger">Red ring</button>
<span class="vx-vr"></span>
<a href="#" class="vx-icon-link">Icon link <span>&rarr;</span></a>
<div class="vx-card relative p-4"><strong>Card</strong><a href="#" class="vx-stretched-link">Whole card is a link</a></div>
```
