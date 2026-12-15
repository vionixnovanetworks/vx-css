---
title: PWA and offline kit
desc: Make your site installable and keep it working with no connection.
group: Experience
kit: Experience kit
order: 40
---
A progressive web app (PWA) can be installed to the home screen and opens even with no connection. The kit has two halves: a **generator** that writes the files, and **attributes** that show the right messages.

## 1. Generate the files

```bash
php bin/vx pwa --out=public --icon=logo.png
# or: node bin/vx.js pwa --out=public --icon=logo.png
```

| File | What it is |
|---|---|
| `manifest.webmanifest` | Name, colours, icons |
| `sw.js` | The service worker that caches files |
| `offline.html` | Shown when a page cannot be reached |
| `icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | App icons (made from `--icon`, or a default) |
| `pwa-snippet.html` | The lines to paste into your `<head>` |

Name, colours and the list of files to cache come from the `pwa` section of [`vx.config.json`](../start/configuration.html). The PHP and Node generators write identical files.

## 2. Add the lines to your page

```html
<html lang="en" data-vx-sw="/sw.js">
<head>
  <link rel="manifest" href="/manifest.webmanifest">
  <meta name="theme-color" content="#4f46e5">
</head>
```

## 3. Show the right messages

```html
<button class="vx-btn" data-vx-install hidden>Install app</button>
<div class="vx-alert vx-alert-warning" data-vx-offline hidden>You are offline. Changes will be sent later.</div>
<span data-vx-queue-count></span> waiting to send
```

| Attribute | Behaviour |
|---|---|
| `data-vx-sw="/sw.js"` on `<html>` | Registers the service worker and announces updates |
| `data-vx-install` | Shown only when the browser can install the app. Click to install |
| `data-vx-install-hint` | Shown on iPhone and iPad, where you install through the Share menu |
| `data-vx-offline` | Shown only while offline |
| `data-vx-queue-count` | Number of saved actions waiting to be sent |
| `data-vx-update` | Shown when a new version is ready. Click to reload |

The `<html>` element also gets the classes `is-offline` and `is-standalone`, so you can style with `is-offline:`-style selectors of your own.

## Send data that survives being offline

```js
VXPro.pwa.send('/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: 'Hello' }) });
```

If the device is online the request is sent. If not (or if it fails), it is saved in the browser and sent when the connection comes back. `GET` requests are never queued. Event: `vx:pwa`.

::: warn Service workers need HTTPS
Browsers only allow service workers on HTTPS pages (and on `localhost` for testing).
:::
