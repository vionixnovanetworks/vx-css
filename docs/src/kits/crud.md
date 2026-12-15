---
title: CRUD generator
desc: Turn a MySQL table or a JSON description into working list, create, edit and delete screens.
group: Admin
kit: Admin kit
order: 30
---
Give it a table and it writes the pages and the server code for list, create, edit and delete. The screens use the framework's own data table, validation and AJAX attributes.

## Run it

```bash
# from a SQL file with CREATE TABLE
php bin/vx crud --sql schema.sql --target php --out generated

# or from a JSON description
php bin/vx crud --json students.json --target ci4 --out generated

# Node does the same
node bin/vx.js crud --sql schema.sql --target laravel --out generated
```

| Option | Meaning |
|---|---|
| `--sql file.sql` | Read `CREATE TABLE` statements |
| `--json file.json` | Read a description (below) |
| `--target` | `php` (plain PHP and PDO), `ci4` (CodeIgniter 4), `laravel` or `html` (screens only) |
| `--out dir` | Where to write the files |

## JSON description

```json
{
  "table": "students",
  "label": "Student",
  "fields": [
    { "name": "name",   "type": "string", "required": true, "max": 80 },
    { "name": "email",  "type": "email",  "required": true, "unique": true },
    { "name": "grade",  "type": "enum",   "values": ["A", "B", "C"] },
    { "name": "joined", "type": "date" }
  ]
}
```

Field types: `string`, `text`, `int`, `decimal`, `bool`, `date`, `datetime`, `enum`, `email`, `url`.

## What you get

- A list page with search, sorting and paging (the [data table](datatable.html), loaded with `data-get`).
- A form for create and edit with client and server validation.
- Delete with a confirmation.
- Prepared statements, a CSRF token and escaped output.
- The SQL for the table, and routes for CI4 and Laravel.

::: warn Review before you ship
The generator gives a safe starting point. Add your own login and permission checks before putting it on a live site. The `php` target is tested; the CI4 and Laravel output is generated from the same model but has had less testing.
:::
