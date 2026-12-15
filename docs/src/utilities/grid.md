---
title: Grid: columns and rows
desc: How to make columns and rows, span cells, place items and make grids that adapt on their own.
group: Reference
order: 18
---
Add `grid` to a box, then say how many columns (and rows) it has. Its children become the cells.

## Columns: `grid-cols-{n}`

```example block
<div class="grid grid-cols-3 gap-3 text-center">
  <div class="p-4 rounded bg-primary/15">1</div><div class="p-4 rounded bg-primary/15">2</div><div class="p-4 rounded bg-primary/15">3</div>
  <div class="p-4 rounded bg-primary/15">4</div><div class="p-4 rounded bg-primary/15">5</div><div class="p-4 rounded bg-primary/15">6</div>
</div>
```

`grid-cols-3` makes three equal columns. Use any number: `grid-cols-2`, `grid-cols-4`, `grid-cols-12`. `gap-3` is the space between cells.

## Rows: `grid-rows-{n}`

By default rows are made as needed. Use `grid-rows-{n}` when you want a fixed number of equal rows, usually with a height on the box.

```example block
<div class="grid grid-rows-3 grid-flow-col gap-2 h-40 text-center">
  <div class="rounded bg-primary/15 grid place-items-center">1</div><div class="rounded bg-primary/15 grid place-items-center">2</div><div class="rounded bg-primary/15 grid place-items-center">3</div>
  <div class="rounded bg-primary/15 grid place-items-center">4</div><div class="rounded bg-primary/15 grid place-items-center">5</div><div class="rounded bg-primary/15 grid place-items-center">6</div>
</div>
```

`grid-flow-col` fills the grid column by column (down first) instead of row by row.

## Responsive columns

Change the number of columns at each screen size. Start with the phone layout, then add prefixes.

```example block
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-center">
  <div class="p-4 rounded bg-primary/15">A</div><div class="p-4 rounded bg-primary/15">B</div>
  <div class="p-4 rounded bg-primary/15">C</div><div class="p-4 rounded bg-primary/15">D</div>
</div>
```

Phones get one column, small screens two, large screens four. See [Responsive design](../customize/responsive.html).

## Span: make a cell bigger

| Class | Meaning |
|---|---|
| `col-span-{n}` | Cover n columns |
| `col-span-full` | Cover every column |
| `row-span-{n}` | Cover n rows |
| `row-span-full` | Cover every row |

```example block
<div class="grid grid-cols-4 grid-rows-2 gap-3 h-40 text-center">
  <div class="col-span-2 row-span-2 rounded bg-primary/25 grid place-items-center">col-span-2 row-span-2</div>
  <div class="rounded bg-primary/15 grid place-items-center">3</div>
  <div class="rounded bg-primary/15 grid place-items-center">4</div>
  <div class="col-span-2 rounded bg-primary/15 grid place-items-center">col-span-2</div>
</div>
```

## Place a cell exactly

`col-start-{n}` and `col-end-{n}` choose the starting and ending line. The lines are numbered from 1, and a negative number counts from the end. Rows work the same way with `row-start-{n}` and `row-end-{n}`.

```example block
<div class="grid grid-cols-4 gap-3 text-center">
  <div class="col-start-2 col-end-4 p-3 rounded bg-primary/15">starts at line 2, ends at line 4</div>
  <div class="col-start-1 p-3 rounded bg-primary/15">1</div>
</div>
```

## Gaps

| Class | Effect |
|---|---|
| `gap-{n}` | Same space between rows and columns |
| `gap-x-{n}` | Space between columns only |
| `gap-y-{n}` | Space between rows only |

## Grids that adapt by themselves

`grid-fit-{size}` makes as many columns as fit, each at least this wide. No breakpoints needed.

```example block
<div class="grid grid-fit-[10rem] gap-3 text-center">
  <div class="p-4 rounded bg-primary/15">1</div><div class="p-4 rounded bg-primary/15">2</div><div class="p-4 rounded bg-primary/15">3</div>
  <div class="p-4 rounded bg-primary/15">4</div><div class="p-4 rounded bg-primary/15">5</div>
</div>
```

