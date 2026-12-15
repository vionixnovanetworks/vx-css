<?php
declare(strict_types=1);

namespace Vx\Laravel;

use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Session;
use Illuminate\Support\ServiceProvider;

/**
 * Found by Laravel on its own (package auto-discovery): `composer require vionix/vx-css` is the whole setup.
 * Every HTML page gets the stylesheet and scripts; the CSS builds itself from resources/views.
 */
class VxServiceProvider extends ServiceProvider
{
    private static bool $ready = false;

    public static function configure(): void
    {
        if (self::$ready) {
            return;
        }
        require_once dirname(__DIR__, 2) . '/vx.php';
        $scan   = ['resources/views/**/*.php', 'resources/views/**/*.html'];
        $config = null;
        $inject = true;
        $input  = null;
        if (is_file(base_path('vx.config.json'))) {
            $config = base_path('vx.config.json');
            $own    = json_decode((string) file_get_contents($config), true);
            if (is_array($own['content'] ?? null) && $own['content'] !== []) {
                $scan = $own['content'];
            }
            $inject = ($own['inject'] ?? true) !== false;
            $input  = is_string($own['input'] ?? null) ? $own['input'] : null;
        }
        $prod = app()->environment('production');
        vx_config([
            'root'        => base_path(),
            'scan'        => $scan,
            'config'      => $config,
            'input'       => $input,
            'inject'      => $inject,
            'output'      => public_path('vx/vx.css'),
            'url'         => asset('vx/vx.css'),
            'dev'         => true,
            'check_every' => $prod ? 300 : 1,
        ]);
        self::$ready = true;
    }

    public function register(): void
    {
    }

    public function boot(): void
    {
        require_once dirname(__DIR__, 2) . '/vx.php';

        if (!$this->app->runningInConsole() && $this->app->bound('router')) {
            $this->app['router']->pushMiddlewareToGroup('web', VxMiddleware::class);
        }
        if ($this->app->runningInConsole()) {
            $this->commands([VxBuildCommand::class]);
        }
        // Optional: the tags are added for you, but these still work if you want them in a special place.
        Blade::directive('vxCss', fn () => '<?php \\Vx\\Laravel\\VxServiceProvider::configure(); echo vx_css(); ?>');
        Blade::directive('vxJs', fn () => '<?php \\Vx\\Laravel\\VxServiceProvider::configure(); echo vx_js(\'ui\', \'pro\'); ?>');
        Blade::directive('vxFlash', fn () => '<?php echo \\Vx\\Laravel\\VxServiceProvider::flashToasts(); ?>');
    }

    public static function flashToasts(): string
    {
        $js = '';
        foreach (['success' => 'success', 'error' => 'danger', 'warning' => 'warning', 'info' => 'info', 'status' => 'success'] as $key => $type) {
            if ($msg = Session::get($key)) {
                $js .= 'VXUI.toast(' . json_encode((string) $msg, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) . ',{type:' . json_encode($type) . '});';
            }
        }
        return $js === '' ? '' : '<script>document.addEventListener("DOMContentLoaded",function(){' . $js . '});</script>';
    }
}
