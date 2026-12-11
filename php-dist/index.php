<?php
declare(strict_types=1);

/**
 * ============================================================================
 * HUB CENTRAL DUGEEKSP — ESTRATÉGIA, DESIGN & DESENVOLVIMENTO
 * ============================================================================
 * Código-fonte completo e consolidado para deploy via FTP (PHP 8.0+).
 * Zero banco de dados externo: persistência em JSON local com trava LOCK_EX.
 *
 * INSTRUÇÕES DE CONFIGURAÇÃO ANTES DO DEPLOY:
 * 1. Altere a senha do administrador em $ADMIN_PASSWORD logo abaixo.
 * 2. Faça upload da sua logo para a mesma pasta como "logo-dugeeksp.png"
 *    ou ajuste $LOGO_PATH e $FAVICON_PATH abaixo (ou diretamente no painel).
 * 3. Garanta permissão de escrita na pasta deste arquivo para criação
 *    automática de "dugeeksp_data.json" e crie o ".htaccess" de proteção.
 * ============================================================================
 */

// ============================================================================
// 1. CONFIGURAÇÕES PRINCIPAIS (EDITE AQUI)
// ============================================================================
$ADMIN_PASSWORD = 'DuGeek@2026';                   // <-- ALTERE A SENHA DO ADMINISTRADOR AQUI
$LOGO_PATH      = './logo-dugeeksp.png';           // <-- CAMINHO DA LOGO OFICIAL (EX: ./logo-dugeeksp.png)
$FAVICON_PATH   = './logo-dugeeksp.png';           // <-- CAMINHO DO FAVICON (<link rel="icon">)
$DATA_FILE      = __DIR__ . '/dugeeksp_data.json'; // <-- ARQUIVO JSON DE PERSISTÊNCIA LOCAL
$APP_VERSION    = 'v2.0.0';

// ============================================================================
// 2. SEGURANÇA, HEADERS E SESSÃO PHP
// ============================================================================
header('X-Frame-Options: SAMEORIGIN');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');

if (session_status() === PHP_SESSION_NONE) {
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443);

    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'secure'   => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

if (empty($_SESSION['dugeek_csrf'])) {
    $_SESSION['dugeek_csrf'] = bin2hex(random_bytes(32));
}
$CSRF_TOKEN = $_SESSION['dugeek_csrf'];
$IS_ADMIN   = !empty($_SESSION['dugeek_admin_auth']) && $_SESSION['dugeek_admin_auth'] === true;

// ============================================================================
// 3. FUNÇÕES AUXILIARES DE SEGURANÇA E SANITIZAÇÃO
// ============================================================================
function h(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function sanitizeUrl(?string $url): string
{
    $url = trim((string)$url);
    if ($url === '') {
        return '';
    }
    if (preg_match('/^(javascript|data|vbscript):/i', $url)) {
        return '';
    }
    if (preg_match('/^(https?:\/\/|\/|\.\/|\.\.\/)/i', $url)) {
        return $url;
    }
    if (filter_var('https://' . $url, FILTER_VALIDATE_URL)) {
        return 'https://' . $url;
    }
    return '';
}

function normalizeServerPath(string $path): string
{
    $path = str_replace(['\\', "\0"], ['/', ''], trim($path));
    return rtrim($path, '/');
}

function formatReadableName(string $raw): string
{
    $name = preg_replace('/\.(html?|php)$/i', '', $raw) ?? $raw;
    $name = str_replace(['-', '_'], ' ', $name);
    $name = preg_replace('/\s+/', ' ', trim($name)) ?? $name;
    return $name !== '' ? mb_convert_case($name, MB_CASE_TITLE, 'UTF-8') : 'Projeto';
}

function getInitials(string $title): string
{
    $words = preg_split('/\s+/u', trim($title)) ?: [];
    $words = array_values(array_filter($words, static fn(string $w): bool => $w !== ''));
    if (count($words) === 0) {
        return 'DG';
    }
    if (count($words) === 1) {
        return mb_strtoupper(mb_substr($words[0], 0, 2, 'UTF-8'), 'UTF-8');
    }
    return mb_strtoupper(
        mb_substr($words[0], 0, 1, 'UTF-8') . mb_substr($words[1], 0, 1, 'UTF-8'),
        'UTF-8'
    );
}

function verifyCsrf(?string $token): bool
{
    return isset($_SESSION['dugeek_csrf']) && is_string($token) && hash_equals($_SESSION['dugeek_csrf'], $token);
}

// ============================================================================
// 4. PERSISTÊNCIA EM JSON LOCAL (LOCK_EX)
// ============================================================================
function getDefaultTools(): array
{
    return [
        [
            'id'       => 'tool_firebase',
            'name'     => 'Firebase Console',
            'url'      => 'https://console.firebase.google.com/',
            'category' => 'Cloud & BaaS',
            'icon'     => 'firebase',
            'color'    => '#FFCA28',
        ],
        [
            'id'       => 'tool_github',
            'name'     => 'GitHub',
            'url'      => 'https://github.com/',
            'category' => 'Repositórios & Git',
            'icon'     => 'github',
            'color'    => '#E2E8F0',
        ],
        [
            'id'       => 'tool_aistudio',
            'name'     => 'Google AI Studio',
            'url'      => 'https://aistudio.google.com/',
            'category' => 'IA & Prompts',
            'icon'     => 'aistudio',
            'color'    => '#00B4D8',
        ],
        [
            'id'       => 'tool_chatgpt',
            'name'     => 'ChatGPT',
            'url'      => 'https://chatgpt.com/',
            'category' => 'IA & Assistente',
            'icon'     => 'chatgpt',
            'color'    => '#00F5D4',
        ],
        [
            'id'       => 'tool_gemini',
            'name'     => 'Gemini',
            'url'      => 'https://gemini.google.com/',
            'category' => 'IA Google',
            'icon'     => 'gemini',
            'color'    => '#38BDF8',
        ],
    ];
}

function getDefaultData(): array
{
    return [
        'settings'  => [
            'logo_path'    => '',
            'favicon_path' => '',
        ],
        'sources'   => [],
        'projects'  => [],
        'tools'     => getDefaultTools(),
        'last_sync' => date('Y-m-d H:i:s'),
    ];
}

function loadData(string $dataFile): array
{
    if (!file_exists($dataFile)) {
        $initial = getDefaultData();
        saveData($dataFile, $initial);
        return $initial;
    }

    $raw = @file_get_contents($dataFile);
    if ($raw === false || trim($raw) === '') {
        return getDefaultData();
    }

    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        return getDefaultData();
    }

    $defaults = getDefaultData();
    $decoded['settings']  = array_merge($defaults['settings'], is_array($decoded['settings'] ?? null) ? $decoded['settings'] : []);
    $decoded['sources']   = is_array($decoded['sources'] ?? null) ? $decoded['sources'] : [];
    $decoded['projects']  = is_array($decoded['projects'] ?? null) ? $decoded['projects'] : [];
    $decoded['tools']     = (is_array($decoded['tools'] ?? null) && count($decoded['tools']) > 0) ? $decoded['tools'] : $defaults['tools'];
    $decoded['last_sync'] = (string)($decoded['last_sync'] ?? date('Y-m-d H:i:s'));

    return $decoded;
}

function saveData(string $dataFile, array $data): bool
{
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        return false;
    }
    return @file_put_contents($dataFile, $json, LOCK_EX) !== false;
}

// ============================================================================
// 5. MOTOR HÍBRIDO DE VARREDURA & EXTRAÇÃO DE METADADOS (SEM CÓPIA DE IMAGENS)
// ============================================================================
function extractTitleFromFile(string $filePath, string $fallbackName): string
{
    $content = @file_get_contents($filePath, false, null, 0, 32768);
    if ($content === false || $content === '') {
        return formatReadableName($fallbackName);
    }

    if (preg_match('/<title[^>]*>(.*?)<\/title>/is', $content, $matches)) {
        $rawTitle = trim($matches[1]);
        if ($rawTitle !== '' && !str_contains($rawTitle, '<?')) {
            $clean = html_entity_decode(strip_tags($rawTitle), ENT_QUOTES | ENT_HTML5, 'UTF-8');
            $clean = preg_replace('/\s+/', ' ', trim($clean)) ?? '';
            if ($clean !== '') {
                return mb_substr($clean, 0, 90, 'UTF-8');
            }
        }
    }

    return formatReadableName($fallbackName);
}

function resolveRelativeAssetUrl(string $assetPath, string $baseUrl, string $projectDir): string
{
    $assetPath = trim($assetPath);
    if ($assetPath === '' || preg_match('/^(data:|javascript:|vbscript:|<\?)/i', $assetPath)) {
        return '';
    }
    if (preg_match('/^https?:\/\//i', $assetPath)) {
        return $assetPath;
    }

    $cleanRel = strtok($assetPath, '?#') ?: '';
    $cleanRel = ltrim(str_replace('\\', '/', $cleanRel), '/');
    if ($cleanRel === '' || str_contains($cleanRel, '..')) {
        return '';
    }

    $realBase = @realpath($projectDir);
    $realFile = @realpath($projectDir . '/' . $cleanRel);
    if ($realBase !== false && $realFile !== false && str_starts_with($realFile, $realBase) && is_file($realFile)) {
        return rtrim($baseUrl, '/') . '/' . ltrim($assetPath, '/');
    }

    return '';
}

function detectLogoUrl(string $projectDir, string $projectUrl, string $entryFile): string
{
    $commonCandidates = [
        'logo.svg',
        'logo.png',
        'logo.webp',
        'logo.jpg',
        'assets/logo.svg',
        'assets/logo.png',
        'assets/img/logo.svg',
        'assets/img/logo.png',
        'img/logo.svg',
        'img/logo.png',
        'images/logo.png',
        'favicon.svg',
        'favicon.png',
        'icon.png',
        'apple-touch-icon.png',
        'favicon.ico',
    ];

    foreach ($commonCandidates as $candidate) {
        if (@is_file($projectDir . '/' . $candidate)) {
            return rtrim($projectUrl, '/') . '/' . $candidate;
        }
    }

    $content = @file_get_contents($entryFile, false, null, 0, 32768);
    if ($content !== false && $content !== '') {
        if (preg_match('/<link[^>]+rel=["\'][^"\']*(?:icon|apple-touch-icon)[^"\']*["\'][^>]+href=["\']([^"\']+)["\']/i', $content, $m)
            || preg_match('/<link[^>]+href=["\']([^"\']+)["\'][^>]+rel=["\'][^"\']*(?:icon|apple-touch-icon)[^"\']*["\']/i', $content, $m)) {
            $resolved = resolveRelativeAssetUrl($m[1], $projectUrl, $projectDir);
            if ($resolved !== '') {
                return $resolved;
            }
        }

        if (preg_match('/<img[^>]+(?:class|alt|id)=["\'][^"\']*logo[^"\']*["\'][^>]+src=["\']([^"\']+)["\']/i', $content, $m)
            || preg_match('/<img[^>]+src=["\']([^"\']*logo[^"\']+)["\']/i', $content, $m)) {
            $resolved = resolveRelativeAssetUrl($m[1], $projectUrl, $projectDir);
            if ($resolved !== '') {
                return $resolved;
            }
        }
    }

    return '';
}

