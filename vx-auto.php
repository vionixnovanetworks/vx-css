<?php
// Zero-edit mode for plain PHP. No page needs to change.
// cPanel / Apache (.htaccess):   php_value auto_prepend_file "/full/path/to/vx-css/vx-auto.php"
// or just add this line at the top of your own index.php:   require __DIR__ . '/vx-css/vx-auto.php';
require_once __DIR__ . '/vx.php';
vx_auto();
