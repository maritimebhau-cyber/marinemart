<?php
declare(strict_types=1);

// The Hostinger Git integration runs PHP. The existing Next.js deployment
// renders every page and handles the API, including React Server Components.
const APP_ORIGIN = 'https://marinemart.vercel.app';
const APP_COOKIES = ['mm_marketplace', 'mm_verification', 'marinemart_admin', 'mm_seller', 'mm_dealhub'];

function failRequest(int $status, string $message): void
{
    http_response_code($status);
    header('Cache-Control: private, no-store');
    header('Content-Type: text/plain; charset=utf-8');
    echo $message;
    exit;
}

$host = strtolower($_SERVER['HTTP_HOST'] ?? '');
if (!in_array($host, ['marine-mart.com', 'www.marine-mart.com'], true)) {
    failRequest(421, 'Unknown site.');
}
$uri = $_SERVER['REQUEST_URI'] ?? '/';
if (!preg_match('~^/(?!/)[^\x00-\x20\x7f\\\\]*$~D', $uri)) {
    failRequest(400, 'Invalid URL.');
}
$path = explode('?', $uri, 2)[0];
$method = $_SERVER['REQUEST_METHOD'];
$write = !in_array($method, ['GET', 'HEAD'], true);
$asset = str_starts_with($path, '/_next/static/') || $path === '/_next/image';

if (!extension_loaded('curl')) {
    failRequest(503, 'MarineMart requires the PHP cURL extension.');
}

// Forward only the headers used by Next.js and the MarineMart API. In
// particular, never take the upstream host or forwarding headers from a client.
$headers = ['Expect:'];
foreach ([
    'Accept', 'Accept-Language', 'Range', 'If-Range', 'If-None-Match',
    'If-Modified-Since', 'RSC', 'Next-Router-State-Tree', 'Next-Router-Prefetch',
    'Next-Router-Segment-Prefetch', 'Next-Url', 'X-Deployment-Id',
] as $name) {
    $value = $_SERVER['HTTP_' . strtoupper(str_replace('-', '_', $name))] ?? '';
    if ($value !== '' && !preg_match('/[\r\n]/', $value)) {
        $headers[] = $name . ': ' . $value;
    }
}

if (!$asset) {
    $cookies = [];
    foreach (APP_COOKIES as $name) {
        if (isset($_COOKIE[$name]) && is_string($_COOKIE[$name])) {
            $cookies[] = $name . '=' . rawurlencode($_COOKIE[$name]);
        }
    }
    if ($cookies) {
        $headers[] = 'Cookie: ' . implode('; ', $cookies);
    }
}

$body = null;
if ($write) {
    if (!str_starts_with($path, '/api/') || !in_array($method, ['POST', 'PATCH', 'DELETE'], true)) {
        failRequest(405, 'Method not allowed.');
    }
    // Enforce the same-origin rule here before translating the origin for
    // Next.js. A missing or cross-site origin must never be promoted to trusted.
    if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://' . $host) {
        failRequest(403, 'Please use the form on MarineMart.');
    }
    $headers[] = 'Origin: ' . APP_ORIGIN;
    $headers[] = 'X-MarineMart-Host: ' . $host;
    $type = $_SERVER['CONTENT_TYPE'] ?? '';
    $limit = 17 * 1024 * 1024;
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > $limit) {
        failRequest(413, 'Upload too large.');
    }
    if (str_starts_with(strtolower($type), 'multipart/form-data')) {
        // PHP has already parsed the admin forms. Let cURL create the boundary.
        $body = $_POST;
        foreach ($body as $value) {
            if (!is_string($value)) {
                failRequest(400, 'Invalid form field.');
            }
        }
        foreach ($_FILES as $field => $file) {
            if ($file['error'] === UPLOAD_ERR_NO_FILE) continue;
            if ($file['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'])) {
                failRequest(400, 'Incomplete file upload.');
            }
            $body[$field] = new CURLFile($file['tmp_name'], $file['type'], basename($file['name']));
        }
    } else {
        $body = file_get_contents('php://input', false, null, 0, $limit + 1);
        if ($body === false || strlen($body) > $limit) {
            failRequest(413, 'Request too large.');
        }
        if ($type !== '') $headers[] = 'Content-Type: ' . $type;
    }
}

header_remove('X-Powered-By');
header('Cache-Control: private, no-store');
$upstream = curl_init(APP_ORIGIN . $uri);
curl_setopt_array($upstream, [
    CURLOPT_CONNECTTIMEOUT => 8,
    CURLOPT_TIMEOUT => 60,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_ENCODING => '',
    CURLOPT_HTTPHEADER => $headers,
    CURLOPT_CUSTOMREQUEST => $method,
    CURLOPT_NOBODY => $method === 'HEAD',
    CURLOPT_HEADERFUNCTION => static function ($curl, string $line) use ($asset): int {
        if (preg_match('~^HTTP/\S+ (\d{3})~', $line, $status)) {
            if ((int) $status[1] >= 200) http_response_code((int) $status[1]);
            return strlen($line);
        }
        if (!str_contains($line, ':')) return strlen($line);
        [$name, $value] = explode(':', trim($line), 2);
        $key = strtolower($name);
        $value = trim($value);
        if ($key === 'location') {
            if (str_starts_with($value, APP_ORIGIN . '/')) {
                $value = substr($value, strlen(APP_ORIGIN));
            }
            if (preg_match('~^/(?!/)[^\\\\]*$~D', $value)) {
                header('Location: ' . $value, true, http_response_code());
            }
        } elseif ($key === 'set-cookie' && !$asset) {
            if (in_array(explode('=', $value, 2)[0], APP_COOKIES, true)) {
                header('Set-Cookie: ' . $value, false);
            }
        } elseif ($key === 'cache-control' && $asset && http_response_code() === 200) {
            header('Cache-Control: ' . $value);
        } elseif (in_array($key, [
            'content-type', 'content-range', 'content-disposition', 'accept-ranges',
            'vary', 'etag', 'last-modified', 'retry-after', 'x-content-type-options',
            'content-security-policy', 'x-frame-options', 'referrer-policy',
            'x-nextjs-stale-time', 'x-nextjs-postponed', 'x-nextjs-prerender',
        ], true)) {
            header($name . ': ' . $value, $key !== 'vary');
        }
        return strlen($line);
    },
]);
if ($body !== null) curl_setopt($upstream, CURLOPT_POSTFIELDS, $body);
if (curl_exec($upstream) === false) {
    error_log('MarineMart application connection failed, cURL code ' . curl_errno($upstream));
    if (!headers_sent()) failRequest(502, 'MarineMart is temporarily unavailable. Please try again.');
}