function syncAllSources(array &$data, bool $forceUpdateMetadata = false): bool
{
    $changed      = false;
    $sources      = $data['sources'] ?? [];
    $projects     = $data['projects'] ?? [];
    $seenAutoKeys = [];
    $hubRealDir   = @realpath(__DIR__) ?: __DIR__;
    $hubRealFile  = @realpath(__FILE__) ?: __FILE__;

    $ignoredDirs = [
        '.', '..', '.git', '.svn', '.vscode', '.idea', '.well-known',
        'node_modules', 'vendor', 'cgi-bin', '__macosx',
    ];

    foreach ($sources as $source) {
        $sourceId   = (string)($source['id'] ?? '');
        $sourcePath = normalizeServerPath((string)($source['path'] ?? ''));
        $sourceUrl  = rtrim(sanitizeUrl((string)($source['url'] ?? '')), '/');

        if ($sourceId === '' || $sourcePath === '' || $sourceUrl === '' || !@is_dir($sourcePath) || !@is_readable($sourcePath)) {
            continue;
        }

        $entries = @scandir($sourcePath);
        if (!is_array($entries)) {
            continue;
        }

        foreach ($entries as $entry) {
            if ($entry === '.' || $entry === '..' || str_starts_with($entry, '.') || in_array(strtolower($entry), $ignoredDirs, true)) {
                continue;
            }

            $fullPath = $sourcePath . '/' . $entry;

            if (@is_dir($fullPath)) {
                if (@realpath($fullPath) === $hubRealDir) {
                    continue;
                }

                $entryFile = '';
                foreach (['index.html', 'index.htm', 'index.php'] as $idxName) {
                    if (@is_file($fullPath . '/' . $idxName)) {
                        $entryFile = $fullPath . '/' . $idxName;
                        break;
                    }
                }

                if ($entryFile === '') {
                    continue;
                }

                $projKey = 'auto_' . md5($sourceId . '|dir|' . $entry);
                $seenAutoKeys[$projKey] = true;

                $projUrl = $sourceUrl . '/' . rawurlencode($entry);
                $title   = extractTitleFromFile($entryFile, $entry);
                $logoUrl = detectLogoUrl($fullPath, $projUrl, $entryFile);

                if (!isset($projects[$projKey])) {
                    $projects[$projKey] = [
                        'id'             => $projKey,
                        'source_id'      => $sourceId,
                        'origin'         => 'auto',
                        'type'           => 'project',
                        'title'          => $title,
                        'custom_title'   => '',
                        'url'            => $projUrl,
                        'admin_url'      => '',
                        'logo_url'       => $logoUrl,
                        'custom_logo'    => '',
                        'visibility'     => 'private',
                        'tags'           => ['Sistema'],
                        'notes'          => '',
                        'exists_on_disk' => true,
                        'discovered_at'  => date('Y-m-d H:i:s'),
                        'updated_at'     => date('Y-m-d H:i:s'),
                    ];
                    $changed = true;
                } else {
                    if (empty($projects[$projKey]['exists_on_disk'])) {
                        $projects[$projKey]['exists_on_disk'] = true;
                        $changed = true;
                    }
                    if ($projects[$projKey]['url'] !== $projUrl) {
                        $projects[$projKey]['url'] = $projUrl;
                        $changed = true;
                    }
                    if (($forceUpdateMetadata || empty($projects[$projKey]['title'])) && $projects[$projKey]['title'] !== $title) {
                        $projects[$projKey]['title'] = $title;
                        $changed = true;
                    }
                    if (($forceUpdateMetadata || empty($projects[$projKey]['logo_url'])) && $logoUrl !== '' && $projects[$projKey]['logo_url'] !== $logoUrl) {
                        $projects[$projKey]['logo_url'] = $logoUrl;
                        $changed = true;
                    }
                }
            } elseif (@is_file($fullPath) && preg_match('/\.html?$/i', $entry)) {
                if (@realpath($fullPath) === $hubRealFile || preg_match('/^index\.html?$/i', $entry)) {
                    continue;
                }

                $projKey = 'auto_' . md5($sourceId . '|file|' . $entry);
                $seenAutoKeys[$projKey] = true;

                $projUrl = $sourceUrl . '/' . rawurlencode($entry);
                $title   = extractTitleFromFile($fullPath, $entry);
                $logoUrl = detectLogoUrl($sourcePath, $sourceUrl, $fullPath);

                if (!isset($projects[$projKey])) {
                    $projects[$projKey] = [
                        'id'             => $projKey,
                        'source_id'      => $sourceId,
                        'origin'         => 'auto',
                        'type'           => 'guide',
                        'title'          => $title,
                        'custom_title'   => '',
                        'url'            => $projUrl,
                        'admin_url'      => '',
                        'logo_url'       => $logoUrl,
                        'custom_logo'    => '',
                        'visibility'     => 'private',
                        'tags'           => ['Tutorial', 'Guia'],
                        'notes'          => '',
                        'exists_on_disk' => true,
                        'discovered_at'  => date('Y-m-d H:i:s'),
                        'updated_at'     => date('Y-m-d H:i:s'),
                    ];
                    $changed = true;
                } else {
                    if (empty($projects[$projKey]['exists_on_disk'])) {
                        $projects[$projKey]['exists_on_disk'] = true;
                        $changed = true;
                    }
                    if ($projects[$projKey]['url'] !== $projUrl) {
                        $projects[$projKey]['url'] = $projUrl;
                        $changed = true;
                    }
                    if ($forceUpdateMetadata && $projects[$projKey]['title'] !== $title) {
                        $projects[$projKey]['title'] = $title;
                        $changed = true;
                    }
                }
            }
        }
    }

    foreach ($projects as $key => $proj) {
        if (($proj['origin'] ?? '') === 'auto') {
            $existsNow = isset($seenAutoKeys[$key]);
            if ((bool)($proj['exists_on_disk'] ?? true) !== $existsNow) {
                $projects[$key]['exists_on_disk'] = $existsNow;
                $changed = true;
            }
        }
    }

    if ($changed || $forceUpdateMetadata) {
        $data['projects']  = $projects;
        $data['last_sync'] = date('Y-m-d H:i:s');
    }

    return $changed || $forceUpdateMetadata;
}

// ============================================================================
// 6. CARREGAMENTO DE DADOS E ROTAS DE AUTENTICAÇÃO / API JSON
// ============================================================================
$data = loadData($DATA_FILE);

if (syncAllSources($data, false)) {
    saveData($DATA_FILE, $data);
}

$loginError = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'login') {
    $csrf     = $_POST['csrf_token'] ?? '';
    $password = (string)($_POST['password'] ?? '');

    if (!verifyCsrf($csrf)) {
        $loginError = 'Sessão expirada. Atualize a página e tente novamente.';
    } elseif (hash_equals($ADMIN_PASSWORD, $password)) {
        session_regenerate_id(true);
        $_SESSION['dugeek_admin_auth'] = true;
        $_SESSION['dugeek_csrf']       = bin2hex(random_bytes(32));
        header('Location: ' . strtok($_SERVER['REQUEST_URI'], '?'));
        exit;
    } else {
        $loginError = 'Senha incorreta. Verifique e tente novamente.';
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'logout') {
    if (verifyCsrf($_POST['csrf_token'] ?? '')) {
        $_SESSION = [];
        session_destroy();
    }
    header('Location: ' . strtok($_SERVER['REQUEST_URI'], '?'));
    exit;
}

if (isset($_GET['api']) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    header('Content-Type: application/json; charset=UTF-8');

    if (!$IS_ADMIN) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => 'Acesso não autorizado.']);
        exit;
    }

    $input = json_decode((string)file_get_contents('php://input'), true);
    if (!is_array($input) || !verifyCsrf($input['csrf_token'] ?? '')) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Token de segurança inválido.']);
        exit;
    }

    $cmd = (string)($input['cmd'] ?? '');

    switch ($cmd) {
        case 'toggle_visibility':
            $id = (string)($input['id'] ?? '');
            if (!isset($data['projects'][$id])) {
                echo json_encode(['ok' => false, 'error' => 'Projeto não encontrado.']);
                exit;
            }
            $current = $data['projects'][$id]['visibility'] ?? 'private';
            $next    = $current === 'public' ? 'private' : 'public';
            $data['projects'][$id]['visibility'] = $next;
            $data['projects'][$id]['updated_at'] = date('Y-m-d H:i:s');
            saveData($DATA_FILE, $data);
            echo json_encode(['ok' => true, 'visibility' => $next, 'data' => $data]);
            exit;

        case 'update_project':
            $id = (string)($input['id'] ?? '');
            if (!isset($data['projects'][$id])) {
                echo json_encode(['ok' => false, 'error' => 'Projeto não encontrado.']);
                exit;
            }
            $p = &$data['projects'][$id];

            if (array_key_exists('custom_title', $input)) {
                $p['custom_title'] = mb_substr(trim((string)$input['custom_title']), 0, 100, 'UTF-8');
            }
            if (array_key_exists('url', $input) && ($p['origin'] ?? '') === 'manual') {
                $url = sanitizeUrl((string)$input['url']);
                if ($url === '') {
                    echo json_encode(['ok' => false, 'error' => 'URL principal inválida.']);
                    exit;
                }
                $p['url'] = $url;
            }
            if (array_key_exists('admin_url', $input)) {
                $p['admin_url'] = sanitizeUrl((string)$input['admin_url']);
            }
            if (array_key_exists('custom_logo', $input)) {
                $p['custom_logo'] = sanitizeUrl((string)$input['custom_logo']);
            }
            if (array_key_exists('type', $input) && in_array($input['type'], ['project', 'guide'], true)) {
                $p['type'] = $input['type'];
            }
            if (array_key_exists('visibility', $input) && in_array($input['visibility'], ['public', 'private'], true)) {
                $p['visibility'] = $input['visibility'];
            }
            if (array_key_exists('tags', $input)) {
                $rawTags = is_array($input['tags']) ? $input['tags'] : explode(',', (string)$input['tags']);
                $cleanTags = [];
                foreach ($rawTags as $t) {
                    $t = trim((string)$t);
                    if ($t !== '' && !in_array($t, $cleanTags, true)) {
                        $cleanTags[] = mb_substr($t, 0, 32, 'UTF-8');
                    }
                }
                $p['tags'] = $cleanTags;
            }
            if (array_key_exists('notes', $input)) {
                $p['notes'] = mb_substr(trim((string)$input['notes']), 0, 4000, 'UTF-8');
            }
            $p['updated_at'] = date('Y-m-d H:i:s');
            unset($p);

            saveData($DATA_FILE, $data);
            echo json_encode(['ok' => true, 'data' => $data]);
            exit;

        case 'add_manual_project':
            $title    = mb_substr(trim((string)($input['title'] ?? '')), 0, 100, 'UTF-8');
            $url      = sanitizeUrl((string)($input['url'] ?? ''));
            $adminUrl = sanitizeUrl((string)($input['admin_url'] ?? ''));
            $logoUrl  = sanitizeUrl((string)($input['logo_url'] ?? ''));
            $type     = in_array($input['type'] ?? '', ['project', 'guide'], true) ? $input['type'] : 'project';
            $vis      = in_array($input['visibility'] ?? '', ['public', 'private'], true) ? $input['visibility'] : 'private';
            $notes    = mb_substr(trim((string)($input['notes'] ?? '')), 0, 4000, 'UTF-8');

            if ($title === '' || $url === '') {
                echo json_encode(['ok' => false, 'error' => 'Nome e URL principal são obrigatórios.']);
                exit;
            }

            $rawTags = is_array($input['tags'] ?? null) ? $input['tags'] : explode(',', (string)($input['tags'] ?? ''));
            $tags = [];
            foreach ($rawTags as $t) {
                $t = trim((string)$t);
                if ($t !== '' && !in_array($t, $tags, true)) {
                    $tags[] = mb_substr($t, 0, 32, 'UTF-8');
                }
            }

            $id = 'man_' . bin2hex(random_bytes(6));
            $data['projects'][$id] = [
                'id'             => $id,
                'source_id'      => 'manual',
                'origin'         => 'manual',
                'type'           => $type,
                'title'          => $title,
                'custom_title'   => '',
                'url'            => $url,
                'admin_url'      => $adminUrl,
                'logo_url'       => $logoUrl,
                'custom_logo'    => '',
                'visibility'     => $vis,
                'tags'           => $tags,
                'notes'          => $notes,
                'exists_on_disk' => true,
                'discovered_at'  => date('Y-m-d H:i:s'),
                'updated_at'     => date('Y-m-d H:i:s'),
            ];

            saveData($DATA_FILE, $data);
            echo json_encode(['ok' => true, 'data' => $data]);
            exit;

        case 'delete_project':
            $id = (string)($input['id'] ?? '');
            if (!isset($data['projects'][$id])) {
                echo json_encode(['ok' => false, 'error' => 'Item não encontrado.']);
                exit;
            }
            unset($data['projects'][$id]);
            saveData($DATA_FILE, $data);
            echo json_encode(['ok' => true, 'data' => $data]);
            exit;

        case 'add_source':
            $name = mb_substr(trim((string)($input['name'] ?? '')), 0, 80, 'UTF-8');
            $path = normalizeServerPath((string)($input['path'] ?? ''));
            $url  = rtrim(sanitizeUrl((string)($input['url'] ?? '')), '/');

            if ($name === '' || $path === '' || $url === '') {
                echo json_encode(['ok' => false, 'error' => 'Preencha Nome, Caminho Físico e URL Pública.']);
                exit;
            }
            if (!@is_dir($path)) {
                echo json_encode(['ok' => false, 'error' => 'O diretório informado não existe ou não é acessível: ' . $path]);
                exit;
            }

            $srcId = 'src_' . bin2hex(random_bytes(5));
            $data['sources'][] = [
                'id'         => $srcId,
                'name'       => $name,
                'path'       => $path,
                'url'        => $url,
                'created_at' => date('Y-m-d H:i:s'),
            ];

            syncAllSources($data, true);
            saveData($DATA_FILE, $data);
            echo json_encode(['ok' => true, 'data' => $data]);
            exit;

        case 'delete_source':
            $srcId          = (string)($input['id'] ?? '');
            $removeProjects = !empty($input['remove_projects']);
            $data['sources'] = array_values(array_filter(
                $data['sources'],
                static fn(array $s): bool => ($s['id'] ?? '') !== $srcId
            ));
            if ($removeProjects) {
                foreach ($data['projects'] as $k => $p) {
                    if (($p['source_id'] ?? '') === $srcId) {
                        unset($data['projects'][$k]);
                    }
                }
            }
            saveData($DATA_FILE, $data);
            echo json_encode(['ok' => true, 'data' => $data]);
            exit;

        case 'rescan':
            syncAllSources($data, true);
            saveData($DATA_FILE, $data);
            echo json_encode(['ok' => true, 'data' => $data]);
            exit;

        case 'save_tool':
            $id       = trim((string)($input['id'] ?? ''));
            $name     = mb_substr(trim((string)($input['name'] ?? '')), 0, 60, 'UTF-8');
            $url      = sanitizeUrl((string)($input['url'] ?? ''));
            $category = mb_substr(trim((string)($input['category'] ?? 'Utilitário')), 0, 40, 'UTF-8');
            $icon     = trim((string)($input['icon'] ?? 'link'));
            $color    = preg_match('/^#[0-9a-fA-F]{6}$/', (string)($input['color'] ?? '')) ? $input['color'] : '#00B4D8';

            if ($name === '' || $url === '') {
                echo json_encode(['ok' => false, 'error' => 'Nome e URL da ferramenta são obrigatórios.']);
                exit;
            }

            if ($id !== '') {
                foreach ($data['tools'] as &$tool) {
                    if (($tool['id'] ?? '') === $id) {
                        $tool['name']     = $name;
                        $tool['url']      = $url;
                        $tool['category'] = $category;
                        $tool['icon']     = $icon;
                        $tool['color']    = $color;
                        break;
                    }
                }
                unset($tool);
            } else {
                $data['tools'][] = [
                    'id'       => 'tool_' . bin2hex(random_bytes(5)),
                    'name'     => $name,
                    'url'      => $url,
                    'category' => $category,
                    'icon'     => $icon,
                    'color'    => $color,
                ];
            }

            saveData($DATA_FILE, $data);
            echo json_encode(['ok' => true, 'data' => $data]);
            exit;

        case 'delete_tool':
            $id = (string)($input['id'] ?? '');
            $data['tools'] = array_values(array_filter(
                $data['tools'],
                static fn(array $t): bool => ($t['id'] ?? '') !== $id
            ));
            saveData($DATA_FILE, $data);
            echo json_encode(['ok' => true, 'data' => $data]);
            exit;

        case 'save_branding':
            $data['settings']['logo_path']    = sanitizeUrl((string)($input['logo_path'] ?? ''));
            $data['settings']['favicon_path'] = sanitizeUrl((string)($input['favicon_path'] ?? ''));
            saveData($DATA_FILE, $data);
            echo json_encode(['ok' => true, 'data' => $data]);
            exit;

        default:
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Comando desconhecido.']);
            exit;
    }
}

