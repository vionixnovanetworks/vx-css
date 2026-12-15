<?php
declare(strict_types=1);

namespace Vx\CodeIgniter;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Registered automatically by Vx\Config\Registrar. Adds the vx stylesheet and scripts to every HTML page
 * and keeps the stylesheet up to date. Nothing to copy, nothing to edit.
 */
class VxFilter implements FilterInterface
{
    private static bool $ready = false;

    /** Loads vx.php and points it at this CodeIgniter project. Safe to call many times. */
    public static function boot(): void
    {
        if (self::$ready) {
            return;
        }
        require_once dirname(__DIR__, 2) . '/vx.php';

        $root   = rtrim(ROOTPATH, '/\\') . DIRECTORY_SEPARATOR;
        $scan   = ['app/Views/**/*.php', 'app/Views/**/*.html'];
        $config = null;
        $inject = true;
        $input  = null;
        if (is_file($root . 'vx.config.json')) {
            $config = $root . 'vx.config.json';
            $own    = json_decode((string) file_get_contents($config), true);
            if (is_array($own['content'] ?? null) && $own['content'] !== []) {
                $scan = $own['content'];
            }
            $inject = ($own['inject'] ?? true) !== false;
            $input  = is_string($own['input'] ?? null) ? $own['input'] : null;
        }
        $prod = defined('ENVIRONMENT') && ENVIRONMENT === 'production';
        vx_config([
            'root'        => $root,
            'scan'        => $scan,
            'config'      => $config,
            'input'       => $input,
            'inject'      => $inject,
            'output'      => rtrim(FCPATH, '/\\') . DIRECTORY_SEPARATOR . 'vx' . DIRECTORY_SEPARATOR . 'vx.css',
            'url'         => rtrim(base_url(), '/') . '/vx/vx.css',
            'dev'         => true,
            // development: look for changed views on every request; live site: at most every 5 minutes
            'check_every' => $prod ? 300 : 1,
        ]);
        self::$ready = true;
    }

    public function before(RequestInterface $request, $arguments = null)
    {
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        $type = $response->getHeaderLine('Content-Type');
        if ($type !== '' && stripos($type, 'html') === false) {
            return;
        }
        $body = $response->getBody();
        if (!is_string($body) || stripos($body, '</head>') === false) {
            return;
        }
        try {
            self::boot();
            if (!vx_injecting()) {
                return;
            }
            return $response->setBody(vx_inject($body));
        } catch (\Throwable $e) {
            log_message('error', 'vx-css: ' . $e->getMessage());
        }
    }
}
