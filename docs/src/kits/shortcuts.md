---
title: Shortcuts, command palette, menus
desc: Keyboard shortcuts with a help sheet, a Ctrl+K palette and context menus.
group: Interaction
kit: Interaction kit
order: 20
---
## Keyboard shortcuts

Put `data-vx-shortcut` on a button and the shortcut clicks it.

```example
<button class="vx-btn" data-vx-shortcut="mod+shift+h" data-shortcut-desc="Say hello" data-vx-toast="Hello!">Hello (Ctrl+Shift+H)</button>
<button class="vx-btn vx-btn-outline" data-vx-shortcut="g t" data-shortcut-desc="Say hi in two steps" data-vx-toast="You pressed g then t">Two steps (g, then t)</button>
```

`mod` means **Ctrl** on Windows and Linux and **Cmd** on Mac. Letters and keys are joined with `+`. Several steps separated by a space make a sequence, such as `g d`.

| Attribute | Meaning |
|---|---|
| `data-vx-shortcut="mod+s"` | The key combination |
| `data-shortcut-desc` | Text shown in the help sheet |
| `data-shortcut-group` | Group heading in the help sheet |
| `data-shortcut-global` | Also fires while typing in a field |
| `data-shortcut-action="focus"` | Focus the element instead of clicking it |

Register from JavaScript:

```js
VXPro.shortcuts.register('g d', () => location.href = '/dashboard', { desc: 'Go to dashboard', group: 'Navigation' });
VXPro.shortcuts.help();     // open the help sheet
VXPro.shortcuts.list();     // all registered shortcuts
```

Shortcuts are ignored while someone types in a form field, unless marked global. Event: `vx:shortcuts-help`.

## Command palette

Press **Ctrl+K** (or **Cmd+K**) to open a searchable list of actions.

```example
<button class="vx-btn vx-btn-outline" data-vx-command-open="#docs-cmd">Open palette</button>
<dialog id="docs-cmd" class="vx-command" data-vx-command>
  <input class="vx-command-input" placeholder="Type a command…" aria-label="Command">
  <div class="vx-command-list">
    <div class="vx-command-group">Actions</div>
    <button class="vx-command-item" data-keywords="theme dark night" data-vx-dark-toggle>Toggle dark mode</button>
    <button class="vx-command-item" data-keywords="notification message" data-vx-toast="Command ran!" data-vx-toast-type="success">Show a toast</button>
    <a class="vx-command-item" href="../start/installation.html" data-keywords="setup install">Go to Installation</a>
  </div>
  <p class="vx-command-empty" hidden>No results</p>
</dialog>
```

| Part | Meaning |
|---|---|
| `dialog[data-vx-command]` | The palette |
| `data-vx-command-open="#id"` | A button that opens it |
| `.vx-command-item` | An item. A button runs its own attributes when chosen. A link navigates |
| `data-keywords` | Extra words that should match the item |
| `.vx-command-group`, `.vx-command-empty` | Group heading, "no results" message |

Matching is fuzzy: `tgdk` finds "Toggle dark mode". Event: `vx:command` with `{ item }`.

## Context menu

```example block
<div data-vx-contextmenu="#docs-ctx" class="vx-card p-8 text-center text-muted-fg">Right-click, long-press, or press Shift+F10 here</div>
<div class="vx-menu" id="docs-ctx" role="menu" hidden>
  <button role="menuitem" data-action="rename">Rename</button>
  <button role="menuitem" data-action="duplicate">Duplicate</button>
  <hr>
  <button role="menuitem" data-action="delete">Delete</button>
</div>
```

Event on the menu: `vx:menu` with `{ action, item, target }`.

For a circular menu, see the [radial menu](radial.html).