// ============================================================================
// 7. PREPARAÇÃO DOS DADOS PARA RENDERIZAÇÃO
// ============================================================================
$effectiveLogo    = !empty($data['settings']['logo_path']) ? $data['settings']['logo_path'] : $LOGO_PATH;
$effectiveFavicon = !empty($data['settings']['favicon_path']) ? $data['settings']['favicon_path'] : $FAVICON_PATH;

$forcePublicView = isset($_GET['view']) && $_GET['view'] === 'public';
$showLoginScreen = !$IS_ADMIN && isset($_GET['login']);
$showAdminScreen = $IS_ADMIN && !$forcePublicView;
$showPublicHome  = !$showLoginScreen && !$showAdminScreen;

$allProjects    = array_values($data['projects'] ?? []);
$publicProjects = array_values(array_filter(
    $allProjects,
    static fn(array $p): bool => ($p['visibility'] ?? 'private') === 'public' && ($p['exists_on_disk'] ?? true)
));

usort($publicProjects, static function (array $a, array $b): int {
    $ta = !empty($a['custom_title']) ? $a['custom_title'] : ($a['title'] ?? '');
    $tb = !empty($b['custom_title']) ? $b['custom_title'] : ($b['title'] ?? '');
    return strcasecmp($ta, $tb);
});

$publicTags = [];
foreach ($publicProjects as $p) {
    foreach ($p['tags'] ?? [] as $tag) {
        if (!in_array($tag, $publicTags, true)) {
            $publicTags[] = $tag;
        }
    }
}
sort($publicTags, SORT_NATURAL | SORT_FLAG_CASE);

$currentDir     = normalizeServerPath(__DIR__);
$parentDir      = normalizeServerPath(dirname(__DIR__));
$scheme         = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host           = $_SERVER['HTTP_HOST'] ?? 'localhost';
$baseExampleUrl = $scheme . '://' . $host;

