<?php
declare(strict_types=1);

/**
 * vx.php - drop-in helper for plain PHP projects (no Composer, no framework, no command line).
 *
 *   <?php require __DIR__ . '/vx-css/vx.php'; ?>
 *   <head> <?= vx_css() ?> </head>
 *   ...
 *   <?= vx_js('ui', 'pro') ?>        // optional behaviours and pro components, before </body>
 *
 * vx_css() prints the <link> tag for the stylesheet. While you develop (localhost, *.test, *.local, or VX_DEV=1) it
 * checks your pages and rebuilds the CSS by itself when one changed. On a live site it only prints the link.
 *
 * Options (call before vx_css, all optional):
 *   vx_config([
 *     'dev'     => true|false,              default: automatic (local host names = true)
 *     'scan'    => ['*.php', '*.html'],     globs relative to 'root'; default: php/html/phtml/twig/js/vue files
 *     'root'    => __DIR__,                 the folder to scan; default: the folder that contains vx-css/
 *     'output'  => 'dist/vx.css',           where the CSS is written, relative to the vx-css folder (or absolute)
 *     'url'     => '/vx-css/dist/vx.css',   public URL of the CSS; default: worked out from DOCUMENT_ROOT
 *     'hash'    => false,                   true: write vx-<hash>.css and a manifest (best long-term caching)
 *     'config'  => '/path/vx.config.json',  custom theme / tokens; default: vx.config.json next to vx.php
 *   ]);
 */

