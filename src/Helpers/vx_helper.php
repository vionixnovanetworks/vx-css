<?php
// Loaded automatically. Helpers you may call from controllers and views.
// (vx_css() and vx_js() are not needed any more: the tags are added to every page for you. They still work.)
require_once dirname(__DIR__, 2) . '/vx.php';
\Vx\CodeIgniter\VxFilter::boot();

if (!function_exists('vx_flash_toasts')) {
    /** Flash messages as toasts. Not needed unless you want it in a special place: <?= vx_flash_toasts() ?> */
    function vx_flash_toasts(): string
    {
        $js = '';
        foreach (['success' => 'success', 'error' => 'danger', 'warning' => 'warning', 'info' => 'info'] as $key => $type) {
            $msg = session()->getFlashdata($key);
            if ($msg) {
                $js .= 'VXUI.toast(' . json_encode((string) $msg, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) . ',{type:' . json_encode($type) . '});';
            }
        }
        return $js === '' ? '' : '<script>document.addEventListener("DOMContentLoaded",function(){' . $js . '});</script>';
    }
}
if (!function_exists('vx_field_errors')) {
    /** For data-post forms: return 422 JSON from validation errors. */
    function vx_field_errors(array $errors)
    {
        $out = [];
        foreach ($errors as $k => $m) {
            $out[$k] = [$m];
        }
        return service('response')->setStatusCode(422)->setJSON(['message' => 'Please fix the highlighted fields.', 'errors' => $out]);
    }
}