function renderBrandLogo(string $logoSrc, string $sizeClass = 'h-10'): string
{
    $escapedSrc = h($logoSrc);
    return '
    <div class="brand-logo-wrap ' . h($sizeClass) . '">
        <img src="' . $escapedSrc . '" alt="DuGeekSP Logo" class="brand-logo-img"
             onerror="this.style.display=\'none\'; this.nextElementSibling.style.display=\'flex\';">
        <div class="brand-logo-fallback" style="display:none;" aria-hidden="true">
            <svg viewBox="0 0 64 64" class="brand-svg-emblem" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="dgShield" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stop-color="#00F5D4"/>
                        <stop offset="100%" stop-color="#00B4D8"/>
                    </linearGradient>
                </defs>
                <path d="M32 4L54 14V33C54 45.5 44.5 55.2 32 60C19.5 55.2 10 45.5 10 33V14L32 4Z" fill="#0B132B" stroke="url(#dgShield)" stroke-width="3"/>
                <rect x="17" y="27" width="12" height="9" rx="2.5" fill="#FFFFFF" stroke="#00B4D8" stroke-width="2"/>
                <rect x="35" y="27" width="12" height="9" rx="2.5" fill="#FFFFFF" stroke="#00B4D8" stroke-width="2"/>
                <path d="M29 31H35" stroke="#00B4D8" stroke-width="2"/>
                <circle cx="23" cy="31.5" r="2" fill="#070F1E"/>
                <circle cx="41" cy="31.5" r="2" fill="#070F1E"/>
            </svg>
        </div>
    </div>';
}
?>
<!DOCTYPE html>
<html lang="pt-BR" data-theme="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Hub Central DuGeekSP — Estratégia, Design &amp; Desenvolvimento</title>
    <link rel="icon" href="<?= h($effectiveFavicon) ?>">
    <script>
        (function () {
            try {
                var saved = localStorage.getItem('dugeeksp_theme');
                if (saved === 'light' || saved === 'dark') {
                    document.documentElement.setAttribute('data-theme', saved);
                }
            } catch (e) {}
        })();
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        :root,
        [data-theme="dark"] {
            --bg-base: #070F1E;
            --bg-surface: #0B132B;
            --bg-card-alt: #111C3A;
            --bg-input: #070F1E;
            --border-color: #1C2541;
            --border-hover: #3A506B;
            --accent-primary: #00B4D8;
            --accent-glow: #00F5D4;
            --accent-soft: rgba(0, 180, 216, 0.14);
            --text-primary: #FFFFFF;
            --text-secondary: #CBD5E1;
            --text-muted: #94A3B8;
            --danger: #F43F5E;
            --danger-soft: rgba(244, 63, 94, 0.15);
            --success: #00F5D4;
            --success-soft: rgba(0, 245, 212, 0.14);
            --header-glass: rgba(11, 19, 43, 0.88);
        }

        [data-theme="light"] {
            --bg-base: #F8FAFC;
            --bg-surface: #FFFFFF;
            --bg-card-alt: #F1F5F9;
            --bg-input: #FFFFFF;
            --border-color: #CBD5E1;
            --border-hover: #94A3B8;
            --accent-primary: #00B4D8;
            --accent-glow: #0096C7;
            --accent-soft: rgba(0, 180, 216, 0.12);
            --text-primary: #070F1E;
            --text-secondary: #1C2541;
            --text-muted: #475569;
            --danger: #E11D48;
            --danger-soft: rgba(225, 29, 72, 0.10);
            --success: #059669;
            --success-soft: rgba(5, 150, 105, 0.12);
            --header-glass: rgba(255, 255, 255, 0.90);
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }

        html, body {
            min-height: 100%;
            font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
            background-color: var(--bg-base);
            color: var(--text-primary);
            transition: background-color 0.2s ease, color 0.2s ease;
            line-height: 1.5;
        }

        a { color: inherit; text-decoration: none; }
        button, input, select, textarea { font-family: inherit; }
        .mono { font-family: 'JetBrains Mono', monospace; font-variant-numeric: tabular-nums; }

        .app-shell { min-height: 100vh; display: flex; flex-direction: column; }

        .global-footer {
            margin-top: auto;
            border-top: 1px solid var(--border-color);
            background: var(--bg-surface);
            padding: 16px 24px;
            font-size: 0.8rem;
            color: var(--text-muted);
        }

        .global-footer-inner {
            max-width: 1360px;
            margin: 0 auto;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
        }

        .footer-signature strong { color: var(--text-primary); font-weight: 700; }
        .footer-meta { display: flex; align-items: center; gap: 10px; font-size: 0.75rem; }

        .brand-block { display: flex; align-items: center; gap: 12px; }
        .brand-logo-wrap { display: flex; align-items: center; justify-content: center; flex-shrink: 0; border-radius: 10px; overflow: hidden; border: 1px solid var(--border-color); background: #0B132B; }
        .brand-logo-wrap.h-10 { width: 42px; height: 42px; }
        .brand-logo-wrap.h-12 { width: 46px; height: 46px; }
        .brand-logo-wrap.h-16 { width: 64px; height: 64px; }
        .brand-logo-img { width: 100%; height: 100%; object-fit: cover; }
        .brand-logo-fallback { width: 100%; height: 100%; align-items: center; justify-content: center; padding: 6px; }
        .brand-svg-emblem { width: 100%; height: 100%; }
        .brand-texts { display: flex; flex-direction: column; }
        .brand-title { font-size: 1.15rem; font-weight: 800; letter-spacing: -0.02em; line-height: 1.15; }
        .brand-title span { color: var(--accent-primary); }
        .brand-slogan { font-size: 0.7rem; font-weight: 600; color: var(--accent-primary); }

        .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 9px 15px;
            border-radius: 10px;
            font-size: 0.85rem;
            font-weight: 600;
            border: 1px solid transparent;
            cursor: pointer;
            transition: all 0.18s ease;
            white-space: nowrap;
        }
        .btn-primary { background: #00B4D8; color: #FFFFFF; }
        .btn-primary:hover { background: var(--accent-glow); color: #070F1E; }
        .btn-outline { background: var(--bg-surface); border-color: var(--border-color); color: var(--text-primary); }
        .btn-outline:hover { border-color: var(--accent-primary); color: var(--accent-primary); }
        .btn-danger { background: var(--danger-soft); color: var(--danger); }
        .btn-danger:hover { background: var(--danger); color: #FFFFFF; }
        .btn-sm { padding: 6px 12px; font-size: 0.78rem; border-radius: 8px; }

        .btn-icon {
            width: 38px;
            height: 38px;
            border-radius: 10px;
            background: var(--bg-surface);
            border: 1px solid var(--border-color);
            color: var(--text-secondary);
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.18s ease;
        }
        .btn-icon:hover { border-color: var(--accent-primary); color: var(--accent-primary); }

        .theme-icon-sun { display: none; }
        .theme-icon-moon { display: block; }
        [data-theme="light"] .theme-icon-sun { display: block; }
        [data-theme="light"] .theme-icon-moon { display: none; }

        .public-header {
            position: sticky;
            top: 0;
            z-index: 30;
            backdrop-filter: blur(12px);
            background: var(--header-glass);
            border-bottom: 1px solid var(--border-color);
        }
        .public-header-inner {
            max-width: 1360px;
            margin: 0 auto;
            padding: 14px 24px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
        }
        .header-actions { display: flex; align-items: center; gap: 10px; }

        .public-main {
            max-width: 1360px;
            width: 100%;
            margin: 0 auto;
            padding: 32px 24px 48px;
            flex: 1;
        }

        .hero-bar {
            display: flex;
            flex-wrap: wrap;
            align-items: flex-end;
            justify-content: space-between;
            gap: 16px;
            padding-bottom: 20px;
            border-bottom: 1px solid var(--border-color);
            margin-bottom: 22px;
        }
        .hero-title { font-size: clamp(1.5rem, 2.5vw, 2rem); font-weight: 800; letter-spacing: -0.02em; }
        .hero-subtitle { color: var(--text-muted); font-size: 0.92rem; margin-top: 4px; }

        .search-filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 16px; }
        .search-box { position: relative; flex: 1; min-width: 240px; }
        .search-box svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--text-muted); pointer-events: none; }

        .input-control {
            width: 100%;
            padding: 10px 14px;
            border-radius: 10px;
            background: var(--bg-input);
            border: 1px solid var(--border-color);
            color: var(--text-primary);
            font-size: 0.88rem;
            outline: none;
            transition: border-color 0.2s;
        }
        .search-box .input-control { padding-left: 42px; }
        .input-control:focus { border-color: var(--accent-primary); }

        .tag-pills { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 24px; }
        .tag-pill {
            padding: 6px 12px;
            border-radius: 8px;
            font-size: 0.78rem;
            font-weight: 600;
            background: var(--bg-surface);
            border: 1px solid var(--border-color);
            color: var(--text-secondary);
            cursor: pointer;
            transition: all 0.18s;
        }
        .tag-pill:hover { border-color: var(--accent-primary); }
        .tag-pill.active { background: #00B4D8; border-color: #00B4D8; color: #FFFFFF; }

        .projects-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(305px, 1fr)); gap: 20px; }

        .project-card {
            background: var(--bg-surface);
            border: 1px solid var(--border-color);
            border-radius: 14px;
            padding: 20px;
            display: flex;
            flex-direction: column;
            gap: 14px;
            transition: border-color 0.2s ease;
        }
        .project-card:hover { border-color: var(--accent-primary); }

        .card-top { display: flex; align-items: center; gap: 12px; }
        .project-avatar {
            width: 48px;
            height: 48px;
            border-radius: 11px;
            flex-shrink: 0;
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
            background: linear-gradient(135deg, #1C2541, #00B4D8);
            color: #FFFFFF;
            font-weight: 800;
            font-size: 0.95rem;
            border: 1px solid var(--border-color);
        }
        .project-avatar img { width: 100%; height: 100%; object-fit: contain; background: var(--bg-card-alt); padding: 4px; }

        .card-title-group { min-width: 0; flex: 1; }
        .card-title { font-size: 1rem; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .card-domain { font-size: 0.75rem; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }

        .meta-line { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 0.76rem; color: var(--text-muted); }
        .meta-type { font-weight: 600; color: var(--accent-primary); }

        .card-tags { display: flex; flex-wrap: wrap; gap: 6px; }
        .card-tag {
            font-size: 0.7rem;
            padding: 2px 8px;
            border-radius: 6px;
            background: var(--bg-base);
            color: var(--text-secondary);
            border: 1px solid var(--border-color);
        }

        .card-note-preview {
            font-size: 0.78rem;
            color: var(--text-secondary);
            background: var(--bg-base);
            border: 1px solid var(--border-color);
            padding: 8px 10px;
            border-radius: 8px;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
        }

        .card-actions {
            margin-top: auto;
            padding-top: 12px;
            border-top: 1px solid var(--border-color);
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }

        .login-wrapper { flex: 1; display: flex; align-items: center; justify-content: center; padding: 32px 20px; position: relative; }
        .login-top-bar { position: absolute; top: 20px; right: 24px; left: 24px; display: flex; justify-content: space-between; align-items: center; }
        .login-card { width: 100%; max-width: 420px; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 18px; padding: 32px; }
        .login-brand { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; margin-bottom: 24px; }
        .alert-error { background: var(--danger-soft); color: var(--danger); border: 1px solid rgba(244, 63, 94, 0.3); padding: 10px 14px; border-radius: 10px; font-size: 0.85rem; margin-bottom: 16px; }

        .admin-layout { display: flex; flex: 1; min-height: 100vh; }
        .admin-sidebar {
            width: 264px;
            background: var(--bg-surface);
            border-right: 1px solid var(--border-color);
            display: flex;
            flex-direction: column;
            position: fixed;
            top: 0;
            bottom: 0;
            left: 0;
            z-index: 40;
            transition: transform 0.25s ease;
        }
        .sidebar-header { padding: 18px 20px; border-bottom: 1px solid var(--border-color); }
        .sidebar-nav { padding: 14px 12px; display: flex; flex-direction: column; gap: 4px; flex: 1; overflow-y: auto; }
        .nav-item {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 12px;
            border-radius: 10px;
            font-size: 0.86rem;
            font-weight: 600;
            color: var(--text-secondary);
            background: transparent;
            border: 1px solid transparent;
            cursor: pointer;
            text-align: left;
            width: 100%;
        }
        .nav-item:hover { background: var(--bg-card-alt); }
        .nav-item.active { background: var(--accent-soft); border-color: rgba(0, 180, 216, 0.4); color: var(--accent-primary); }
        .nav-count { margin-left: auto; font-size: 0.74rem; color: var(--text-muted); }
        .sidebar-footer { padding: 14px; border-top: 1px solid var(--border-color); display: flex; flex-direction: column; gap: 8px; }

        .admin-main-col { margin-left: 264px; flex: 1; display: flex; flex-direction: column; min-width: 0; }
        .admin-topbar {
            position: sticky;
            top: 0;
            z-index: 25;
            backdrop-filter: blur(12px);
            background: var(--header-glass);
            border-bottom: 1px solid var(--border-color);
            padding: 13px 24px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }
        .admin-content { padding: 24px; flex: 1; max-width: 1360px; width: 100%; margin: 0 auto; }
        .mobile-menu-btn { display: none; }
        .sidebar-backdrop { display: none; position: fixed; inset: 0; background: rgba(0, 0, 0, 0.6); z-index: 35; }

        @media (max-width: 960px) {
            .admin-sidebar { transform: translateX(-100%); }
            .admin-sidebar.open { transform: translateX(0); }
            .sidebar-backdrop.open { display: block; }
            .admin-main-col { margin-left: 0; }
            .mobile-menu-btn { display: inline-flex; }
        }

        .stats-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 14px; margin-bottom: 20px; }
        .stat-card { background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 12px; padding: 14px 16px; }
        .stat-label { font-size: 0.75rem; color: var(--text-muted); font-weight: 600; }
        .stat-value { font-size: 1.55rem; font-weight: 800; margin-top: 4px; }

        .section-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 20px; }
        .section-title { font-size: 1.3rem; font-weight: 800; }
        .section-desc { font-size: 0.86rem; color: var(--text-muted); }

        .admin-section { display: none; }
        .admin-section.active { display: block; }

        .vis-toggle {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 4px 10px;
            border-radius: 8px;
            font-size: 0.74rem;
            font-weight: 700;
            cursor: pointer;
            border: 1px solid var(--border-color);
            background: var(--bg-base);
            color: var(--text-secondary);
        }
        .vis-toggle.is-public { background: var(--success-soft); color: var(--success); border-color: rgba(0, 245, 212, 0.4); }

        .panel-box { background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 14px; padding: 20px; margin-bottom: 20px; }
        .source-list { display: flex; flex-direction: column; gap: 12px; }
        .source-item {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            padding: 14px 0;
            border-bottom: 1px solid var(--border-color);
        }
        .source-item:last-child { border-bottom: none; padding-bottom: 0; }

        .tools-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 16px; }
        .tool-card {
            background: var(--bg-surface);
            border: 1px solid var(--border-color);
            border-radius: 14px;
            padding: 18px;
            display: flex;
            flex-direction: column;
            gap: 12px;
        }
        .tool-card:hover { border-color: var(--accent-primary); }
        .tool-icon-box {
            width: 44px;
            height: 44px;
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: var(--bg-base);
            border: 1px solid var(--border-color);
        }

        .modal-overlay {
            display: none;
            position: fixed;
            inset: 0;
            z-index: 60;
            background: rgba(7, 15, 30, 0.78);
            backdrop-filter: blur(6px);
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .modal-overlay.open { display: flex; }
        .modal-card {
            width: 100%;
            max-width: 540px;
            max-height: 90vh;
            overflow-y: auto;
            background: var(--bg-surface);
            border: 1px solid var(--border-color);
            border-radius: 16px;
            padding: 24px;
        }
        .modal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 16px;
            padding-bottom: 12px;
            border-bottom: 1px solid var(--border-color);
        }
        .modal-title { font-size: 1.05rem; font-weight: 700; }
        .form-group { margin-bottom: 14px; }
        .form-label { display: block; font-size: 0.78rem; font-weight: 600; color: var(--text-secondary); margin-bottom: 6px; }
        .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        @media (max-width: 600px) { .form-row-2 { grid-template-columns: 1fr; } }

        .path-helper-box {
            background: var(--bg-base);
            border: 1px dashed var(--accent-primary);
            border-radius: 10px;
            padding: 12px;
            margin-bottom: 16px;
            font-size: 0.78rem;
        }

        .empty-state {
            text-align: center;
            padding: 44px 20px;
            background: var(--bg-surface);
            border: 1px dashed var(--border-color);
            border-radius: 14px;
            color: var(--text-muted);
        }

        .toast-container { position: fixed; bottom: 24px; right: 24px; z-index: 90; display: flex; flex-direction: column; gap: 8px; }
        .toast {
            background: var(--bg-surface);
            border: 1px solid var(--accent-primary);
            color: var(--text-primary);
            padding: 10px 14px;
            border-radius: 10px;
            font-size: 0.82rem;
            font-weight: 600;
        }
    </style>
</head>
<body>
<div class="app-shell">

