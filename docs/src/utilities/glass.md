---
title: Glass and liquid glass
desc: Frosted glass and Apple-style liquid glass surfaces.
group: Reference
order: 130
---
Place glass over an image or gradient so there is something to blur.

```example
<div class="relative p-6 rounded-xl bg-gradient-aurora flex flex-wrap gap-4 w-full">
  <div class="glass p-4 rounded-lg text-white">glass</div>
  <div class="glass-strong p-4 rounded-lg text-white">glass-strong</div>
  <div class="liquid-glass p-4 rounded-lg text-white">liquid-glass</div>
  <div class="liquid-glass-dark p-4 rounded-lg text-white">liquid-glass-dark</div>
</div>
```

`liquid-refract` adds real edge refraction in Chromium browsers. Other browsers fall back to a plain blur. For buttons, navigation bars and pills with a rim light and press animation, see the [`vx-liquid` component](../components/liquid-glass.html).

{{utilities:glass}}
