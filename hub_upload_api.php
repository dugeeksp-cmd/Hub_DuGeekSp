<?php
/**
 * Hub Central DuGeekSP — API de Upload de Arquivos (2 Níveis: Pessoal / Trabalho -> Subpasta)
 * Compatível com hospedagem compartilhada PHP 8+ (ValueHost / DirectAdmin).
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Hub-Token');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$BASE_UPLOAD_DIR = __DIR__ . DIRECTORY_SEPARATOR . 'uploads';
$ALLOWED_SCOPES  = ['pessoal', 'trabalho'];
$BLOCKED_EXTS    = ['php', 'phtml', 'php3', 'php4', 'php5', 'php7', 'php8', 'phar', 'pl', 'py', 'rb', 'cgi', 'sh', 'bash', 'exe', 'bat', 'cmd', 'vbs', 'htaccess', 'htpasswd'];
$MAX_FILE_BYTES  = 25 * 1024 * 1024; // 25 MB

function respondJson(array $payload, int $status = 200): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit;
}

function sanitizeSegment(string $raw, string $fallback = 'geral'): string {
    $clean = strtolower(trim($raw));
    $clean = preg_replace('/[^a-z0-9_-]+/', '-', $clean) ?? '';
    $clean = trim($clean, '-_');
    return $clean !== '' ? substr($clean, 0, 48) : $fallback;
}

function sanitizeFileName(string $rawName): string {
    $base = basename($rawName);
    $info = pathinfo($base);
    $name = preg_replace('/[^a-zA-Z0-9._-]+/', '-', $info['filename'] ?? 'arquivo') ?? 'arquivo';
    $name = trim($name, '.-_') ?: 'arquivo';
    $ext  = strtolower(preg_replace('/[^a-zA-Z0-9]+/', '', $info['extension'] ?? '') ?? '');
    return $ext !== '' ? substr($name, 0, 80) . '.' . $ext : substr($name, 0, 80);
}

function ensureBaseFolders(string $baseDir, array $scopes): void {
    if (!is_dir($baseDir)) {
        @mkdir($baseDir, 0755, true);
    }
    foreach ($scopes as $scope) {
        $scopeDir = $baseDir . DIRECTORY_SEPARATOR . $scope;
        if (!is_dir($scopeDir)) {
            @mkdir($scopeDir, 0755, true);
        }
        $defaultSub = $scopeDir . DIRECTORY_SEPARATOR . 'geral';
        if (!is_dir($defaultSub)) {
            @mkdir($defaultSub, 0755, true);
        }
    }
}

ensureBaseFolders($BASE_UPLOAD_DIR, $ALLOWED_SCOPES);

$action = (string) ($_REQUEST['action'] ?? 'list');

// ============================================================================
// 1. LISTAR PASTAS DE 2º NÍVEL E ARQUIVOS
// ============================================================================
if ($action === 'list') {
    $result = [
        'ok'      => true,
        'scopes'  => [],
        'files'   => [],
    ];

    foreach ($ALLOWED_SCOPES as $scope) {
        $scopePath = $BASE_UPLOAD_DIR . DIRECTORY_SEPARATOR . $scope;
        $folders = [];
        $entries = @scandir($scopePath) ?: [];
        foreach ($entries as $entry) {
            if ($entry === '.' || $entry === '..' || str_starts_with($entry, '.')) {
                continue;
            }
            $folderPath = $scopePath . DIRECTORY_SEPARATOR . $entry;
            if (!is_dir($folderPath)) {
                continue;
            }
            $folders[] = $entry;
            $subEntries = @scandir($folderPath) ?: [];
            foreach ($subEntries as $fileEntry) {
                if ($fileEntry === '.' || $fileEntry === '..' || str_starts_with($fileEntry, '.')) {
                    continue;
                }
                $fullFile = $folderPath . DIRECTORY_SEPARATOR . $fileEntry;
                if (!is_file($fullFile)) {
                    continue;
                }
                $result['files'][] = [
                    'id'        => sha1($scope . '/' . $entry . '/' . $fileEntry),
                    'scope'     => $scope,
                    'folder'    => $entry,
                    'name'      => $fileEntry,
                    'size'      => (int) (@filesize($fullFile) ?: 0),
                    'url'       => './uploads/' . rawurlencode($scope) . '/' . rawurlencode($entry) . '/' . rawurlencode($fileEntry),
                    'updatedAt' => date('c', (int) (@filemtime($fullFile) ?: time())),
                ];
            }
        }
        sort($folders);
        $result['scopes'][$scope] = $folders;
    }

    usort($result['files'], static fn(array $a, array $b): int => strcmp($b['updatedAt'], $a['updatedAt']));
    respondJson($result);
}

// ============================================================================
// 2. CRIAR SUBPASTA DE 2º NÍVEL (uploads/<scope>/<subpasta>)
// ============================================================================
if ($action === 'mkdir' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $rawBody = file_get_contents('php://input');
    $json = $rawBody ? json_decode($rawBody, true) : null;
    $scope = strtolower(trim((string) ($json['scope'] ?? $_POST['scope'] ?? 'pessoal')));
    $folderRaw = (string) ($json['folder'] ?? $_POST['folder'] ?? '');

    if (!in_array($scope, $ALLOWED_SCOPES, true)) {
        respondJson(['ok' => false, 'error' => 'Escopo inválido (use pessoal ou trabalho).'], 400);
    }

    $folder = sanitizeSegment($folderRaw, '');
    if ($folder === '') {
        respondJson(['ok' => false, 'error' => 'Nome da subpasta inválido.'], 400);
    }

    $targetDir = $BASE_UPLOAD_DIR . DIRECTORY_SEPARATOR . $scope . DIRECTORY_SEPARATOR . $folder;
    if (!is_dir($targetDir) && !@mkdir($targetDir, 0755, true)) {
        respondJson(['ok' => false, 'error' => 'Não foi possível criar a pasta no servidor.'], 500);
    }

    respondJson(['ok' => true, 'scope' => $scope, 'folder' => $folder]);
}

// ============================================================================
// 3. UPLOAD DE ARQUIVO PARA uploads/<scope>/<folder>/
// ============================================================================
if ($action === 'upload' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $scope = strtolower(trim((string) ($_POST['scope'] ?? 'pessoal')));
    if (!in_array($scope, $ALLOWED_SCOPES, true)) {
        respondJson(['ok' => false, 'error' => 'Escopo inválido (use pessoal ou trabalho).'], 400);
    }

    $folder = sanitizeSegment((string) ($_POST['folder'] ?? 'geral'), 'geral');
    $targetDir = $BASE_UPLOAD_DIR . DIRECTORY_SEPARATOR . $scope . DIRECTORY_SEPARATOR . $folder;
    if (!is_dir($targetDir) && !@mkdir($targetDir, 0755, true)) {
        respondJson(['ok' => false, 'error' => 'Falha ao preparar a pasta de destino.'], 500);
    }

    if (!isset($_FILES['file']) || !is_array($_FILES['file'])) {
        respondJson(['ok' => false, 'error' => 'Nenhum arquivo enviado no campo "file".'], 400);
    }

    $file = $_FILES['file'];
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        respondJson(['ok' => false, 'error' => 'Erro no envio do arquivo (código ' . (int) ($file['error'] ?? -1) . ').'], 400);
    }

    $size = (int) ($file['size'] ?? 0);
    if ($size <= 0 || $size > $MAX_FILE_BYTES) {
        respondJson(['ok' => false, 'error' => 'Tamanho inválido (máximo permitido: 25 MB).'], 400);
    }

    $safeName = sanitizeFileName((string) ($file['name'] ?? 'arquivo'));
    $ext = strtolower(pathinfo($safeName, PATHINFO_EXTENSION));
    if ($ext !== '' && in_array($ext, $BLOCKED_EXTS, true)) {
        respondJson(['ok' => false, 'error' => 'Tipo de arquivo bloqueado por segurança (.' . $ext . ').'], 403);
    }

    $destPath = $targetDir . DIRECTORY_SEPARATOR . $safeName;
    if (file_exists($destPath)) {
        $info = pathinfo($safeName);
        $base = $info['filename'] ?? 'arquivo';
        $safeName = $base . '-' . date('His') . ($ext !== '' ? '.' . $ext : '');
        $destPath = $targetDir . DIRECTORY_SEPARATOR . $safeName;
    }

    if (!@move_uploaded_file((string) $file['tmp_name'], $destPath)) {
        respondJson(['ok' => false, 'error' => 'Não foi possível gravar o arquivo no servidor.'], 500);
    }

    @chmod($destPath, 0644);

    respondJson([
        'ok'   => true,
        'file' => [
            'id'        => sha1($scope . '/' . $folder . '/' . $safeName),
            'scope'     => $scope,
            'folder'    => $folder,
            'name'      => $safeName,
            'size'      => (int) (@filesize($destPath) ?: $size),
            'url'       => './uploads/' . rawurlencode($scope) . '/' . rawurlencode($folder) . '/' . rawurlencode($safeName),
            'updatedAt' => date('c'),
        ],
    ]);
}

// ============================================================================
// 4. EXCLUIR ARQUIVO ENVIADO
// ============================================================================
if ($action === 'delete' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $rawBody = file_get_contents('php://input');
    $json = $rawBody ? json_decode($rawBody, true) : null;
    $scope  = strtolower(trim((string) ($json['scope'] ?? $_POST['scope'] ?? '')));
    $folder = sanitizeSegment((string) ($json['folder'] ?? $_POST['folder'] ?? ''), '');
    $name   = sanitizeFileName((string) ($json['name'] ?? $_POST['name'] ?? ''));

    if (!in_array($scope, $ALLOWED_SCOPES, true) || $folder === '' || $name === '') {
        respondJson(['ok' => false, 'error' => 'Parâmetros inválidos para exclusão.'], 400);
    }

    $realBase = realpath($BASE_UPLOAD_DIR);
    $candidate = $BASE_UPLOAD_DIR . DIRECTORY_SEPARATOR . $scope . DIRECTORY_SEPARATOR . $folder . DIRECTORY_SEPARATOR . $name;
    $realTarget = realpath($candidate);

    if ($realBase === false || $realTarget === false || !str_starts_with($realTarget, $realBase . DIRECTORY_SEPARATOR) || !is_file($realTarget)) {
        respondJson(['ok' => false, 'error' => 'Arquivo não encontrado.'], 404);
    }

    if (!@unlink($realTarget)) {
        respondJson(['ok' => false, 'error' => 'Não foi possível excluir o arquivo.'], 500);
    }

    respondJson(['ok' => true]);
}

respondJson(['ok' => false, 'error' => 'Ação não reconhecida.'], 400);
