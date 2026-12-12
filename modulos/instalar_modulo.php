<?php
/**
 * Hub Central DuGeekSP — Instalador & Configurador de Módulos (.zip -> /modulos/{id}/)
 * Compatível com hospedagem PHP 8+ (ValueHost / DirectAdmin) usando ZipArchive.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Hub-Token');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Método não permitido. Use POST.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$ALLOWED_CONTEXTS = ['trabalho', 'pessoal', 'ambos'];
$BLOCKED_EXTS     = [
    'php', 'phtml', 'php3', 'php4', 'php5', 'php7', 'php8', 'phar',
    'pl', 'py', 'rb', 'cgi', 'sh', 'bash', 'exe', 'bat', 'cmd', 'vbs',
    'htaccess', 'htpasswd', 'asp', 'aspx', 'jsp', 'jspx',
];
$MAX_ZIP_BYTES       = 15 * 1024 * 1024; // 15 MB compactado
$MAX_UNPACKED_BYTES  = 30 * 1024 * 1024; // 30 MB descompactado (anti zip-bomb)
$MAX_ZIP_ENTRIES     = 250;

function respondJson(array $payload, int $status = 200): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit;
}

function rebuildRegistryFile(string $baseDir): array {
    $entries = @scandir($baseDir) ?: [];
    $items = [];
    foreach ($entries as $entry) {
        if ($entry === '.' || $entry === '..' || str_starts_with($entry, '.')) {
            continue;
        }
        if (!preg_match('/^[a-z0-9_-]{2,40}$/', $entry)) {
            continue;
        }
        $modDir = $baseDir . DIRECTORY_SEPARATOR . $entry;
        $manifestPath = $modDir . DIRECTORY_SEPARATOR . 'manifest.json';
        $modulePath = $modDir . DIRECTORY_SEPARATOR . 'module.js';
        if (!is_dir($modDir) || !is_file($manifestPath) || !is_file($modulePath)) {
            continue;
        }
        $decoded = json_decode((string) @file_get_contents($manifestPath), true);
        if (!is_array($decoded)) {
            continue;
        }
        $items[] = [
            'id'    => $entry,
            'order' => isset($decoded['order']) ? (int) $decoded['order'] : 50,
        ];
    }

    usort($items, static function (array $a, array $b): int {
        $cmp = $a['order'] <=> $b['order'];
        return $cmp !== 0 ? $cmp : strcmp($a['id'], $b['id']);
    });

    $ids = array_values(array_map(static fn(array $x): string => $x['id'], $items));
    @file_put_contents(
        $baseDir . DIRECTORY_SEPARATOR . 'registry.json',
        json_encode($ids, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) . "\n"
    );
    return $ids;
}

$baseDir = realpath(__DIR__);
if ($baseDir === false) {
    respondJson(['ok' => false, 'error' => 'Diretório /modulos/ inválido no servidor.'], 500);
}

// ============================================================================
// MODO A: ATUALIZAR ESCOPO (context) DE UM MÓDULO JÁ INSTALADO
// ============================================================================
$contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
if (str_contains($contentType, 'application/json')) {
    $raw = (string) file_get_contents('php://input');
    $json = json_decode($raw, true);
    if (!is_array($json) || ($json['action'] ?? '') !== 'set_context') {
        respondJson(['ok' => false, 'error' => 'Ação JSON inválida.'], 400);
    }

    $modId = strtolower(trim((string) ($json['id'] ?? '')));
    $ctx   = strtolower(trim((string) ($json['context'] ?? '')));
    if (!preg_match('/^[a-z0-9_-]{2,40}$/', $modId)) {
        respondJson(['ok' => false, 'error' => 'ID de módulo inválido.'], 400);
    }
    if (!in_array($ctx, $ALLOWED_CONTEXTS, true)) {
        respondJson(['ok' => false, 'error' => 'Contexto inválido (use trabalho, pessoal ou ambos).'], 400);
    }

    $modDir = realpath($baseDir . DIRECTORY_SEPARATOR . $modId);
    if ($modDir === false || !is_dir($modDir) || !str_starts_with($modDir, $baseDir . DIRECTORY_SEPARATOR)) {
        respondJson(['ok' => false, 'error' => 'Módulo não encontrado no servidor.'], 404);
    }

    $manifestPath = $modDir . DIRECTORY_SEPARATOR . 'manifest.json';
    if (!is_file($manifestPath)) {
        respondJson(['ok' => false, 'error' => 'manifest.json do módulo não encontrado.'], 404);
    }

    $manifest = json_decode((string) @file_get_contents($manifestPath), true);
    if (!is_array($manifest)) {
        respondJson(['ok' => false, 'error' => 'manifest.json corrompido.'], 500);
    }

    $manifest['context'] = $ctx;
    $written = @file_put_contents(
        $manifestPath,
        json_encode($manifest, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) . "\n"
    );
    if ($written === false) {
        respondJson(['ok' => false, 'error' => 'Não foi possível gravar manifest.json.'], 500);
    }

    respondJson(['ok' => true, 'id' => $modId, 'context' => $ctx]);
}

// ============================================================================
// MODO B: INSTALAR MÓDULO VIA ARQUIVO .ZIP (multipart/form-data)
// ============================================================================
if (!class_exists('ZipArchive')) {
    respondJson(['ok' => false, 'error' => 'Extensão PHP ZipArchive não habilitada neste servidor.'], 500);
}

$targetContext = strtolower(trim((string) ($_POST['context'] ?? 'ambos')));
if (!in_array($targetContext, $ALLOWED_CONTEXTS, true)) {
    respondJson(['ok' => false, 'error' => 'Escopo inválido (trabalho, pessoal ou ambos).'], 400);
}

if (!isset($_FILES['module_zip']) || !is_array($_FILES['module_zip'])) {
    respondJson(['ok' => false, 'error' => 'Nenhum arquivo .zip enviado no campo "module_zip".'], 400);
}

$upload = $_FILES['module_zip'];
if (($upload['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    respondJson(['ok' => false, 'error' => 'Erro no upload do arquivo .zip (código ' . (int) ($upload['error'] ?? -1) . ').'], 400);
}

$zipSize = (int) ($upload['size'] ?? 0);
if ($zipSize <= 0 || $zipSize > $MAX_ZIP_BYTES) {
    respondJson(['ok' => false, 'error' => 'Tamanho do .zip inválido (máximo permitido: 15 MB).'], 400);
}

$origName = (string) ($upload['name'] ?? '');
if (strtolower(pathinfo($origName, PATHINFO_EXTENSION)) !== 'zip') {
    respondJson(['ok' => false, 'error' => 'Apenas arquivos com extensão .zip são aceitos.'], 400);
}

$zip = new ZipArchive();
if ($zip->open((string) $upload['tmp_name']) !== true) {
    respondJson(['ok' => false, 'error' => 'Não foi possível abrir o arquivo .zip (arquivo inválido ou corrompido).'], 400);
}

if ($zip->numFiles <= 0 || $zip->numFiles > $MAX_ZIP_ENTRIES) {
    $zip->close();
    respondJson(['ok' => false, 'error' => 'Quantidade de arquivos no .zip inválida (máximo 250 itens).'], 400);
}

// 1. Validação integral antes de tocar no disco
$rawEntries = [];
$topFolders = [];
$totalUnpacked = 0;

for ($i = 0; $i < $zip->numFiles; $i++) {
    $stat = $zip->statIndex($i);
    $entryName = (string) $zip->getNameIndex($i);

    // Ignora lixo de compactação macOS/Windows
    if (
        $entryName === '' ||
        str_starts_with($entryName, '__MACOSX/') ||
        basename($entryName) === '.DS_Store' ||
        basename($entryName) === 'Thumbs.db'
    ) {
        continue;
    }

    // Bloqueia caminhos perigosos (Zip Slip, nulos, absolutos, barra invertida)
    if (
        str_contains($entryName, "\0") ||
        str_contains($entryName, '\\') ||
        str_starts_with($entryName, '/')
    ) {
        $zip->close();
        respondJson(['ok' => false, 'error' => 'Caminho inseguro detectado dentro do .zip.'], 400);
    }

    $segments = array_values(array_filter(explode('/', $entryName), static fn(string $s): bool => $s !== ''));
    foreach ($segments as $seg) {
        if ($seg === '.' || $seg === '..') {
            $zip->close();
            respondJson(['ok' => false, 'error' => 'Tentativa de traversal (..) bloqueada por segurança.'], 400);
        }
    }

    $isDir = str_ends_with($entryName, '/');
    if (!$isDir) {
        $totalUnpacked += (int) ($stat['size'] ?? 0);
        if ($totalUnpacked > $MAX_UNPACKED_BYTES) {
            $zip->close();
            respondJson(['ok' => false, 'error' => 'Conteúdo descompactado excede o limite de 30 MB.'], 400);
        }

        $baseFile = strtolower(basename($entryName));
        if (str_starts_with($baseFile, '.ht')) {
            $zip->close();
            respondJson(['ok' => false, 'error' => 'Arquivo oculto de configuração (.ht*) não permitido no módulo.'], 403);
        }
        $ext = strtolower(pathinfo($baseFile, PATHINFO_EXTENSION));
        if ($ext !== '' && in_array($ext, $BLOCKED_EXTS, true)) {
            $zip->close();
            respondJson(['ok' => false, 'error' => 'Extensão bloqueada por segurança dentro do .zip: .' . $ext], 403);
        }
    }

    if (count($segments) > 0) {
        $topFolders[$segments[0]] = true;
    }
    $rawEntries[] = [
        'index'    => $i,
        'segments' => $segments,
        'isDir'    => $isDir,
    ];
}

// Suporta zip com os arquivos na raiz OU encapsulados em 1 pasta wrapper (ex: meu_modulo/manifest.json)
$stripRootFolder = false;
if (count($topFolders) === 1) {
    $onlyTop = array_key_first($topFolders);
    if ($onlyTop !== 'manifest.json' && $onlyTop !== 'module.js') {
        $hasManifestInside = false;
        foreach ($rawEntries as $item) {
            if (!$item['isDir'] && count($item['segments']) === 2 && $item['segments'][1] === 'manifest.json') {
                $hasManifestInside = true;
                break;
            }
        }
        if ($hasManifestInside) {
            $stripRootFolder = true;
        }
    }
}

$filesToExtract = [];
$manifestEntryIdx = null;
$hasModuleJs = false;

foreach ($rawEntries as $item) {
    $segs = $item['segments'];
    if ($stripRootFolder) {
        array_shift($segs);
    }
    if (count($segs) === 0 || $item['isDir']) {
        continue;
    }
    $relPath = implode('/', $segs);
    if ($relPath === 'manifest.json') {
        $manifestEntryIdx = $item['index'];
    }
    if ($relPath === 'module.js') {
        $hasModuleJs = true;
    }
    $filesToExtract[] = [
        'index'    => $item['index'],
        'segments' => $segs,
        'relPath'  => $relPath,
    ];
}

if ($manifestEntryIdx === null || !$hasModuleJs) {
    $zip->close();
    respondJson([
        'ok'    => false,
        'error' => 'O pacote .zip deve conter obrigatoriamente "manifest.json" e "module.js" válidos.',
    ], 400);
}

$manifestRaw = $zip->getFromIndex($manifestEntryIdx);
$manifest = is_string($manifestRaw) ? json_decode($manifestRaw, true) : null;
if (!is_array($manifest)) {
    $zip->close();
    respondJson(['ok' => false, 'error' => 'O arquivo manifest.json do módulo não é um JSON válido.'], 400);
}

$modId = strtolower(trim((string) ($manifest['id'] ?? '')));
if (!preg_match('/^[a-z0-9_-]{2,40}$/', $modId)) {
    $zip->close();
    respondJson([
        'ok'    => false,
        'error' => 'O campo "id" em manifest.json deve conter apenas letras minúsculas, números, "-" ou "_" (2 a 40 caracteres).',
    ], 400);
}

$targetDir = $baseDir . DIRECTORY_SEPARATOR . $modId;
if (!is_dir($targetDir) && !@mkdir($targetDir, 0755, true)) {
    $zip->close();
    respondJson(['ok' => false, 'error' => 'Não foi possível criar a pasta do módulo em /modulos/.'], 500);
}

$realTargetDir = realpath($targetDir);
if ($realTargetDir === false || !str_starts_with($realTargetDir, $baseDir . DIRECTORY_SEPARATOR)) {
    $zip->close();
    respondJson(['ok' => false, 'error' => 'Destino do módulo fora de /modulos/ bloqueado.'], 403);
}

// 2. Extração controlada arquivo por arquivo (sem extractTo)
foreach ($filesToExtract as $f) {
    $bytes = $zip->getFromIndex($f['index']);
    if ($bytes === false) {
        $zip->close();
        respondJson(['ok' => false, 'error' => 'Falha ao ler arquivo "' . $f['relPath'] . '" do .zip.'], 500);
    }

    $destPath = $realTargetDir . DIRECTORY_SEPARATOR . implode(DIRECTORY_SEPARATOR, $f['segments']);
    $destParent = dirname($destPath);
    if (!is_dir($destParent) && !@mkdir($destParent, 0755, true)) {
        $zip->close();
        respondJson(['ok' => false, 'error' => 'Falha ao criar subdiretório do módulo.'], 500);
    }

    $realParent = realpath($destParent);
    if ($realParent === false || ($realParent !== $realTargetDir && !str_starts_with($realParent, $realTargetDir . DIRECTORY_SEPARATOR))) {
        $zip->close();
        respondJson(['ok' => false, 'error' => 'Tentativa de gravação fora da pasta do módulo bloqueada.'], 403);
    }

    if (@file_put_contents($destPath, $bytes) === false) {
        $zip->close();
        respondJson(['ok' => false, 'error' => 'Falha ao gravar arquivo "' . $f['relPath'] . '".'], 500);
    }
    @chmod($destPath, 0644);
}
$zip->close();

// 3. Normaliza manifest.json aplicando o escopo escolhido pelo usuário e atualiza registry.json
$manifest['id'] = $modId;
$manifest['title'] = (string) ($manifest['title'] ?? ucfirst($modId));
$manifest['group'] = in_array(($manifest['group'] ?? ''), ['principal', 'ferramenta', 'especial'], true)
    ? $manifest['group']
    : 'principal';
$manifest['order'] = isset($manifest['order']) ? (int) $manifest['order'] : 50;
$manifest['icon'] = (string) ($manifest['icon'] ?? 'layers');
$manifest['pinnable'] = isset($manifest['pinnable']) ? (bool) $manifest['pinnable'] : ($manifest['group'] === 'principal');
$manifest['context'] = $targetContext;

@file_put_contents(
    $realTargetDir . DIRECTORY_SEPARATOR . 'manifest.json',
    json_encode($manifest, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) . "\n"
);

$registryIds = rebuildRegistryFile($baseDir);

respondJson([
    'ok'       => true,
    'module'   => $manifest,
    'registry' => $registryIds,
]);
