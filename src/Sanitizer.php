<?php
declare(strict_types=1);

namespace Vx;

/**
 * Validates arbitrary values such as w-[37px] or bg-[#ff0000].
 *
 * Class names can come from user-edited content, so nothing that could break out of a
 * declaration or load a resource is ever allowed through. The JS engine (js/vx-core.js)
 * implements exactly the same checks.
 */
final class Sanitizer
{
    /** Functions allowed inside arbitrary values. */
    public const FUNCS = [
        'calc', 'min', 'max', 'clamp', 'var', 'rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch',
        'oklab', 'oklch', 'color-mix', 'minmax', 'repeat', 'fit-content', 'cubic-bezier',
    ];

    public const COLOR_FUNCS = ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color-mix', 'var'];
    public const LENGTH_FUNCS = ['calc', 'min', 'max', 'clamp', 'var'];

    public const UNITS = 'px|rem|em|%|vh|vw|vmin|vmax|svh|dvh|lvh|svw|dvw|lvw|ch|ex|cqw|cqh|fr|deg|s|ms';

    /** Generic safety check: charset, no comments, whitelisted functions, balanced brackets. */
    public static function isSafe(string $v): bool
    {
        $n = strlen($v);
        if ($n === 0 || $n > 200) {
            return false;
        }
        if (preg_match('/^[A-Za-z0-9#%.,+\-*\/() ]+$/', $v) !== 1) {
            return false;
        }
        if (strpos($v, '/*') !== false || strpos($v, '*/') !== false) {
            return false;
        }
        if (preg_match_all('/([A-Za-z-]*)\(/', $v, $m)) {
            foreach ($m[1] as $fn) {
                if (!in_array($fn, self::FUNCS, true)) {
                    return false;
                }
            }
        }
        $depth = 0;
        for ($i = 0; $i < $n; $i++) {
            $c = $v[$i];
            if ($c === '(') {
                $depth++;
            } elseif ($c === ')') {
                $depth--;
                if ($depth < 0) {
                    return false;
                }
            }
        }
        if ($depth !== 0) {
            return false;
        }
        if (preg_match_all('/var\(([^)]{0,2})/', $v, $m2)) {
            foreach ($m2[1] as $x) {
                if (substr($x, 0, 2) !== '--') {
                    return false;
                }
            }
        }
        return true;
    }

    /** True when $v looks like fn(...) for one of the named functions. */
    public static function isFn(string $v, array $names): bool
    {
        if (preg_match('/^([A-Za-z-]+)\(/', $v, $m) !== 1) {
            return false;
        }
        return in_array($m[1], $names, true) && substr($v, -1) === ')';
    }

    /** Does $v look like a value of the given kind (length, color, number, percentage, any)? */
    public static function kindOk(string $kind, string $v): bool
    {
        switch ($kind) {
            case 'any':
                return true;
            case 'length':
                return preg_match('/^-?([0-9]+\.?[0-9]*|\.[0-9]+)(' . self::UNITS . ')?$/', $v) === 1
                    || self::isFn($v, self::LENGTH_FUNCS);
            case 'color':
                return preg_match('/^#[0-9a-fA-F]{3,8}$/', $v) === 1
                    || $v === 'transparent' || $v === 'currentColor' || $v === 'currentcolor'
                    || self::isFn($v, self::COLOR_FUNCS);
            case 'number':
                return preg_match('/^-?([0-9]+\.?[0-9]*|\.[0-9]+)$/', $v) === 1
                    || self::isFn($v, ['var', 'calc']);
            case 'percentage':
                return preg_match('/^[0-9]+(\.[0-9]+)?%$/', $v) === 1
                    || self::isFn($v, ['var', 'calc']);
        }
        return false;
    }

    /** Negate an arbitrary value, or return null when that is not possible. */
    public static function negate(string $v): ?string
    {
        if (preg_match('/^-?([0-9]+\.?[0-9]*|\.[0-9]+)[a-z%]*$/', $v) === 1) {
            return $v[0] === '-' ? substr($v, 1) : '-' . $v;
        }
        if (self::isFn($v, self::LENGTH_FUNCS)) {
            return 'calc(-1 * ' . $v . ')';
        }
        return null;
    }
}