if (!defined('VX_HELPER_LOADED')) {
    define('VX_HELPER_LOADED', true);

    spl_autoload_register(static function (string $class): void {
        if (strncmp($class, 'Vx\\', 3) === 0) {
            $file = __DIR__ . '/src/' . str_replace('\\', '/', substr($class, 3)) . '.php';
            if (is_file($file)) {
                require $file;
            }
        }
    });

    /** @param array<string,mixed>|null $set */
    function vx_config(?array $set = null): array
    {
        static $cfg = null;
        if ($cfg === null) {
            $host = strtolower((string)($_SERVER['SERVER_NAME'] ?? $_SERVER['HTTP_HOST'] ?? ''));
            $host = preg_replace('/:\d+$/', '', $host) ?? $host;
            $local = $host === '' || $host === 'localhost' || $host === '127.0.0.1' || $host === '[::1]'
                || (bool)preg_match('/\.(test|local|localhost)$/', $host);
            $cfg = [
                'dev' => (getenv('VX_DEV') === '1') || (getenv('VX_DEV') !== '0' && $local),
                'root' => dirname(__DIR__),
                'scan' => ['**/*.php', '**/*.phtml', '**/*.html', '**/*.htm', '**/*.twig', '**/*.js', '**/*.vue', '**/*.jsx', '**/*.tsx'],
                'output' => 'dist/vx.css',
                'url' => null,
                'hash' => false,
                'config' => null,
                'input' => null,   // your own stylesheet: a file with @import "vx-css" and your CSS (default: input.css in 'root')
                'bundles' => [],   // ready-made themes to include, e.g. ['ocean', 'forest'] or 'all' (same as @theme in input.css)
                'inject' => true,  // vx_auto() adds the tags by itself; false = you print vx_css() / vx_js() yourself
                'check_every' => 1,
            ];
        }
        if ($set !== null) {
            $cfg = array_merge($cfg, $set);
        }
        return $cfg;
    }

    function vx_abs(string $p, string $base): string
    {
        return preg_match('~^([A-Za-z]:[\\\\/]|/)~', $p) === 1 ? $p : rtrim($base, '/\\') . DIRECTORY_SEPARATOR . $p;
    }

    function vx_engine(): \Vx\Engine
    {
        static $e = null;
        if ($e === null) {
            $c = vx_config();
            $conf = $c['config'] ?? null;
            if ($conf === null) {
                $conf = is_file(dirname(__DIR__) . '/vx.config.json') ? dirname(__DIR__) . '/vx.config.json' : __DIR__ . '/vx.config.json';
            }
            $e = \Vx\Engine::fromFile((string)$conf);
            $e->useBundles(is_string($c['bundles'] ?? null) ? (preg_split('/[\s,]+/', $c['bundles'], -1, PREG_SPLIT_NO_EMPTY) ?: []) : (array)($c['bundles'] ?? []));
            if (($in = vx_input_file()) !== null) {
                $e->useBundles(vx_input_parse((string)file_get_contents($in))['themes']);
            }
            foreach ($e->unknownBundles() as $bad) {
                error_log('vx: unknown theme "' . $bad . '" (see themes/bundles.json for the names)');
            }
        }
        return $e;
    }

    /** Your own stylesheet (the same input.css the npm route uses), or null when there is none. */
    function vx_input_file(): ?string
    {
        $c = vx_config();
        $f = (string)($c['input'] ?? '');
        $abs = $f === '' ? rtrim((string)$c['root'], '/\\') . DIRECTORY_SEPARATOR . 'input.css' : vx_abs($f, (string)$c['root']);
        return is_file($abs) ? $abs : null;
    }

    /**
     * Splits an input stylesheet into its @source / @theme lines and the rest. Same rules as the Node tools:
     *   @import "vx-css";  is replaced by the generated stylesheet;  @source "dir";  @source not "dir";  @theme ocean forest;
     * @return array{include:list<string>,exclude:list<string>,themes:list<string>,hasImport:bool,rest:string}
     */
    function vx_input_parse(string $text): array
    {
        $include = [];
        $exclude = [];
        $rest = preg_replace_callback('/^[ \t]*@source\s+(not\s+)?(["\'])(.+?)\2\s*;?[ \t]*\r?\n?/m', static function (array $m) use (&$include, &$exclude): string {
            if ($m[1] !== '') {
                $exclude[] = $m[3];
            } else {
                $include[] = $m[3];
            }
            return '';
        }, $text) ?? $text;
        $themes = [];
        $rest = preg_replace_callback('/^[ \t]*@theme[ \t]+([A-Za-z0-9_\-, \t]+?)[ \t]*(?:;|(?=\r?\n|\z))[ \t]*\r?\n?/m', static function (array $m) use (&$themes): string {
            foreach (preg_split('/[\s,]+/', $m[1], -1, PREG_SPLIT_NO_EMPTY) ?: [] as $n) {
                $themes[] = $n;
            }
            return '';
        }, $rest) ?? $rest;
        $count = 0;
        $rest = preg_replace('/^[ \t]*@import\s+(?:url\()?(["\'])vx-css\1\)?\s*;?[ \t]*(?:\r?\n|$)/m', "\0VX\0\n", $rest, 1, $count) ?? $rest;
        return ['include' => $include, 'exclude' => $exclude, 'themes' => $themes, 'hasImport' => $count > 0, 'rest' => $rest];
    }

    /** Files that make up your site, never the framework folder itself. */
    function vx_files(): array
    {
        $c = vx_config();
        $patterns = (array)$c['scan'];
        $exclude = [];
        $in = vx_input_file();
        if ($in !== null) {
            $parsed = vx_input_parse((string)file_get_contents($in));
            $root = realpath((string)$c['root']) ?: (string)$c['root'];
            $inDir = dirname($in);
            $toRel = static function (string $p) use ($root, $inDir): ?string {
                $abs = realpath(preg_match('~^([A-Za-z]:[\\\\/]|/)~', $p) === 1 ? $p : $inDir . DIRECTORY_SEPARATOR . $p);
                if ($abs === false || strncmp($abs, $root . DIRECTORY_SEPARATOR, strlen($root) + 1) !== 0) {
                    return null; // only folders inside the project can be added on the PHP side
                }
                return ltrim(str_replace('\\', '/', substr($abs, strlen($root))), '/');
            };
            foreach ($parsed['include'] as $p) {
                $rel = $toRel($p);
                if ($rel !== null) {
                    $patterns[] = is_dir($root . '/' . $rel) ? $rel . '/**/*' : $rel;
                }
            }
            foreach ($parsed['exclude'] as $p) {
                $rel = $toRel($p);
                if ($rel !== null) {
                    $exclude[] = $root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
                }
            }
        }
        $files = \Vx\Scanner::expand((string)$c['root'], $patterns);
        $self = realpath(__DIR__) ?: __DIR__;
        return array_values(array_filter($files, static function (string $f) use ($self, $exclude): bool {
            $r = realpath($f) ?: $f;
            if (strncmp($r, $self . DIRECTORY_SEPARATOR, strlen($self) + 1) === 0) {
                return false;
            }
            foreach ($exclude as $e) {
                if ($r === $e || strncmp($r, $e . DIRECTORY_SEPARATOR, strlen($e) + 1) === 0) {
                    return false;
                }
            }
            return true;
        }));
    }

    function vx_public_url(string $file): string
    {
        $c = vx_config();
        if (!empty($c['url']) && !($c['hash'] ?? false)) {
            $u = (string)$c['url'];
            // 'url' is the address of the CSS file. Other files in the same folder (the .js parts) live next to it.
            if (strtolower(pathinfo($file, PATHINFO_EXTENSION)) === 'css') {
                return $u;
            }
            $cut = strpos($u, '?');
            $path = $cut === false ? $u : substr($u, 0, $cut);
            $slash = strrpos($path, '/');
            return ($slash === false ? '' : substr($path, 0, $slash)) . '/' . basename($file);
        }
        $doc = realpath((string)($_SERVER['DOCUMENT_ROOT'] ?? '')) ?: '';
        $real = realpath($file) ?: $file;
        if ($doc !== '' && strncmp($real, $doc, strlen($doc)) === 0) {
            return '/' . ltrim(str_replace('\\', '/', substr($real, strlen($doc))), '/');
        }
        $fallback = rtrim((string)($c['url'] ?? ''), '/');
        return $fallback !== '' ? $fallback . '/' . basename($file) : '/' . ltrim(str_replace('\\', '/', $file), '/');
    }

    /** Fingerprint of everything the stylesheet is built from; changes when any of it is edited, replaced or updated. */
    function vx_signature(): string
    {
        $c = vx_config();
        $files = vx_files();
        if (($in = vx_input_file()) !== null) {
            $files[] = $in;
        }
        if (!empty($c['config'])) {
            $files[] = (string)$c['config'];
        }
        $pkg = __DIR__;
        foreach (['/vx.php', '/vx.config.json', '/rules/rules.json', '/themes/bundles.json', '/themes/base-dark.json'] as $f) {
            $files[] = $pkg . $f;
        }
        foreach (array_merge(glob($pkg . '/src/*.php') ?: [], glob($pkg . '/css/*.css') ?: []) as $f) {
            $files[] = $f;
        }
        clearstatcache();
        $parts = [];
        foreach (array_unique($files) as $f) {
            $parts[] = $f . '|' . (is_file($f) ? filemtime($f) . '|' . filesize($f) : '-');
        }
        sort($parts);
        return sha1(implode("\n", $parts));
    }

    /** Builds the stylesheet when it is missing, or (dev only) older than any of your pages. Returns the CSS file path. */
    function vx_build(bool $force = false): string
    {
        $c = vx_config();
        $out = vx_abs((string)$c['output'], __DIR__);
        $dir = dirname($out);
        $manifest = $dir . DIRECTORY_SEPARATOR . 'vx-manifest.json';

        $current = $out;
        if ($c['hash']) {
            $m = is_file($manifest) ? json_decode((string)file_get_contents($manifest), true) : null;
            $current = is_array($m) && isset($m['file']) ? $dir . DIRECTORY_SEPARATOR . $m['file'] : '';
        }
        $have = $current !== '' && is_file($current);

        $stale = !$have || $force;
        if (!$stale && $c['dev']) {
            // look at your pages at most every few seconds, not on every single request
            $stamp = $dir . DIRECTORY_SEPARATOR . '.vx-checked';
            clearstatcache();
            if (!is_file($stamp) || time() - (int)filemtime($stamp) >= (int)$c['check_every']) {
                // a fingerprint (path, time, size) of your pages, input.css, vx.config.json and the vx-css files:
                // a changed, replaced or updated file is noticed even when its time is older than the last build
                $sigFile = $dir . DIRECTORY_SEPARATOR . '.vx-sig';
                if (!is_file($sigFile) || (string)@file_get_contents($sigFile) !== vx_signature()) {
                    $stale = true;
                }
                @touch($stamp);
            }
        }
        if (!$stale) {
            return $current;
        }

        try {
            if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
                throw new RuntimeException("cannot create $dir");
            }
            $vx = vx_engine();
            $css = vx_with_input($vx->build(\Vx\Scanner::scanFiles(vx_files()), true));
            if ($c['hash']) {
                $name = \Vx\Cache::write($dir, $css);
                file_put_contents($manifest, json_encode(['file' => $name, 'built' => date('c')]));
                @file_put_contents($dir . DIRECTORY_SEPARATOR . '.vx-sig', vx_signature());
                return $dir . DIRECTORY_SEPARATOR . $name;
            }
            $tmp = $out . '.tmp' . getmypid();
            if (file_put_contents($tmp, $css) === false || !@rename($tmp, $out)) {
                @unlink($tmp);
                throw new RuntimeException("cannot write $out");
            }
            @file_put_contents($dir . DIRECTORY_SEPARATOR . '.vx-sig', vx_signature());
            return $out;
        } catch (Throwable $e) {
            error_log('vx-css: ' . $e->getMessage() . ' (is the folder writable by PHP?)');
            // never break the page: fall back to the file that is already there, or the big prebuilt one
            if ($have) {
                return $current;
            }
            foreach ([__DIR__ . '/dist/vx.min.css', __DIR__ . '/dist/vx.full.min.css'] as $fallback) {
                if (is_file($fallback)) {
                    return $fallback;
                }
            }
            error_log('vx-css: ' . $e->getMessage());
            return $out;
        }
    }

    /** Puts the generated stylesheet where @import "vx-css" is in your input file and keeps your own CSS. */
    function vx_with_input(string $generated): string
    {
        $in = vx_input_file();
        if ($in === null) {
            return $generated;
        }
        $parsed = vx_input_parse((string)file_get_contents($in));
        if ($parsed['hasImport']) {
            return str_replace("\0VX\0", $generated, $parsed['rest']);
        }
        return $generated . "\n" . $parsed['rest'];
    }

    function vx_css_url(): string
    {
        $file = vx_build();
        $url = vx_public_url($file);
        $v = is_file($file) ? (int)filemtime($file) : 0;
        $c = vx_config();
        return $c['hash'] ? $url : $url . '?v=' . $v;
    }

    /** The <link> tag. */
    function vx_css(): string
    {
        $c = vx_config();
        $file = vx_build();
        $dir = realpath(dirname(vx_abs((string)$c['output'], __DIR__))) ?: dirname(vx_abs((string)$c['output'], __DIR__));
        $real = realpath($file) ?: $file;
        if (!$c['hash'] && is_file($file) && strncmp($real, $dir . DIRECTORY_SEPARATOR, strlen($dir) + 1) !== 0) {
            // the public folder could not be written, so the prebuilt stylesheet from the package is sent inline
            return '<style data-vx-fallback>' . file_get_contents($file) . '</style>';
        }
        return '<link rel="stylesheet" href="' . htmlspecialchars(vx_css_url(), ENT_QUOTES) . '">';
    }

    /** <script> tags for the optional parts: vx_js('ui'), vx_js('ui', 'pro'), vx_js('runtime'). */
    function vx_js(string ...$parts): string
    {
        $c = vx_config();
        $dist = dirname(vx_abs((string)$c['output'], __DIR__));
        $out = '';
        foreach ($parts ?: ['ui'] as $p) {
            $file = vx_publish_js($p, $dist);
            if ($file === '' || !is_file($file)) {
                continue;
            }
            $src = vx_public_url($file) . '?v=' . (int)filemtime($file);
            $out .= '<script src="' . htmlspecialchars($src, ENT_QUOTES) . '" defer></script>' . "\n";
        }
        return $out;
    }

    /**
     * Makes sure vx.<part>.js sits next to the CSS (so it is public), copying the minified build from the package.
     * Returns the path of the published file, or '' when this part does not exist.
     */
    function vx_publish_js(string $part, string $dist): string
    {
        if (!preg_match('/^[a-z]+$/', $part)) {
            return '';
        }
        $dest = $dist . DIRECTORY_SEPARATOR . 'vx.' . $part . '.js';
        foreach ([__DIR__ . "/dist/vx.$part.min.js", __DIR__ . "/dist/vx.$part.js", __DIR__ . "/js/vx-$part.js"] as $src) {
            if (!is_file($src)) {
                continue;
            }
            if (!is_file($dest) || filemtime($src) > filemtime($dest) || filesize($src) !== filesize($dest)) {
                if (!is_dir($dist)) {
                    @mkdir($dist, 0775, true);
                }
                @copy($src, $dest);
            }
            return is_file($dest) ? $dest : '';
        }
        return is_file($dest) ? $dest : '';
    }

    /**
     * Adds the stylesheet link before </head> and the scripts before </body>. Pages that already print the tags
     * (vx_css() / vx_js()) are left alone. Returns the page unchanged when it is not a full HTML page.
     */
    function vx_inject(string $html): string
    {
        if ($html === '' || stripos($html, '</head>') === false) {
            return $html;
        }
        $url = vx_css_url();
        $bare = (string)strtok($url, '?');
        $out = $html;
        if ($bare === '' || strpos($html, $bare) === false) {
            $pos = stripos($out, '</head>');
            $out = substr($out, 0, $pos) . vx_css() . "\n" . substr($out, $pos);
        }
        $parts = ['ui'];
        // the pro file is only added when the page uses a behaviour that lives there
        if (preg_match('/data-vx-(?!collapse|dark|dropdown|modal|tab|theme|toast|accordion|panel)[a-z]/i', $html)) {
            $parts[] = 'pro';
        }
        $tags = '';
        foreach ($parts as $p) {
            $file = vx_publish_js($p, dirname(vx_abs((string)vx_config()['output'], __DIR__)));
            if ($file === '') {
                continue;
            }
            $src = vx_public_url($file);
            if (strpos($html, $src) !== false) {
                continue;
            }
            $tags .= '<script src="' . htmlspecialchars($src . '?v=' . (int)filemtime($file), ENT_QUOTES) . '" defer></script>' . "\n";
        }
        if ($tags !== '') {
            $pos = strripos($out, '</body>');
            $out = $pos === false ? $out . $tags : substr($out, 0, $pos) . $tags . substr($out, $pos);
        }
        return $out;
    }

    /**
     * Zero-edit mode for plain PHP: call vx_auto() once at the top (or load vx-auto.php with auto_prepend_file).
     * Every HTML page that follows gets the CSS and JS tags added by itself.
     */
    /** True unless you turned the automatic tags off ('inject' => false, "inject": false in vx.config.json, or VX_INJECT=0). */
    function vx_injecting(): bool
    {
        return (bool)(vx_config()['inject'] ?? true) && getenv('VX_INJECT') !== '0';
    }

    function vx_auto(array $set = []): void
    {
        if ($set) {
            vx_config($set);
        }
        if (PHP_SAPI === 'cli' || defined('VX_AUTO_ON') || !vx_injecting()) {
            return;
        }
        define('VX_AUTO_ON', true);
        ob_start(static function (string $buf): string {
            foreach (headers_list() as $h) {
                if (stripos($h, 'content-type:') === 0 && stripos($h, 'html') === false) {
                    return $buf;
                }
            }
            try {
                return vx_inject($buf);
            } catch (Throwable $e) {
                error_log('vx-css: ' . $e->getMessage());
                return $buf;
            }
        });
    }
}
