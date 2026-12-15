<?php
declare(strict_types=1);

namespace Vx;

/** Finds class-name candidates in HTML / PHP / JS / Blade text. Unknown words are simply ignored later. */
final class Scanner
{
    /** @return array<int,string> unique candidates */
    public static function candidates(string $text): array
    {
        $found = [];
        if (preg_match_all('/[A-Za-z0-9_\-@!:\/\.\[\]#%,()*+]+/', $text, $m)) {
            foreach ($m[0] as $tok) {
                $found[$tok] = true;
                $t = trim($tok, ".,:;");
                if ($t !== '' && $t !== $tok) {
                    $found[$t] = true;
                }
                $t2 = rtrim(ltrim($t, '('), ')');
                if ($t2 !== '' && $t2 !== $t) {
                    $found[$t2] = true;
                }
            }
        }
        return array_map('strval', array_keys($found));
    }

    /**
     * @param array<int,string> $files
     * @return array<int,string>
     */
    public static function scanFiles(array $files): array
    {
        $all = [];
        foreach ($files as $file) {
            $text = @file_get_contents($file);
            if ($text === false || strlen($text) > 5_000_000) {
                continue;
            }
            foreach (self::candidates($text) as $c) {
                $all[$c] = true;
            }
        }
        return array_map('strval', array_keys($all));
    }

    /**
     * Expand glob patterns such as "templates/**\/*.php" relative to $base.
     * @param array<int,string> $patterns
     * @return array<int,string> absolute file paths
     */
    public static function expand(string $base, array $patterns): array
    {
        $regexes = [];
        foreach ($patterns as $p) {
            $p = str_replace('\\', '/', $p);
            $re = preg_quote($p, '~');
            $re = str_replace(['\*\*/', '\*\*', '\*', '\?'], ['(?:.*/)?', '.*', '[^/]*', '[^/]'], $re);
            $regexes[] = '~^' . $re . '$~';
        }
        $skip = ['node_modules', 'vendor', '.git', 'dist'];
        $files = [];
        $baseReal = realpath($base);
        if ($baseReal === false) {
            return [];
        }
        $walk = static function (string $dir) use (&$walk, $skip, $baseReal, $regexes, &$files): void {
            $names = @scandir($dir);
            if ($names === false) {
                return;
            }
            foreach ($names as $name) {
                if ($name === '.' || $name === '..') {
                    continue;
                }
                $path = $dir . DIRECTORY_SEPARATOR . $name;
                if (is_dir($path)) {
                    if (!in_array($name, $skip, true)) {
                        $walk($path);
                    }
                    continue;
                }
                $rel = ltrim(str_replace('\\', '/', substr($path, strlen($baseReal))), '/');
                foreach ($regexes as $re) {
                    if (preg_match($re, $rel) === 1) {
                        $files[] = $path;
                        break;
                    }
                }
            }
        };
        $walk($baseReal);
        sort($files);
        return $files;
    }
}
