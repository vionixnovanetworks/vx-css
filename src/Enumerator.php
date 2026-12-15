<?php
declare(strict_types=1);

namespace Vx;

/**
 * Lists the common classes for the prebuilt "full" stylesheet (vx build --full),
 * the one you link from a CDN or drop in without any scanning.
 */
final class Enumerator
{
    private const SPACE = ['px', '0', '0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '5', '6', '7', '8', '9', '10', '11', '12',
        '14', '16', '20', '24', '28', '32', '36', '40', '44', '48', '52', '56', '60', '64', '72', '80', '96'];
    private const FRACS = ['1/2', '1/3', '2/3', '1/4', '3/4', '1/5', '2/5', '3/5', '4/5', '1/6', '5/6'];
    private const INTS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '15', '20', '25', '30', '40', '50',
        '60', '70', '75', '80', '90', '95', '100', '105', '110', '125', '150'];
    private const PX = ['0', '1', '2', '3', '4', '5', '6', '8', '10', '12', '16', '20', '24', '32'];
    private const DEG = ['0', '1', '2', '3', '6', '12', '15', '30', '45', '60', '90', '180'];
    private const MS = ['0', '75', '100', '150', '200', '300', '500', '700', '1000'];
    private const OPACITIES = ['5', '10', '20', '25', '30', '40', '50', '60', '70', '75', '80', '90', '95'];

    private const RESPONSIVE_STATIC = '/^(block|inline|inline-block|inline-flex|flex|grid|inline-grid|contents|hidden|table|static|fixed|absolute|relative|sticky|flex-[a-z0-9-]+|items-[a-z]+|justify-[a-z-]+|self-[a-z]+|content-[a-z]+|place-[a-z-]+|text-(left|center|right|justify|start|end)|overflow-[a-z-]+|visible|invisible|grow|grow-0|shrink|shrink-0|order-[a-z]+|float-[a-z]+|truncate|rounded|border|border-[trblxy]|shadow|shadow-none|uppercase|lowercase|capitalize|italic|underline|no-underline|col-span-full|grid-cols-none|center|object-[a-z-]+|aspect-[a-z]+|sr-only|not-sr-only|bg-cover|bg-contain|bg-center|text-balance|antialiased)$/';
    private const RESPONSIVE_DYNAMIC = ['p', 'px', 'py', 'pt', 'pr', 'pb', 'pl', 'ps', 'pe', 'm', 'mx', 'my', 'mt', 'mr', 'mb', 'ml',
        'ms', 'me', 'gap', 'gap-x', 'gap-y', 'w', 'h', 'min-w', 'min-h', 'max-w', 'max-h', 'size', 'grid-cols', 'grid-rows',
        'col-span', 'row-span', 'space-x', 'space-y', 'order', 'basis', 'inset', 'inset-x', 'inset-y', 'top', 'right', 'bottom',
        'left', 'text-fluid', 'leading', 'rounded', 'opacity', 'stack', 'hstack', 'grid-fit', 'grid-fill', 'line-clamp'];
    private const STATE_PREFIXES = ['bg', 'text', 'border', 'ring', 'outline', 'fill', 'stroke', 'decoration', 'accent'];
    private const STATE_VARIANTS = ['hover', 'focus', 'active', 'focus-visible', 'dark', 'group-hover', 'disabled'];
    private const EXTRAS = [
        'hover:underline', 'hover:no-underline', 'hover:opacity-100', 'hover:opacity-90', 'hover:opacity-75', 'hover:opacity-50',
        'hover:shadow-md', 'hover:shadow-lg', 'hover:shadow-xl', 'hover:shadow-glow', 'hover:scale-105', 'hover:scale-110',
        'hover:-translate-y-0.5', 'hover:-translate-y-1', 'hover:-translate-y-2', 'hover:translate-x-1', 'hover:rotate-3',
        'focus:outline-none', 'focus:ring-2', 'focus:ring-4', 'focus-visible:ring-2', 'focus-visible:ring-4', 'focus:shadow-glow',
        'active:scale-95', 'active:scale-90', 'disabled:opacity-50', 'disabled:cursor-not-allowed', 'disabled:pointer-events-none',
        'group-hover:opacity-100', 'group-hover:translate-x-1', 'group-hover:scale-105', 'group-hover:underline',
        'dark:shadow-none', 'dark:border-border', 'motion-reduce:transition-none', 'motion-reduce:animate-none',
        'motion-safe:animate-fade-in', 'print:hidden', 'print:block', 'peer-checked:bg-primary', 'peer-checked:text-primary-fg',
        'placeholder:text-muted-fg', 'file:border-0', 'before:content-empty', 'after:content-empty', 'first:mt-0', 'last:mb-0',
        'odd:bg-surface-2', 'even:bg-surface-2', 'rtl:flex-row-reverse', 'rtl:text-right',
    ];

    /** @return array<int,string> */
    public static function classes(Rules $rules, Tokens $tokens, array $breakpoints): array
    {
        $base = [];
        $responsive = [];
        foreach ($rules->static as $name => $_) {
            $base[] = $name;
            if (preg_match(self::RESPONSIVE_STATIC, $name) === 1) {
                $responsive[] = $name;
            }
        }
        $semantic = [];
        foreach (array_keys($tokens->theme['colors'] ?? []) as $key) {
            $key = (string)$key;
            if (preg_match('/-[0-9]{2,3}$/', $key) !== 1) {
                $semantic[] = $key;
            }
        }
        foreach ($rules->dynamic as $r) {
            $isResp = in_array($r['p'], self::RESPONSIVE_DYNAMIC, true);
            $isState = in_array($r['p'], self::STATE_PREFIXES, true);
            foreach (self::values($r, $tokens) as $v) {
                $names = [$r['p'] . '-' . $v];
                if (!empty($r['neg']) && !in_array($v, ['auto', 'full', 'min', 'max', 'fit', 'screen'], true) && $v !== '0') {
                    $names[] = '-' . $r['p'] . '-' . $v;
                }
                foreach ($names as $n) {
                    $base[] = $n;
                    if ($isResp && ($r['t'] !== 'scale:fontSize')) {
                        $responsive[] = $n;
                    }
                }
                if ($r['t'] === 'scale:fontSize') {
                    $responsive[] = $names[0];
                }
                if ($isState && $r['t'] === 'color' && in_array($v, array_merge($semantic, ['transparent', 'current']), true)) {
                    foreach (self::STATE_VARIANTS as $sv) {
                        $base[] = $sv . ':' . $names[0];
                    }
                }
            }
            if ($r['t'] === 'color' && in_array($r['p'], ['bg', 'text', 'border', 'from', 'to', 'ring', 'divide', 'outline'], true)) {
                foreach ($semantic as $key) {
                    foreach (self::OPACITIES as $o) {
                        $base[] = $r['p'] . '-' . $key . '/' . $o;
                    }
                }
            }
        }
        foreach ($responsive as $c) {
            foreach (array_keys($breakpoints) as $bp) {
                $base[] = $bp . ':' . $c;
            }
        }
        foreach (self::EXTRAS as $e) {
            $base[] = $e;
        }
        return array_values(array_unique($base));
    }

    /** @return array<int,string> */
    private static function values(array $r, Tokens $tokens): array
    {
        $t = $r['t'];
        $space = self::SPACE;
        switch ($t) {
            case 'space':
                return $space;
            case 'spaceauto':
                return array_merge($space, ['auto']);
            case 'size':
                return array_merge($space, ['auto', 'full', 'min', 'max', 'fit'], self::FRACS);
            case 'sizew':
                return array_merge($space, ['auto', 'full', 'min', 'max', 'fit', 'screen'], self::FRACS);
            case 'sizeh':
                return array_merge($space, ['auto', 'full', 'min', 'max', 'fit', 'screen', 'svh', 'dvh'], self::FRACS);
            case 'inset':
                return array_merge($space, ['auto', 'full'], self::FRACS);
            case 'int':
                return self::INTS;
            case 'px':
                return self::PX;
            case 'deg':
                return self::DEG;
            case 'ms':
                return self::MS;
            case 'color':
                $keys = array_map('strval', array_keys($tokens->theme['colors'] ?? []));
                return array_merge($keys, ['transparent', 'current']);
            case 'arb':
                return [];
        }
        if (strncmp($t, 'scale:', 6) === 0) {
            $scale = substr($t, 6);
            return array_map('strval', array_keys($tokens->theme[$scale] ?? []));
        }
        return [];
    }
}
