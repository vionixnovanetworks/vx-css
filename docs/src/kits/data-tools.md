---
title: Sparklines, filter, export and PDF
desc: Tiny inline charts, fuzzy live filtering, exporting tables and screenshots, and a PDF viewer.
group: Media and content
order: 18
---
## Sparklines

`data-vx-spark` draws a tiny chart from a list of numbers. `data-type` is `line` (default), `area` or `bar`. The size and colour come from `data-width`, `data-height` and `data-color`. Change the attribute and it redraws.

```example
<span class="inline-flex items-center gap-3">
  Visits <span data-vx-spark="3,5,2,8,6,9,7" data-type="area" data-color="#16a34a"></span>
  Orders <span data-vx-spark="4,2,6,3,8" data-type="bar"></span>
  Load <span data-vx-spark="9,7,8,4,5,2" data-color="#dc2626"></span>
</span>
```

## Live filter with fuzzy search

Point `data-vx-filter` on an input at a list, a grid or a table. It hides what doesn't match, and typos still match (`chry` finds "Cherry pie"). Add `data-sort` to put the best matches first, and a `data-vx-empty` element for the "nothing found" message.

```example block
<input data-vx-filter="#fruit" data-sort class="vx-input" placeholder="Type a fruit (try chry)">
<ul id="fruit" class="mt-2 grid gap-1">
  <li>Apple</li><li>Banana</li><li>Cherry pie</li><li>Dragon fruit</li>
</ul>
<p data-vx-empty hidden class="text-muted-fg">Nothing found.</p>
```

In code: `VXPro.fuzzy('jhn', ['John', 'Jane'])` returns `['John']`. Event: `vx:filter` with `{query, shown, total}`.

## Export

Put `data-vx-export` on a button and name the target with `data-target`. Formats: `csv`, `xls` (opens in Excel), `json`, `html`, `png` (a picture of the element) and `print` (use the browser's Save as PDF). `data-filename` sets the file name.

```example block
<table id="sales" class="vx-table"><thead><tr><th>Item</th><th>Qty</th></tr></thead><tbody><tr><td>Pens</td><td>12</td></tr><tr><td>Books</td><td>4</td></tr></tbody></table>
<div class="mt-3 flex gap-2">
  <button class="vx-btn" data-vx-export="csv" data-target="#sales" data-filename="sales">CSV</button>
  <button class="vx-btn" data-vx-export="xls" data-target="#sales">Excel</button>
  <button class="vx-btn" data-vx-export="png" data-target="#sales">Picture</button>
  <button class="vx-btn" data-vx-export="print" data-target="#sales">PDF</button>
</div>
```

From code: `VXPro.exporter('#sales', 'json', 'sales')`. The picture export copies computed styles into an SVG, so it works for most plain markup. Images from other websites, video and canvas are left out. There is no real `.xlsx` or PDF writer in vx, and that is on purpose, since those take large libraries.

## PDF viewer

`data-vx-pdf` wraps the browser's own PDF engine with a toolbar for page, zoom, download and open. Phones that can't show PDFs inline get the Open and Download links.

```example block
<div data-vx-pdf data-src="/files/handbook.pdf"></div>
```
