<?php
declare(strict_types=1);

// Parity test: the PHP and JS engines must print byte-identical CSS.
// Run:  php tests/parity.php      (needs `node` on the PATH)
foreach (['Sanitizer', 'Rules', 'Tokens', 'Parser', 'Generator', 'Scanner', 'Minifier', 'Cache', 'Enumerator', 'Engine'] as $f) {
    require __DIR__ . "/../src/$f.php";
}

$root = dirname(__DIR__);
$config = json_decode((string)file_get_contents($root . '/vx.config.json'), true);
$config['safelist'] = [];

$base = (new Vx\Engine($config, $root));
$corpus = $base->commonClasses();

// deterministic fuzz: random variant chains on top of real classes, plus hostile strings
mt_srand(42);
$variants = ['hover', 'focus', 'active', 'dark', 'md', 'lg', 'sm', '2xl', 'max-md', 'group-hover', 'peer-checked', 'first', 'odd',
    'before', 'after', 'print', 'motion-safe', '@md', '@lg', 'rtl', 'open', 'aria-expanded', 'placeholder', '*', 'nope'];
$n = count($corpus);
for ($i = 0; $i < 3000; $i++) {
    $c = $corpus[mt_rand(0, $n - 1)];
    $k = mt_rand(1, 3);
    for ($j = 0; $j < $k; $j++) {
        $c = $variants[mt_rand(0, count($variants) - 1)] . ':' . $c;
    }
    if (mt_rand(0, 9) === 0) {
        $c = '!' . $c;
    }
    $corpus[] = $c;
}
$hostile = ['w-[1px', 'w-[a]b]', 'bg-[#12]', 'bg-[#1234567890]', 'p-[0.5rem]', 'm-[-4px]', '-m-[4px]', '-m-[calc(1px_+_2px)]',
    'w-[min(100%,20rem)]', 'w-[clamp(1rem,2vw,3rem)]', 'text-[clamp(1rem,2vw,3rem)]', 'bg-[rgb(1_2_3)]', 'bg-[rgb(1,2,3)]/20',
    'bg-[oklch(0.7_0.1_200)]', 'shadow-[0_0_10px_red]', 'grid-cols-[repeat(3,minmax(0,1fr))]', 'text-[length:calc(1rem+2px)]',
    'p-[calc(var(--a)*2)]', 'p-[var(--a,1px)]', 'w-[100%]', 'rotate-[17deg]', '-rotate-[17deg]', 'duration-[350ms]',
    'z-[var(--z)]', 'opacity-[var(--o)]', "w-[\u{e9}]", "p-4\u{e9}", "\u{e9}-4", '0', '2xl', '1/2', 'p-1/2', 'p--4', 'p-04', 'p-4.', 'p-.5',
    'mt-0.5', 'translate-x-px', '-translate-x-px', 'basis-1/2', 'aspect-[4/3]', 'aspect-[var(--r)]', 'text-sm/6', 'bg-primary/0',
    'bg-primary/100', 'bg-primary/5', 'bg-current/50', 'text-transparent', 'from-white', 'to-black/50', 'via-primary/40'];
foreach ($hostile as $h) {
    $corpus[] = $h;
    foreach (['hover:', 'md:', 'dark:', '!'] as $pre) {
        $corpus[] = $pre . $h;
    }
}
$corpus = array_values(array_unique($corpus));

$tmp = tempnam(sys_get_temp_dir(), 'vxcorpus');
file_put_contents($tmp, implode("\n", $corpus));

$fail = 0;
foreach ([['class', ''], ['media', ''], ['class', 'vx-']] as [$mode, $prefix]) {
    $cfg = $config;
    $cfg['darkMode'] = $mode;
    $cfg['classPrefix'] = $prefix;
    $php = new Vx\Engine($cfg, $root);
    $list = $corpus;
    if ($prefix !== '') {
        $list = array_map(static function (string $c) use ($prefix): string {
            $parts = Vx\Parser::splitTop($c, ':');
            $u = array_pop($parts);
            $bang = '';
            if ($u !== '' && $u[0] === '!') {
                $bang = '!';
                $u = substr($u, 1);
            }
            $neg = $u !== '' && $u[0] === '-';
            return implode(':', array_merge($parts, [$bang . ($neg ? '-' : '') . $prefix . ($neg ? substr($u, 1) : $u)]));
        }, $corpus);
        file_put_contents($tmp, implode("\n", $list));
    } else {
        file_put_contents($tmp, implode("\n", $corpus));
    }
    $json = shell_exec('node ' . escapeshellarg(__DIR__ . '/parity-node.js') . ' ' . escapeshellarg($tmp) . ' ' . escapeshellarg($mode) . ' ' . escapeshellarg($prefix));
    $js = json_decode((string)$json, true);
    if (!is_array($js)) {
        echo "node produced no output\n";
        exit(2);
    }
    $bad = 0;
    $valid = 0;
    foreach ($list as $c) {
        $p = $php->utilities([$c], true, false);
        if ($p !== '') {
            $valid++;
        }
        if (($js['each'][$c] ?? null) !== $p) {
            $bad++;
            if ($bad <= 8) {
                echo "MISMATCH [$mode '$prefix'] $c\n  php: $p\n  js:  " . ($js['each'][$c] ?? 'null') . "\n";
            }
        }
    }
    $all = $php->utilities($list, false, true);
    if ($all !== $js['all']) {
        $bad++;
        echo "MISMATCH [$mode '$prefix'] whole stylesheet (" . strlen($all) . " vs " . strlen($js['all']) . " bytes)\n";
    }
    printf("parity [%s '%s']: %d classes, %d valid, %d mismatches\n", $mode, $prefix, count($list), $valid, $bad);
    $fail += $bad;
}
unlink($tmp);
exit($fail ? 1 : 0);