<?php if ($showPublicHome): ?>
    <header class="public-header">
        <div class="public-header-inner">
            <a href="<?= h(strtok($_SERVER['REQUEST_URI'], '?')) ?>" class="brand-block">
                <?= renderBrandLogo($effectiveLogo, 'h-12') ?>
                <div class="brand-texts">
                    <span class="brand-title">Du<span>GeekSP</span></span>
                    <span class="brand-slogan">Estratégia, Design &amp; Desenvolvimento</span>
                </div>
            </a>

            <div class="header-actions">
                <?php if ($IS_ADMIN): ?>
                    <a href="<?= h(strtok($_SERVER['REQUEST_URI'], '?')) ?>" class="btn btn-primary btn-sm">
                        Voltar ao Painel
                    </a>
                <?php else: ?>
                    <a href="?login=1" class="btn-icon" title="Acesso Administrativo" aria-label="Acesso Administrativo">
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    </a>
                <?php endif; ?>

                <button type="button" class="btn-icon" onclick="toggleTheme()" title="Alternar Tema (Claro / Escuro)" aria-label="Alternar Tema">
                    <svg class="theme-icon-sun" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
                    <svg class="theme-icon-moon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                </button>
            </div>
        </div>
    </header>

    <main class="public-main">
        <div class="hero-bar">
            <div>
                <h1 class="hero-title">Hub Central de Projetos &amp; Guias</h1>
                <p class="hero-subtitle">Acesso rápido aos sistemas, aplicações web e documentações públicas da DuGeekSP.</p>
            </div>
            <span class="mono" style="font-size:0.84rem; color:var(--accent-primary); font-weight:600;"><?= count($publicProjects) ?> <?= count($publicProjects) === 1 ? 'item disponível' : 'itens disponíveis' ?></span>
        </div>

        <div class="search-filter-bar">
            <div class="search-box">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input type="text" id="publicSearch" class="input-control" placeholder="Buscar por nome, domínio ou tag...">
            </div>
        </div>

        <?php if (count($publicTags) > 0): ?>
            <div class="tag-pills" id="publicTagPills">
                <button type="button" class="tag-pill active" data-tag="">Todos</button>
                <?php foreach ($publicTags as $tag): ?>
                    <button type="button" class="tag-pill" data-tag="<?= h(mb_strtolower($tag, 'UTF-8')) ?>"><?= h($tag) ?></button>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>

        <?php if (count($publicProjects) === 0): ?>
            <div class="empty-state">
                <h3 style="margin-bottom:8px; color:var(--text-primary);">Nenhum projeto público publicado no momento</h3>
                <p>Os projetos recém-enviados ficam privados por padrão até serem liberados no painel administrativo.</p>
            </div>
        <?php else: ?>
            <div class="projects-grid" id="publicGrid">
                <?php foreach ($publicProjects as $proj):
                    $title    = !empty($proj['custom_title']) ? $proj['custom_title'] : ($proj['title'] ?? 'Projeto');
                    $url      = sanitizeUrl($proj['url'] ?? '');
                    $logo     = sanitizeUrl(!empty($proj['custom_logo']) ? $proj['custom_logo'] : ($proj['logo_url'] ?? ''));
                    $type     = ($proj['type'] ?? 'project') === 'guide' ? 'Guia / Tutorial' : 'Projeto / Sistema';
                    $tags     = is_array($proj['tags'] ?? null) ? $proj['tags'] : [];
                    $hostOnly = parse_url($url, PHP_URL_HOST) ?: $url;
                    $searchBlob = mb_strtolower($title . ' ' . $url . ' ' . implode(' ', $tags) . ' ' . $type, 'UTF-8');
                    $tagsBlob   = mb_strtolower(implode('|', $tags), 'UTF-8');
                ?>
                    <article class="project-card public-card-item"
                             data-search="<?= h($searchBlob) ?>"
                             data-tags="<?= h($tagsBlob) ?>">
                        <div class="card-top">
                            <div class="project-avatar">
                                <?php if ($logo !== ''): ?>
                                    <img src="<?= h($logo) ?>" alt="<?= h($title) ?>"
                                         onerror="this.style.display='none'; this.parentElement.textContent='<?= h(getInitials($title)) ?>';">
                                <?php else: ?>
                                    <?= h(getInitials($title)) ?>
                                <?php endif; ?>
                            </div>
                            <div class="card-title-group">
                                <h2 class="card-title" title="<?= h($title) ?>"><?= h($title) ?></h2>
                                <div class="card-domain mono" title="<?= h($url) ?>"><?= h($hostOnly) ?></div>
                            </div>
                        </div>

                        <div class="meta-line">
                            <span class="meta-type"><?= h($type) ?></span>
                            <span aria-hidden="true">·</span>
                            <span>Público</span>
                        </div>

                        <?php if (count($tags) > 0): ?>
                            <div class="card-tags">
                                <?php foreach ($tags as $tg): ?>
                                    <span class="card-tag"><?= h($tg) ?></span>
                                <?php endforeach; ?>
                            </div>
                        <?php endif; ?>

                        <div class="card-actions">
                            <a href="<?= h($url) ?>" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm" style="width:100%;">
                                Acessar <?= ($proj['type'] ?? 'project') === 'guide' ? 'Guia' : 'Sistema' ?>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                            </a>
                        </div>
                    </article>
                <?php endforeach; ?>
            </div>
            <div id="publicEmptyFilter" class="empty-state" style="display:none; margin-top:20px;">
                Nenhum resultado encontrado para o filtro aplicado.
            </div>
        <?php endif; ?>
    </main>

<?php elseif ($showLoginScreen): ?>
    <div class="login-wrapper">
        <div class="login-top-bar">
            <a href="<?= h(strtok($_SERVER['REQUEST_URI'], '?')) ?>" class="btn btn-outline btn-sm">
                &larr; Voltar ao Hub Público
            </a>
            <button type="button" class="btn-icon" onclick="toggleTheme()" title="Alternar Tema">
                <svg class="theme-icon-sun" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
                <svg class="theme-icon-moon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            </button>
        </div>

        <div class="login-card">
            <div class="login-brand">
                <?= renderBrandLogo($effectiveLogo, 'h-16') ?>
                <div>
                    <h1 class="brand-title" style="font-size:1.45rem;">Du<span>GeekSP</span></h1>
                    <p class="brand-slogan">Estratégia, Design &amp; Desenvolvimento</p>
                </div>
                <p style="font-size:0.86rem; color:var(--text-muted);">Acesso Restrito ao Dashboard Administrativo</p>
            </div>

            <?php if ($loginError !== ''): ?>
                <div class="alert-error"><?= h($loginError) ?></div>
            <?php endif; ?>

            <form method="POST" action="?login=1">
                <input type="hidden" name="action" value="login">
                <input type="hidden" name="csrf_token" value="<?= h($CSRF_TOKEN) ?>">

                <div class="form-group">
                    <label for="adminPass" class="form-label">Senha do Administrador</label>
                    <input type="password" id="adminPass" name="password" class="input-control" placeholder="Digite sua senha de acesso" required autofocus>
                </div>

                <button type="submit" class="btn btn-primary" style="width:100%; margin-top:8px;">
                    Entrar no Painel
                </button>
            </form>
        </div>
    </div>

