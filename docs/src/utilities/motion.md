---
title: Transitions and animation
desc: Smooth changes between states, and ready-made animations.
group: Reference
order: 100
---
Add `transition` and a duration, then change a property on hover. Keyframes for `animate-*` classes are only added to your CSS when you use them.

```example
<div class="flex flex-wrap items-center gap-4">
  <button class="vx-btn transition duration-300 hover:scale-110 hover:bg-accent">Hover me</button>
  <div class="size-8 rounded-full bg-primary animate-pulse"></div>
  <div class="size-8 rounded-full bg-accent animate-bounce"></div>
  <div class="vx-spinner text-primary"></div>
</div>
```

Animations are turned off for visitors who ask for reduced motion when you add `motion-safe:` (for example `motion-safe:animate-bounce`).

{{utilities:motion}}
