---
title: Fonts
desc: 14 ready-made font families that ship with vx-css. No Google Fonts link, no downloading.
group: Reference
order: 51
---
vx-css ships with 14 open-licence font families. They are served from your own site, so there is no third-party request, nothing to download by hand, and they work offline. Every family has a class such as `font-inter` or `font-poppins`.

## Quick start

```bash
npx vx-css fonts add inter poppins
```

This copies only the families you named (plus their licence notes) into `public/fonts` and writes one stylesheet, `vx-fonts.css`. Then link it and use the class:

```html
<link rel="stylesheet" href="/fonts/vx-fonts.css">

<h1 class="font-poppins font-bold">Hello</h1>
<p class="font-inter">Body text in Inter.</p>
```

Prefer to do it by hand? Copy the `fonts/` folder from the package, link `fonts/fonts.css`, and use the classes. Browsers only download the families a page actually uses, so linking the full stylesheet is cheap.

::: tip
`npx vx-css fonts` on its own lists every family with its class name and size. `npx vx-css fonts add all` copies everything (about 1 MB).
:::

## Make one the default font

Set it once in `vx.config.json` and every page uses it without a class:

```json
{
  "theme": {
    "fontFamily": {
      "sans": "\"Inter\",ui-sans-serif,system-ui,sans-serif"
    }
  }
}
```

After that, plain text is Inter, and `font-sans` means Inter too.

## Use them together

```example block
<div class="space-y-2">
  <h3 class="font-anton text-3xl uppercase tracking-wide m-0">Headline in Anton</h3>
  <p class="font-bitter text-lg m-0">A serif paragraph in Bitter for long reading, with <strong>bold</strong> text that uses the real bold weight.</p>
  <p class="font-anonymous-pro m-0">const total = price * qty; // monospace</p>
</div>
```

## All families

Type in the box to try your own text on every family.

{{fonts}}

## Good to know

- **Languages.** The files cover English, Malay and most European languages (Latin and Latin Extended), plus common symbols such as the euro sign. They do not include Arabic, Chinese, Tamil or other scripts. Those characters fall back to the next font in the stack, so your page still shows them in a system font.
- **Weights.** Roboto, Open Sans, Montserrat, DM Sans, Bitter and Gelasio are variable fonts, so every weight in their range works (`font-light` to `font-black`). Inter, Poppins, Fira Sans, Crimson Text, Cardo and Anonymous Pro ship the weights shown in the list. Asking for a weight a family does not have makes the browser pick the closest one.
- **Italics.** Italic files are not included, to keep the download small. Browsers slant the regular font for `italic`.
- **Fallbacks.** Each class lists a system font after the family, so text shows right away and swaps when the font arrives (`font-display: swap`).
- **Licence.** All families are under the SIL Open Font License. You can use them in free and paid projects, but keep the `licenses` folder with the files and do not sell the font files on their own.
