<?php
declare(strict_types=1);

namespace Vx;

/**
 * The vx-css engine: scanner -> parser -> generator -> optimiser -> cache.
 *
 *   $vx  = \Vx\Engine::fromFile(__DIR__ . '/vx.config.json');
 *   $css = $vx->build(['p-4', 'md:hover:bg-primary/50']);
 */
final class Engine
{
    public const VERSION = '0.4.0';

    public array $config;
    public string $root;
    public Rules $rules;
    public Tokens $tokens;
    private Parser $parser;
    private Generator $generator;
    /** @var list<string> theme bundles switched on from input.css (@theme) */
    private array $extraBundles = [];

    public function __construct(array $config, string $root)
    {
        $this->config = $config + [
            'content' => [], 'output' => 'dist/vx.css', 'minify' => false, 'layers' => true,
            'darkMode' => 'class', 'classPrefix' => '', 'safelist' => [], 'bundles' => [], 'rules' => 'rules/rules.json', 'css' => 'css',
        ];
        $this->root = rtrim($root, '/\\');
        $this->rules = Rules::fromFile($this->res((string)$this->config['rules']));
        $this->tokens = new Tokens($this->config['theme'] ?? [], $this->rules->scales);
        $this->parser = new Parser($this->rules, $this->tokens, (string)$this->config['darkMode'], (string)$this->config['classPrefix']);
        $this->generator = new Generator($this->rules);
    }

    public static function fromFile(string $configPath): self
    {
        $json = @file_get_contents($configPath);
        if ($json === false) {
            throw new \RuntimeException("Cannot read config: $configPath");
        }
        $config = json_decode($json, true);
        if (!is_array($config)) {
            throw new \RuntimeException("Invalid JSON in config: $configPath");
        }
        $dir = dirname(realpath($configPath) ?: $configPath);
        $own = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'vx.config.json';
        if (is_file($own) && realpath($own) !== realpath($configPath)) {
            // Your file only needs the tokens you change: the theme is merged over the built-in one
            // (lists such as a font size [size, line-height] are replaced as a whole).
            $base = json_decode((string)@file_get_contents($own), true);
            if (is_array($base) && isset($base['theme']) && is_array($base['theme'])) {
                $config['theme'] = self::mergeTheme($base['theme'], is_array($config['theme'] ?? null) ? $config['theme'] : []);
            }
        }
        return new self($config, $dir);
    }

    /** Objects merge key by key, everything else (numbers, strings, lists) from $over replaces the base value. */
    private static function mergeTheme(array $base, array $over): array
    {
        foreach ($over as $k => $v) {
            if (is_array($v) && isset($base[$k]) && is_array($base[$k]) && !array_is_list($v) && !array_is_list($base[$k])) {
                $base[$k] = self::mergeTheme($base[$k], $v);
            } else {
                $base[$k] = $v;
            }
        }
        return $base;
    }

    /** A framework file (rules, css, js): the project folder first, then the vx-css folder itself. */
    public function res(string $rel): string
    {
        $a = $this->path($rel);
        if (file_exists($a)) {
            return $a;
        }
        $b = dirname(__DIR__) . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
        return file_exists($b) ? $b : $a;
    }

    public function path(string $rel): string
    {
        if (preg_match('~^([A-Za-z]:[\\\\/]|/)~', $rel) === 1) {
            return $rel;
        }
        return $this->root . DIRECTORY_SEPARATOR . $rel;
    }

    /** Utility CSS only (@layer vx.utilities + keyframes) for the given class names. */
    public function utilities(array $classes, ?bool $minify = null, ?bool $layers = null): string
    {
        $entries = [];
        foreach (array_unique(array_merge($classes, (array)$this->config['safelist'])) as $cls) {
            $e = $this->parser->parse((string)$cls);
            if ($e !== null) {
                $entries[] = $e;
            }
        }
        return $this->generator->render($entries, $minify ?? (bool)$this->config['minify'], $layers ?? (bool)$this->config['layers']);
    }

    /** Switch on more theme bundles (names, or "all"). Same as the "bundles" config key; used for `@theme` in input.css. */
    public function useBundles(array $names): void
    {
        foreach ($names as $n) {
            $n = trim((string)$n);
            if ($n !== '' && !in_array($n, $this->extraBundles, true)) {
                $this->extraBundles[] = $n;
            }
        }
    }

    /** Every ready-made bundle: name => section (colours, dark colours, label, family). */
    public function bundleLibrary(): array
    {
        static $cache = [];
        $file = $this->res('themes/bundles.json');
        if (!isset($cache[$file])) {
            $j = json_decode((string)@file_get_contents($file), true);
            $cache[$file] = is_array($j) && isset($j['bundles']) && is_array($j['bundles']) ? $j['bundles'] : [];
        }
        return $cache[$file];
    }

