'use strict';
/**
 * vx crud: turn a table description into a working admin screen.
 *   vx crud --sql schema.sql  [--table products] --target php|ci4|laravel|html --out ./generated
 *   vx crud --json products.json --target php --out ./generated
 *
 * JSON shape:
 *   { "table": "products", "title": "Products", "fields": [
 *       { "name": "name", "type": "string", "required": true, "max": 120 },
 *       { "name": "price", "type": "decimal" },
 *       { "name": "status", "type": "enum", "values": ["draft","live"] } ] }
 * Field types: string text int decimal bool date datetime enum email url
 * The generated screens use the vx declarative AJAX layer (data-get, data-post, data-delete),
 * server side validation, CSRF protection and prepared statements.
 */
const fs = require('fs');
const path = require('path');

// ------------------------------------------------------------------ model
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
const TYPES = ['string', 'text', 'int', 'decimal', 'bool', 'date', 'datetime', 'enum', 'email', 'url'];
function ident(s, what) { if (!IDENT.test(s)) throw new Error('Unsafe ' + what + ' name: ' + JSON.stringify(s)); return s; }
function humanize(s) { return s.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase()); }
function studly(s) { return s.split('_').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(''); }
function singular(s) { return /ies$/.test(s) ? s.replace(/ies$/, 'y') : /(ss|us)$/.test(s) ? s : s.replace(/s$/, ''); }

