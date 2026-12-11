/**
 * Gera o script PHP 8+ pronto para upload em hospedagem compartilhada (ValueHost / DirectAdmin).
 * O script lê o diretório raiz configurável (padrão ../domains/), varre cada pasta
 * <dominio>/public_html/, captura o <title> do index.html/index.php, verifica /admin e /portal
 * e devolve JSON estruturado para o Hub Central DuGeekSP.
 */
export function generateDirectAdminScannerPhp(baseDomainsPath = '../domains'): string {
  const safePath = baseDomainsPath.replace(/'/g, "\\'") || '../domains';
  return `<?php
/**
 * DuGeekSP Hub Scanner — ValueHost / DirectAdmin (PHP 8+)
 * Coloque este arquivo em: public_html/hub-scanner.php (ou pasta protegida)
 * Altere $ACCESS_TOKEN antes de enviar via FTP para produção.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Hub-Token');

// ============================================================================
// CONFIGURAÇÕES PRINCIPAIS
// ============================================================================
$BASE_DOMAINS_DIR = '${safePath}';
$ACCESS_TOKEN     = ''; // Opcional: defina um token secreto (ex: 'dgsp_2026_secret')

if ($ACCESS_TOKEN !== '') {
    $provided = $_GET['token'] ?? ($_SERVER['HTTP_X_HUB_TOKEN'] ?? '');
    if (!hash_equals($ACCESS_TOKEN, (string) $provided)) {
        http_response_code(401);
        echo json_encode([
            'ok' => false,
            'error' => 'Token de sincronização inválido ou ausente.'
        ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        exit;
    }
}

/**
 * Extrai o conteúdo da tag <title> de um arquivo HTML ou PHP estático.
 */
function extractHtmlTitle(string $filePath, string $fallbackDomain): string {
    if (!is_file($filePath) || !is_readable($filePath)) {
        return $fallbackDomain;
    }
    $chunk = @file_get_contents($filePath, false, null, 0, 32768);
    if ($chunk === false) {
        return $fallbackDomain;
    }
    if (preg_match('/<title[^>]*>(.*?)<\\/title>/is', $chunk, $matches)) {
        $rawTitle = strip_tags($matches[1]);
        $decoded  = html_entity_decode($rawTitle, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $clean    = trim((string) preg_replace('/\\s+/', ' ', $decoded));
        // Evita capturar código PHP bruto caso seja título dinâmico
        if ($clean !== '' && strpos($clean, '<?') === false) {
            return mb_substr($clean, 0, 120);
        }
    }
    return $fallbackDomain;
}

$resolvedBase = realpath(__DIR__ . '/' . $BASE_DOMAINS_DIR) ?: $BASE_DOMAINS_DIR;

if (!is_dir($resolvedBase) || !is_readable($resolvedBase)) {
    http_response_code(404);
    echo json_encode([
        'ok' => false,
        'base_path' => $BASE_DOMAINS_DIR,
        'error' => 'Diretório de domínios não encontrado ou sem permissão de leitura.'
    ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

$entries = @scandir($resolvedBase);
if ($entries === false) {
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'error' => 'Falha ao listar o diretório de domínios.'
    ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

$domains = [];
foreach ($entries as $entry) {
    if ($entry === '.' || $entry === '..' || str_starts_with($entry, '.')) {
        continue;
    }

    $domainRoot = $resolvedBase . DIRECTORY_SEPARATOR . $entry;
    if (!is_dir($domainRoot)) {
        continue;
    }

    $publicHtml = $domainRoot . DIRECTORY_SEPARATOR . 'public_html';
    if (!is_dir($publicHtml)) {
        continue;
    }

    $entryFile = '';
    $entryName = '';
    foreach (['index.html', 'index.htm', 'index.php'] as $candidate) {
        $fullCandidate = $publicHtml . DIRECTORY_SEPARATOR . $candidate;
        if (is_file($fullCandidate)) {
            $entryFile = $fullCandidate;
            $entryName = $candidate;
            break;
        }
    }

    $hasAdmin  = is_dir($publicHtml . DIRECTORY_SEPARATOR . 'admin');
    $hasPortal = is_dir($publicHtml . DIRECTORY_SEPARATOR . 'portal');
    $title     = $entryFile !== '' ? extractHtmlTitle($entryFile, $entry) : $entry;

    $domains[] = [
        'domain'      => $entry,
        'title'       => $title,
        'index_url'   => 'https://' . $entry . '/',
        'has_admin'   => $hasAdmin,
        'has_portal'  => $hasPortal,
        'admin_url'   => $hasAdmin ? 'https://' . $entry . '/admin/' : '',
        'entry_file'  => $entryName !== '' ? $entryName : 'sem-index',
    ];
}

usort($domains, static fn(array $a, array $b): int => strcmp($a['domain'], $b['domain']));

echo json_encode([
    'ok'         => true,
    'scanned_at' => date('Y-m-d H:i:s'),
    'base_path'  => $BASE_DOMAINS_DIR,
    'total'      => count($domains),
    'domains'    => $domains,
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
`;
}
