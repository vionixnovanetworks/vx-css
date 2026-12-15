<?php
declare(strict_types=1);

namespace Vx;

/**
 * Turns one class name (md:hover:bg-primary/50) into a rule entry:
 * selector, declarations, at-rule wrappers and the sort keys the generator needs.
 * js/vx-core.js is a line-for-line port of this file.
 */
final class Parser
{
    private Rules $rules;
    private Tokens $tokens;
    private string $classPrefix;
    private array $pseudo = [];
    private array $pseudoEl = [];
    private array $selector = [];
    /** @var array<string,array{0:string,1:int}> variant name => [wrapper at-rule, order] */
    private array $media = [];
    private array $cache = [];

    public function __construct(Rules $rules, Tokens $tokens, string $darkMode = 'class', string $classPrefix = '')
    {
        $this->rules = $rules;
        $this->tokens = $tokens;
        $this->classPrefix = $classPrefix;
        $v = $rules->variants;
        $this->pseudo = $v['pseudo'];
        $this->pseudoEl = $v['pseudoEl'];
        $this->selector = $v['selector'];
        foreach ($v['media'] as $name => $m) {
            $this->media[$name] = ['@media ' . $m[0], $m[1]];
        }
        foreach (($v['atrule'] ?? []) as $name => $m) {
            $this->media[$name] = [$m[0], $m[1]];
        }
        if ($darkMode === 'media') {
            $this->media['dark'] = ['@media ' . $v['dark']['media'], 700];
        } else {
            $this->selector['dark'] = $v['dark']['class'];
        }
        $bps = $tokens->theme['breakpoints'] ?? [];
        $n = count($bps);
        $i = 0;
        foreach ($bps as $name => $px) {
            $px = (int)$px;
            $this->media[$name] = ['@media (min-width:' . $px . 'px)', 100 + $i * 10];
            $this->media['max-' . $name] = ['@media (max-width:' . ($px - 1) . 'px)', 10 + ($n - 1 - $i) * 5];
            $i++;
        }
        $i = 0;
        foreach (($tokens->theme['containers'] ?? []) as $name => $size) {
            $this->media['@' . $name] = ['@container (min-width:' . $size . ')', 300 + $i * 10];
            $i++;
        }
    }

    /** @return array|null entry or null when the class is not a valid utility */
    public function parse(string $cls): ?array
    {
        if (array_key_exists($cls, $this->cache)) {
            return $this->cache[$cls];
        }
        return $this->cache[$cls] = $this->resolve($cls);
    }

    private function resolve(string $cls): ?array
    {
        if ($cls === '' || strlen($cls) > 300) {
            return null;
        }
        $parts = self::splitTop($cls, ':');
        $utility = array_pop($parts);
        if ($utility === null || $utility === '') {
            return null;
        }
        $important = false;
        if ($utility[0] === '!') {
            $important = true;
            $utility = substr($utility, 1);
            if ($utility === '') {
                return null;
            }
        }
        if ($this->classPrefix !== '') {
            $neg = $utility[0] === '-';
            $u = $neg ? substr($utility, 1) : $utility;
            $pl = strlen($this->classPrefix);
            if (strncmp($u, $this->classPrefix, $pl) !== 0) {
                return null;
            }
            $utility = ($neg ? '-' : '') . substr($u, $pl);
        }

        // variants, applied left to right
        $selector = '.' . self::escape($cls);
        $wrappers = [];
        $orders = [];
        $weight = 0;
        $needContent = false;
        foreach ($parts as $name) {
            if (isset($this->pseudo[$name])) {
                $selector .= $this->pseudo[$name][0];
                $weight += $this->pseudo[$name][1];
            } elseif (isset($this->pseudoEl[$name])) {
                $selector .= $this->pseudoEl[$name];
                if ($name === 'before' || $name === 'after') {
                    $needContent = true;
                }
            } elseif (isset($this->selector[$name])) {
                $selector = self::replaceFirst($this->selector[$name][0], '&', $selector);
                $weight += $this->selector[$name][1];
            } elseif (isset($this->media[$name])) {
                $wrappers[] = $this->media[$name][0];
                $orders[] = $this->media[$name][1];
            } else {
                return null;
            }
        }

        // utility
        $rule = null;
        $val = null;
        $neg = $utility[0] === '-';
        if (!$neg && isset($this->rules->static[$utility])) {
            $rule = $this->rules->static[$utility];
        } else {
            $u = $neg ? substr($utility, 1) : $utility;
            foreach ($this->rules->dynamic as $r) {
                if ($neg && empty($r['neg'])) {
                    continue;
                }
                $p = $r['p'] . '-';
                $pl = strlen($p);
                if (strncmp($u, $p, $pl) !== 0 || strlen($u) === $pl) {
                    continue;
                }
                $v = $this->value($r, substr($u, $pl), $neg);
                if ($v !== null) {
                    $rule = $r;
                    $val = $v;
                    break;
                }
            }
        }
        if ($rule === null) {
            return null;
        }

        $templates = ($val !== null && !empty($val['arb']) && isset($rule['da'])) ? $rule['da'] : $rule['d'];
        $decls = [];
        foreach ($templates as $prop => $tpl) {
            $value = self::fill((string)$tpl, $val);
            if ($value === null) {
                continue;
            }
            $decls[] = [(string)$prop, $important ? $value . ' !important' : $value];
        }
        if (!$decls) {
            return null;
        }
        if ($needContent) {
            $has = false;
            foreach ($decls as $d) {
                if ($d[0] === 'content') {
                    $has = true;
                }
            }
            if (!$has) {
                array_unshift($decls, ['content', '""']);
            }
        }
        if (isset($rule['sel'])) {
            $selector .= $rule['sel'];
        }
        return [
            'cls' => $cls,
            'selector' => $selector,
            'decls' => $decls,
            'wrappers' => $wrappers,
            'orders' => $orders,
            'weight' => $weight,
            'rank' => $rule['rank'],
            'kf' => $rule['kf'] ?? null,
        ];
    }

