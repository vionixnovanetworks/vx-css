<?php
// Demo backend for the declarative AJAX examples. Run:  php -S localhost:8000   (from the vx folder), then open /example/admin.html
declare(strict_types=1);
header('X-Content-Type-Options: nosniff');
$file = sys_get_temp_dir() . '/vx-demo-users.json';
$users = is_file($file) ? json_decode((string)file_get_contents($file), true) : null;
if (!is_array($users)) {
    $users = [['id'=>1,'name'=>'Aisha Rahman','email'=>'aisha@example.com','role'=>'Admin'],['id'=>2,'name'=>'Ben Lim','email'=>'ben@example.com','role'=>'Editor'],['id'=>3,'name'=>'Chitra Devi','email'=>'chitra@example.com','role'=>'Viewer']];
}
$save = function () use (&$users, $file): void { file_put_contents($file, json_encode($users)); };
$e = fn(string $s): string => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
$method = $_SERVER['REQUEST_METHOD'];
$r = $_GET['r'] ?? '';
function out_json($data, int $code = 200): void { http_response_code($code); header('Content-Type: application/json'); echo json_encode($data); exit; }
function rows(array $users, string $e_q = ''): string {
    $h = '';
    foreach ($users as $u) {
        if ($e_q !== '' && stripos($u['name'] . ' ' . $u['email'], $e_q) === false) continue;
        $h .= '<tr id="u' . (int)$u['id'] . '"><td>' . htmlspecialchars($u['name']) . '</td><td>' . htmlspecialchars($u['email']) . '</td><td><span class="vx-badge">' . htmlspecialchars($u['role']) . '</span></td>'
            . '<td class="text-right"><button class="vx-btn vx-btn-sm vx-btn-danger" data-delete="api.php?r=users&amp;id=' . (int)$u['id'] . '" data-confirm="Delete this user?" data-target="#u' . (int)$u['id'] . '" data-swap="outer" data-quiet>Delete</button></td></tr>';
    }
    return $h !== '' ? $h : '<tr><td colspan="4"><div class="vx-empty">No users match.</div></td></tr>';
}
if ($r === 'users' && $method === 'GET') { header('Content-Type: text/html; charset=utf-8'); echo rows($users, trim((string)($_GET['q'] ?? ''))); exit; }
if ($r === 'users' && $method === 'POST') {
    $name = trim((string)($_POST['name'] ?? '')); $email = trim((string)($_POST['email'] ?? '')); $errors = [];
    if (mb_strlen($name) < 2) $errors['name'] = ['Name must be at least 2 characters.'];
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = ['That email does not look right.'];
    foreach ($users as $u) if (strcasecmp($u['email'], $email) === 0) $errors['email'] = ['Email already exists.'];
    if ($errors) out_json(['message' => 'Please fix the errors.', 'errors' => $errors], 422);
    $id = max(array_column($users, 'id')) + 1; $users[] = ['id'=>$id,'name'=>$name,'email'=>$email,'role'=>in_array($_POST['role'] ?? '', ['Admin','Editor','Viewer'], true) ? $_POST['role'] : 'Viewer']; $save();
    out_json(['toast' => 'User added', 'html' => rows($users), 'target' => '#user-rows', 'swap' => 'inner']);
}
if ($r === 'users' && $method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0); $users = array_values(array_filter($users, fn($u) => $u['id'] !== $id)); $save();
    header('Content-Type: text/html'); echo ''; exit;   // empty body removes the row (swap=outer)
}
if ($r === 'clock') { header('Content-Type: text/plain'); echo date('H:i:s'); exit; }
if ($r === 'slow') { usleep(600000); header('Content-Type: text/html'); echo '<b>Loaded after a short wait</b>'; exit; }
if ($r === 'fail') { out_json(['message' => 'The server had a problem.'], 500); }
if ($r === 'reset') { @unlink($file); out_json(['toast' => 'Demo data reset']); }
http_response_code(404); echo 'Not found';
