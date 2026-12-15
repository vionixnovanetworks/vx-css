---
title: QR codes
desc: Draw a QR code as SVG. No library, no server.
group: Media
kit: Creative kit
order: 20
---
```example
<div data-vx-qr="https://example.com/vx" data-size="180" data-ecc="M"></div>
```

| Attribute | Meaning |
|---|---|
| `data-vx-qr="text"` | The text or link to encode |
| `data-ecc` | Error correction: `L`, `M` (default), `Q` or `H`. Higher survives more damage but is denser |
| `data-size="180"` | Size in pixels |
| `data-fg`, `data-bg` | Colours (default dark on white) |
| `data-quiet="2"` | Width of the blank border, in modules |

Change the attribute and it redraws.

## From JavaScript

```js
const qr = VXPro.qr('https://example.com', { ecc: 'M' });
qr.size;            // modules per side
qr.modules(x, y);   // true if that square is dark
qr.svg({ size: 240, fg: '#111', bg: '#fff' });   // SVG markup
```

Make sure the contrast is high. A QR code with pale colours will not scan.
