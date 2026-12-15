---
title: Code highlighting and editor
desc: Syntax highlighting, a small code editor and Markdown rendering. No outside libraries.
group: Media and content
order: 17
---
## Highlighting

Add `data-vx-code` to a `<pre>`. Set the language with `data-lang`: `js`, `ts`, `json`, `html`, `css`, `php`, `sql`, `python`, `bash`, `go`, `rust`, `java`, `c`, `yaml` or `markdown`. `data-lines` adds line numbers and `data-copy` adds a copy button.

```example block
<pre data-vx-code data-lang="js" data-lines data-copy>
const total = items.reduce((sum, i) => sum + i.price, 0); // add up
console.log(`Total: ${total}`);
</pre>
```

```example block
<pre data-vx-code data-lang="php">
<?php
$name = $_GET['name'] ?? 'guest';
echo htmlspecialchars($name);
</pre>
```

From code: `VXPro.highlight(code, 'sql')` returns the highlighted HTML as a string.

## Code editor

A `<textarea data-vx-codeedit>` becomes a small editor, and it still submits as a normal form field. It has highlighting, line numbers (`data-lines`), Tab and Shift+Tab indent, auto-indent, bracket and quote pairing, and Ctrl/Cmd+/ to comment lines.

```example block
<textarea data-vx-codeedit data-lang="js" data-lines name="snippet">function greet(name) {
  return "Hello, " + name;
}</textarea>
```

Event `vx:code` fires on each change with `{ value }`. From code: `textarea.__vxCodeEdit.value`, `.setLang('css')`.

::: note Not a full IDE
This is for snippets, config and templates. For files with thousands of lines or language servers, use a dedicated editor.
:::

## Markdown

`data-vx-md` renders the text inside an element as Markdown. The output is sanitised. Code blocks get highlighted too. `data-src="/file.md"` loads a file instead.

```example block
<div data-vx-md>
  ## Release notes
  - **Added** a slider
  - Fixed `tabs`
</div>
```

From code: `VXPro.md('# Hi')` returns safe HTML.