<?php else: ?>
    <div class="admin-layout">
        <div class="sidebar-backdrop" id="sidebarBackdrop" onclick="toggleSidebar(false)"></div>

        <aside class="admin-sidebar" id="adminSidebar">
            <div class="sidebar-header">
                <div class="brand-block">
                    <?= renderBrandLogo($effectiveLogo, 'h-10') ?>
                    <div class="brand-texts">
                        <span class="brand-title">Du<span>GeekSP</span></span>
                        <span class="brand-slogan" style="font-size:0.64rem;">Estratégia, Design &amp; Dev</span>
                    </div>
                </div>
            </div>

            <nav class="sidebar-nav">
                <button type="button" class="nav-item active" data-section="projects" onclick="switchAdminSection('projects')">
                    <span>Visão Geral / Projetos</span>
                    <span class="nav-count mono" id="navCountProjects">0</span>
                </button>

                <button type="button" class="nav-item" data-section="staff" onclick="switchAdminSection('staff')">
                    <span>Administrações / Staff</span>
                    <span class="nav-count mono" id="navCountStaff">0</span>
                </button>

                <button type="button" class="nav-item" data-section="sources" onclick="switchAdminSection('sources')">
                    <span>Fontes &amp; Caminhos</span>
                    <span class="nav-count mono" id="navCountSources">0</span>
                </button>

                <button type="button" class="nav-item" data-section="tools" onclick="switchAdminSection('tools')">
                    <span>Ferramentas &amp; Utilitários</span>
                    <span class="nav-count mono" id="navCountTools">0</span>
                </button>
            </nav>

            <div class="sidebar-footer">
                <a href="?view=public" class="btn btn-outline btn-sm" style="width:100%;">
                    Ver Tela Pública
                </a>
                <button type="button" class="btn btn-primary btn-sm" style="width:100%;" onclick="rescanSources()">
                    Sincronizar Pastas (FTP)
                </button>
            </div>
        </aside>

        <div class="admin-main-col">
            <header class="admin-topbar">
                <div style="display:flex; align-items:center; gap:10px;">
                    <button type="button" class="btn-icon mobile-menu-btn" onclick="toggleSidebar(true)" aria-label="Abrir Menu">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                    </button>
                    <strong style="font-size:0.92rem;">Painel Central Administrativo</strong>
                </div>

                <div class="header-actions">
                    <button type="button" class="btn-icon" onclick="toggleTheme()" title="Alternar Tema (Claro / Escuro)">
                        <svg class="theme-icon-sun" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
                        <svg class="theme-icon-moon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                    </button>

                    <form method="POST" action="" style="display:inline;">
                        <input type="hidden" name="action" value="logout">
                        <input type="hidden" name="csrf_token" value="<?= h($CSRF_TOKEN) ?>">
                        <button type="submit" class="btn btn-danger btn-sm">Sair</button>
                    </form>
                </div>
            </header>

            <main class="admin-content">
                <section id="sec-projects" class="admin-section active">
                    <div class="section-header">
                        <div>
                            <h1 class="section-title">Visão Geral &amp; Projetos</h1>
                            <p class="section-desc">Gerencie visibilidade pública/privada, tags, logos, links admin e notas rápidas.</p>
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button type="button" class="btn btn-outline btn-sm" onclick="openSourceModal()">+ Nova Fonte (Pasta)</button>
                            <button type="button" class="btn btn-primary btn-sm" onclick="openManualModal()">+ Adicionar Projeto Manual</button>
                        </div>
                    </div>

                    <div class="stats-row" id="adminStats"></div>

                    <div class="search-filter-bar">
                        <div class="search-box">
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                            <input type="text" id="adminSearch" class="input-control" placeholder="Busca avançada: título, domínio, tag ou conteúdo das notas..." oninput="renderAdminProjects()">
                        </div>

                        <select id="adminFilterSource" class="input-control" style="width:auto; min-width:180px;" onchange="renderAdminProjects()">
                            <option value="">Todas as Fontes</option>
                        </select>

                        <select id="adminFilterVis" class="input-control" style="width:auto; min-width:150px;" onchange="renderAdminProjects()">
                            <option value="">Todos os Status</option>
                            <option value="public">Somente Públicos</option>
                            <option value="private">Somente Privados</option>
                        </select>
                    </div>

                    <div class="projects-grid" id="adminProjectsGrid"></div>
                </section>

                <section id="sec-staff" class="admin-section">
                    <div class="section-header">
                        <div>
                            <h1 class="section-title">Administrações / Staff</h1>
                            <p class="section-desc">Acesso direto de 1 clique aos painéis administrativos (<span class="mono">/admin</span>, <span class="mono">/login</span>, <span class="mono">/painel</span>) dos seus projetos.</p>
                        </div>
                    </div>

                    <div class="search-filter-bar">
                        <div class="search-box">
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                            <input type="text" id="staffSearch" class="input-control" placeholder="Filtrar painéis administrativos..." oninput="renderAdminStaff()">
                        </div>
                    </div>

                    <div class="projects-grid" id="adminStaffGrid"></div>
                </section>

                <section id="sec-sources" class="admin-section">
                    <div class="section-header">
                        <div>
                            <h1 class="section-title">Fontes &amp; Caminhos (Scanner Automático)</h1>
                            <p class="section-desc">Cadastre diretórios físicos do servidor e suas URLs públicas para detecção automática via FTP.</p>
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button type="button" class="btn btn-outline btn-sm" onclick="rescanSources()">Varrer Agora</button>
                            <button type="button" class="btn btn-primary btn-sm" onclick="openSourceModal()">+ Cadastrar Diretório</button>
                        </div>
                    </div>

                    <div class="panel-box">
                        <h3 style="font-size:1rem; margin-bottom:10px;">Diretórios Monitorados</h3>
                        <div id="sourcesList" class="source-list"></div>
                    </div>

                    <div class="panel-box">
                        <h3 style="font-size:1rem; margin-bottom:6px;">Identidade Visual (Logo &amp; Favicon)</h3>
                        <p style="font-size:0.82rem; color:var(--text-muted); margin-bottom:14px;">
                            Opcional: sobrescreva os caminhos definidos no topo do <span class="mono">index.php</span> (padrão atual: <span class="mono"><?= h($LOGO_PATH) ?></span>).
                        </p>
                        <div class="form-row-2">
                            <div class="form-group">
                                <label class="form-label">Caminho ou URL da Logo</label>
                                <input type="text" id="brandLogoInput" class="input-control mono" placeholder="./logo-dugeeksp.png" value="<?= h($data['settings']['logo_path'] ?? '') ?>">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Caminho ou URL do Favicon</label>
                                <input type="text" id="brandFaviconInput" class="input-control mono" placeholder="./logo-dugeeksp.png" value="<?= h($data['settings']['favicon_path'] ?? '') ?>">
                            </div>
                        </div>
                        <button type="button" class="btn btn-primary btn-sm" onclick="saveBranding()">Salvar Identidade Visual</button>
                    </div>
                </section>

                <section id="sec-tools" class="admin-section">
                    <div class="section-header">
                        <div>
                            <h1 class="section-title">Ferramentas &amp; Utilitários</h1>
                            <p class="section-desc">Acesso rápido às plataformas essenciais de desenvolvimento, cloud e inteligência artificial.</p>
                        </div>
                        <button type="button" class="btn btn-primary btn-sm" onclick="openToolModal()">+ Novo Atalho</button>
                    </div>

                    <div class="tools-grid" id="adminToolsGrid"></div>
                </section>
            </main>

            <footer class="global-footer">
                <div class="global-footer-inner">
                    <div class="footer-signature">
                        <strong>DuGeekSP</strong> — Estratégia, Design &amp; Desenvolvimento | Desenvolvido por Eduardo Lima &copy; 2026
                    </div>
                    <div class="footer-meta mono">
                        <span>Sincronizado: <span id="footerLastSync"><?= h($data['last_sync']) ?></span></span>
                        <span aria-hidden="true">·</span>
                        <span><?= h($APP_VERSION) ?></span>
                    </div>
                </div>
            </footer>
        </div>
    </div>

    <div class="modal-overlay" id="notesModal">
        <div class="modal-card">
            <div class="modal-header">
                <h3 class="modal-title" id="notesModalTitle">Notas Rápidas</h3>
                <button type="button" class="btn-icon" onclick="closeModal('notesModal')">&times;</button>
            </div>
            <input type="hidden" id="notesProjId">
            <div class="form-group">
                <label class="form-label">Anotações técnicas, lembretes de deploy, credenciais de teste ou pendências</label>
                <textarea id="notesTextarea" class="input-control" rows="7" placeholder="Escreva suas notas técnicas aqui..."></textarea>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn btn-outline btn-sm" onclick="closeModal('notesModal')">Cancelar</button>
                <button type="button" class="btn btn-primary btn-sm" onclick="saveQuickNotes()">Salvar Nota</button>
            </div>
        </div>
    </div>

    <div class="modal-overlay" id="editProjectModal">
        <div class="modal-card">
            <div class="modal-header">
                <h3 class="modal-title">Editar Projeto / Configurações</h3>
                <button type="button" class="btn-icon" onclick="closeModal('editProjectModal')">&times;</button>
            </div>
            <input type="hidden" id="editProjId">
            <input type="hidden" id="editProjOrigin">

            <div class="form-group">
                <label class="form-label">Nome Exibido (Sobrescrever Título)</label>
                <input type="text" id="editProjTitle" class="input-control" placeholder="Nome personalizado do card">
            </div>

            <div class="form-group" id="editProjUrlWrap">
                <label class="form-label">URL Principal</label>
                <input type="text" id="editProjUrl" class="input-control mono" placeholder="https://...">
            </div>

            <div class="form-group">
                <label class="form-label">URL Administrativa / Staff (ex: /admin, /painel, /login)</label>
                <input type="text" id="editProjAdminUrl" class="input-control mono" placeholder="https://dominio.com.br/admin">
            </div>

            <div class="form-group">
                <label class="form-label">URL da Logo Customizada (opcional — não duplica arquivos)</label>
                <input type="text" id="editProjLogoUrl" class="input-control mono" placeholder="https://dominio.com.br/assets/logo.png">
            </div>

            <div class="form-row-2">
                <div class="form-group">
                    <label class="form-label">Tipo</label>
                    <select id="editProjType" class="input-control">
                        <option value="project">Projeto / Sistema</option>
                        <option value="guide">Guia / Tutorial</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">Visibilidade</label>
                    <select id="editProjVis" class="input-control">
                        <option value="private">Privado (Somente Admin)</option>
                        <option value="public">Público (Tela Inicial)</option>
                    </select>
                </div>
            </div>

            <div class="form-group">
                <label class="form-label">Tags (separadas por vírgula)</label>
                <input type="text" id="editProjTags" class="input-control" placeholder="PHP, Firebase, Cliente, Financeiro">
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:18px;">
                <button type="button" class="btn btn-danger btn-sm" onclick="deleteCurrentProject()">Remover Item</button>
                <div style="display:flex; gap:8px;">
                    <button type="button" class="btn btn-outline btn-sm" onclick="closeModal('editProjectModal')">Cancelar</button>
                    <button type="button" class="btn btn-primary btn-sm" onclick="saveProjectEdit()">Salvar Alterações</button>
                </div>
            </div>
        </div>
    </div>

    <div class="modal-overlay" id="manualModal">
        <div class="modal-card">
            <div class="modal-header">
                <h3 class="modal-title">Adicionar Projeto / Link Manual</h3>
                <button type="button" class="btn-icon" onclick="closeModal('manualModal')">&times;</button>
            </div>

            <div class="form-group">
                <label class="form-label">Nome do Projeto / Guia *</label>
                <input type="text" id="manTitle" class="input-control" placeholder="Ex: ERP DuGeek Clientes">
            </div>
            <div class="form-group">
                <label class="form-label">URL Principal *</label>
                <input type="text" id="manUrl" class="input-control mono" placeholder="https://app.seudominio.com.br">
            </div>
            <div class="form-group">
                <label class="form-label">URL Administrativa (Opcional)</label>
                <input type="text" id="manAdminUrl" class="input-control mono" placeholder="https://app.seudominio.com.br/admin">
            </div>
            <div class="form-group">
                <label class="form-label">URL da Logo (Opcional)</label>
                <input type="text" id="manLogoUrl" class="input-control mono" placeholder="https://app.seudominio.com.br/logo.png">
            </div>
            <div class="form-row-2">
                <div class="form-group">
                    <label class="form-label">Tipo</label>
                    <select id="manType" class="input-control">
                        <option value="project">Projeto / Sistema</option>
                        <option value="guide">Guia / Tutorial</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">Visibilidade Inicial</label>
                    <select id="manVis" class="input-control">
                        <option value="private">Privado</option>
                        <option value="public">Público</option>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">Tags (separadas por vírgula)</label>
                <input type="text" id="manTags" class="input-control" placeholder="PHP, Cliente, Externo">
            </div>
            <div class="form-group">
                <label class="form-label">Nota Rápida (Opcional)</label>
                <textarea id="manNotes" class="input-control" rows="3" placeholder="Observações técnicas..."></textarea>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn btn-outline btn-sm" onclick="closeModal('manualModal')">Cancelar</button>
                <button type="button" class="btn btn-primary btn-sm" onclick="submitManualProject()">Cadastrar Link</button>
            </div>
        </div>
    </div>

    <div class="modal-overlay" id="sourceModal">
        <div class="modal-card">
            <div class="modal-header">
                <h3 class="modal-title">Cadastrar Nova Fonte (Diretório)</h3>
                <button type="button" class="btn-icon" onclick="closeModal('sourceModal')">&times;</button>
            </div>

            <div class="path-helper-box">
                <strong style="color:var(--accent-primary);">Assistente de Caminho do Servidor (<span class="mono">__DIR__</span>)</strong>
                <div style="margin-top:6px;">
                    <div>Pasta atual do Hub: <code class="mono" style="word-break:break-all;"><?= h($currentDir) ?></code></div>
                    <div style="margin-top:3px;">Pasta pai (nível acima): <code class="mono" style="word-break:break-all;"><?= h($parentDir) ?></code></div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">
                    <button type="button" class="btn btn-outline btn-sm" onclick="fillSourcePath(<?= h(json_encode($currentDir)) ?>)">Usar pasta atual</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="fillSourcePath(<?= h(json_encode($parentDir)) ?>)">Usar pasta pai</button>
                </div>
            </div>

            <div class="form-group">
                <label class="form-label">Nome Identificador da Fonte *</label>
                <input type="text" id="srcName" class="input-control" placeholder="Ex: Domínio Principal / Subdomínio Apps">
            </div>
            <div class="form-group">
                <label class="form-label">Caminho Físico no Servidor *</label>
                <input type="text" id="srcPath" class="input-control mono" placeholder="/home/usuario/public_html">
            </div>
            <div class="form-group">
                <label class="form-label">URL Pública Correspondente *</label>
                <input type="text" id="srcUrl" class="input-control mono" placeholder="<?= h($baseExampleUrl) ?>">
            </div>

            <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn btn-outline btn-sm" onclick="closeModal('sourceModal')">Cancelar</button>
                <button type="button" class="btn btn-primary btn-sm" onclick="submitNewSource()">Salvar e Varrer Pasta</button>
            </div>
        </div>
    </div>

    <div class="modal-overlay" id="toolModal">
        <div class="modal-card">
            <div class="modal-header">
                <h3 class="modal-title" id="toolModalTitle">Novo Atalho de Ferramenta</h3>
                <button type="button" class="btn-icon" onclick="closeModal('toolModal')">&times;</button>
            </div>
            <input type="hidden" id="toolId">
            <div class="form-group">
                <label class="form-label">Nome da Ferramenta *</label>
                <input type="text" id="toolName" class="input-control" placeholder="Ex: Vercel, Cloudflare, Supabase">
            </div>
            <div class="form-group">
                <label class="form-label">URL de Acesso *</label>
                <input type="text" id="toolUrl" class="input-control mono" placeholder="https://...">
            </div>
            <div class="form-row-2">
                <div class="form-group">
                    <label class="form-label">Categoria</label>
                    <input type="text" id="toolCategory" class="input-control" placeholder="Cloud / IA / Dev">
                </div>
                <div class="form-group">
                    <label class="form-label">Cor de Destaque</label>
                    <input type="color" id="toolColor" class="input-control" value="#00B4D8" style="height:42px; padding:4px;">
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">Ícone</label>
                <select id="toolIcon" class="input-control">
                    <option value="link">Link / Padrão</option>
                    <option value="firebase">Firebase</option>
                    <option value="github">GitHub</option>
                    <option value="aistudio">AI Studio</option>
                    <option value="chatgpt">ChatGPT</option>
                    <option value="gemini">Gemini</option>
                    <option value="cloud">Cloud / Servidor</option>
                    <option value="code">Código / IDE</option>
                </select>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn btn-outline btn-sm" onclick="closeModal('toolModal')">Cancelar</button>
                <button type="button" class="btn btn-primary btn-sm" onclick="saveTool()">Salvar Atalho</button>
            </div>
        </div>
    </div>

<?php endif; ?>

<?php if (!$showAdminScreen): ?>
    <footer class="global-footer">
        <div class="global-footer-inner">
            <div class="footer-signature">
                <strong>DuGeekSP</strong> — Estratégia, Design &amp; Desenvolvimento | Desenvolvido por Eduardo Lima &copy; 2026
            </div>
            <div class="footer-meta mono">
                <span>Sincronizado: <?= h($data['last_sync']) ?></span>
                <span aria-hidden="true">·</span>
                <span><?= h($APP_VERSION) ?></span>
            </div>
        </div>
    </footer>
