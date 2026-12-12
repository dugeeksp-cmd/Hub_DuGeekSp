<?php
/**
 * Hub Central DuGeekSP — Auto-descoberta de Módulos Plug-and-Play
 * Varre /modulos/* buscando pastas que possuam manifest.json + module.js válidos.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$baseDir = realpath(__DIR__);
if ($baseDir === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Diretório de módulos inacessível.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$allowedContexts = ['trabalho', 'pessoal', 'ambos'];
$entries = @scandir($baseDir) ?: [];
$modules = [];

foreach ($entries as $entry) {
    if ($entry === '.' || $entry === '..' || str_starts_with($entry, '.')) {
        continue;
    }
    if (!preg_match('/^[a-z0-9_-]{2,40}$/', $entry)) {
        continue;
    }

    $modPath = $baseDir . DIRECTORY_SEPARATOR . $entry;
    $realModPath = realpath($modPath);
    if ($realModPath === false || !is_dir($realModPath) || !str_starts_with($realModPath, $baseDir . DIRECTORY_SEPARATOR)) {
        continue;
    }

    $manifestFile = $realModPath . DIRECTORY_SEPARATOR . 'manifest.json';
    $moduleJsFile = $realModPath . DIRECTORY_SEPARATOR . 'module.js';

    if (!is_file($manifestFile) || !is_file($moduleJsFile)) {
        continue;
    }

    $rawManifest = @file_get_contents($manifestFile);
    if ($rawManifest === false) {
        continue;
    }
    $manifest = json_decode($rawManifest, true);
    if (!is_array($manifest)) {
        continue;
    }

    $id = isset($manifest['id']) && is_string($manifest['id']) && preg_match('/^[a-z0-9_-]{2,40}$/', $manifest['id'])
        ? $manifest['id']
        : $entry;

    $ctx = strtolower(trim((string) ($manifest['context'] ?? 'ambos')));
    if (!in_array($ctx, $allowedContexts, true)) {
        $ctx = 'ambos';
    }

    $manifest['id'] = $id;
    $manifest['title'] = (string) ($manifest['title'] ?? ucfirst($id));
    $manifest['group'] = in_array(($manifest['group'] ?? ''), ['principal', 'ferramenta', 'especial'], true)
        ? $manifest['group']
        : 'principal';
    $manifest['order'] = isset($manifest['order']) ? (int) $manifest['order'] : 50;
    $manifest['icon'] = (string) ($manifest['icon'] ?? 'layers');
    $manifest['pinnable'] = isset($manifest['pinnable']) ? (bool) $manifest['pinnable'] : ($manifest['group'] === 'principal');
    $manifest['context'] = $ctx;

    $modules[] = $manifest;
}

usort($modules, static function (array $a, array $b): int {
    $cmp = ($a['order'] ?? 50) <=> ($b['order'] ?? 50);
    return $cmp !== 0 ? $cmp : strcmp((string) ($a['id'] ?? ''), (string) ($b['id'] ?? ''));
});

$ids = array_values(array_map(static fn(array $m): string => (string) $m['id'], $modules));

echo json_encode(
    [
        'ok'      => true,
        'ids'     => $ids,
        'modules' => $modules,
    ],
    JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT
);
