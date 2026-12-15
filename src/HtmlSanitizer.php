<?php
declare(strict_types=1);

namespace Vx;

/**
 * Server-side allow-list sanitiser for HTML produced by the vx editor (vx.pro.js).
 * Mirrors the browser sanitiser: never trust the client, run this before storing or printing.
 *
 *   $clean = \Vx\HtmlSanitizer::clean($_POST['body']);
 *
 * Needs ext-dom (standard in PHP 8). Output is an HTML fragment.
 */
final class HtmlSanitizer
{
    private const TAGS = [
        'p','h1','h2','h3','h4','ul','ol','li','blockquote','pre','code','strong','em','u','s','del','ins','sub','sup',
        'mark','a','br','hr','span','table','thead','tbody','tfoot','tr','th','td','caption','colgroup','col',
        'figure','figcaption','img','div','kbd','small','abbr',
    ];
    private const ALIAS = ['b' => 'strong', 'i' => 'em', 'strike' => 's', 'h5' => 'h4', 'h6' => 'h4'];
    private const DROP = [
        'script','style','iframe','object','embed','noscript','template','svg','math','form','input','textarea',
        'select','button','title','meta','link','head','canvas','audio','video','frame','frameset','applet','base',
    ];
    private const VOID = ['br','hr','img','col'];

    private static function color(string $v): bool
    {
        return (bool) preg_match('/^(#[0-9a-f]{3,8}|rgba?\([\d\s,.%\/]+\)|hsla?\([\d\s,.%deg\/]+\)|[a-z]{3,24})$/i', $v);
    }

    private static function styleOk(string $prop, string $v): bool
    {
        $len = '/^\d+(\.\d+)?(px|em|rem)$/i';
        return match ($prop) {
            'color', 'background-color' => self::color($v),
            'font-size' => (bool) preg_match('/^\d+(\.\d+)?(px|em|rem|%|pt)$/i', $v),
            'font-family' => (bool) preg_match('/^[\w\s,\'"-]{1,80}$/u', $v),
            'line-height' => (bool) preg_match('/^\d+(\.\d+)?(px|em|rem|%)?$/i', $v),
            'text-align' => (bool) preg_match('/^(left|right|center|justify)$/i', $v),
            'margin-left', 'padding-left' => (bool) preg_match($len, $v),
            'width' => (bool) preg_match('/^\d+(\.\d+)?(px|%)$/i', $v),
            'table-layout' => (bool) preg_match('/^(fixed|auto)$/i', $v),
            'vertical-align' => (bool) preg_match('/^(top|middle|bottom)$/i', $v),
            default => false,
        };
    }

    private static function cleanStyle(string $s): string
    {
        $out = [];
        foreach (explode(';', $s) as $decl) {
            $i = strpos($decl, ':');
            if ($i === false) { continue; }
            $p = strtolower(trim(substr($decl, 0, $i)));
            $v = trim(substr($decl, $i + 1));
            if ($v !== '' && !preg_match('/url\s*\(|expression|javascript|[<>\\\\]|\/\*/i', $v) && self::styleOk($p, $v)) {
                $out[] = $p . ':' . $v;
            }
        }
        return implode(';', $out);
    }

    private static function href(string $v): ?string
    {
        $v = trim($v);
        return preg_match('~^(https?://|mailto:|tel:|/(?!/)|#)~i', $v) ? $v : null;
    }

    private static function src(string $v): ?string
    {
        $v = trim($v);
        if (preg_match('~^(https?://|/(?!/))~i', $v)) { return $v; }
        if (preg_match('~^data:image/(png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=\s]+$~i', $v)) { return $v; }
        if (!preg_match('~^([a-z][a-z0-9+.-]*:|//|\\\\)~i', $v) && preg_match('~^[^\s<>"\']+$~', $v)) { return $v; }
        return null;
    }

    public static function clean(string $html): string
    {
        if (trim($html) === '') { return ''; }
        $html = str_replace("\u{200B}", '', $html);
        $src = new \DOMDocument();
        $prev = libxml_use_internal_errors(true);
        $src->loadHTML('<?xml encoding="utf-8"?><body>' . $html . '</body>', LIBXML_NONET);
        libxml_clear_errors();
        libxml_use_internal_errors($prev);
        $out = new \DOMDocument();
        $root = $out->createElement('div');
        $out->appendChild($root);
        $body = $src->getElementsByTagName('body')->item(0);
        if ($body) { self::walk($body, $root, $out); }
        $res = '';
        foreach ($root->childNodes as $c) { $res .= $out->saveHTML($c); }
        return trim($res);
    }

