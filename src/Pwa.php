<?php
declare(strict_types=1);

namespace Vx;

/** `php bin/vx pwa [--out=pwa] [--icon=logo.png]`: manifest, service worker, offline page, icons. Same files as `node bin/vx.js pwa`. */
final class Pwa
{
    private const DEF = ['name' => 'My App', 'shortName' => '', 'description' => '', 'startUrl' => '/', 'scope' => '/', 'display' => 'standalone',
        'themeColor' => '#4f46e5', 'backgroundColor' => '#ffffff', 'lang' => 'en', 'version' => '1', 'precache' => ['/'], 'offlinePage' => '/offline.html',
        'queueMethods' => ['POST', 'PUT', 'PATCH', 'DELETE'], 'networkOnly' => ['^/api/auth', '^/logout'], 'shortcuts' => [], 'icon' => ''];

    public static function merge(array $c): array
    {
        $p = array_merge(self::DEF, $c);
        if ($p['shortName'] === '') {
            $p['shortName'] = substr((string)$p['name'], 0, 12);
        }
        return $p;
    }

    private static function json($v, bool $pretty = false): string
    {
        $s = json_encode($v, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | ($pretty ? JSON_PRETTY_PRINT : 0));
        return $pretty ? preg_replace_callback('/^( +)/m', fn($m) => str_repeat(' ', intdiv(strlen($m[1]), 2)), $s) : $s;
    }

    private static function tpl(string $s, array $m): string
    {
        return preg_replace_callback('/\{\{(\w+)\}\}/', fn($x) => $m[$x[1]] ?? $x[0], $s);
    }

    private static function rgb(string $h): array
    {
        $h = ltrim($h, '#');
        if (strlen($h) === 3) {
            $h = $h[0] . $h[0] . $h[1] . $h[1] . $h[2] . $h[2];
        }
        $n = (int)hexdec($h);
        return [($n >> 16) & 255, ($n >> 8) & 255, $n & 255];
    }

    private static function chunk(string $type, string $data): string
    {
        return pack('N', strlen($data)) . $type . $data . pack('N', crc32($type . $data));
    }

    public static function icon(int $n, string $bg, string $fg, bool $maskable): string
    {
        $B = self::rgb($bg);
        $F = self::rgb($fg);
        $rad = $n * 0.22;
        $R = $n * ($maskable ? 0.2 : 0.27);
        $c = $n / 2;
        $raw = '';
        for ($y = 0; $y < $n; $y++) {
            $raw .= "\0";
            for ($x = 0; $x < $n; $x++) {
                $a = 255;
                if (!$maskable) {
                    $dx = max($rad - $x - .5, 0, $x + .5 - ($n - $rad));
                    $dy = max($rad - $y - .5, 0, $y + .5 - ($n - $rad));
                    $a = (int)round(255 * min(1, max(0, $rad - sqrt($dx * $dx + $dy * $dy) + .5)));
                }
                $dd = sqrt(($x + .5 - $c) ** 2 + ($y + .5 - $c) ** 2);
                $t = min(1, max(0, $R - $dd + .5));
                $raw .= chr((int)round($B[0] + ($F[0] - $B[0]) * $t)) . chr((int)round($B[1] + ($F[1] - $B[1]) * $t)) . chr((int)round($B[2] + ($F[2] - $B[2]) * $t)) . chr($a);
            }
        }
        $ihdr = pack('NN', $n, $n) . "\x08\x06\0\0\0";
        return "\x89PNG\r\n\x1a\n" . self::chunk('IHDR', $ihdr) . self::chunk('IDAT', gzcompress($raw, 9)) . self::chunk('IEND', '');
    }

    /** @return string[] paths written */
    public static function build(array $cfg, string $outDir, string $iconPath = ''): array
    {
        $p = self::merge($cfg['pwa'] ?? []);
        $here = dirname(__DIR__) . '/js/pwa';
        $made = [];
        if (!is_dir($outDir . '/icons') && !mkdir($outDir . '/icons', 0775, true)) {
            throw new \RuntimeException("cannot create $outDir/icons");
        }
        $w = function (string $f, string $d) use ($outDir, &$made) {
            file_put_contents($outDir . '/' . $f, $d);
            $made[] = $outDir . '/' . $f;
        };
        $src = $iconPath !== '' ? $iconPath : (string)$p['icon'];
        $big = null;
        if ($src !== '' && is_file($src)) {
            $b = (string)file_get_contents($src);
            if (strlen($b) > 24 && substr($b, 1, 3) === 'PNG') {
                $u = unpack('N2', substr($b, 16, 8));
                if ($u[1] >= 512 && $u[1] === $u[2]) {
                    $big = $b;
                }
            }
        }
        if ($big !== null) {
            $w('icons/icon-512.png', $big);
            $w('icons/icon-maskable-512.png', $big);
            $icons = [['src' => 'icons/icon-512.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any'], ['src' => 'icons/icon-maskable-512.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'maskable']];
        } else {
            $w('icons/icon-192.png', self::icon(192, $p['themeColor'], '#ffffff', false));
            $w('icons/icon-512.png', self::icon(512, $p['themeColor'], '#ffffff', false));
            $w('icons/icon-maskable-512.png', self::icon(512, $p['themeColor'], '#ffffff', true));
            $icons = [['src' => 'icons/icon-192.png', 'sizes' => '192x192', 'type' => 'image/png', 'purpose' => 'any'], ['src' => 'icons/icon-512.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any'], ['src' => 'icons/icon-maskable-512.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'maskable']];
        }
        $man = ['name' => $p['name'], 'short_name' => $p['shortName']];
        if ($p['description'] !== '') {
            $man['description'] = $p['description'];
        }
        $man += ['start_url' => $p['startUrl'], 'scope' => $p['scope'], 'display' => $p['display'], 'theme_color' => $p['themeColor'], 'background_color' => $p['backgroundColor'], 'lang' => $p['lang'], 'icons' => $icons];
        if ($p['shortcuts']) {
            $man['shortcuts'] = $p['shortcuts'];
        }
        $w('manifest.webmanifest', self::json($man, true) . "\n");
        $m = ['NAME' => $p['name'], 'VERSION' => (string)$p['version'], 'PRECACHE' => self::json($p['precache']), 'OFFLINE' => $p['offlinePage'], 'METHODS' => self::json($p['queueMethods']), 'NETWORK_ONLY' => self::json($p['networkOnly']), 'THEME' => $p['themeColor'], 'BG' => $p['backgroundColor'], 'LANG' => $p['lang']];
        $w('sw.js', self::tpl((string)file_get_contents($here . '/sw.tpl.js'), $m));
        $w('offline.html', self::tpl((string)file_get_contents($here . '/offline.tpl.html'), $m));
        $w('pwa-snippet.html', "<!-- paste inside <head> -->\n<link rel=\"manifest\" href=\"/manifest.webmanifest\">\n<meta name=\"theme-color\" content=\"" . $p['themeColor'] . "\">\n<meta name=\"mobile-web-app-capable\" content=\"yes\">\n<meta name=\"apple-mobile-web-app-capable\" content=\"yes\">\n<link rel=\"apple-touch-icon\" href=\"/icons/icon-192.png\">\n\n<!-- on <html> or <body>: registers the worker -->\n<html data-vx-sw=\"/sw.js\">\n\n<!-- anywhere in the page -->\n<div data-vx-offline hidden>You are offline. Changes are saved and will sync later.</div>\n<button data-vx-install hidden>Install app</button>\n");
        return $made;
    }
}
