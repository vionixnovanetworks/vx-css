<?php
declare(strict_types=1);

namespace Vx;

/** Loads rules/rules.json, the rule definition shared by the PHP and JS engines. */
final class Rules
{
    /** @var array<string,array> static rules by class name */
    public array $static = [];
    /** @var array<int,array> dynamic rules in cascade order */
    public array $dynamic = [];
    public array $variants = [];
    public array $keyframes = [];
    public array $scales = [];
    public array $data = [];

    public function __construct(array $data)
    {
        $this->data = $data;
        $this->variants = $data['variants'];
        $this->keyframes = $data['keyframes'];
        $this->scales = $data['scales'];
        foreach ($data['rules'] as $i => $rule) {
            $rule['rank'] = $i;
            if (isset($rule['n'])) {
                $this->static[$rule['n']] = $rule;
            } else {
                $this->dynamic[] = $rule;
            }
        }
    }

    public static function fromFile(string $path): self
    {
        $json = @file_get_contents($path);
        if ($json === false) {
            throw new \RuntimeException("Cannot read rules file: $path");
        }
        $data = json_decode($json, true);
        if (!is_array($data) || !isset($data['rules'])) {
            throw new \RuntimeException("Invalid rules file: $path");
        }
        return new self($data);
    }
}
