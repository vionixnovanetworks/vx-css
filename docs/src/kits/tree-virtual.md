---
title: Tree and virtual list
desc: Nested lists with checkboxes, and lists with 100,000 rows.
group: Data
kit: Data kit
order: 80
---
## Tree

Build it from a nested list, or from JSON with `data-nodes`.

```example block
<div class="grid md:grid-cols-2 gap-4">
  <div class="vx-card p-4"><div data-vx-tree data-select="multi"><ul>
    <li data-open>src<ul><li data-open>components<ul><li>Button.php</li><li>Card.php</li></ul></li><li>index.php</li></ul></li>
    <li>docs<ul><li>README.md</li></ul></li>
  </ul></div></div>
  <div class="vx-card p-4"><div data-vx-tree data-checkbox data-nodes='[{"label":"Permissions","open":true,"children":[{"label":"Read","id":"read"},{"label":"Write","id":"write"},{"label":"Admin","children":[{"label":"Users","id":"users"},{"label":"Billing","id":"billing"}]}]}]'></div></div>
</div>
```

| Attribute | Meaning |
|---|---|
| `data-vx-tree` | On the wrapper |
| `data-select="single"` or `"multi"` | Selection mode (default `single`) |
| `data-checkbox` | Show checkboxes. Parents show a mixed state |
| `data-nodes` | JSON tree: `{ label, id, open, children }` |
| `data-open` (on an `<li>`) | Start expanded |

Events: `vx:treeselect` `{ ids, items }`, `vx:treecheck` `{ ids }`, `vx:treetoggle` `{ id, open, item }`.

## Virtual list

A virtual list only puts the visible rows in the page, so it stays fast with very large data.

```example block
<div data-vx-virtual data-count="100000" data-row-height="36" data-template="Row {i} of 100,000" class="h-64 border border-border rounded-lg" aria-label="100,000 rows"></div>
```

| Attribute | Meaning |
|---|---|
| `data-vx-virtual` | Turns it on. Give the element a fixed height |
| `data-count` | Number of rows |
| `data-row-height` | Row height in pixels (default `36`) |
| `data-template` | Row text. `{i}` is the row number |
| `data-items` | Or a JSON array of rows instead of `data-count` |

For custom rows from JavaScript:

```js
VXPro.virtual(el, { count: 50000, rowHeight: 40, render: (i, node) => { node.textContent = 'Item ' + i; } });
```
