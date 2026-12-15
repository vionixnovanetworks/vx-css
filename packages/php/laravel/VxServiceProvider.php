<?php
// Laravel: copy to app/Providers/VxServiceProvider.php, register it in bootstrap/providers.php (or config/app.php),
// copy vx.php from the vx folder to app/Support/vx.php, then in Blade:   @vxCss   @vxJs   <x-slot ...>
namespace App\Providers;

use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Session;
use Illuminate\Support\ServiceProvider;

class VxServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        require_once app_path('Support/vx.php');
        vx_config([
            'root'   => base_path(),
            'scan'   => ['resources/views/**/*.blade.php'],
            'output' => 'public/css/vx.css',
            'url'    => '/css/vx.css',
            'dev'    => $this->app->environment('local'),
        ]);
    }

    public function boot(): void
    {
        Blade::directive('vxCss', fn () => '<?php echo vx_css(); ?>');
        Blade::directive('vxJs', fn () => '<?php echo vx_js(\'ui\', \'pro\'); ?>');
        // Turn session flash messages into toasts:  @vxFlash  (put near the end of <body>)
        Blade::directive('vxFlash', fn () => '<?php echo \\App\\Providers\\VxServiceProvider::flashToasts(); ?>');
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
