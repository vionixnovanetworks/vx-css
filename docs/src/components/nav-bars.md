---
title: Nav and navbar
desc: Nav lists, underline tabs, fill and justified navs, and the responsive navbar.
group: Navigation
order: 12
---
## Navbar

`vx-navbar-expand-md` collapses below 768px and shows the links in a row above it. The toggler button needs your own small script, or `data-vx-collapse`.

```example block
<nav class="vx-navbar vx-navbar-expand-md flex items-center justify-between gap-3 p-3 rounded-lg bg-surface-2">
  <a class="vx-navbar-brand" href="#">Brand</a>
  <ul class="vx-navbar-nav">
    <li><a class="vx-nav-link is-active" href="#">Home</a></li>
    <li><a class="vx-nav-link" href="#">Features</a></li>
    <li><a class="vx-nav-link" href="#">Pricing</a></li>
  </ul>
  <button class="vx-navbar-toggler" aria-label="Menu"><span class="vx-navbar-toggler-icon"></span></button>
</nav>
<nav class="vx-navbar vx-navbar-dark vx-navbar-expand flex items-center gap-4 p-3 rounded-lg mt-3">
  <a class="vx-navbar-brand" href="#">Dark bar</a>
  <ul class="vx-navbar-nav"><li><a class="vx-nav-link" href="#">Link</a></li><li><a class="vx-nav-link" href="#">Link</a></li></ul>
</nav>
```

## Nav variants

```example block
<ul class="vx-nav"><li class="vx-nav-item"><a class="vx-nav-link is-active" href="#">Active</a></li><li class="vx-nav-item"><a class="vx-nav-link" href="#">Link</a></li><li class="vx-nav-item"><a class="vx-nav-link" href="#">Link</a></li></ul>
<ul class="vx-nav vx-nav-underline mt-3"><li class="vx-nav-item"><a class="vx-nav-link is-active" href="#">Underline</a></li><li class="vx-nav-item"><a class="vx-nav-link" href="#">Other</a></li></ul>
<ul class="vx-nav vx-nav-fill mt-3"><li class="vx-nav-item"><a class="vx-nav-link" href="#">Fill</a></li><li class="vx-nav-item"><a class="vx-nav-link" href="#">Longer label</a></li><li class="vx-nav-item"><a class="vx-nav-link" href="#">Tab</a></li></ul>
<ul class="vx-nav vx-nav-justified mt-3"><li class="vx-nav-item"><a class="vx-nav-link" href="#">Justified</a></li><li class="vx-nav-item"><a class="vx-nav-link" href="#">Equal</a></li><li class="vx-nav-item"><a class="vx-nav-link" href="#">Width</a></li></ul>
```

## Pagination and breadcrumb

```example block
<ul class="vx-pagination vx-pagination-sm"><li class="vx-page-item"><a class="vx-page-link" href="#">Prev</a></li><li class="vx-page-item is-active"><a class="vx-page-link" href="#">1</a></li><li class="vx-page-item"><a class="vx-page-link" href="#">2</a></li><li class="vx-page-item"><a class="vx-page-link" href="#">Next</a></li></ul>
<nav class="vx-breadcrumb mt-3"><span class="vx-breadcrumb-item">Home</span><span class="vx-breadcrumb-item">Library</span><span class="vx-breadcrumb-item" aria-current="page">Data</span></nav>
```
