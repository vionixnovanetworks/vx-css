---
title: Mobile and native
desc: Use the same design tokens in web views, React Native, Flutter, Android and iOS.
group: Get started
order: 60
---
Generate tokens with:

```bash
npx vx-css native --out native --target rn,flutter,android,ios
```

## Setup for each kind of app

**Web view apps (Capacitor, Ionic, Cordova, Android WebView, iOS WKWebView):** your app is a web page. Install and build as in [Installation](installation.html), then put `dist/vx.css` and the scripts inside the folder the app loads (for Capacitor, your `webDir`). Run `npx cap sync` afterwards.

**PWA (installable web app):** run `npx vx-css pwa --out=public --icon=logo.png`. See the [PWA kit](../kits/pwa.html).

**React Native:** run the `native` command above, copy `native/react-native/vx-native.js` into your project, then:

```js
import { tw } from './vx-native';
<View style={tw('p-4 bg-primary rounded-lg', { width, dark })} />
```

**Flutter:** copy `native/flutter/vx_theme.dart` into `lib/` and use `VxTheme.light()` in `MaterialApp(theme: …)`.

**Android (Kotlin):** copy `vx_tokens.xml` into `res/values/` and `VxTokens.kt` into your source folder.

**iOS (Swift):** add `VxTokens.swift` to your Xcode target.

Re-run the command whenever you change colours in `vx.config.json`.

Everything comes from `vx.config.json`, so one colour change reaches the web and native apps together.

| Target | Output | What you get |
|---|---|---|
| Web view (PWA, Capacitor, Ionic, Android WebView, WKWebView) | normal `vx.css` + `vx.pro.js` | Everything, including every component |
| React Native | `react-native/vx-native.js` | `tw('p-4 bg-primary md:p-8', {width, dark, theme})` returns a style object |
| Flutter | `flutter/vx_theme.dart` | `VxColors`, `VxSpace`, `VxRadius`, `VxTheme.light()` / `.dark()` |
| Android | `android/res/values/vx_tokens.xml`, `VxTokens.kt` | Colours, dimensions, Compose constants |
| iOS | `ios/VxTokens.swift` | SwiftUI `Color`, spacing, radius, text sizes |

::: note What is tested
The web view output and the React Native resolver have been run. The Flutter, Android and iOS files are generated but were not compiled in this project, so check them in your own app.
:::

## What works where

| Feature | Web / web view | React Native (`tw`) | Flutter / Android / iOS |
|---|---|---|---|
| Colours, themes, dark mode | yes | yes (`dark: true`) | tokens |
| Spacing, sizing, radius, font size and weight | yes | yes | tokens |
| Flex layout, gap, position, opacity, borders | yes | yes | build with native widgets |
| Responsive prefixes (`md:`) | yes | yes, from the `width` you pass | use the generated breakpoints |
| `hover:`, `focus:`, grid, gradients, glass, animations | yes | skipped | web only |
| Kits (data table, editor, 3D, charts, calendar …) | yes | no | web view only |

Unknown or web-only classes are never an error. `tw` skips them and lists them in `tw.unknown`.

**Recommended approach:** use a web view when you need the heavy components. Use the native tokens when you want the same brand in native screens. A hybrid app can do both.
