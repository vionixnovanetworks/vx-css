---
title: Navigation
desc: Navbar, sidebar, breadcrumb and pagination.
group: Basics
order: 80
---
## Navbar

```example block
<header class="vx-navbar rounded-lg">
  <a class="font-bold" href="#">Brand</a>
  <nav class="flex gap-1"><a class="vx-nav-link" aria-current="page" href="#">Home</a><a class="vx-nav-link" href="#">Docs</a><a class="vx-nav-link" href="#">Pricing</a></nav>
  <button class="vx-btn vx-btn-primary vx-btn-sm ml-auto">Sign in</button>
</header>
```

Mark the current page with `aria-current="page"`. The navbar sticks to the top of the page.

## Sidebar

```example
<aside class="vx-sidebar w-56 rounded-lg border border-border">
  <div class="vx-sidebar-title">Menu</div>
  <a class="vx-nav-link" aria-current="page" href="#">Dashboard</a>
  <a class="vx-nav-link" href="#">Orders</a>
  <a class="vx-nav-link" href="#">Customers</a>
</aside>
```

### Sidebar layout, groups, badges, dark and collapsed

`vx-sidebar-layout` places a sidebar and `vx-sidebar-content` side by side. Inside the sidebar use `vx-sidebar-brand`, `vx-sidebar-title`, `vx-nav-link`, `vx-sidebar-badge`, `vx-sidebar-divider` and `vx-sidebar-footer`. A `details.vx-sidebar-group` makes a collapsible group with a `vx-sidebar-sub` list. Add `vx-sidebar-dark`, `vx-sidebar-collapsed` (icons only), `vx-sidebar-right`, `vx-sidebar-sticky`, or `vx-sidebar-sm` / `vx-sidebar-lg` for width. `vx-sidebar-hide-md-down` hides it on phones.

```example block
<div class="vx-sidebar-layout rounded-xl border border-border overflow-hidden">
  <aside class="vx-sidebar">
    <a class="vx-sidebar-brand" href="#">Vionix</a>
    <div class="vx-sidebar-title">Main</div>
    <a class="vx-nav-link" aria-current="page" href="#">Dashboard</a>
    <a class="vx-nav-link" href="#">Orders <span class="vx-sidebar-badge">12</span></a>
    <details class="vx-sidebar-group" open><summary>Manage</summary><div class="vx-sidebar-sub"><a class="vx-nav-link" href="#">Customers</a><a class="vx-nav-link" href="#">Products</a></div></details>
    <div class="vx-sidebar-footer"><a class="vx-nav-link" href="#">Settings</a></div>
  </aside>
  <div class="vx-sidebar-content">Content area</div>
</div>
```

## Breadcrumb

```example
<nav class="vx-breadcrumb" aria-label="Breadcrumb"><a href="#">Home</a><a href="#">Library</a><span>Data</span></nav>
```

## Pagination

```example
<nav class="vx-pagination" aria-label="Pages">
  <a class="vx-page" href="#">‹</a><a class="vx-page" href="#">1</a><a class="vx-page" aria-current="page" href="#">2</a><a class="vx-page" href="#">3</a><a class="vx-page" href="#">›</a>
</nav>
```

For a full admin layout with collapsible sidebar, see the [Admin kit](../kits/admin.html).
