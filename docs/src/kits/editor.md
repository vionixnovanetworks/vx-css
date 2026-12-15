---
title: Rich text editor
desc: A full editor in one attribute, with tables, images, comments, versions and merge fields.
group: Admin
kit: Admin kit
order: 50
---
Wrap a `<textarea>` in `data-vx-editor`. The textarea always holds clean HTML, so a normal form submit sends it.

```example block
<div data-vx-editor data-preset="standard" data-placeholder="Write something…"><textarea name="docs_body">&lt;p&gt;Select some text to format it. Type &lt;strong&gt;/&lt;/strong&gt; for the block menu.&lt;/p&gt;</textarea></div>
```

## Presets

| `data-preset` | Includes |
|---|---|
| `basic` | Bold, italic, links, lists. Good for comments |
| `standard` | Plus headings, tables, images, embeds, find and replace |
| `full` (default) | Everything: comments, suggestions, versions, merge fields, templates, table of contents, footnotes, maths, diagrams, 3D, AI hook |

## Common attributes

| Attribute | Meaning |
|---|---|
| `data-placeholder` | Text shown when empty |
| `data-readonly` | Show content but do not allow edits |
| `data-autosave="key"` | Save drafts in the browser under this key |
| `data-user="Aisha"` | Name used for comments and suggestions |
| `data-mentions='[{"id","name","role"}]'` | People for `@` mentions |
| `data-fields='{"first_name":"First name"}'` | Merge fields. `data-field-samples` shows preview values |
| `data-goal="300"` | Word-count goal |
| `data-title`, `data-title-value` | Show a document title box |
| `data-minimap` | Show an outline minimap |
| `data-ai` | Turn on the AI button (you connect it, see below) |

## Events

| Event | When |
|---|---|
| `vx:change` | The content changed. `{ html, text, words }` |
| `vx:comment`, `vx:suggestion`, `vx:version` | Review features were used |
| `vx:autosave` | A draft was saved |
| `vx:upload` | An image was added. You can upload it and replace the source |
| `vx:mode` | Switched between edit, suggest and read |
| `vx:ai` | Someone used an AI action. You answer it with your own service |

## Extending

```js
VXPro.editor.use((ed) => {
  // ed is the editor instance. ed.button(name, label, title, options) adds a toolbar button.
  // See the header of js/vx-pro.js and example/editor.html for working plugins.
});
```

::: danger Always clean the HTML on your server
The editor cleans what it saves, but someone can send any text to your server. Run it through `src/HtmlSanitizer.php` (PHP) or `packages/node/vx-sanitize.js` before storing or showing it. See [Security](../js/security.html).
:::
