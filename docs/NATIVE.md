# vx on mobile and native

Generate tokens with `node bin/vx.js native --out native [--target rn,flutter,android,ios]`. Everything comes from `vx.config.json`, so a colour change reaches web and native together.

| Target | Output | What you get | Tested here |
|---|---|---|---|
| Web view (PWA, Capacitor, Ionic, Android WebView, WKWebView) | normal `dist/vx.css` + `vx.pro.js` | Everything, including every component | Chromium only |
| React Native | `react-native/vx-native.js` | `tw('p-4 bg-primary md:p-8', {width, dark, theme})` returns a style object; `components()` gives button/input/card styles | Resolver run in Node; not run inside a real RN app |
| Flutter | `flutter/vx_theme.dart` | `VxColors`, `VxSpace`, `VxRadius`, `VxShadows`, `VxText`, `VxTheme.light()/dark()/ocean()...` | Generated only; no Dart compiler here |
| Android | `android/res/values/vx_tokens.xml`, `VxTokens.kt` | colours, dimens, Compose constants | Generated only |
| iOS | `ios/VxTokens.swift` | SwiftUI `Color`, spacing, radius, text sizes | Generated only |

## What works where

| Feature | Web / web view | React Native (`tw`) | Flutter / Android / iOS |
|---|---|---|---|
| Colours, themes, dark mode | yes | yes (`dark: true`) | tokens |
| Spacing, sizing, radius, font size, weight | yes | yes | tokens |
| Flex layout, gap, position, opacity, borders | yes | yes | build with native widgets |
| Responsive prefixes (`md:`) | yes | yes, resolved from the `width` you pass | use VxBreakpoints |
| Shadows | yes | approximated (iOS shadow props + elevation) | tokens |
| `hover:`, `focus:`, `print:`, `group-*`, grid, gradients, glass/blur, animations | yes | skipped (listed in `tw.unknown`) | web only |
| Pro components (datatable, editor, 3D, charts, drag and drop, calendar...) | yes | no | web view only |

Unknown or web-only classes are never an error: `tw` skips them and records them in `tw.unknown` so you can see what was ignored.

## Recommended approach
Use a web view when you need the DOM-heavy components. Use the native tokens when you want the same brand in native screens. A hybrid app can do both.
