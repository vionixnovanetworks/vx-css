<?php
declare(strict_types=1);

namespace Vx;

/** Writes the generated CSS to a hashed file (vx-a81f3c2e.css) and removes old ones. */
final class Cache
{
    /**
     * @return string file name, e.g. vx-a81f3c2e.css (cache-busting by name)
     */
    public static function write(string $dir, string $css, int $keep = 3): string
    {
        if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
            throw new \RuntimeException("Cannot create directory: $dir");
        }
        $name = 'vx-' . substr(sha1($css), 0, 8) . '.css';
        $path = rtrim($dir, '/\\') . DIRECTORY_SEPARATOR . $name;
        if (!is_file($path)) {
            // atomic write: a visitor never sees a half-written file
            $tmp = tempnam($dir, 'vxtmp');
            if ($tmp === false || file_put_contents($tmp, $css) === false) {
                throw new \RuntimeException("Cannot write: $path");
            }
            if (!@rename($tmp, $path)) {
                @unlink($tmp);
                if (!is_file($path)) {
                    throw new \RuntimeException("Cannot move file into place: $path");
                }
            }
            @chmod($path, 0644);
        }
        self::prune($dir, $name, $keep);
        return $name;
    }

    private static function prune(string $dir, string $current, int $keep): void
    {
        $files = glob(rtrim($dir, '/\\') . DIRECTORY_SEPARATOR . 'vx-????????.css') ?: [];
        usort($files, static fn($a, $b) => filemtime($b) <=> filemtime($a));
        foreach (array_slice($files, $keep) as $old) {
            if (basename($old) !== $current) {
                @unlink($old);
            }
        }
    }
}
