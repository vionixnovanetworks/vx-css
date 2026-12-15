<?php
require __DIR__ . '/../src/HtmlSanitizer.php';
use Vx\HtmlSanitizer as S;
$bad = [
 '<script>alert(1)</script><p>ok</p>' => ['!script','ok'],
 '<p onclick="x()">a</p>' => ['!onclick','<p>a</p>'],
 '<img src=x onerror=alert(1)>' => ['!onerror'],
 '<a href="javascript:alert(1)">x</a>' => ['!javascript','x'],
 '<a href=" JaVaScRiPt:alert(1)">x</a>' => ['!script:'],
 '<iframe src="https://evil"></iframe>' => ['!iframe'],
 '<svg onload=alert(1)></svg>' => ['!svg'],
 '<img src="data:image/svg+xml;base64,PHN2Zz4=">' => ['!svg'],
 '<img src="data:image/png;base64,iVBORw0KGgo=">' => ['data:image/png'],
 '<p style="color:red;position:fixed;background:url(javascript:1)">x</p>' => ['color:red','!position','!url'],
 '<p style="width:expression(alert(1))">x</p>' => ['!expression'],
 '<form action=x><input name=a></form>t' => ['!form','!input'],
 '<span class="vx-ui evil">x</span><b class="evil vx-callout">y</b>' => ['!vx-ui','!evil'],
 '<a href="https://a.com" target="_blank">x</a>' => ['noopener','!target'],
 '<div class="vx-callout">hi</div><div style="x">z</div>' => ['vx-callout','<p>z</p>'],
 '<b>b</b><i>i</i>' => ['<strong>b</strong>','<em>i</em>'],
 '<table><tr><td colspan="2">a</td></tr></table>' => ['colspan="2"'],
 '<figure class="vx-model" data-model-src="https://x.com/a.glb" data-model-color="#ff00aa" data-model-height="400" data-model-shape="torus"></figure>' => ['data-model-src="https://x.com/a.glb"','data-model-color="#ff00aa"','data-model-height="400"','data-model-shape="torus"'],
 '<figure class="vx-model" data-model-src="javascript:alert(1).glb" data-model-color="red;x" data-model-shape="evil" data-model-height="99999" onclick="x()"></figure>' => ['!javascript','!data-model-color','!data-model-shape','!data-model-height','!onclick'],
 '<figure class="vx-model" data-model-src="/m/chair.glb" data-model-poster="data:image/png;base64,AAAA"></figure>' => ['data-model-src="/m/chair.glb"','!data-model-poster'],
 '<figure class="vx-model" data-model-src="https://x.com/a.exe"></figure>' => ['!data-model-src'],
];
$f = 0;
foreach ($bad as $in => $checks) {
    $o = S::clean($in);
    foreach ($checks as $c) {
        $neg = $c[0] === '!'; $needle = $neg ? substr($c, 1) : $c;
        $has = stripos($o, $needle) !== false;
        if ($has === $neg) { $f++; echo "FAIL: $in => $o (check $c)\n"; }
    }
}
echo count($bad) . " cases, $f failed\n";
exit($f ? 1 : 0);
