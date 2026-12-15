---
title: Admin shell
desc: A responsive dashboard layout with a sidebar, top bar and stat cards.
group: Admin
kit: Admin kit
order: 10
---
The admin shell is a full-page layout, so the example below is shown as code. See `example/admin.html` for a running page.

```html
<div class="vx-admin" id="app">
  <aside class="vx-admin-side" aria-label="Sidebar">
    <div class="vx-admin-brand"><i></i><span class="vx-admin-label">My app</span></div>
    <nav class="vx-admin-nav" aria-label="Main">
      <div class="vx-admin-group">Main</div>
      <a class="vx-admin-link is-active" href="/" aria-current="page"><span class="vx-admin-ico">▦</span><span class="vx-admin-label">Dashboard</span></a>
      <a class="vx-admin-link" href="/users"><span class="vx-admin-ico">☺</span><span class="vx-admin-label">Users</span><span class="vx-badge vx-badge-accent vx-admin-badge">3</span></a>
    </nav>
  </aside>
  <header class="vx-admin-top">
    <button class="vx-btn vx-btn-ghost" data-vx-sidebar-toggle aria-label="Toggle menu">☰</button>
    <span class="vx-spacer"></span>
    <button class="vx-btn vx-btn-ghost" data-vx-dark-toggle>Theme</button>
  </header>
  <main class="vx-admin-main">
    <div class="vx-admin-title"><div><h1>Dashboard</h1><p class="text-muted-fg">Welcome back.</p></div></div>
    <div class="vx-grid-stats">
      <div class="vx-stat"><span class="vx-stat-label">Users</span><span class="vx-stat-value" data-vx-counter="2840">0</span><span class="vx-stat-delta is-up">+8%</span></div>
    </div>
  </main>
  <div class="vx-admin-shade"></div>
</div>
```

## Parts

| Class | Part |
|---|---|
| `vx-admin` | The page wrapper (a grid: sidebar, top bar, content) |
| `vx-admin-side` | Sidebar. It becomes a slide-in menu on phones |
| `vx-admin-brand` | Logo area at the top of the sidebar |
| `vx-admin-nav` | The list of links |
| `vx-admin-group` | A small heading between groups of links |
| `vx-admin-link` (+ `is-active`) | A menu link |
| `vx-admin-ico`, `vx-admin-label`, `vx-admin-badge` | Icon, text and count inside a link. The label hides when the sidebar is collapsed |
| `vx-admin-top` | Top bar |
| `vx-admin-main` | Main content |
| `vx-admin-title` | Page heading row (title on the left, buttons on the right) |
| `vx-admin-shade` | Dark layer behind the open mobile menu |
| `vx-spacer` | Pushes the items after it to the far side |

`data-vx-sidebar-toggle` on any button opens and closes the menu on phones, and collapses it to icons on large screens. The choice is remembered.

## Stat cards

Wrap them in `vx-grid-stats` (a responsive grid).

```example block
<div class="vx-grid-stats">
  <div class="vx-stat"><span class="vx-stat-label">Revenue</span><span class="vx-stat-value">RM 48,200</span><span class="vx-stat-delta is-up">+12.4%</span></div>
  <div class="vx-stat"><span class="vx-stat-label">Refunds</span><span class="vx-stat-value">RM 1,120</span><span class="vx-stat-delta is-down">-3.1%</span></div>
</div>
```

A complete dashboard is the shell plus [data tables](datatable.html), [charts](charts.html) and [AJAX](ajax.html) for the data.
