<?php
declare(strict_types=1);

namespace Vx\Laravel;

use Closure;

/** Adds the vx stylesheet and scripts to every HTML page. Added to the "web" group by VxServiceProvider. */
class VxMiddleware
{
    public function handle($request, Closure $next)
    {
        $response = $next($request);
        if (!is_object($response) || !method_exists($response, 'getContent') || !isset($response->headers)) {
            return $response;
        }
        if ($response instanceof \Symfony\Component\HttpFoundation\StreamedResponse
            || $response instanceof \Symfony\Component\HttpFoundation\BinaryFileResponse) {
            return $response;
        }
        $type = (string) $response->headers->get('Content-Type', 'text/html');
        $body = $response->getContent();
        if (stripos($type, 'html') === false || !is_string($body) || stripos($body, '</head>') === false) {
            return $response;
        }
        try {
            VxServiceProvider::configure();
            if (vx_injecting()) {
                $response->setContent(vx_inject($body));
            }
        } catch (\Throwable $e) {
            if (function_exists('report')) {
                report($e);
            }
        }
        return $response;
    }
}