    // ------------------------------------------------------------------ values

    private function value(array $rule, string $raw, bool $neg): ?array
    {
        $type = $rule['t'];
        $kind = $rule['k'] ?? self::defaultKind($type);
        $op = null;
        if ($type === 'color' && preg_match('/^(.*)\/([0-9]{1,3})$/s', $raw, $m) === 1 && (int)$m[2] <= 100) {
            $raw = $m[1];
            $op = $m[2];
        }
        $len = strlen($raw);
        if ($len >= 3 && $raw[0] === '[' && $raw[$len - 1] === ']') {
            $inner = substr($raw, 1, $len - 2);
            if (preg_match('/^(color|length|number|percentage|any):(.*)$/s', $inner, $h) === 1) {
                if ($h[1] !== $kind) {
                    return null;
                }
                $inner = $h[2];
            }
            $inner = str_replace('_', ' ', $inner);
            if (!Sanitizer::isSafe($inner) || !Sanitizer::kindOk($kind, $inner)) {
                return null;
            }
            if ($neg) {
                $inner = Sanitizer::negate($inner);
                if ($inner === null) {
                    return null;
                }
            }
            if ($op !== null) {
                $inner = 'color-mix(in srgb,' . $inner . ' ' . $op . '%,transparent)';
            }
            return ['v' => $inner, 'arb' => true];
        }
        if ($type === 'arb') {
            return null;
        }
        $v = $this->builtin($type, $raw, $neg);
        if ($v === null) {
            return null;
        }
        if ($op !== null) {
            $v['v'] = 'color-mix(in srgb,' . $v['v'] . ' ' . $op . '%,transparent)';
        }
        return $v;
    }

    private static function defaultKind(string $type): string
    {
        switch ($type) {
            case 'color':
                return 'color';
            case 'int':
                return 'number';
            case 'arb':
            case 'scale':
                return 'any';
        }
        if (strncmp($type, 'scale:', 6) === 0) {
            return 'any';
        }
        return 'length';
    }

    private function builtin(string $type, string $raw, bool $neg): ?array
    {
        if (strncmp($type, 'scale:', 6) === 0) {
            $scale = substr($type, 6);
            if (!$this->tokens->has($scale, $raw)) {
                return null;
            }
            $base = $this->tokens->varName($scale, $raw);
            if ($neg) {
                return ['v' => 'calc(var(' . $base . ') * -1)'];
            }
            $item = $this->tokens->get($scale, $raw);
            $out = ['v' => 'var(' . $base . ')'];
            if (is_array($item) && count($item) > 1) {
                $out['lh'] = 'var(' . $base . '--lh)';
            }
            return $out;
        }
        switch ($type) {
            case 'color':
                if ($neg) {
                    return null;
                }
                if ($raw === 'transparent') {
                    return ['v' => 'transparent'];
                }
                if ($raw === 'current') {
                    return ['v' => 'currentColor'];
                }
                if ($raw === 'inherit') {
                    return ['v' => 'inherit'];
                }
                if (!$this->tokens->has('colors', $raw)) {
                    return null;
                }
                return ['v' => 'var(' . $this->tokens->varName('colors', $raw) . ')'];
            case 'int':
                if (preg_match('/^[0-9]+$/', $raw) !== 1) {
                    return null;
                }
                return ['v' => ($neg && $raw !== '0' ? '-' : '') . $raw];
            case 'px':
                if (preg_match('/^[0-9]+$/', $raw) !== 1) {
                    return null;
                }
                return ['v' => $raw === '0' ? '0px' : ($neg ? '-' : '') . $raw . 'px'];
            case 'deg':
                if (preg_match('/^[0-9]+(\.[0-9]+)?$/', $raw) !== 1) {
                    return null;
                }
                return ['v' => ($neg ? '-' : '') . $raw . 'deg'];
            case 'ms':
                if (preg_match('/^[0-9]+$/', $raw) !== 1) {
                    return null;
                }
                return ['v' => $raw . 'ms'];
            case 'pct':
                if (preg_match('/^[0-9]+%$/', $raw) !== 1) {
                    return null;
                }
                return ['v' => $raw];
            case 'frac':
                if (preg_match('/^([0-9]+)\/([0-9]+)$/', $raw, $fm) !== 1 || (int)$fm[2] === 0) {
                    return null;
                }
                return ['v' => 'calc(' . $fm[1] . ' / ' . $fm[2] . ' * ' . ($neg ? '-' : '') . '100%)'];
            case 'space':
            case 'spaceauto':
            case 'size':
            case 'sizew':
            case 'sizeh':
            case 'inset':
                $v = self::spaceValue($type, $raw, $neg);
                return $v === null ? null : ['v' => $v];
        }
        return null;
    }

