---
title: Gantt chart
desc: A timeline of tasks you can drag and resize.
group: Data
kit: Data kit
order: 40
---
```example block
<div data-vx-gantt data-title="Project" data-tasks='[
  {"name":"Research","start":"2026-12-01","end":"2026-12-05","progress":100,"color":"success"},
  {"name":"UI design","start":"2026-12-04","end":"2026-12-12","progress":75,"color":"accent"},
  {"name":"Build","start":"2026-12-10","end":"2026-12-24","progress":30,"color":"primary"}
]'></div>
```

Drag a bar to move it. Drag its right edge to change the length.

| Attribute | Meaning |
|---|---|
| `data-vx-gantt` | Turns the element into a Gantt chart |
| `data-tasks` | JSON array of tasks |
| `data-title` | Heading text |
| `data-day-width="30"` | Pixels per day |

A task is `{ "name", "start", "end", "progress" (0 to 100), "color" }`.

## Event

`vx:gantt-change` fires after a move or resize with `{ task, index }`. Save the new dates there.
