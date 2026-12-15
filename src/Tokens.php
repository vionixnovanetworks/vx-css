<?php
declare(strict_types=1);

namespace Vx;

/** Design tokens (the "theme" section of vx.config.json) and the CSS variables made from them. */
final class Tokens
{
    public array $theme;
    private array $scales;

    /** @param array<string,string> $scales scale name => css variable prefix (from rules.json) */
    public function __construct(array $theme, array $scales)
    {
        $this->theme = $theme;
        $this->scales = $scales;
    }

    public function has(string $scale, string $key): bool
    {
        return isset($this->theme[$scale]) && is_array($this->theme[$scale])
            && array_key_exists($key, $this->theme[$scale]);
    }

    public function get(string $scale, string $key)
    {
        return $this->theme[$scale][$key] ?? null;
    }

    /** Name of the CSS variable that holds a scale entry, e.g. --vx-text-lg */
    public function varName(string $scale, string $key): string
    {
        return '--vx-' . $this->scales[$scale] . '-' . $key;
    }

    /** Declarations ("--vx-x:y;...") for one token section (the theme itself or one named theme). */
    private function declarations(array $section): string
    {
        $out = '';
        if (isset($section['space'])) {
            $out .= '--vx-space:' . $section['space'] . ';';
        }
        foreach ($this->scales as $scale => $prefix) {
            if (!isset($section[$scale]) || !is_array($section[$scale])) {
                continue;
            }
            foreach ($section[$scale] as $key => $val) {
                $name = '--vx-' . $prefix . '-' . $key;
                if (is_array($val)) {
                    $out .= $name . ':' . $val[0] . ';';
                    if (isset($val[1])) {
                        $out .= $name . '--lh:' . $val[1] . ';';
                    }
                } else {
                    $out .= $name . ':' . $val . ';';
                }
            }
        }
        return $out;
    }

    /**
     * The full variable stylesheet: :root, the dark theme and every named theme.
     * A named theme may carry its own "dark" section (its dark-mode colours); bundles from themes/bundles.json come in $extra.
     * @param array<string,array> $extra ready-made theme bundles that are switched on (names already in the config win)
     */
    public function cssVars(string $darkMode, bool $minify, array $extra = []): string
    {
        $sep = $minify ? '' : "\n";
        $root = $this->theme;
        unset($root['themes']);
        $css = ':root{color-scheme:light;' . $this->declarations($root) . '}' . $sep;
        $themes = $this->theme['themes'] ?? [];
        foreach ($extra as $name => $section) {
            if (!isset($themes[$name])) {
                $themes[$name] = $section;
            }
        }
        foreach ($themes as $name => $section) {
            $decl = $this->declarations($section);
            if ($name === 'dark') {
                if ($darkMode === 'media') {
                    $css .= '@media (prefers-color-scheme:dark){:root{color-scheme:dark;' . $decl . '}}' . $sep;
                } else {
                    $css .= '.dark,[data-theme=dark]{color-scheme:dark;' . $decl . '}' . $sep;
                }
                continue;
            }
            $css .= '[data-theme=' . $name . ']{' . $decl . '}' . $sep;
            $dark = isset($section['dark']) && is_array($section['dark']) ? $this->declarations($section['dark']) : '';
            if ($dark !== '') {
                if ($darkMode === 'media') {
                    $css .= '@media (prefers-color-scheme:dark){[data-theme=' . $name . ']{color-scheme:dark;' . $dark . '}}' . $sep;
                } else {
                    $css .= '.dark[data-theme=' . $name . '],.dark [data-theme=' . $name . '],[data-theme=' . $name . '] .dark{color-scheme:dark;' . $dark . '}' . $sep;
                }
            }
        }
        return $css;
    }
}
