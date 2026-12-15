---
title: Tabs, dropdown, accordion
desc: Show and hide content with attributes.
group: Basics
order: 70
---
## Tabs

Each `data-vx-tab` points at the `id` of its panel. Arrow keys move between tabs.

```example block
<div data-vx-tabs class="vx-card vx-card-body">
  <div class="vx-tablist" role="tablist">
    <button class="vx-tab" role="tab" data-vx-tab="demo-t1" aria-selected="true">Overview</button>
    <button class="vx-tab" role="tab" data-vx-tab="demo-t2">Features</button>
    <button class="vx-tab" role="tab" data-vx-tab="demo-t3">Pricing</button>
  </div>
  <div class="vx-tabpanel" id="demo-t1" role="tabpanel">Tabs work from data attributes and support arrow keys.</div>
  <div class="vx-tabpanel" id="demo-t2" role="tabpanel" hidden>No JavaScript to write. ARIA is handled for you.</div>
  <div class="vx-tabpanel" id="demo-t3" role="tabpanel" hidden>Free core, paid premium components.</div>
</div>
```

Add `vx-tabs-pill` to the tab list for pill-shaped tabs.

## Dropdown

```example
<div data-vx-dropdown>
  <button class="vx-btn vx-btn-outline" data-vx-dropdown-trigger aria-expanded="false">Menu ▾</button>
  <div class="vx-dropdown-menu">
    <button class="vx-dropdown-item">Profile</button>
    <button class="vx-dropdown-item">Settings</button>
    <div class="vx-dropdown-sep"></div>
    <button class="vx-dropdown-item text-danger">Sign out</button>
  </div>
</div>
```

Add `vx-dropdown-end` to the wrapper to align the menu to the right edge.

## Collapse

```example block
<button class="vx-btn vx-btn-soft" data-vx-collapse="#demo-collapse">Show or hide</button>
<div class="vx-collapse" id="demo-collapse"><div><p class="pt-3">Hidden content slides open. The grid-row animation works for any height.</p></div></div>
```

## Accordion

Use `data-vx-accordion="single"` to keep only one item open at a time. Leave the value off to allow several.

```example block
<div data-vx-accordion="single" class="space-y-2">
  <details class="vx-accordion-item" open><summary>Do I need Node?</summary><div class="vx-accordion-body">No. The PHP engine builds the CSS on any cPanel host.</div></details>
  <details class="vx-accordion-item"><summary>Can I use my own values?</summary><div class="vx-accordion-body">Yes: <code>w-[37px]</code> or <code>bg-[#0f0]</code>.</div></details>
</div>
```
