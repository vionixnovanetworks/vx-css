---
title: Tables
desc: Clean tables, with hover and striped rows.
group: Basics
order: 50
---
Wrap the table in `vx-table-wrap` so it scrolls sideways on small screens.

```example block
<div class="vx-table-wrap">
  <table class="vx-table vx-table-hover">
    <thead><tr><th>Site</th><th>Plan</th><th>Status</th><th class="text-right">Revenue</th></tr></thead>
    <tbody>
      <tr><td>shop.example</td><td>Pro</td><td><span class="vx-badge vx-badge-success">Live</span></td><td class="text-right">RM 1,240</td></tr>
      <tr><td>blog.example</td><td>Free</td><td><span class="vx-badge vx-badge-warning">Draft</span></td><td class="text-right">RM 0</td></tr>
      <tr><td>school.example</td><td>Pro</td><td><span class="vx-badge vx-badge-success">Live</span></td><td class="text-right">RM 860</td></tr>
    </tbody>
  </table>
</div>
```

| Class | Use |
|---|---|
| `vx-table-wrap` | Scroll container |
| `vx-table` | The table |
| `vx-table-hover` | Highlight the row under the pointer |
| `vx-table-striped` | Alternate row backgrounds |

Need sorting, search, paging, selection and resizing? Add `data-vx-datatable` and see the [Data table kit](../kits/datatable.html).
