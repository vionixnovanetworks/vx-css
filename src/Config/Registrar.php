<?php
declare(strict_types=1);

namespace Vx\Config;

/**
 * CodeIgniter 4 reads this file by itself for every installed Composer package, so
 * `composer require vionix/vx-css` is the whole setup.
 */
class Registrar
{
    public static function Filters(): array
    {
        return [
            'aliases' => ['vx' => \Vx\CodeIgniter\VxFilter::class],
            'filters' => ['vx' => ['after' => ['*']]],
        ];
    }

    public static function Autoload(): array
    {
        return ['helpers' => ['vx']];
    }
}
