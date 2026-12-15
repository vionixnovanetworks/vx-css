<?php
// Runs the shared sanitiser corpus against the PHP sanitiser.
require __DIR__ . '/../src/HtmlSanitizer.php';
$c = json_decode(file_get_contents(__DIR__ . '/sanitizer-corpus.json'), true)['cases'];
$fail = 0;
foreach ($c as $i => $t) {
    $o = \Vx\HtmlSanitizer::clean($t['in']); $lo = strtolower($o);
    foreach ($t['has'] ?? [] as $h) if (stripos($o, $h) === false) { $fail++; echo "FAIL #$i missing " . json_encode($h) . "\n  in:  {$t['in']}\n  out: $o\n"; }
    foreach ($t['not'] ?? [] as $n) if (str_contains($lo, strtolower($n))) { $fail++; echo "FAIL #$i contains " . json_encode($n) . "\n  in:  {$t['in']}\n  out: $o\n"; }
}
echo count($c) . " cases, $fail failed\n"; exit($fail ? 1 : 0);