    /** @return list<string> the bundle names that are switched on ("bundles" in the config plus @theme lines) */
    private function wantedBundles(): array
    {
        $cfg = $this->config['bundles'] ?? [];
        if (is_string($cfg)) {
            $cfg = preg_split('/[\s,]+/', $cfg, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        }
        $want = [];
        foreach (array_merge((array)$cfg, $this->extraBundles) as $n) {
            $n = trim((string)$n);
            if ($n !== '') {
                $want[] = $n;
            }
        }
        return $want;
    }

    /** The bundles that are switched on, in the order of the library. @return array<string,array> */
    public function themeBundles(): array
    {
        $want = $this->wantedBundles();
        $lib = $this->bundleLibrary();
        $all = in_array('all', $want, true);
        $out = [];
        foreach ($lib as $name => $section) {
            if ($all || in_array($name, $want, true)) {
                $out[$name] = $section;
            }
        }
        return $out;
    }

    /** @return list<string> asked-for names that are neither a bundle nor a theme of your own */
    public function unknownBundles(): array
    {
        $lib = $this->bundleLibrary();
        $own = (array)($this->config['theme']['themes'] ?? []);
        $bad = [];
        foreach ($this->wantedBundles() as $n) {
            if ($n !== 'all' && !isset($lib[$n]) && !isset($own[$n])) {
                $bad[] = $n;
            }
        }
        return $bad;
    }

    /** Variables (tokens + themes), base reset and component classes, layered. */
    public function staticCss(?bool $minify = null): string
    {
        $minify = $minify ?? (bool)$this->config['minify'];
        $layers = (bool)$this->config['layers'];
        $sep = $minify ? '' : "\n";
        $dir = $this->res((string)$this->config['css']);
        $base = (string)@file_get_contents($dir . DIRECTORY_SEPARATOR . 'base.css');
        $components = (string)@file_get_contents($dir . DIRECTORY_SEPARATOR . 'components.css')
            . (string)@file_get_contents($dir . DIRECTORY_SEPARATOR . 'pro.css');
        if ($minify) {
            $base = Minifier::css($base);
            $components = Minifier::css($components);
        }
        $vars = $this->tokens->cssVars((string)$this->config['darkMode'], $minify, $this->themeBundles());
        if ($layers) {
            return '@layer vx.base,vx.components,vx.utilities;' . $sep
                . '@layer vx.base{' . $sep . $vars . $base . $sep . '}' . $sep
                . '@layer vx.components{' . $sep . $components . $sep . '}' . $sep;
        }
        return $vars . $base . $sep . $components . $sep;
    }

    /** The complete stylesheet for a set of classes. */
    public function build(array $classes, ?bool $minify = null): string
    {
        $minify = $minify ?? (bool)$this->config['minify'];
        $css = $this->staticCss($minify) . $this->utilities($classes, $minify);
        if ($minify) {
            return $css;
        }
        return '/* vx-css ' . self::VERSION . ' */' . "\n" . $css;
    }

    /** Generate for raw text (HTML, a template, a page body stored in a database...). */
    public function buildFromText(string $text, ?bool $minify = null): string
    {
        return $this->build(Scanner::candidates($text), $minify);
    }

    /** @return array<int,string> files matched by the "content" globs */
    public function contentFiles(): array
    {
        return Scanner::expand($this->root, (array)$this->config['content']);
    }

    /** @return array<int,string> all class candidates found in the content files */
    public function scanContent(): array
    {
        return Scanner::scanFiles($this->contentFiles());
    }

    /** Pretty CSS for a space separated class list (used by `vx css`). */
    public function explain(string $classList): string
    {
        $classes = preg_split('/\s+/', trim($classList), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $bad = [];
        foreach ($classes as $c) {
            if ($this->parser->parse($c) === null) {
                $bad[] = $c;
            }
        }
        $css = $this->utilities($classes, false, false);
        if ($bad) {
            $css .= '/* not recognised: ' . implode(' ', $bad) . ' */' . "\n";
        }
        return $css;
    }

    /** @return array<int,string> the classes the "full" stylesheet is built from */
    public function commonClasses(): array
    {
        return Enumerator::classes($this->rules, $this->tokens, (array)($this->config['theme']['breakpoints'] ?? []));
    }

    /** The self-contained browser runtime (dist/vx.runtime.js). */
    public function runtimeJs(): string
    {
        $dir = $this->res('js') . DIRECTORY_SEPARATOR;
        $core = (string)file_get_contents($dir . 'vx-core.js');
        $runtime = (string)file_get_contents($dir . 'vx-runtime.js');
        $payload = [
            'rules' => $this->rules->data,
            'theme' => $this->tokens->theme,
            'baseCss' => $this->staticCss(true),
            'darkMode' => $this->config['darkMode'],
            'classPrefix' => $this->config['classPrefix'],
            'layers' => (bool)$this->config['layers'],
            'version' => self::VERSION,
        ];
        $json = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        return "/* vx-css runtime " . self::VERSION . " - generated by `vx build`, do not edit */\n"
            . "(function(root){\n" . $core . "\n" . $runtime . "\nroot.VX.configure(" . $json . ");\n})(typeof window!=='undefined'?window:globalThis);\n";
    }

    /**
     * Platform hook: regenerate the CSS for a set of page bodies and store it as a hashed file.
     * Call it on page save, plugin activation, theme change and core update.
     *
     * @param array<int,string> $texts page / plugin / theme markup
     * @return string file name inside $outDir, e.g. vx-a81f3c2e.css
     */
    public function regenerate(array $texts, string $outDir): string
    {
        $classes = [];
        foreach ($texts as $t) {
            foreach (Scanner::candidates($t) as $c) {
                $classes[$c] = true;
            }
        }
        $css = $this->build(array_map('strval', array_keys($classes)), true);
        return Cache::write($outDir, $css);
    }
}
