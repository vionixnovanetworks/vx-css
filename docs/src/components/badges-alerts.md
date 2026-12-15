---
title: Badges, avatars, alerts
desc: Small labels, user pictures and message boxes.
group: Basics
order: 20
---
## Badges

```example
<span class="vx-badge">Default</span>
<span class="vx-badge vx-badge-success">Success</span>
<span class="vx-badge vx-badge-warning">Warning</span>
<span class="vx-badge vx-badge-danger">Danger</span>
<span class="vx-badge vx-badge-info">Info</span>
<span class="vx-badge vx-badge-accent">Accent</span>
<span class="vx-badge vx-badge-neutral">Neutral</span>
```

## Avatars

Put initials or an `<img>`. The avatar is a circle.

```example
<span class="vx-avatar">AL</span>
<span class="vx-avatar bg-primary text-primary-fg">GH</span>
<span class="vx-avatar size-14">LG</span>
```

## Alerts

```example block
<div class="vx-alert vx-alert-success"><div><p class="vx-alert-title">Saved</p><p>Your changes were published.</p></div></div>
<div class="vx-alert vx-alert-warning mt-3"><div><p class="vx-alert-title">Check this</p><p>Your plan renews tomorrow.</p></div></div>
<div class="vx-alert vx-alert-danger mt-3"><div><p class="vx-alert-title">Failed</p><p>We could not reach the server.</p></div></div>
```

| Class | Use |
|---|---|
| `vx-badge`, `vx-badge-{success,warning,danger,info,accent,neutral}` | Small status labels |
| `vx-avatar` | Round user picture or initials |
| `vx-alert`, `vx-alert-{success,warning,danger}`, `vx-alert-title` | Message boxes inside the page |

For short-lived messages that float over the page, use a [toast](feedback.html#toast).