<?php endif; ?>

</div>

<div class="toast-container" id="toastContainer"></div>

<script>
function toggleTheme() {
    var html = document.documentElement;
    var current = html.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    var next = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    try { localStorage.setItem('dugeeksp_theme', next); } catch (e) {}
}

function escapeHtml(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getInitialsJs(title) {
    var words = String(title || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return 'DG';
    if (words.length === 1) return words[0].substring(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
}

function showToast(message) {
    var container = document.getElementById('toastContainer');
    if (!container) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    container.appendChild(el);
    setTimeout(function () { el.remove(); }, 3200);
}

(function initPublicFilters() {
    var searchInput = document.getElementById('publicSearch');
    var pillsWrap   = document.getElementById('publicTagPills');
    var cards       = document.querySelectorAll('.public-card-item');
    var emptyNotice = document.getElementById('publicEmptyFilter');
    if (!searchInput && !pillsWrap) return;

    var activeTag = '';
    function applyFilter() {
        var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
        var visibleCount = 0;
        cards.forEach(function (card) {
            var blob = card.getAttribute('data-search') || '';
            var tags = (card.getAttribute('data-tags') || '').split('|').filter(Boolean);
            var matchQuery = q === '' || blob.indexOf(q) !== -1;
            var matchTag   = activeTag === '' || tags.indexOf(activeTag) !== -1;
            if (matchQuery && matchTag) { card.style.display = 'flex'; visibleCount++; }
            else { card.style.display = 'none'; }
        });
        if (emptyNotice) emptyNotice.style.display = (cards.length > 0 && visibleCount === 0) ? 'block' : 'none';
    }
    if (searchInput) searchInput.addEventListener('input', applyFilter);
    if (pillsWrap) {
        pillsWrap.addEventListener('click', function (e) {
            var btn = e.target.closest('.tag-pill');
            if (!btn) return;
            pillsWrap.querySelectorAll('.tag-pill').forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            activeTag = btn.getAttribute('data-tag') || '';
            applyFilter();
        });
    }
})();
</script>

<?php if ($showAdminScreen): ?>
<script>
var CSRF_TOKEN = <?= json_encode($CSRF_TOKEN, JSON_UNESCAPED_UNICODE) ?>;
var HUB_DATA   = <?= json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?>;

function apiCall(cmd, payload) {
    payload = payload || {};
    payload.cmd = cmd;
    payload.csrf_token = CSRF_TOKEN;
    return fetch('?api=1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    .then(function (r) { return r.json(); })
    .then(function (res) {
        if (!res.ok) throw new Error(res.error || 'Erro ao processar solicitação.');
        if (res.data) { HUB_DATA = res.data; renderAllAdmin(); }
        return res;
    });
}

function toggleSidebar(open) {
    var sb = document.getElementById('adminSidebar');
    var bd = document.getElementById('sidebarBackdrop');
    if (sb) sb.classList.toggle('open', open);
    if (bd) bd.classList.toggle('open', open);
}

function switchAdminSection(sec) {
    document.querySelectorAll('.admin-section').forEach(function (el) { el.classList.toggle('active', el.id === 'sec-' + sec); });
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(function (btn) { btn.classList.toggle('active', btn.getAttribute('data-section') === sec); });
    toggleSidebar(false);
    try { history.replaceState(null, '', '#' + sec); } catch (e) {}
}

function openModal(id) { var m = document.getElementById(id); if (m) m.classList.add('open'); }
function closeModal(id) { var m = document.getElementById(id); if (m) m.classList.remove('open'); }

function getProjectsArray() {
    var obj = HUB_DATA.projects || {};
    return Object.keys(obj).map(function (k) { return obj[k]; }).sort(function (a, b) {
        var ta = (a.custom_title || a.title || '').toLowerCase();
        var tb = (b.custom_title || b.title || '').toLowerCase();
        return ta.localeCompare(tb);
    });
}

function renderStatsAndCounts() {
    var projects = getProjectsArray();
    var sources  = HUB_DATA.sources || [];
    var tools    = HUB_DATA.tools || [];
    var pubCount  = projects.filter(function (p) { return p.visibility === 'public'; }).length;
    var privCount = projects.length - pubCount;
    var staffList = projects.filter(function (p) { return !!(p.admin_url && p.admin_url.trim() !== ''); });

    document.getElementById('navCountProjects').textContent = projects.length;
    document.getElementById('navCountStaff').textContent    = staffList.length;
    document.getElementById('navCountSources').textContent  = sources.length;
    document.getElementById('navCountTools').textContent    = tools.length;
    var syncEl = document.getElementById('footerLastSync');
    if (syncEl && HUB_DATA.last_sync) syncEl.textContent = HUB_DATA.last_sync;

    document.getElementById('adminStats').innerHTML =
        '<div class="stat-card"><div class="stat-label">Total Catalogado</div><div class="stat-value mono">' + projects.length + '</div></div>' +
        '<div class="stat-card"><div class="stat-label">Públicos no Hub</div><div class="stat-value mono" style="color:var(--success);">' + pubCount + '</div></div>' +
        '<div class="stat-card"><div class="stat-label">Privados / Rascunho</div><div class="stat-value mono" style="color:var(--accent-primary);">' + privCount + '</div></div>' +
        '<div class="stat-card"><div class="stat-label">Painéis Staff</div><div class="stat-value mono">' + staffList.length + '</div></div>';

    var srcSelect = document.getElementById('adminFilterSource');
    var currentVal = srcSelect.value;
    var opts = '<option value="">Todas as Fontes</option><option value="manual">Adicionados Manualmente</option>';
    sources.forEach(function (s) { opts += '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + '</option>'; });
    srcSelect.innerHTML = opts;
    srcSelect.value = currentVal;
}

function renderAvatarHtml(proj, title) {
    var logo = proj.custom_logo || proj.logo_url || '';
    var initials = escapeHtml(getInitialsJs(title));
    if (logo) {
        return '<div class="project-avatar"><img src="' + escapeHtml(logo) + '" alt="' + escapeHtml(title) + '" onerror="this.style.display=\'none\'; this.parentElement.textContent=\'' + initials + '\';"></div>';
    }
    return '<div class="project-avatar">' + initials + '</div>';
}

function renderAdminProjects() {
    var grid   = document.getElementById('adminProjectsGrid');
    var q      = (document.getElementById('adminSearch').value || '').trim().toLowerCase();
    var srcF   = document.getElementById('adminFilterSource').value || '';
    var visF   = document.getElementById('adminFilterVis').value || '';
    var list   = getProjectsArray();
    var srcMap = {};
    (HUB_DATA.sources || []).forEach(function (s) { srcMap[s.id] = s.name; });

    var filtered = list.filter(function (p) {
        var title = (p.custom_title || p.title || '');
        var tags  = Array.isArray(p.tags) ? p.tags.join(' ') : '';
        var blob  = (title + ' ' + (p.url || '') + ' ' + tags + ' ' + (p.notes || '')).toLowerCase();
        if (q && blob.indexOf(q) === -1) return false;
        if (srcF && p.source_id !== srcF) return false;
        if (visF && p.visibility !== visF) return false;
        return true;
    });

    if (filtered.length === 0) {
        grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">Nenhum projeto encontrado. Cadastre uma pasta em <strong>Fontes &amp; Caminhos</strong> ou adicione manualmente.</div>';
        return;
    }

    grid.innerHTML = filtered.map(function (p) {
        var title = p.custom_title || p.title || 'Projeto';
        var isPub = p.visibility === 'public';
        var isGuide = p.type === 'guide';
        var srcName = p.origin === 'manual' ? 'Manual' : (srcMap[p.source_id] || 'Scanner');
        var tagsHtml = (p.tags || []).map(function (t) { return '<span class="card-tag">' + escapeHtml(t) + '</span>'; }).join('');
        var missingMeta = (p.exists_on_disk === false) ? '<span aria-hidden="true">·</span><span style="color:var(--danger);font-weight:600;">Ausente no disco</span>' : '';
        var noteHtml = (p.notes && p.notes.trim() !== '') ? '<div class="card-note-preview">' + escapeHtml(p.notes) + '</div>' : '';
        var adminBtn = (p.admin_url && p.admin_url.trim() !== '') ? '<a href="' + escapeHtml(p.admin_url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Admin</a>' : '';

        return '' +
            '<article class="project-card">' +
                '<div class="card-top">' +
                    renderAvatarHtml(p, title) +
                    '<div class="card-title-group">' +
                        '<h3 class="card-title" title="' + escapeHtml(title) + '">' + escapeHtml(title) + '</h3>' +
                        '<div class="card-domain mono" title="' + escapeHtml(p.url) + '">' + escapeHtml(p.url) + '</div>' +
                    '</div>' +
                    '<button type="button" class="vis-toggle ' + (isPub ? 'is-public' : 'is-private') + '" onclick="toggleVisibility(\'' + escapeHtml(p.id) + '\')">' +
                        (isPub ? 'Público' : 'Privado') +
                    '</button>' +
                '</div>' +
                '<div class="meta-line">' +
                    '<span class="meta-type">' + (isGuide ? 'Guia / Tutorial' : 'Projeto / Sistema') + '</span>' +
                    '<span aria-hidden="true">·</span><span>' + escapeHtml(srcName) + '</span>' + missingMeta +
                '</div>' +
                (tagsHtml ? '<div class="card-tags">' + tagsHtml + '</div>' : '') +
                noteHtml +
                '<div class="card-actions">' +
                    '<div style="display:flex; gap:6px; flex-wrap:wrap;">' +
                        '<a href="' + escapeHtml(p.url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Abrir</a>' +
                        adminBtn +
                    '</div>' +
                    '<div style="display:flex; gap:6px;">' +
                        '<button type="button" class="btn btn-outline btn-sm" onclick="openNotesModal(\'' + escapeHtml(p.id) + '\')">Notas</button>' +
                        '<button type="button" class="btn btn-outline btn-sm" onclick="openEditModal(\'' + escapeHtml(p.id) + '\')">Editar</button>' +
                    '</div>' +
                '</div>' +
            '</article>';
    }).join('');
}

function renderAdminStaff() {
    var grid = document.getElementById('adminStaffGrid');
    var q = (document.getElementById('staffSearch').value || '').trim().toLowerCase();
    var all = getProjectsArray().filter(function (p) {
        var title = (p.custom_title || p.title || '').toLowerCase();
        var adm   = (p.admin_url || '').toLowerCase();
        return !q || title.indexOf(q) !== -1 || adm.indexOf(q) !== -1;
    });
    var withAdmin    = all.filter(function (p) { return p.admin_url && p.admin_url.trim() !== ''; });
    var withoutAdmin = all.filter(function (p) { return !p.admin_url || p.admin_url.trim() === ''; });

    if (all.length === 0) {
        grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">Nenhum sistema cadastrado ainda.</div>';
        return;
    }

    var html = withAdmin.map(function (p) {
        var title = p.custom_title || p.title || 'Sistema';
        return '' +
            '<article class="project-card">' +
                '<div class="card-top">' +
                    renderAvatarHtml(p, title) +
                    '<div class="card-title-group">' +
                        '<h3 class="card-title">' + escapeHtml(title) + '</h3>' +
                        '<div class="card-domain mono">' + escapeHtml(p.admin_url) + '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="card-actions">' +
                    '<a href="' + escapeHtml(p.admin_url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Acessar Painel Admin &rarr;</a>' +
                    '<button type="button" class="btn btn-outline btn-sm" onclick="openEditModal(\'' + escapeHtml(p.id) + '\')">Configurar</button>' +
                '</div>' +
            '</article>';
    }).join('');

    if (withoutAdmin.length > 0) {
        html += '<div style="grid-column:1/-1; margin-top:14px;"><h4 style="font-size:0.9rem; color:var(--text-muted);">Projetos ainda sem URL Administrativa configurada (' + withoutAdmin.length + ')</h4></div>';
        html += withoutAdmin.map(function (p) {
            var title = p.custom_title || p.title || 'Sistema';
            return '' +
                '<article class="project-card" style="opacity:0.82;">' +
                    '<div class="card-top">' +
                        renderAvatarHtml(p, title) +
                        '<div class="card-title-group">' +
                            '<h3 class="card-title">' + escapeHtml(title) + '</h3>' +
                            '<div class="card-domain">Sem link /admin definido</div>' +
                        '</div>' +
                    '</div>' +
                    '<div class="card-actions">' +
                        '<button type="button" class="btn btn-outline btn-sm" style="width:100%;" onclick="openEditModal(\'' + escapeHtml(p.id) + '\')">+ Definir URL Administrativa</button>' +
                    '</div>' +
                '</article>';
        }).join('');
    }
    grid.innerHTML = html;
}

function renderSources() {
    var listEl = document.getElementById('sourcesList');
    var sources = HUB_DATA.sources || [];
    if (sources.length === 0) {
        listEl.innerHTML = '<div class="empty-state">Nenhuma pasta monitorada cadastrada. Clique em <strong>+ Cadastrar Diretório</strong> para iniciar o scanner automático.</div>';
        return;
    }
    listEl.innerHTML = sources.map(function (s) {
        return '' +
            '<div class="source-item">' +
                '<div style="min-width:220px; flex:1;">' +
                    '<div style="font-weight:700; font-size:0.95rem;">' + escapeHtml(s.name) + '</div>' +
                    '<div class="mono" style="font-size:0.76rem; color:var(--text-muted); word-break:break-all;">Pasta: ' + escapeHtml(s.path) + '</div>' +
                    '<div class="mono" style="font-size:0.76rem; color:var(--accent-primary); word-break:break-all;">URL: ' + escapeHtml(s.url) + '</div>' +
                '</div>' +
                '<button type="button" class="btn btn-danger btn-sm" onclick="deleteSource(\'' + escapeHtml(s.id) + '\')">Remover Fonte</button>' +
            '</div>';
    }).join('');
}

function getToolSvgIcon(iconName, color) {
    var c = escapeHtml(color || '#00B4D8');
    switch (iconName) {
        case 'firebase': return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="2"><path d="M4.5 16.5L8 3.5l4.5 7.5L16.5 6l3 10.5L12 21l-7.5-4.5z"/></svg>';
        case 'github': return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="2"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>';
        case 'aistudio':
        case 'gemini': return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="2"><path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"/></svg>';
        case 'chatgpt': return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8 12a4 4 0 0 1 8 0"/><path d="M12 8v8"/></svg>';
        case 'cloud': return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="2"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>';
        case 'code': return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
        default: return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
    }
}

function renderTools() {
    var grid = document.getElementById('adminToolsGrid');
    var tools = HUB_DATA.tools || [];
    if (tools.length === 0) {
        grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">Nenhum atalho cadastrado.</div>';
        return;
    }
    grid.innerHTML = tools.map(function (t) {
        return '' +
            '<div class="tool-card">' +
                '<div style="display:flex; align-items:center; gap:12px;">' +
                    '<div class="tool-icon-box">' + getToolSvgIcon(t.icon, t.color) + '</div>' +
                    '<div style="min-width:0; flex:1;">' +
                        '<div style="font-weight:700; font-size:0.95rem;">' + escapeHtml(t.name) + '</div>' +
                        '<div style="font-size:0.75rem; color:var(--text-muted);">' + escapeHtml(t.category || 'Utilitário') + '</div>' +
                    '</div>' +
                '</div>' +
                '<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:auto; padding-top:10px; border-top:1px solid var(--border-color);">' +
                    '<a href="' + escapeHtml(t.url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Abrir</a>' +
                    '<div style="display:flex; gap:6px;">' +
                        '<button type="button" class="btn btn-outline btn-sm" onclick="openToolModal(\'' + escapeHtml(t.id) + '\')">Editar</button>' +
                        '<button type="button" class="btn btn-danger btn-sm" onclick="deleteTool(\'' + escapeHtml(t.id) + '\')">Excluir</button>' +
                    '</div>' +
                '</div>' +
            '</div>';
    }).join('');
}

function renderAllAdmin() {
    renderStatsAndCounts();
    renderAdminProjects();
    renderAdminStaff();
    renderSources();
    renderTools();
}

function toggleVisibility(id) {
    apiCall('toggle_visibility', { id: id })
        .then(function (res) { showToast('Status alterado para: ' + (res.visibility === 'public' ? 'Público' : 'Privado')); })
        .catch(function (err) { showToast(err.message); });
}

function openNotesModal(id) {
    var p = (HUB_DATA.projects || {})[id];
    if (!p) return;
    document.getElementById('notesProjId').value = id;
    document.getElementById('notesModalTitle').textContent = 'Notas — ' + (p.custom_title || p.title || 'Projeto');
    document.getElementById('notesTextarea').value = p.notes || '';
    openModal('notesModal');
}

function saveQuickNotes() {
    apiCall('update_project', { id: document.getElementById('notesProjId').value, notes: document.getElementById('notesTextarea').value })
        .then(function () { closeModal('notesModal'); showToast('Nota rápida salva com sucesso.'); })
        .catch(function (err) { showToast(err.message); });
}

function openEditModal(id) {
    var p = (HUB_DATA.projects || {})[id];
    if (!p) return;
    document.getElementById('editProjId').value       = id;
    document.getElementById('editProjOrigin').value   = p.origin || 'auto';
    document.getElementById('editProjTitle').value    = p.custom_title || p.title || '';
    document.getElementById('editProjUrl').value      = p.url || '';
    document.getElementById('editProjAdminUrl').value = p.admin_url || '';
    document.getElementById('editProjLogoUrl').value  = p.custom_logo || p.logo_url || '';
    document.getElementById('editProjType').value     = p.type || 'project';
    document.getElementById('editProjVis').value      = p.visibility || 'private';
    document.getElementById('editProjTags').value     = (p.tags || []).join(', ');
    var urlInput = document.getElementById('editProjUrl');
    urlInput.disabled = p.origin !== 'manual';
    document.getElementById('editProjUrlWrap').style.opacity = p.origin === 'manual' ? '1' : '0.65';
    openModal('editProjectModal');
}

function saveProjectEdit() {
    var origin = document.getElementById('editProjOrigin').value;
    var payload = {
        id:           document.getElementById('editProjId').value,
        custom_title: document.getElementById('editProjTitle').value,
        admin_url:    document.getElementById('editProjAdminUrl').value,
        custom_logo:  document.getElementById('editProjLogoUrl').value,
        type:         document.getElementById('editProjType').value,
        visibility:   document.getElementById('editProjVis').value,
        tags:         document.getElementById('editProjTags').value
    };
    if (origin === 'manual') payload.url = document.getElementById('editProjUrl').value;
    apiCall('update_project', payload)
        .then(function () { closeModal('editProjectModal'); showToast('Alterações salvas com sucesso.'); })
        .catch(function (err) { showToast(err.message); });
}

function deleteCurrentProject() {
    var id = document.getElementById('editProjId').value;
    if (!confirm('Remover este item do catálogo? (Os arquivos físicos no servidor NÃO serão apagados.)')) return;
    apiCall('delete_project', { id: id })
        .then(function () { closeModal('editProjectModal'); showToast('Item removido do catálogo.'); })
        .catch(function (err) { showToast(err.message); });
}

function openManualModal() {
    ['manTitle', 'manUrl', 'manAdminUrl', 'manLogoUrl', 'manTags', 'manNotes'].forEach(function (id) { document.getElementById(id).value = ''; });
    document.getElementById('manType').value = 'project';
    document.getElementById('manVis').value  = 'private';
    openModal('manualModal');
}

function submitManualProject() {
    apiCall('add_manual_project', {
        title:      document.getElementById('manTitle').value,
        url:        document.getElementById('manUrl').value,
        admin_url:  document.getElementById('manAdminUrl').value,
        logo_url:   document.getElementById('manLogoUrl').value,
        type:       document.getElementById('manType').value,
        visibility: document.getElementById('manVis').value,
        tags:       document.getElementById('manTags').value,
        notes:      document.getElementById('manNotes').value
    })
    .then(function () { closeModal('manualModal'); showToast('Projeto manual cadastrado!'); })
    .catch(function (err) { showToast(err.message); });
}

function openSourceModal() {
    ['srcName', 'srcPath', 'srcUrl'].forEach(function (id) { document.getElementById(id).value = ''; });
    openModal('sourceModal');
}
function fillSourcePath(path) { document.getElementById('srcPath').value = path; }

function submitNewSource() {
    apiCall('add_source', {
        name: document.getElementById('srcName').value,
        path: document.getElementById('srcPath').value,
        url:  document.getElementById('srcUrl').value
    })
    .then(function () { closeModal('sourceModal'); showToast('Fonte cadastrada e diretório varrido!'); })
    .catch(function (err) { showToast(err.message); });
}

function deleteSource(id) {
    if (!confirm('Remover este diretório da lista de monitoramento?')) return;
    var removeProjs = confirm('Deseja também remover os cards descobertos por esta fonte? (Clique em Cancelar para preservá-los)');
    apiCall('delete_source', { id: id, remove_projects: removeProjs })
        .then(function () { showToast('Fonte removida.'); })
        .catch(function (err) { showToast(err.message); });
}

function rescanSources() {
    apiCall('rescan', {})
        .then(function () { showToast('Varredura de pastas concluída!'); })
        .catch(function (err) { showToast(err.message); });
}

function saveBranding() {
    apiCall('save_branding', {
        logo_path:    document.getElementById('brandLogoInput').value,
        favicon_path: document.getElementById('brandFaviconInput').value
    })
    .then(function () { showToast('Identidade visual atualizada!'); setTimeout(function () { location.reload(); }, 800); })
    .catch(function (err) { showToast(err.message); });
}

function openToolModal(id) {
    if (id) {
        var tool = (HUB_DATA.tools || []).find(function (t) { return t.id === id; });
        if (!tool) return;
        document.getElementById('toolModalTitle').textContent = 'Editar Ferramenta';
        document.getElementById('toolId').value       = tool.id;
        document.getElementById('toolName').value     = tool.name || '';
        document.getElementById('toolUrl').value      = tool.url || '';
        document.getElementById('toolCategory').value = tool.category || '';
        document.getElementById('toolColor').value    = tool.color || '#00B4D8';
        document.getElementById('toolIcon').value     = tool.icon || 'link';
    } else {
        document.getElementById('toolModalTitle').textContent = 'Novo Atalho de Ferramenta';
        document.getElementById('toolId').value       = '';
        document.getElementById('toolName').value     = '';
        document.getElementById('toolUrl').value      = '';
        document.getElementById('toolCategory').value = 'Desenvolvimento';
        document.getElementById('toolColor').value    = '#00B4D8';
        document.getElementById('toolIcon').value     = 'link';
    }
    openModal('toolModal');
}

function saveTool() {
    apiCall('save_tool', {
        id:       document.getElementById('toolId').value,
        name:     document.getElementById('toolName').value,
        url:      document.getElementById('toolUrl').value,
        category: document.getElementById('toolCategory').value,
        color:    document.getElementById('toolColor').value,
        icon:     document.getElementById('toolIcon').value
    })
    .then(function () { closeModal('toolModal'); showToast('Atalho salvo com sucesso.'); })
    .catch(function (err) { showToast(err.message); });
}

function deleteTool(id) {
    if (!confirm('Excluir este atalho de ferramenta?')) return;
    apiCall('delete_tool', { id: id })
        .then(function () { showToast('Atalho excluído.'); })
        .catch(function (err) { showToast(err.message); });
}

(function initAdminDashboard() {
    renderAllAdmin();
    var hash = (location.hash || '').replace('#', '');
    if (['projects', 'staff', 'sources', 'tools'].indexOf(hash) !== -1) switchAdminSection(hash);
})();
</script>
<?php endif; ?>
</body>
</html>
