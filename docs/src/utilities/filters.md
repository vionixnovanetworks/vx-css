---
title: Filters
desc: Blur, brightness, grayscale and backdrop filters.
group: Reference
order: 90
---
Filters change how an element looks after it is drawn. `backdrop-` versions change what is **behind** it (frosted glass).

```example
<div class="flex flex-wrap gap-4 items-center">
  <div class="w-20 h-20 rounded-lg bg-gradient-sunrise blur-sm"></div>
  <div class="w-20 h-20 rounded-lg bg-gradient-sunrise grayscale"></div>
  <div class="w-20 h-20 rounded-lg bg-gradient-sunrise hue-rotate-90"></div>
</div>
```

{{utilities:filters}}