function normalize(def) {
  const table = ident(def.table, 'table');
  const fields = (def.fields || []).map(f => {
    const name = ident(f.name, 'column');
    let type = f.type || 'string'; if (!TYPES.includes(type)) throw new Error('Unknown field type "' + type + '" for ' + name + '. Use one of: ' + TYPES.join(', '));
    const out = { name, type, label: f.label || humanize(name), required: !!f.required, nullable: f.nullable !== undefined ? !!f.nullable : !f.required, max: f.max || (type === 'string' || type === 'email' || type === 'url' ? 255 : 0), values: f.values || [] };
    if (type === 'enum' && !out.values.length) throw new Error('Enum field "' + name + '" needs values');
    out.values.forEach(v => { if (/['"\\]/.test(String(v))) throw new Error('Enum value contains a quote or backslash: ' + v); });
    return out;
  });
  if (!fields.length) throw new Error('No fields found for table ' + table);
  const searchable = fields.filter(f => ['string', 'text', 'email', 'url', 'enum'].includes(f.type)).map(f => f.name);
  return { table, title: def.title || humanize(table), singular: def.singular || humanize(singular(table)), fields, searchable, pk: 'id' };
}

/** Read a MySQL CREATE TABLE statement. */
function fromSql(sql, wanted) {
  const clean = sql.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /create\s+table\s+(?:if\s+not\s+exists\s+)?[`"]?(\w+)[`"]?\s*\(/gi;
  let m, found = [];
  while ((m = re.exec(clean))) {
    let depth = 1, i = re.lastIndex, q = '';
    for (; i < clean.length && depth > 0; i++) {
      const ch = clean[i];
      if (q) { if (ch === q) q = ''; continue; }
      if (ch === "'" || ch === '"' || ch === '`') q = ch; else if (ch === '(') depth++; else if (ch === ')') depth--;
    }
    found.push({ table: m[1], body: clean.slice(re.lastIndex, i - 1) });
  }
  if (!found.length) throw new Error('No CREATE TABLE statement found');
  const pick = wanted ? found.find(t => t.table === wanted) : found[0];
  if (!pick) throw new Error('Table "' + wanted + '" not found. Tables in file: ' + found.map(t => t.table).join(', '));
  // split columns on commas that are not inside parentheses
  const parts = []; let depth = 0, cur = '', q = '';
  for (const ch of pick.body) {
    if (q) { cur += ch; if (ch === q) q = ''; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { q = ch; cur += ch; continue; }
    if (ch === '(') depth++; if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  const fields = [];
  for (const p of parts) {
    if (/^(primary|unique|key|index|constraint|foreign|fulltext|check)\b/i.test(p)) continue;
    const cm = /^[`"]?(\w+)[`"]?\s+(\w+)(?:\s*\(([^)]*)\))?([\s\S]*)$/.exec(p); if (!cm) continue;
    const name = cm[1], raw = cm[2].toLowerCase(), args = cm[3] || '', rest = cm[4] || '';
    if (/auto_increment/i.test(rest) || name === 'id') continue;
    if (/^(created_at|updated_at|deleted_at)$/.test(name)) continue;
    const f = { name, required: /not\s+null/i.test(rest) && !/default\s/i.test(rest), nullable: !/not\s+null/i.test(rest) };
    if (/^(tinyint)$/.test(raw) && args.trim() === '1' || raw === 'bool' || raw === 'boolean' || raw === 'bit') f.type = 'bool';
    else if (/^(int|integer|bigint|smallint|mediumint|tinyint)$/.test(raw)) f.type = 'int';
    else if (/^(decimal|numeric|float|double|real)$/.test(raw)) f.type = 'decimal';
    else if (/^(text|tinytext|mediumtext|longtext|json)$/.test(raw)) f.type = 'text';
    else if (raw === 'date') f.type = 'date';
    else if (/^(datetime|timestamp)$/.test(raw)) f.type = 'datetime';
    else if (raw === 'enum') { f.type = 'enum'; f.values = args.split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')); }
    else { f.type = 'string'; if (/^\d+$/.test(args.trim())) f.max = parseInt(args, 10); }
    if (f.type === 'string' && /email/i.test(name)) f.type = 'email';
    if (f.type === 'string' && /(url|website|link)$/i.test(name)) f.type = 'url';
    fields.push(f);
  }
  return normalize({ table: pick.table, fields });
}

// ------------------------------------------------------------------ helpers
function fallback(f) { return f.type === 'int' || f.type === 'decimal' || f.type === 'bool' ? '0' : f.type === 'enum' ? `'${String(f.values[0]).replace(/'/g, "\\'")}'` : (f.type === 'date' || f.type === 'datetime') ? 'null' : "''"; }
const esc = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
function inputHtml(f, valueExpr, attrs) {
  // valueExpr: a string of server template code that outputs the current value (or '' for none)
  const id = 'f-' + f.name, req = f.required ? ' required' : '', a = attrs || '';
  const label = `<label class="vx-label" for="${id}">${f.label}</label>`;
  let ctl;
  switch (f.type) {
    case 'text': ctl = `<textarea class="vx-input" id="${id}" name="${f.name}" rows="4"${req}>${valueExpr}</textarea>`; break;
    case 'int': ctl = `<input class="vx-input" id="${id}" name="${f.name}" type="number" step="1"${req} value="${valueExpr}">`; break;
    case 'decimal': ctl = `<input class="vx-input" id="${id}" name="${f.name}" type="number" step="0.01"${req} value="${valueExpr}">`; break;
    case 'date': ctl = `<input class="vx-input" id="${id}" name="${f.name}" type="date"${req} value="${valueExpr}">`; break;
    case 'datetime': ctl = `<input class="vx-input" id="${id}" name="${f.name}" type="datetime-local"${req} value="${valueExpr}">`; break;
    case 'email': ctl = `<input class="vx-input" id="${id}" name="${f.name}" type="email" maxlength="${f.max}"${req} value="${valueExpr}">`; break;
    case 'url': ctl = `<input class="vx-input" id="${id}" name="${f.name}" type="url" maxlength="${f.max}"${req} value="${valueExpr}">`; break;
    default: ctl = `<input class="vx-input" id="${id}" name="${f.name}" maxlength="${f.max}"${req} value="${valueExpr}">`;
  }
  return { label, ctl, id, a };
}
const header = (what, def) => `Generated by vx crud for table "${def.table}". ${what}`;

// ------------------------------------------------------------------ target: plain PHP (PDO)
function genPhp(def) {
  const t = def.table, F = def.fields;
  const cols = F.map(f => f.name);
  const validate = F.map(f => {
    const n = f.name, L = esc(f.label), lines = [];
    const get = `$v = isset($in['${n}']) ? trim((string)$in['${n}']) : '';`;
    lines.push(get);
    if (f.type === 'bool') { lines.length = 0; lines.push(`$data['${n}'] = !empty($in['${n}']) ? 1 : 0;`); return lines.join('\n    '); }
    if (f.required) lines.push(`if ($v === '') $errors['${n}'] = ['${L} is required.'];`);
    const chk = [];
    if (f.type === 'int') chk.push(`if (!preg_match('/^-?\\d+$/', $v)) $errors['${n}'] = ['${L} must be a whole number.'];`);
    if (f.type === 'decimal') chk.push(`if (!is_numeric($v)) $errors['${n}'] = ['${L} must be a number.'];`);
    if (f.type === 'email') chk.push(`if (!filter_var($v, FILTER_VALIDATE_EMAIL)) $errors['${n}'] = ['${L} must be a valid email.'];`);
    if (f.type === 'url') chk.push(`if (!filter_var($v, FILTER_VALIDATE_URL)) $errors['${n}'] = ['${L} must be a valid URL.'];`);
    if (f.type === 'date') chk.push(`if (!($d = DateTime::createFromFormat('Y-m-d', $v)) || $d->format('Y-m-d') !== $v) $errors['${n}'] = ['${L} must be a date (YYYY-MM-DD).'];`);
    if (f.type === 'datetime') chk.push(`if (strtotime($v) === false) $errors['${n}'] = ['${L} must be a date and time.'];`);
    if (f.type === 'enum') chk.push(`if (!in_array($v, [${f.values.map(x => `'${esc(x)}'`).join(', ')}], true)) $errors['${n}'] = ['Pick a valid ${L}.'];`);
    if (f.max && f.type !== 'text') chk.push(`if (mb_strlen($v) > ${f.max}) $errors['${n}'] = ['${L} is too long (max ${f.max}).'];`);
    lines.push(`if ($v !== '' && !isset($errors['${n}'])) { ${chk.join(' ')} }`);
    const conv = f.type === 'int' ? '(int)$v' : f.type === 'decimal' ? '$v' : f.type === 'datetime' ? "date('Y-m-d H:i:s', (int)strtotime($v))" : '$v';
    lines.push(`$data['${n}'] = $v === '' ? ${f.required ? "''" : (f.nullable ? 'null' : fallback(f))} : ${conv};`);
    return lines.join('\n    ');
  }).join('\n    ');

  const formFields = F.map(f => {
    if (f.type === 'bool') return `      <label class="flex items-center gap-2"><input type="checkbox" name="${f.name}" value="1"<?= !empty($row['${f.name}']) ? ' checked' : '' ?>> ${f.label}</label>`;
    if (f.type === 'enum') {
      const opts = f.values.map(v => `<option<?= ($row['${f.name}'] ?? '') === '${esc(v)}' ? ' selected' : '' ?>>${v}</option>`).join('');
      return `      <div class="vx-field"><label class="vx-label" for="f-${f.name}">${f.label}</label><select class="vx-select" id="f-${f.name}" name="${f.name}"${f.required ? ' required' : ''}>${opts}</select></div>`;
    }
    const val = f.type === 'datetime' ? `<?= e(isset($row['${f.name}']) ? str_replace(' ', 'T', substr((string)$row['${f.name}'], 0, 16)) : '') ?>` : `<?= e($row['${f.name}'] ?? '') ?>`;
    const i = inputHtml(f, val);
    return `      <div class="vx-field">${i.label}${i.ctl}</div>`;
  }).join('\n');

  const th = F.map(f => `<th>${f.label}</th>`).join('');
  const td = F.map(f => f.type === 'bool' ? `<td><?= !empty($r['${f.name}']) ? 'Yes' : 'No' ?></td>` : f.type === 'enum' ? `<td><span class="vx-badge"><?= e($r['${f.name}']) ?></span></td>` : `<td><?= e($r['${f.name}'] ?? '') ?></td>`).join('');
  const search = def.searchable.length ? def.searchable.map((c, i) => `${c} LIKE :q${i}`).join(' OR ') : '1=1';
  const bindQ = def.searchable.map((c, i) => `$st->bindValue(':q${i}', $like);`).join(' ');
  const colList = cols.map(c => c).join(', ');
  const place = cols.map(c => ':' + c).join(', ');
  const setList = cols.map(c => `${c} = :${c}`).join(', ');

  return `<?php
// ${header('Drop this file in your project, create db.php (see below), open it in the browser.', def)}
// db.php must define $pdo, for example:
//   $pdo = new PDO('mysql:host=localhost;dbname=app;charset=utf8mb4', 'user', 'pass', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
declare(strict_types=1);
session_start();
require __DIR__ . '/db.php';
const VX_CSS = '../dist/vx.full.min.css';   // change to your vx css url
const VX_UI  = '../dist/vx.ui.js';
const VX_PRO = '../dist/vx.pro.js';
const PER_PAGE = 20;

function e($v): string { return htmlspecialchars((string)$v, ENT_QUOTES, 'UTF-8'); }
function json_out($data, int $code = 200): never { http_response_code($code); header('Content-Type: application/json'); echo json_encode($data); exit; }
if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'GET' && !hash_equals($_SESSION['csrf'], (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''))) json_out(['message' => 'Session expired. Reload the page.'], 419);

function rows_html(PDO $pdo, string $q, int $page): string {
    $sql = 'SELECT * FROM ${t}' . ($q !== '' ? ' WHERE ${search}' : '') . ' ORDER BY ${def.pk} DESC LIMIT ' . (PER_PAGE + 1) . ' OFFSET ' . (($page - 1) * PER_PAGE);
    $st = $pdo->prepare($sql); if ($q !== '') { $like = '%' . $q . '%'; ${bindQ} } $st->execute();
    $all = $st->fetchAll(); $more = count($all) > PER_PAGE; $all = array_slice($all, 0, PER_PAGE);
    ob_start();
    foreach ($all as $r): ?>
<tr id="r<?= (int)$r['${def.pk}'] ?>">${td}<td class="text-right whitespace-nowrap">
  <button class="vx-btn vx-btn-sm" data-get="?a=form&amp;id=<?= (int)$r['${def.pk}'] ?>" data-target="#form-body" data-vx-drawer-open="#drawer" data-quiet>Edit</button>
  <button class="vx-btn vx-btn-sm vx-btn-danger" data-delete="?a=delete&amp;id=<?= (int)$r['${def.pk}'] ?>" data-confirm="Delete this ${def.singular.toLowerCase()}?" data-target="#r<?= (int)$r['${def.pk}'] ?>" data-swap="outer" data-success-toast="Deleted">Delete</button></td></tr>
<?php endforeach;
    if (!$all && $page === 1): ?><tr><td colspan="${F.length + 1}"><div class="vx-empty"><div class="vx-empty-icon">&#128230;</div><h3>No ${def.title.toLowerCase()} yet</h3></div></td></tr><?php endif;
    if ($more): ?><tr><td colspan="${F.length + 1}" data-get="?a=rows&amp;p=<?= $page + 1 ?>&amp;q=<?= urlencode($q) ?>" data-trigger="revealed" data-target="closest tr" data-swap="outer" data-quiet><div class="vx-skeleton vx-skeleton-text"></div></td></tr><?php endif;
    return (string)ob_get_clean();
}

$a = $_GET['a'] ?? 'list';
if ($a === 'rows') { header('Content-Type: text/html; charset=utf-8'); echo rows_html($pdo, trim((string)($_GET['q'] ?? '')), max(1, (int)($_GET['p'] ?? 1))); exit; }

if ($a === 'form') {
    $row = []; $id = (int)($_GET['id'] ?? 0);
    if ($id) { $st = $pdo->prepare('SELECT * FROM ${t} WHERE ${def.pk} = :id'); $st->execute([':id' => $id]); $row = $st->fetch() ?: []; }
    header('Content-Type: text/html; charset=utf-8'); ?>
<form class="grid gap-4" data-vx-validate novalidate data-post="?a=save" data-close data-reset>
  <h2 class="text-lg font-semibold"><?= $id ? 'Edit ${def.singular.toLowerCase()}' : 'New ${def.singular.toLowerCase()}' ?></h2>
  <input type="hidden" name="id" value="<?= $id ?>">
${formFields}
  <div class="flex gap-2"><button class="vx-btn vx-btn-primary" type="submit">Save</button><button class="vx-btn" type="button" data-vx-drawer-close>Cancel</button></div>
</form>
<?php exit; }

if ($a === 'save' && $method === 'POST') {
    $in = $_POST; $errors = []; $data = [];
    ${validate}
    if ($errors) json_out(['message' => 'Please fix the highlighted fields.', 'errors' => $errors], 422);
    $id = (int)($in['id'] ?? 0);
    if ($id) { $data['id'] = $id; $pdo->prepare('UPDATE ${t} SET ${setList} WHERE ${def.pk} = :id')->execute($data); }
    else { $pdo->prepare('INSERT INTO ${t} (${colList}) VALUES (${place})')->execute($data); }
    json_out(['toast' => $id ? 'Saved' : 'Created', 'html' => rows_html($pdo, '', 1), 'target' => '#rows', 'swap' => 'inner']);
}

if ($a === 'delete' && $method === 'DELETE') {
    $pdo->prepare('DELETE FROM ${t} WHERE ${def.pk} = :id')->execute([':id' => (int)($_GET['id'] ?? 0)]);
    header('Content-Type: text/html'); exit;   // empty body: the row is removed (swap=outer)
}
?><!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="csrf-token" content="<?= e($_SESSION['csrf']) ?>">
<title>${def.title}</title>
<link rel="stylesheet" href="<?= VX_CSS ?>"><script src="<?= VX_UI ?>" defer></script><script src="<?= VX_PRO ?>" defer></script></head>
<body class="min-h-screen"><main class="vx-container py-8 space-y-4">
  <div class="flex items-center justify-between gap-3 flex-wrap"><h1 class="text-2xl font-bold">${def.title}</h1>
    <div class="flex gap-2"><input class="vx-input" type="search" name="q" placeholder="Search" aria-label="Search" data-get="?a=rows" data-trigger="input:250" data-target="#rows" data-quiet>
    <button class="vx-btn vx-btn-primary" data-get="?a=form" data-target="#form-body" data-vx-drawer-open="#drawer" data-quiet>New ${def.singular.toLowerCase()}</button></div></div>
  <div class="vx-card"><div class="vx-table-wrap"><table class="vx-table vx-table-hover"><thead><tr>${th}<th></th></tr></thead>
    <tbody id="rows"><?= rows_html($pdo, '', 1) ?></tbody></table></div></div>
</main>
<dialog id="drawer" class="vx-drawer" data-side="right" style="width:min(28rem,100vw)"><div id="form-body" class="p-6"></div></dialog>
</body></html>
`;
}

// ------------------------------------------------------------------ target: CodeIgniter 4
function genCi4(def) {
  const T = studly(def.table), S = studly(singular(def.table)), t = def.table, F = def.fields;
  const rules = F.map(f => {
    const r = [];
    r.push(f.required ? 'required' : 'permit_empty');
    if (f.type === 'int') r.push('integer'); if (f.type === 'decimal') r.push('decimal');
    if (f.type === 'email') r.push('valid_email'); if (f.type === 'url') r.push('valid_url_strict');
    if (f.type === 'date') r.push('valid_date[Y-m-d]');
    if (f.type === 'enum') r.push('in_list[' + f.values.join(',') + ']');
    if (f.max && ['string', 'email', 'url'].includes(f.type)) r.push('max_length[' + f.max + ']');
    return f.type === 'bool' ? null : `        '${f.name}' => '${r.join('|')}',`;
  }).filter(Boolean).join('\n');
  const cols = F.map(f => `'${f.name}'`).join(', ');
  const search = def.searchable.map((c, i) => `${i ? '->orLike' : '->like'}('${c}', $q)`).join('\n                ');
  const migrationCols = F.map(f => {
    const nul = f.required ? '' : `, 'null' => true`;
    const map = { string: `'type' => 'VARCHAR', 'constraint' => ${f.max || 255}`, email: `'type' => 'VARCHAR', 'constraint' => ${f.max}`, url: `'type' => 'VARCHAR', 'constraint' => ${f.max}`, text: `'type' => 'TEXT'`, int: `'type' => 'INT'`, decimal: `'type' => 'DECIMAL', 'constraint' => '12,2'`, bool: `'type' => 'TINYINT', 'constraint' => 1, 'default' => 0`, date: `'type' => 'DATE'`, datetime: `'type' => 'DATETIME'`, enum: `'type' => 'ENUM', 'constraint' => [${f.values.map(v => `'${esc(v)}'`).join(', ')}]` };
    return `            '${f.name}' => [${map[f.type]}${f.type === 'bool' ? '' : nul}],`;
  }).join('\n');
  const field = f => {
    if (f.type === 'bool') return `    <label class="flex items-center gap-2"><input type="checkbox" name="${f.name}" value="1" <?= !empty($row['${f.name}']) ? 'checked' : '' ?>> ${f.label}</label>`;
    if (f.type === 'enum') return `    <div class="vx-field"><label class="vx-label" for="f-${f.name}">${f.label}</label><select class="vx-select" id="f-${f.name}" name="${f.name}">${f.values.map(v => `<option <?= ($row['${f.name}'] ?? '') === '${esc(v)}' ? 'selected' : '' ?>>${v}</option>`).join('')}</select></div>`;
    return `    <div class="vx-field">${inputHtml(f, `<?= esc($row['${f.name}'] ?? '') ?>`).label}${inputHtml(f, `<?= esc($row['${f.name}'] ?? '') ?>`).ctl}</div>`;
  };
  const files = {};
  files[`app/Controllers/${T}.php`] = `<?php
// ${header('', def)}
namespace App\\Controllers;

use App\\Models\\${S}Model;

class ${T} extends BaseController
{
    private const PER_PAGE = 20;

    public function index()
    {
        return view('${t}/index', ['rows' => $this->fetch('', 1), 'page' => 1]);
    }

    public function rows()
    {
        return $this->renderRows((string)$this->request->getGet('q'), max(1, (int)$this->request->getGet('p')));
    }

    public function form(int $id = 0)
    {
        $row = $id ? (new ${S}Model())->find($id) : [];
        return view('${t}/form', ['row' => $row ?: [], 'id' => $id]);
    }

    public function save()
    {
        $model = new ${S}Model();
        $rules = $model->validationRules;
        if (!$this->validate($rules)) {
            $errors = [];
            foreach ($this->validator->getErrors() as $k => $m) $errors[$k] = [$m];
            return $this->response->setStatusCode(422)->setJSON(['message' => 'Please fix the highlighted fields.', 'errors' => $errors, 'csrf' => csrf_hash()]);
        }
        $data = $this->request->getPost([${cols}]);
${F.filter(f => f.type === 'bool').map(f => `        $data['${f.name}'] = $this->request->getPost('${f.name}') ? 1 : 0;`).join('\n')}
${F.filter(f => f.type !== 'bool' && !f.nullable && !f.required).map(f => `        if (($data['${f.name}'] ?? '') === '') $data['${f.name}'] = ${fallback(f)};`).join('\n')}
        $id = (int)$this->request->getPost('id');
        $id ? $model->update($id, $data) : $model->insert($data);
        return $this->response->setJSON(['toast' => $id ? 'Saved' : 'Created', 'html' => $this->fetch('', 1), 'target' => '#rows', 'swap' => 'inner']);
    }

    public function delete(int $id)
    {
        (new ${S}Model())->delete($id);
        return $this->response->setBody('');
    }

    private function fetch(string $q, int $page): string
    {
        $m = new ${S}Model();
        if ($q !== '') {
            $m->groupStart()
                ${search}
            ->groupEnd();
        }
        $rows = $m->orderBy('id', 'DESC')->findAll(self::PER_PAGE + 1, ($page - 1) * self::PER_PAGE);
        $more = count($rows) > self::PER_PAGE; $rows = array_slice($rows, 0, self::PER_PAGE);
        return view('${t}/rows', ['rows' => $rows, 'more' => $more, 'page' => $page, 'q' => $q]);
    }

    private function renderRows(string $q, int $page)
    {
        return $this->response->setBody($this->fetch($q, $page));
    }
}
`;
  files[`app/Models/${S}Model.php`] = `<?php
namespace App\\Models;

use CodeIgniter\\Model;

class ${S}Model extends Model
{
    protected $table = '${t}';
    protected $primaryKey = 'id';
    protected $allowedFields = [${cols}];
    protected $useTimestamps = false;
    protected $validationRules = [
${rules}
    ];
}
`;
  files[`app/Database/Migrations/2026-01-01-000000_Create${T}.php`] = `<?php
namespace App\\Database\\Migrations;

use CodeIgniter\\Database\\Migration;

class Create${T} extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => ['type' => 'INT', 'unsigned' => true, 'auto_increment' => true],
${migrationCols}
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('${t}');
    }

    public function down()
    {
        $this->forge->dropTable('${t}');
    }
}
`;
  files[`app/Views/${t}/index.php`] = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="csrf-token" content="<?= csrf_hash() ?>"><meta name="csrf-header" content="X-CSRF-TOKEN">
<title>${def.title}</title>
<link rel="stylesheet" href="<?= base_url('css/vx.css') ?>"><script src="<?= base_url('js/vx.ui.js') ?>" defer></script><script src="<?= base_url('js/vx.pro.js') ?>" defer></script></head>
<body class="min-h-screen"><main class="vx-container py-8 space-y-4">
  <div class="flex items-center justify-between gap-3 flex-wrap"><h1 class="text-2xl font-bold">${def.title}</h1>
    <div class="flex gap-2"><input class="vx-input" type="search" name="q" placeholder="Search" aria-label="Search" data-get="<?= site_url('${t}/rows') ?>" data-trigger="input:250" data-target="#rows" data-quiet>
    <button class="vx-btn vx-btn-primary" data-get="<?= site_url('${t}/form') ?>" data-target="#form-body" data-vx-drawer-open="#drawer" data-quiet>New ${def.singular.toLowerCase()}</button></div></div>
  <div class="vx-card"><div class="vx-table-wrap"><table class="vx-table vx-table-hover"><thead><tr>${F.map(f => `<th>${f.label}</th>`).join('')}<th></th></tr></thead><tbody id="rows"><?= $rows ?></tbody></table></div></div>
</main>
<dialog id="drawer" class="vx-drawer" data-side="right" style="width:min(28rem,100vw)"><div id="form-body" class="p-6"></div></dialog>
</body></html>
`;
  files[`app/Views/${t}/rows.php`] = `<?php foreach ($rows as $r): ?>
<tr id="r<?= (int)$r['id'] ?>">${F.map(f => f.type === 'bool' ? `<td><?= !empty($r['${f.name}']) ? 'Yes' : 'No' ?></td>` : `<td><?= esc($r['${f.name}'] ?? '') ?></td>`).join('')}<td class="text-right whitespace-nowrap">
  <button class="vx-btn vx-btn-sm" data-get="<?= site_url('${t}/form/' . (int)$r['id']) ?>" data-target="#form-body" data-vx-drawer-open="#drawer" data-quiet>Edit</button>
  <button class="vx-btn vx-btn-sm vx-btn-danger" data-delete="<?= site_url('${t}/delete/' . (int)$r['id']) ?>" data-confirm="Delete this ${def.singular.toLowerCase()}?" data-target="#r<?= (int)$r['id'] ?>" data-swap="outer" data-success-toast="Deleted">Delete</button></td></tr>
<?php endforeach; ?>
<?php if (empty($rows) && $page === 1): ?><tr><td colspan="${F.length + 1}"><div class="vx-empty"><h3>No ${def.title.toLowerCase()} yet</h3></div></td></tr><?php endif; ?>
<?php if (!empty($more)): ?><tr><td colspan="${F.length + 1}" data-get="<?= site_url('${t}/rows') ?>?p=<?= $page + 1 ?>&amp;q=<?= urlencode($q) ?>" data-trigger="revealed" data-target="closest tr" data-swap="outer" data-quiet><div class="vx-skeleton vx-skeleton-text"></div></td></tr><?php endif; ?>
`;
  files[`app/Views/${t}/form.php`] = `<form class="grid gap-4" data-vx-validate novalidate data-post="<?= site_url('${t}/save') ?>" data-close data-reset>
  <h2 class="text-lg font-semibold"><?= $id ? 'Edit ${def.singular.toLowerCase()}' : 'New ${def.singular.toLowerCase()}' ?></h2>
  <input type="hidden" name="id" value="<?= (int)$id ?>">
${F.map(field).join('\n')}
  <div class="flex gap-2"><button class="vx-btn vx-btn-primary" type="submit">Save</button><button class="vx-btn" type="button" data-vx-drawer-close>Cancel</button></div>
</form>
`;
  files['ROUTES.txt'] = `Add to app/Config/Routes.php, then run: php spark migrate

$routes->group('${t}', function ($routes) {
    $routes->get('/', '${T}::index');
    $routes->get('rows', '${T}::rows');
    $routes->get('form', '${T}::form');
    $routes->get('form/(:num)', '${T}::form/$1');
    $routes->post('save', '${T}::save');
    $routes->delete('delete/(:num)', '${T}::delete/$1');
});

CSRF: keep the CSRF filter on. The page prints the token in <meta name="csrf-token">.
If you changed the CSRF header name in app/Config/Security.php, change <meta name="csrf-header"> to match.
Copy dist/vx.css (from "vx build"), dist/vx.ui.js and dist/vx.pro.js into public/css and public/js.
`;
  return files;
}

// ------------------------------------------------------------------ target: Laravel
function genLaravel(def) {
  const T = studly(singular(def.table)), t = def.table, F = def.fields, Ctl = T + 'Controller';
  const rule = f => {
    const r = []; r.push(f.required && f.type !== 'bool' ? 'required' : 'nullable');
    if (f.type === 'int') r.push('integer'); if (f.type === 'decimal') r.push('numeric');
    if (f.type === 'email') r.push('email'); if (f.type === 'url') r.push('url');
    if (f.type === 'date') r.push('date_format:Y-m-d'); if (f.type === 'datetime') r.push('date');
    if (f.type === 'bool') r.push('boolean');
    if (f.type === 'enum') r.push(`in:${f.values.join(',')}`);
    if (f.max && ['string', 'email', 'url'].includes(f.type)) r.push(`max:${f.max}`);
    return `            '${f.name}' => '${r.join('|')}',`;
  };
  const search = def.searchable.map((c, i) => `${i ? '->orWhere' : '->where'}('${c}', 'like', "%$q%")`).join('\n                  ');
  const mig = F.map(f => {
    const m = { string: `string('${f.name}', ${f.max || 255})`, email: `string('${f.name}', ${f.max})`, url: `string('${f.name}', ${f.max})`, text: `text('${f.name}')`, int: `integer('${f.name}')`, decimal: `decimal('${f.name}', 12, 2)`, bool: `boolean('${f.name}')->default(false)`, date: `date('${f.name}')`, datetime: `dateTime('${f.name}')`, enum: `enum('${f.name}', [${f.values.map(v => `'${esc(v)}'`).join(', ')}])` }[f.type];
    return `            $table->${m}${f.required || f.type === 'bool' ? '' : '->nullable()'};`;
  }).join('\n');
  const field = f => {
    if (f.type === 'bool') return `    <label class="flex items-center gap-2"><input type="checkbox" name="${f.name}" value="1" @checked(old('${f.name}', $row->${f.name} ?? false))> ${f.label}</label>`;
    if (f.type === 'enum') return `    <div class="vx-field"><label class="vx-label" for="f-${f.name}">${f.label}</label><select class="vx-select" id="f-${f.name}" name="${f.name}">${f.values.map(v => `<option @selected(($row->${f.name} ?? '') === '${esc(v)}')>${v}</option>`).join('')}</select></div>`;
    const i = inputHtml(f, `{{ $row->${f.name} ?? '' }}`);
    return `    <div class="vx-field">${i.label}${i.ctl}</div>`;
  };
  const files = {};
  files[`app/Http/Controllers/${Ctl}.php`] = `<?php
// ${header('', def)}
namespace App\\Http\\Controllers;

use App\\Models\\${T};
use Illuminate\\Http\\Request;

class ${Ctl} extends Controller
{
    private const PER_PAGE = 20;

    public function index()
    {
        return view('${t}.index', ['rows' => $this->rowsHtml('', 1)]);
    }

    public function rows(Request $request)
    {
        return $this->rowsHtml((string)$request->query('q', ''), max(1, (int)$request->query('p', 1)));
    }

    public function form(?${T} $row = null)
    {
        return view('${t}.form', ['row' => $row, 'id' => $row?->id ?? 0]);
    }

    public function save(Request $request)
    {
        $data = $request->validate([
${F.map(rule).join('\n')}
        ]);
${F.filter(f => f.type === 'bool').map(f => `        $data['${f.name}'] = $request->boolean('${f.name}');`).join('\n')}
${F.filter(f => f.type !== 'bool' && !f.nullable && !f.required).map(f => `        $data['${f.name}'] = $data['${f.name}'] ?? ${fallback(f)};`).join('\n')}
        $id = (int)$request->input('id');
        $id ? ${T}::findOrFail($id)->update($data) : ${T}::create($data);
        return response()->json(['toast' => $id ? 'Saved' : 'Created', 'html' => $this->rowsHtml('', 1), 'target' => '#rows', 'swap' => 'inner']);
    }

    public function destroy(${T} $row)
    {
        $row->delete();
        return response('', 200);
    }

    private function rowsHtml(string $q, int $page): string
    {
        $query = ${T}::query();
        if ($q !== '') {
            $query->where(function ($w) use ($q) {
                $w${search};
            });
        }
        $rows = $query->orderByDesc('id')->skip(($page - 1) * self::PER_PAGE)->take(self::PER_PAGE + 1)->get();
        $more = $rows->count() > self::PER_PAGE;
        return view('${t}.rows', ['rows' => $rows->take(self::PER_PAGE), 'more' => $more, 'page' => $page, 'q' => $q])->render();
    }
}
`;
  files[`app/Models/${T}.php`] = `<?php
namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;

class ${T} extends Model
{
    protected $table = '${t}';
    protected $fillable = [${F.map(f => `'${f.name}'`).join(', ')}];
    public $timestamps = false;
}
`;
  files[`database/migrations/2026_01_01_000000_create_${t}_table.php`] = `<?php
use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('${t}', function (Blueprint $table) {
            $table->id();
${mig}
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('${t}');
    }
};
`;
  files[`resources/views/${t}/index.blade.php`] = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="csrf-token" content="{{ csrf_token() }}">
<title>${def.title}</title>
<link rel="stylesheet" href="{{ asset('css/vx.css') }}"><script src="{{ asset('js/vx.ui.js') }}" defer></script><script src="{{ asset('js/vx.pro.js') }}" defer></script></head>
<body class="min-h-screen"><main class="vx-container py-8 space-y-4">
  <div class="flex items-center justify-between gap-3 flex-wrap"><h1 class="text-2xl font-bold">${def.title}</h1>
    <div class="flex gap-2"><input class="vx-input" type="search" name="q" placeholder="Search" aria-label="Search" data-get="{{ url('${t}/rows') }}" data-trigger="input:250" data-target="#rows" data-quiet>
    <button class="vx-btn vx-btn-primary" data-get="{{ url('${t}/form') }}" data-target="#form-body" data-vx-drawer-open="#drawer" data-quiet>New ${def.singular.toLowerCase()}</button></div></div>
  <div class="vx-card"><div class="vx-table-wrap"><table class="vx-table vx-table-hover"><thead><tr>${F.map(f => `<th>${f.label}</th>`).join('')}<th></th></tr></thead><tbody id="rows">{!! $rows !!}</tbody></table></div></div>
</main>
<dialog id="drawer" class="vx-drawer" data-side="right" style="width:min(28rem,100vw)"><div id="form-body" class="p-6"></div></dialog>
</body></html>
`;
  files[`resources/views/${t}/rows.blade.php`] = `@foreach ($rows as $r)
<tr id="r{{ $r->id }}">${F.map(f => f.type === 'bool' ? `<td>{{ $r->${f.name} ? 'Yes' : 'No' }}</td>` : `<td>{{ $r->${f.name} }}</td>`).join('')}<td class="text-right whitespace-nowrap">
  <button class="vx-btn vx-btn-sm" data-get="{{ url('${t}/form/' . $r->id) }}" data-target="#form-body" data-vx-drawer-open="#drawer" data-quiet>Edit</button>
  <button class="vx-btn vx-btn-sm vx-btn-danger" data-delete="{{ url('${t}/' . $r->id) }}" data-confirm="Delete this ${def.singular.toLowerCase()}?" data-target="#r{{ $r->id }}" data-swap="outer" data-success-toast="Deleted">Delete</button></td></tr>
@endforeach
@if ($rows->isEmpty() && $page === 1)<tr><td colspan="${F.length + 1}"><div class="vx-empty"><h3>No ${def.title.toLowerCase()} yet</h3></div></td></tr>@endif
@if ($more)<tr><td colspan="${F.length + 1}" data-get="{{ url('${t}/rows') }}?p={{ $page + 1 }}&amp;q={{ urlencode($q) }}" data-trigger="revealed" data-target="closest tr" data-swap="outer" data-quiet><div class="vx-skeleton vx-skeleton-text"></div></td></tr>@endif
`;
  files[`resources/views/${t}/form.blade.php`] = `<form class="grid gap-4" data-vx-validate novalidate data-post="{{ url('${t}/save') }}" data-close data-reset>
  <h2 class="text-lg font-semibold">{{ $id ? 'Edit ${def.singular.toLowerCase()}' : 'New ${def.singular.toLowerCase()}' }}</h2>
  <input type="hidden" name="id" value="{{ $id }}">
${F.map(field).join('\n')}
  <div class="flex gap-2"><button class="vx-btn vx-btn-primary" type="submit">Save</button><button class="vx-btn" type="button" data-vx-drawer-close>Cancel</button></div>
</form>
`;
  files['ROUTES.txt'] = `Add to routes/web.php, then run: php artisan migrate

use App\\Http\\Controllers\\${Ctl};
Route::get('/${t}', [${Ctl}::class, 'index']);
Route::get('/${t}/rows', [${Ctl}::class, 'rows']);
Route::get('/${t}/form/{row?}', [${Ctl}::class, 'form']);
Route::post('/${t}/save', [${Ctl}::class, 'save']);
Route::delete('/${t}/{row}', [${Ctl}::class, 'destroy']);

Validation errors (422) come back as JSON and vx shows them under the fields.
The page prints <meta name="csrf-token">; vx sends it as the X-CSRF-TOKEN header.
Copy dist/vx.css (from "vx build"), dist/vx.ui.js and dist/vx.pro.js into public/css and public/js.
`;
  return files;
}

// ------------------------------------------------------------------ target: static HTML prototype
function genHtml(def) {
  const F = def.fields, t = def.table;
  const sample = i => F.map(f => f.type === 'bool' ? (i % 2 ? 'Yes' : 'No') : f.type === 'int' || f.type === 'decimal' ? String(10 * (i + 1)) : f.type === 'enum' ? f.values[i % f.values.length] : f.type === 'email' ? `user${i + 1}@example.com` : f.type === 'url' ? `https://example.com/${i + 1}` : f.type === 'date' ? `2026-01-0${i + 1}` : f.type === 'datetime' ? `2026-01-0${i + 1} 09:00` : `${f.label} ${i + 1}`);
  const rows = [0, 1, 2].map(i => `<tr>${sample(i).map(v => `<td>${v}</td>`).join('')}<td class="text-right"><button class="vx-btn vx-btn-sm" data-vx-drawer-open="#drawer">Edit</button></td></tr>`).join('\n      ');
  const fields = F.map(f => f.type === 'bool' ? `<label class="flex items-center gap-2"><input type="checkbox" name="${f.name}" value="1"> ${f.label}</label>` : f.type === 'enum' ? `<div class="vx-field"><label class="vx-label" for="f-${f.name}">${f.label}</label><select class="vx-select" id="f-${f.name}" name="${f.name}">${f.values.map(v => `<option>${v}</option>`).join('')}</select></div>` : (() => { const i = inputHtml(f, ''); return `<div class="vx-field">${i.label}${i.ctl}</div>`; })()).join('\n      ');
  return {
    [`${t}.html`]: `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${def.title}</title>
<link rel="stylesheet" href="dist/vx.full.min.css"><script src="dist/vx.ui.js" defer></script><script src="dist/vx.pro.js" defer></script></head>
<body class="min-h-screen"><main class="vx-container py-8 space-y-4">
  <div class="flex items-center justify-between"><h1 class="text-2xl font-bold">${def.title}</h1><button class="vx-btn vx-btn-primary" data-vx-drawer-open="#drawer">New ${def.singular.toLowerCase()}</button></div>
  <div class="vx-card"><div class="vx-table-wrap"><table class="vx-table vx-table-hover"><thead><tr>${F.map(f => `<th>${f.label}</th>`).join('')}<th></th></tr></thead><tbody>
      ${rows}
  </tbody></table></div></div>
</main>
<dialog id="drawer" class="vx-drawer" data-side="right" style="width:min(28rem,100vw)"><form class="p-6 grid gap-4" data-vx-validate novalidate onsubmit="event.preventDefault()">
  <h2 class="text-lg font-semibold">${def.singular}</h2>
      ${fields}
  <div class="flex gap-2"><button class="vx-btn vx-btn-primary" type="submit">Save</button><button class="vx-btn" type="button" data-vx-drawer-close>Cancel</button></div>
</form></dialog>
</body></html>
`
  };
}

// ------------------------------------------------------------------ run
const GENERATORS = { php: genPhp, ci4: genCi4, laravel: genLaravel, html: genHtml };
function generate(def, target) {
  const g = GENERATORS[target]; if (!g) throw new Error('Unknown target "' + target + '". Use: ' + Object.keys(GENERATORS).join(', '));
  const out = g(def); return typeof out === 'string' ? { [def.table + '.php']: out } : out;
}
function write(files, outDir) {
  const written = [];
  Object.keys(files).forEach(rel => {
    const p = path.join(outDir, rel); if (!path.resolve(p).startsWith(path.resolve(outDir) + path.sep)) throw new Error('Refusing to write outside the output folder: ' + rel);
    fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, files[rel]); written.push(p);
  });
  return written;
}
function cli(argv) {
  const o = { target: 'php', out: './generated' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], n = () => argv[++i];
    if (a === '--sql') o.sql = n(); else if (a === '--json') o.json = n(); else if (a === '--table') o.table = n(); else if (a === '--target') o.target = n(); else if (a === '--out') o.out = n(); else if (a === '--title') o.title = n();
    else if (a === '-h' || a === '--help') o.help = true; else throw new Error('Unknown option ' + a);
  }
  if (o.help || (!o.sql && !o.json)) {
    console.log('vx crud --sql schema.sql [--table name] | --json spec.json   [--target php|ci4|laravel|html] [--out dir] [--title "Products"]');
    return 0;
  }
  let def;
  if (o.json) { def = normalize(JSON.parse(fs.readFileSync(o.json, 'utf8'))); }
  else def = fromSql(fs.readFileSync(o.sql, 'utf8'), o.table);
  if (o.title) def.title = o.title;
  const files = generate(def, o.target), written = write(files, o.out);
  console.log('Generated ' + written.length + ' file(s) for "' + def.table + '" (' + o.target + '):'); written.forEach(w => console.log('  ' + w));
  return 0;
}
module.exports = { normalize, fromSql, generate, write, cli, GENERATORS };