Resize your browser: the number of columns changes and the cells stretch to fill the row. `grid-fill-{size}` is the same but keeps empty columns instead of stretching the last items.

## Cell size of automatic rows and columns

| Class | Meaning |
|---|---|
| `auto-rows-min`, `auto-rows-max`, `auto-rows-fr`, `auto-rows-auto` | Height of rows that were not set with `grid-rows` |
| `auto-cols-min`, `auto-cols-max`, `auto-cols-fr`, `auto-cols-auto` | Width of columns that were not set with `grid-cols` |
| `grid-flow-row`, `grid-flow-col`, `grid-flow-dense` | Which way cells fill, and whether to fill holes |

## Subgrid: line up the insides of cards

Without subgrid, cards in a row each lay out their own contents, so titles and buttons do not line up when text lengths differ. With `grid-rows-subgrid` a card reuses the **parent's** rows, so every card's title, text and button line up across the row.

```example block
<div class="grid grid-cols-3 gap-3 grid-rows-[auto_1fr_auto]">
  <div class="grid grid-rows-subgrid row-span-3 p-3 rounded bg-primary/10"><b>Short</b><p class="text-sm">One line.</p><button class="vx-btn vx-btn-sm">Go</button></div>
  <div class="grid grid-rows-subgrid row-span-3 p-3 rounded bg-primary/10"><b>A much longer title that wraps</b><p class="text-sm">More text here that makes this card taller than the others.</p><button class="vx-btn vx-btn-sm">Go</button></div>
  <div class="grid grid-rows-subgrid row-span-3 p-3 rounded bg-primary/10"><b>Medium title</b><p class="text-sm">Two short lines of text.</p><button class="vx-btn vx-btn-sm">Go</button></div>
</div>
```

The card spans 3 parent rows (`row-span-3`) and uses them as its own (`grid-rows-subgrid`). `grid-cols-subgrid` does the same for columns.

## Unusual layouts: any value

Put your own definition in square brackets. Use `_` for a space.

```example block
<div class="grid grid-cols-[200px_1fr_100px] gap-3 text-center">
  <div class="p-3 rounded bg-primary/15">200px</div><div class="p-3 rounded bg-primary/15">fills the rest</div><div class="p-3 rounded bg-primary/15">100px</div>
</div>
```

## Align items inside the grid

`items-*` aligns every cell up and down. `justify-items-*` aligns sideways. `place-items-center` does both. Use `self-*` or `justify-self-*` on a single cell. See [Flexbox and grid](flex-grid.html) for the full list.

## Text columns: `columns-{n}`

Newspaper-style columns where the text flows from one column into the next. This is different from a grid: you do not place items, the browser balances them.

```example block
<div class="columns-2 gap-x-8 text-sm">
  <p class="mb-3">Text in a multi-column box flows down the first column, then continues at the top of the next one. It is good for long lists and articles on wide screens.</p>
  <p class="mb-3">Use <code>gap-x-8</code> for the space between columns. Resize the window and the lines re-flow.</p>
  <p class="mb-3 break-inside-avoid rounded bg-primary/10 p-3">This box has break-inside-avoid, so it is never split across two columns.</p>
  <p>Add more paragraphs and they keep filling the columns evenly.</p>
</div>
```

| Class | Meaning |
|---|---|
| `columns-{n}` | Exactly n columns (`columns-2`, `columns-3` …) |
| `columns-[16rem]` | As many columns as fit, each at least this wide |
| `columns-auto` | Back to one column. Use it to cancel `columns-2` on small screens |
| `break-inside-avoid` | Keep this item whole, do not split it across columns |
| `break-before-column`, `break-after-column` | Force a new column before or after this item |

Responsive: `columns-1 md:columns-2 lg:columns-3`.

All grid classes, with the CSS each one produces, are in the table on [Flexbox and grid](flex-grid.html).
