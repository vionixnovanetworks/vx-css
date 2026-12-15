---
title: File manager
desc: Browse folders, rename, delete and upload, with grid and list views.
group: Admin
kit: Admin kit
order: 40
---
```example block
<div data-vx-filemanager data-files='[{"name":"Lesson plans","type":"folder","modified":"2026-12-01","children":[{"name":"Week 1.pdf","type":"file","size":482000,"modified":"2026-11-28"}]},{"name":"Photos","type":"folder","children":[{"name":"sports-day.jpg","type":"file","size":2480000}]},{"name":"Handbook.docx","type":"file","size":220400,"modified":"2026-09-01"}]'></div>
```

Open folders, right-click (or long-press) for the menu, drag files to move them, and press F2 to rename.

`data-files` is a JSON array. Each item is `{ "name", "type": "file" or "folder", "size", "modified", "children": [...] }`.

## Events

The file manager only changes what is on screen. Your page listens and tells the server.

| Event | `detail` |
|---|---|
| `vx:fm-open` | `{ item, path }` |
| `vx:fm-rename` | `{ item, from }` (the new name is `item.name`) |
| `vx:fm-delete` | `{ items }` |
| `vx:fm-newfolder` | `{ item }` |
| `vx:fm-upload` | `{ files, path }` |

```js
document.addEventListener('vx:fm-delete', (e) => {
  fetch('/files/delete', { method: 'POST', body: JSON.stringify(e.detail.items) });
});
```
