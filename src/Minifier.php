<?php
declare(strict_types=1);

namespace Vx;

/** Small, safe CSS minifier for the hand-written base and component files. */
final class Minifier
{
    public static function css(string $css): string
    {
        $css = preg_replace('~/\*.*?\*/~s', '', $css) ?? $css;
        $css = preg_replace('/\s+/', ' ', $css) ?? $css;
        $css = preg_replace('/\s*([{};,])\s*/', '$1', $css) ?? $css;
        $css = preg_replace('/:\s+/', ':', $css) ?? $css;
        $css = str_replace(';}', '}', $css);
        return trim($css);
    }
}
