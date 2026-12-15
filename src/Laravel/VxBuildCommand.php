<?php
declare(strict_types=1);

namespace Vx\Laravel;

use Illuminate\Console\Command;

/** php artisan vx:build  (optional: the CSS also builds itself on the first page view) */
class VxBuildCommand extends Command
{
    protected $signature   = 'vx:build';
    protected $description = 'Builds public/vx/vx.css from your views.';

    public function handle(): int
    {
        VxServiceProvider::configure();
        $file = vx_build(true);
        foreach (['ui', 'pro'] as $p) {
            vx_publish_js($p, dirname($file));
        }
        $this->info('vx: wrote ' . $file . ' (' . round(filesize($file) / 1024, 1) . ' KB)');
        return self::SUCCESS;
    }
}