    private static function spaceValue(string $type, string $raw, bool $neg): ?string
    {
        if (preg_match('/^[0-9]+(\.[0-9]+)?$/', $raw) === 1) {
            if ($raw === '0') {
                return '0px';
            }
            return 'calc(var(--vx-space)*' . ($neg ? '-' : '') . $raw . ')';
        }
        if ($raw === 'px') {
            return $neg ? '-1px' : '1px';
        }
        if ($type === 'space') {
            return null;
        }
        if ($raw === 'auto') {
            return $neg ? null : 'auto';
        }
        if ($type === 'spaceauto') {
            return null;
        }
        if (preg_match('/^([0-9]+)\/([0-9]+)$/', $raw, $m) === 1) {
            if ((int)$m[2] === 0) {
                return null;
            }
            return 'calc(' . $m[1] . ' / ' . $m[2] . ' * ' . ($neg ? '-' : '') . '100%)';
        }
        if ($raw === 'full') {
            return $neg ? '-100%' : '100%';
        }
        if ($neg || $type === 'inset') {
            return null;
        }
        switch ($raw) {
            case 'min':
                return 'min-content';
            case 'max':
                return 'max-content';
            case 'fit':
                return 'fit-content';
        }
        if ($type === 'sizew') {
            $map = ['screen' => '100vw', 'svw' => '100svw', 'dvw' => '100dvw', 'lvw' => '100lvw', 'svh' => '100svh', 'dvh' => '100dvh', 'lvh' => '100lvh'];
        } elseif ($type === 'sizeh') {
            $map = ['screen' => '100vh', 'svh' => '100svh', 'dvh' => '100dvh', 'lvh' => '100lvh', 'svw' => '100svw', 'dvw' => '100dvw', 'lvw' => '100lvw', 'lh' => '1lh'];
        } elseif ($type === 'size') {
            $map = ['svw' => '100svw', 'dvw' => '100dvw', 'lvw' => '100lvw', 'svh' => '100svh', 'dvh' => '100dvh', 'lvh' => '100lvh'];
        } else {
            $map = [];
        }
        return $map[$raw] ?? null;
    }

    // ------------------------------------------------------------------ helpers

    private static function fill(string $tpl, ?array $val): ?string
    {
        if ($val === null) {
            return $tpl;
        }
        if (strpos($tpl, '{lh}') !== false) {
            if (!isset($val['lh'])) {
                return null;
            }
            $tpl = str_replace('{lh}', $val['lh'], $tpl);
        }
        return str_replace('{v}', $val['v'], $tpl);
    }

    /** Split on $sep, ignoring separators inside [ ... ]. */
    public static function splitTop(string $s, string $sep): array
    {
        $out = [];
        $depth = 0;
        $cur = '';
        $n = strlen($s);
        for ($i = 0; $i < $n; $i++) {
            $c = $s[$i];
            if ($c === '[') {
                $depth++;
            } elseif ($c === ']') {
                $depth--;
            }
            if ($c === $sep && $depth === 0) {
                $out[] = $cur;
                $cur = '';
            } else {
                $cur .= $c;
            }
        }
        $out[] = $cur;
        return $out;
    }

    private static function replaceFirst(string $subject, string $search, string $replace): string
    {
        $pos = strpos($subject, $search);
        if ($pos === false) {
            return $subject;
        }
        return substr($subject, 0, $pos) . $replace . substr($subject, $pos + strlen($search));
    }

    /** Escape a class name for use in a CSS selector. */
    public static function escape(string $cls): string
    {
        $out = '';
        $chars = preg_split('//u', $cls, -1, PREG_SPLIT_NO_EMPTY);
        if ($chars === false) {
            return '';
        }
        foreach ($chars as $i => $ch) {
            if ($i === 0 && ctype_digit($ch)) {
                $out .= '\\3' . $ch . ' ';
            } elseif (preg_match('/^[A-Za-z0-9_-]$/', $ch) === 1 || strlen($ch) > 1) {
                $out .= $ch;
            } else {
                $out .= '\\' . $ch;
            }
        }
        return $out;
    }
}
