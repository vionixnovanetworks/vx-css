<?php
declare(strict_types=1);

namespace Vx\Commands;

use CodeIgniter\CLI\BaseCommand;
use CodeIgniter\CLI\CLI;

/** php spark vx:build   (optional: the CSS also builds itself on the first page view) */
class VxBuild extends BaseCommand
{
    protected $group       = 'Vionix';
    protected $name        = 'vx:build';
    protected $description = 'Builds public/vx/vx.css from your views.';

    public function run(array $params)
    {
        \Vx\CodeIgniter\VxFilter::boot();
        $file = vx_build(true);
        CLI::write('vx: wrote ' . $file . ' (' . round(filesize($file) / 1024, 1) . ' KB)', 'green');
        foreach (['ui', 'pro'] as $p) {
            vx_publish_js($p, dirname($file));
        }
    }
}
