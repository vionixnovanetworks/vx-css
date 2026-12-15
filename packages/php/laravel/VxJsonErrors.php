<?php
// Laravel already answers failed validation of AJAX requests with 422 JSON: {"message": "...", "errors": {"field": ["msg"]}}.
// vx data-post forms read exactly that shape and show each message under its field, so no extra code is needed.
// This middleware only makes sure vx requests ("X-VX-Request: true") are treated as AJAX/JSON even for 500s.
namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class VxJsonErrors
{
    public function handle(Request $request, Closure $next)
    {
        if ($request->header('X-VX-Request') === 'true' && !$request->headers->has('Accept')) {
            $request->headers->set('Accept', 'application/json');
        }
        return $next($request);
    }
}
