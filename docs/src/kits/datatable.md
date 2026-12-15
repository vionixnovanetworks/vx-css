---
title: Data table
desc: Sort, search, page, select and resize a normal HTML table.
group: Data
kit: Data kit
order: 10
---
Add `data-vx-datatable` to a `vx-table`. The table keeps working as plain HTML, so search engines and screen readers still read it.

```example block
<div class="flex items-center gap-3 mb-3"><input id="dt-q" class="vx-input max-w-xs" type="search" placeholder="Search students…" aria-label="Search table"><output id="dt-out" class="text-sm text-muted-fg"></output></div>
<table id="dt-students" class="vx-table" data-vx-datatable data-page-size="4" data-selectable data-resizable data-search="#dt-q">
  <thead><tr><th data-sort="text" data-pin>Student</th><th data-sort="text">Class</th><th data-sort="number">Score</th><th data-sort="date">Joined</th></tr></thead>
  <tbody>
    <tr><td>Aisha Rahman</td><td>Form 4A</td><td>92</td><td>2024-01-15</td></tr>
    <tr><td>Daniel Lim</td><td>Form 5B</td><td>78</td><td>2023-06-02</td></tr>
    <tr><td>Priya Nair</td><td>Form 4A</td><td>85</td><td>2024-03-20</td></tr>
    <tr><td>Hafiz Ismail</td><td>Form 3C</td><td>64</td><td>2022-11-11</td></tr>
    <tr><td>Mei Ling Tan</td><td>Form 5B</td><td>97</td><td>2023-01-30</td></tr>
    <tr><td>Arun Kumar</td><td>Form 3C</td><td>71</td><td>2024-08-09</td></tr>
  </tbody>
</table>
```

Click a header to sort. Drag the edge of a header to resize. Type in the search box to filter.

## Attributes on the table

| Attribute | Meaning |
|---|---|
| `data-vx-datatable` | Turns the table on |
| `data-page-size="10"` | Rows per page. Leave off to show all |
| `data-selectable` | Adds a checkbox column to select rows |
| `data-resizable` | Columns can be resized by dragging the header edge |
| `data-search="#id"` | Selector of an input that filters the rows |
| `data-max-height="22rem"` | Fixed height with scrolling and a sticky header |

## Attributes on the header cells

| Attribute | Meaning |
|---|---|
| `data-sort` | Makes the column sortable. Type is guessed |
| `data-sort="number"`, `"text"`, `"date"` | Force a sort type |
| `data-pin` | Keep this column visible while scrolling sideways (use on the first column) |

A cell can carry `data-sort-value` when what you show differs from how it should sort, for example `<td data-sort-value="1200">RM 1,200</td>`.

## Events

| Event | `detail` |
|---|---|
| `vx:sort` | `{ column, direction }` |
| `vx:select` | `{ rows }` (array of selected row elements) |
| `vx:resize` | `{ column, width }` |

```js
document.querySelector('#dt-students').addEventListener('vx:select', (e) => {
  console.log(e.detail.rows.length + ' selected');
});
```

## Keyboard

Arrow keys move between cells. **Enter** on a header sorts. **Space** selects the row.
