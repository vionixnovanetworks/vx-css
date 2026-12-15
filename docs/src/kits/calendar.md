---
title: Event calendar
desc: A month view with multi-day events, colours and keyboard navigation.
group: Data
kit: Data kit
order: 30
---
```example block
<div data-vx-calendar data-date="2026-12-01" data-events='[
  {"date":"2026-12-03","title":"Mid-year exams","end":"2026-12-07","color":"danger"},
  {"date":"2026-12-09","title":"Parent meeting","color":"info"},
  {"date":"2026-12-15","title":"Sports day","color":"success"}
]'></div>
```

| Attribute | Meaning |
|---|---|
| `data-vx-calendar` | Turns the element into a calendar |
| `data-date="YYYY-MM-DD"` | Month to show first |
| `data-events` | JSON array of events |
| `data-week-start="1"` | First day of the week (0 = Sunday, 1 = Monday) |

An event is `{ "date": "YYYY-MM-DD", "title": "…", "end": "YYYY-MM-DD", "color": "danger" }`. Leave out `end` for a one-day event. Colours are theme colour names.

## Events

| Event | `detail` |
|---|---|
| `vx:daypick` | `{ date, events }` (the day that was chosen and its events) |
| `vx:eventclick` | `{ event }` |

## From JavaScript

The calendar object is on the element:

```js
const cal = document.querySelector('[data-vx-calendar]').__vxCal;
cal.setEvents([{ date: '2026-12-20', title: 'Holiday', color: 'info' }]);
```
