---
title: Image cropper
desc: Crop, rotate and flip a picture in the browser, then get a file to upload.
group: Media
kit: Creative kit
order: 30
---
```example block
<div data-vx-cropper data-aspect="1" data-input="#docs-crop-file" class="max-w-md"></div>
<input type="file" id="docs-crop-file" accept="image/*" class="vx-input mt-3 max-w-md" aria-label="Choose a picture">
```

Choose a picture. Drag the box to move it, drag a corner to resize, and use the toolbar for ratios, rotate and flip.

| Attribute | Meaning |
|---|---|
| `data-vx-cropper` | Makes the cropper |
| `data-src="photo.jpg"` | A picture to load at the start |
| `data-input="#file"` | A file input to take the picture from |
| `data-aspect="1"` | Lock the crop shape. `1` is square, `1.7778` is 16:9. Leave off for free |
| `data-ratios="free,1,1.7778,0.8"` | The ratio buttons in the toolbar |
| `data-shape="circle"` | Round crop for avatars (the exported file is a PNG with a transparent corner) |
| `data-max-width="1024"` | Largest width of the exported picture |
| `data-output-width` | Exact width of the exported picture |
| `data-work-width="2400"` | Largest working size. Big photos are scaled to this first |

Keyboard: arrow keys move the box, **Alt + arrows** resize it.

## Getting the result

```js
const crop = document.querySelector('[data-vx-cropper]').vxCropper;
crop.toBlob((blob) => {
  const data = new FormData(); data.append('avatar', blob, 'avatar.jpg');
  fetch('/upload', { method: 'POST', body: data });
}, 'image/jpeg', 0.9);
```

| Method | What it does |
|---|---|
| `load(fileOrUrl)` | Load a picture from code |
| `toBlob(callback, type, quality)` | The cropped result as a file. Defaults to JPEG, or PNG for a circle |
| `toDataURL(type, quality)`, `getCanvas()` | The cropped result as text or a canvas |
| `getData()` | `{ x, y, width, height, aspect, rotate, shape, canvasWidth, canvasHeight }` |
| `setAspect(ratio)` | Change the lock |
| `rotate(90)`, `flip('x')`, `reset()` | Edit |
| `setShape('circle')` | Switch between rectangle and circle |

Events: `vx:crop` with `{ x, y, width, height, aspect }` when the crop changes, and `vx:crop-error` when a file cannot be read.

::: tip Everything stays in the browser
The picture is never sent anywhere until you upload the result yourself.
:::
