<?php
// app/Helpers/vx_helper.php   then: helper('vx'); (or add 'vx' to BaseController::$helpers)
// Views then call vx_css() inside <head> and vx_js('ui', 'pro') before </body> (print them with the PHP short echo tag).
// Load the vx library and point it at this project. The library itself defines vx_css() and vx_js(),
// so this helper must not define them again (that was a "Cannot redeclare function vx_css()" fatal error).
require_once APPPATH . 'Libraries/vx.php';
vx_config([
    'root'   => ROOTPATH,
    'scan'   => ['app/Views/**/*.php'],
    'output' => ROOTPATH . 'public/css/vx.css',
    'url'    => base_url('css/vx.css'),
    'dev'    => ENVIRONMENT !== 'production',
]);
if (!function_exists('vx_flash_toasts')) {
    /** Turn CI4 flash messages into vx toasts.  <?= vx_flash_toasts() ?> near the end of <body> */
    function vx_flash_toasts(): string
    {
        $js = '';
        foreach (['success' => 'success', 'error' => 'danger', 'warning' => 'warning', 'info' => 'info'] as $key => $type) {
            $msg = session()->getFlashdata($key);
            if ($msg) {
                $js .= 'VXUI.toast(' . json_encode((string)$msg, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) . ',{type:' . json_encode($type) . '});';
            }
        }
        return $js === '' ? '' : '<script>document.addEventListener("DOMContentLoaded",function(){' . $js . '});</script>';
    }
}
if (!function_exists('vx_field_errors')) {
    /** For data-post forms: return 422 JSON from validation errors.  return vx_field_errors($this->validator->getErrors()); */
    function vx_field_errors(array $errors)
    {
        $out = [];
        foreach ($errors as $k => $m) {
            $out[$k] = [$m];
        }
        return service('response')->setStatusCode(422)->setJSON(['message' => 'Please fix the highlighted fields.', 'errors' => $out]);
    }
}
