---
title: Notification centre
desc: A bell with an unread badge and a panel of messages, grouped by day.
group: Experience
kit: Experience kit
order: 30
---
```example
<div data-vx-notify data-src="../assets/demo-notes.json" data-persist="docs-notes"></div>
```

Open the bell. Items are grouped into **Today**, **Yesterday** and **Earlier**, with **All** and **Unread** tabs. Read state is remembered.

| Attribute | Meaning |
|---|---|
| `data-vx-notify` | Makes the bell |
| `data-src="/api/notes.json"` | URL that returns a JSON array of messages |
| `data-poll="30"` | Check again every 30 seconds |
| `data-sse="/stream"` | Or receive messages live through server-sent events |
| `data-persist="key"` | Remember which messages were read |
| `data-toast` | Also show a toast when a new message arrives |

A message is:

```json
{ "id": "n1", "title": "Build finished", "text": "vx.css was rebuilt.", "time": "2026-12-11T09:00:00+08:00", "href": "/builds/1", "type": "success", "read": false }
```

`type` is `info`, `success`, `warning` or `danger`. `id` should be unique.

## From JavaScript

```js
VXPro.notify.push({ id: 'x1', title: 'Payment received', type: 'success' });   // add one

const bell = document.querySelector('[data-vx-notify]').vxNotify;
bell.unread();     // how many
bell.markAll();    // mark everything read
bell.open();       // open the panel
```

Event: `vx:notify` (new message, read changes).
