<?php
// CodeIgniter 4: copy to app/Filters/VxCss.php and app/Helpers/vx_helper.php (see below).
//   1. Copy vx.php (from the vx folder) to app/Libraries/vx.php
//   2. app/Config/Filters.php:   public array $globals = ['before' => [...], 'after' => ['vxcss' => [...]]]; and in $aliases add 'vxcss' => \App\Filters\VxCss::class
//   3. In views:  <?= vx_css() ?>   <?= vx_js() ?>
namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * In development, rebuild the CSS when a view changes, before the page renders.
 * In production (CI_ENVIRONMENT = production) it does nothing.
 */
class VxCss implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        if (ENVIRONMENT === 'production') {
            return;
        }
        require_once APPPATH . 'Libraries/vx.php';
        vx_config([
            'root'   => ROOTPATH,
            'scan'   => ['app/Views/**/*.php'],
            'output' => ROOTPATH . 'public/css/vx.css',
            'url'    => base_url('css/vx.css'),
            'dev'    => true,
        ]);
        vx_build();
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
    }
}
