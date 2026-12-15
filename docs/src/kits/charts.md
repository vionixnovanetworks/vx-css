---
title: Charts
desc: Line, bar, pie and more as SVG. No chart library to install.
group: Data
kit: Data kit
order: 70
---
```example block
<div class="grid md:grid-cols-2 gap-6">
  <div data-vx-chart="line" data-title="Sales" data-labels='["Jan","Feb","Mar","Apr","May"]' data-series='[{"name":"2025","values":[12,19,14,25,22]},{"name":"2026","values":[15,22,20,31,35]}]'></div>
  <div data-vx-chart="donut" data-title="Traffic" data-labels='["Search","Social","Direct"]' data-values="[55,30,15]"></div>
</div>
```

`data-vx-chart` takes the chart type. Values come from `data-labels` plus `data-series` (several lines or bars) or `data-values` (one series).

## Chart types

| `data-vx-chart` | Shows |
|---|---|
| `line`, `area` | Trends over time |
| `bar`, `hbar`, `stacked` | Compare categories (vertical, horizontal, stacked) |
| `pie`, `donut` | Share of a whole |
| `spark` | A tiny trend line to put next to a number |
| `gauge` | One value against a maximum |
| `heat` | A grid of values by row and column |

## More examples

```example
<span class="inline-flex items-center gap-2">Visitors <span data-vx-chart="spark" data-values="[3,5,4,8,6,9,12,10]"></span></span>
<div data-vx-chart="gauge" data-value="72" data-max="100" data-title="Disk"></div>
```

## Attributes

| Attribute | Meaning |
|---|---|
| `data-labels` | JSON array of labels (the x axis) |
| `data-series` | JSON array of `{ "name", "values": [] }` |
| `data-values` | JSON array, for a single series |
| `data-title` | Heading |
| `data-height="240"` | Height in pixels |
| `data-prefix`, `data-suffix` | Text before and after values, such as `RM ` |
| `data-legend="false"` | Hide the legend |
| `data-value`, `data-max` | For `gauge` |

## From JavaScript

```js
VXPro.chart(element, { type: 'bar', labels: ['A', 'B'], series: [{ name: 'Sales', values: [3, 5] }] });
element.__vxChart.update({ series: [{ name: 'Sales', values: [4, 9] }] });
```

The chart fires `vx:chart` when it is drawn.

::: note Colours and dark mode
Charts use your theme colours, so they follow themes and dark mode automatically.
:::
