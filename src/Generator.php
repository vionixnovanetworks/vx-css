<?php
declare(strict_types=1);

namespace Vx;

/** Sorts parsed entries into cascade order and prints them as CSS (the "optimiser" step). */
final class Generator
{
    private Rules $rules;

    public function __construct(Rules $rules)
    {
        $this->rules = $rules;
    }

    /**
     * @param array<int,array> $entries parsed entries (null entries already removed)
     */
    public function render(array $entries, bool $minify = false, bool $layers = true): string
    {
        if (!$entries) {
            return '';
        }
        $seen = [];
        $unique = [];
        foreach ($entries as $e) {
            if (!isset($seen[$e['cls']])) {
                $seen[$e['cls']] = true;
                $unique[] = $e;
            }
        }
        usort($unique, [self::class, 'compare']);

        $sep = $minify ? '' : "\n";
        $out = '';
        $stack = [];
        $kfs = [];
        foreach ($unique as $e) {
            if ($e['kf'] !== null) {
                $kfs[$e['kf']] = true;
            }
            $w = $e['wrappers'];
            $i = 0;
            while ($i < count($stack) && $i < count($w) && $stack[$i] === $w[$i]) {
                $i++;
            }
            while (count($stack) > $i) {
                array_pop($stack);
                $out .= '}' . $sep;
            }
            for ($j = $i; $j < count($w); $j++) {
                $out .= $w[$j] . '{' . $sep;
                $stack[] = $w[$j];
            }
            $parts = [];
            foreach ($e['decls'] as $d) {
                $parts[] = $d[0] . ':' . $d[1];
            }
            $out .= $e['selector'] . '{' . implode(';', $parts) . '}' . $sep;
        }
        while ($stack) {
            array_pop($stack);
            $out .= '}' . $sep;
        }
        if ($layers) {
            $out = '@layer vx.utilities{' . $sep . $out . '}' . $sep;
        }
        $names = array_keys($kfs);
        sort($names, SORT_STRING);
        $head = '';
        foreach ($names as $name) {
            if (isset($this->rules->keyframes[$name])) {
                $head .= '@keyframes ' . $name . '{' . $this->rules->keyframes[$name] . '}' . $sep;
            }
        }
        return $head . $out;
    }

    public static function compare(array $a, array $b): int
    {
        $x = $a['orders'];
        $y = $b['orders'];
        $n = min(count($x), count($y));
        for ($i = 0; $i < $n; $i++) {
            if ($x[$i] !== $y[$i]) {
                return $x[$i] < $y[$i] ? -1 : 1;
            }
        }
        if (count($x) !== count($y)) {
            return count($x) < count($y) ? -1 : 1;
        }
        if ($a['weight'] !== $b['weight']) {
            return $a['weight'] < $b['weight'] ? -1 : 1;
        }
        if ($a['rank'] !== $b['rank']) {
            return $a['rank'] < $b['rank'] ? -1 : 1;
        }
        return strcmp($a['cls'], $b['cls']);
    }
}