    private static function walk(\DOMNode $from, \DOMNode $into, \DOMDocument $doc): void
    {
        foreach (iterator_to_array($from->childNodes) as $n) {
            if ($n->nodeType === XML_TEXT_NODE) { $into->appendChild($doc->createTextNode($n->nodeValue)); continue; }
            if ($n->nodeType !== XML_ELEMENT_NODE) { continue; }
            /** @var \DOMElement $n */
            $tag = strtolower($n->tagName);
            if (in_array($tag, self::DROP, true)) { continue; }
            $cls = $n->getAttribute('class');
            if (preg_match('/(^|\s)vx-ui(\s|$)/', $cls)) { continue; }
            $name = self::ALIAS[$tag] ?? $tag;
            // Word / Google Docs span styles -> semantic tags
            if (!in_array($name, self::TAGS, true)) { self::walk($n, $into, $doc); continue; }
            if ($name === 'div' && !preg_match('/(^|\s)(vx-pagebreak|vx-toc|vx-footnotes|vx-callout)(\s|$)/', $cls)) {
                $name = 'p';
            }
            $el = $doc->createElement($name);
            $keep = [];
            foreach (preg_split('/\s+/', trim($cls)) ?: [] as $c) {
                if ($c !== '' && preg_match('/^(vx-[\w-]+|language-[\w-]+|mermaid|todo)$/', $c)) { $keep[] = $c; }
            }
            if ($keep) { $el->setAttribute('class', implode(' ', $keep)); }
            if (($st = self::cleanStyle($n->getAttribute('style'))) !== '') { $el->setAttribute('style', $st); }
            $lang = $n->getAttribute('lang');
            if ($lang !== '' && preg_match('/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/', $lang)) { $el->setAttribute('lang', $lang); }
            $dir = $n->getAttribute('dir');
            if ($dir === 'rtl' || $dir === 'ltr') { $el->setAttribute('dir', $dir); }
            $id = $n->getAttribute('id');
            $idOk = $id !== '' && preg_match('/^[A-Za-z][\w:-]{0,63}$/', $id) && !preg_match('/^(mso|docs-internal)/i', $id);
            if ($idOk) { $el->setAttribute('id', $id); }

            if ($name === 'a') {
                $href = self::href($n->getAttribute('href'));
                if ($href === null) {
                    if (!$idOk) { self::walk($n, $into, $doc); continue; }
                } else {
                    $el->setAttribute('href', $href);
                    $el->setAttribute('rel', 'noopener noreferrer nofollow');
                }
                $dm = $n->getAttribute('data-mention');
                if ($dm !== '' && preg_match('/^[\w.-]{1,64}$/', $dm)) { $el->setAttribute('data-mention', $dm); }
            } elseif ($name === 'img') {
                $s = self::src($n->getAttribute('src'));
                if ($s === null) { continue; }
                $el->setAttribute('src', $s);
                $el->setAttribute('alt', mb_substr($n->getAttribute('alt'), 0, 300));
                foreach (['width', 'height'] as $a) {
                    $v = $n->getAttribute($a);
                    if ($v !== '' && preg_match('/^\d{1,4}$/', $v)) { $el->setAttribute($a, $v); }
                }
                $el->setAttribute('loading', 'lazy');
            }
            if ($name === 'td' || $name === 'th') {
                foreach (['colspan', 'rowspan'] as $a) {
                    $v = $n->getAttribute($a);
                    if ($v !== '' && preg_match('/^\d{1,2}$/', $v) && (int) $v > 1) { $el->setAttribute($a, $v); }
                }
                $sc = $n->getAttribute('scope');
                if ($sc === 'row' || $sc === 'col') { $el->setAttribute('scope', $sc); }
            }
            if ($name === 'ol' || $name === 'ul') {
                $sv = $n->getAttribute('start');
                if ($sv !== '' && preg_match('/^-?\d{1,6}$/', $sv)) { $el->setAttribute('start', $sv); }
                $ty = $n->getAttribute('type');
                if ($ty !== '' && preg_match('/^[1aAiI]$/', $ty)) { $el->setAttribute('type', $ty); }
            }
            $dc = $n->getAttribute('data-checked');
            if ($dc === 'true' || $dc === 'false') { $el->setAttribute('data-checked', $dc); }
            $dcm = $n->getAttribute('data-comment');
            if ($dcm !== '' && preg_match('/^[\w-]{1,40}$/', $dcm)) { $el->setAttribute('data-comment', $dcm); }
            $tex = $n->getAttribute('data-tex');
            if ($tex !== '' && mb_strlen($tex) <= 600 && preg_match('/(^|\s)vx-math(\s|$)/', $cls)) { $el->setAttribute('data-tex', $tex); }
            $mf = $n->getAttribute('data-merge');
            if ($mf !== '' && preg_match('/^[\w.-]{1,60}$/', $mf)) { $el->setAttribute('data-merge', $mf); }
            $emb = self::href($n->getAttribute('data-embed'));
            if ($emb !== null && stripos($emb, 'https:') === 0) { $el->setAttribute('data-embed', $emb); }
            $msrc = trim($n->getAttribute('data-model-src'));
            if ($msrc !== '' && preg_match('~^(https://|/(?!/)|(?![a-z][a-z0-9+.-]*:))[^\s<>"\'\\\\]+\.(glb|gltf)(\?[^\s<>"\'\\\\]*)?$~i', $msrc)) { $el->setAttribute('data-model-src', $msrc); }
            $msh = $n->getAttribute('data-model-shape');
            if (in_array($msh, ['box', 'sphere', 'torus', 'cylinder', 'cone', 'plane'], true)) { $el->setAttribute('data-model-shape', $msh); }
            $mcl = $n->getAttribute('data-model-color');
            if (preg_match('/^#[0-9a-f]{6}$/i', $mcl)) { $el->setAttribute('data-model-color', $mcl); }
            $mpo = $n->getAttribute('data-model-poster');
            if ($mpo !== '' && ($mps = self::src($mpo)) !== null && stripos($mps, 'data:') !== 0) { $el->setAttribute('data-model-poster', $mps); }
            $mhe = $n->getAttribute('data-model-height');
            if (preg_match('/^\d{2,4}$/', $mhe)) { $el->setAttribute('data-model-height', (string) min(900, max(120, (int) $mhe))); }
            if ($n->getAttribute('data-model-spin') === 'off') { $el->setAttribute('data-model-spin', 'off'); }
            $au = $n->getAttribute('data-author');
            if ($au !== '') { $el->setAttribute('data-author', mb_substr(preg_replace('/[^\w .@-]/u', '', $au) ?? '', 0, 40)); }
            $tm = $n->getAttribute('data-time');
            if ($tm !== '' && preg_match('/^\d{10,14}$/', $tm)) { $el->setAttribute('data-time', $tm); }

            if (!in_array($name, self::VOID, true)) { self::walk($n, $el, $doc); }
            $into->appendChild($el);
        }
    }
}
