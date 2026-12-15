<?php
declare(strict_types=1);

// Unit tests: class in -> exact CSS out (hand-checked expectations in tests/cases.json).
// Run:  php tests/run.php
require __DIR__ . '/../src/Sanitizer.php';
require __DIR__ . '/../src/Rules.php';
require __DIR__ . '/../src/Tokens.php';
require __DIR__ . '/../src/Parser.php';
require __DIR__ . '/../src/Generator.php';
require __DIR__ . '/../src/Scanner.php';
require __DIR__ . '/../src/Minifier.php';
require __DIR__ . '/../src/Cache.php';
require __DIR__ . '/../src/Enumerator.php';
require __DIR__ . '/../src/Engine.php';

$config = json_decode((string)file_get_contents(__DIR__ . '/../vx.config.json'), true);
$config['safelist'] = [];
$vx = new Vx\Engine($config, dirname(__DIR__));
$cases = json_decode((string)file_get_contents(__DIR__ . '/cases.json'), true);

$fail = 0;
foreach ($cases as [$cls, $expected]) {
    $actual = $vx->utilities([$cls], true, false);
    if ($actual !== $expected) {
        $fail++;
        echo "FAIL  $cls\n  expected: $expected\n  actual:   $actual\n";
    }
}
printf("php: %d cases, %d failed\n", count($cases), $fail);
exit($fail ? 1 : 0);
