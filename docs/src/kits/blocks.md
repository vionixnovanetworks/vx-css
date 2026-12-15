---
title: Page blocks
desc: Ready-made pages to copy: login, register, pricing, settings, 404 and more.
group: Admin
kit: Admin kit
order: 20
---
The `blocks/` folder has 13 complete, accessible pieces. Copy the file, change the text, done. They use only vx classes, so there is no extra CSS.

| File | What it is |
|---|---|
| `auth-login.html` | Sign-in form with remember me and social button |
| `auth-register.html` | Sign-up form with password rules |
| `auth-forgot.html` | Reset password request |
| `auth-otp.html` | One-time code entry |
| `empty-state.html` | "Nothing here yet" with a call to action |
| `error-404.html`, `error-500.html` | Error pages |
| `footer.html` | Site footer with link columns |
| `landing-hero.html` | Hero with headline and buttons |
| `landing-features.html` | Three-column feature grid |
| `pricing.html` | Pricing cards with a featured plan |
| `settings.html` | Settings page with sections |
| `stat-row.html` | A row of stat cards |

## Using one

1. Copy the contents of the file into your page.
2. Change the text, `action` URL and field names.
3. Forms already have `data-vx-validate`, so [validation](validation.html) works at once. Send the form with [AJAX](ajax.html) by adding `data-post`.

## A taste

```example block
<div class="vx-card p-8 max-w-sm mx-auto text-center space-y-3">
  <h3 class="text-lg font-semibold">No projects yet</h3>
  <p class="text-muted-fg text-sm">Create your first project to get started.</p>
  <button class="vx-btn vx-btn-primary">New project</button>
</div>
```
