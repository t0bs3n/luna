<?php
/**
 * Luna (The Mage Tower of Choice) · anonymous run collector.
 *
 * The game POSTs one run record as JSON; one row goes into the `runs` table (server/schema.sql).
 * It stores NO IP address, user agent, cookie or other identifier, and keeps none in memory or
 * on disk beyond the request.
 *
 * Configuration: this file holds no credentials. It reads them, in this order, from
 *   1. environment variables  LUNA_DB_HOST, LUNA_DB_NAME, LUNA_DB_USER, LUNA_DB_PASS, LUNA_INGEST_KEY
 *   2. collect.config.php one folder ABOVE this file (outside the web root: recommended)
 *   3. collect.config.php next to this file (protect it, see docs/DEPLOY.md)
 * Copy server/collect.config.example.php to make one. Never commit the filled copy.
 *
 * Requires PHP >= 7.4 with PDO MySQL. Licence: MIT (see LICENSE).
 */

const MAX_BYTES     = 131072;   // 128 KB per run; a real record is about 4 KB
const MAX_RESPONSES = 20;       // the form has 10 trials
const POLES = ['Scholar', 'Explorer', 'Analyst', 'Intuitionist', 'Visionary', 'Executor', 'Generalist', 'Specialist',
               'Healer', 'Tank', 'Bard', 'Lore Keeper', 'Settler', 'Scout', 'Enabler', 'Shotcaller'];

foreach ([dirname(__DIR__) . '/collect.config.php', __DIR__ . '/collect.config.php'] as $cfg) {
  if (is_file($cfg)) { include $cfg; break; }
}
$setting = function ($name, $default = null) {
  $env = getenv('LUNA_' . $name);
  if ($env !== false && $env !== '') return $env;
  return defined($name) ? constant($name) : $default;
};
$DB_HOST        = $setting('DB_HOST', 'localhost');
$DB_NAME        = $setting('DB_NAME');
$DB_USER        = $setting('DB_USER');
$DB_PASS        = $setting('DB_PASS');
$INGEST_KEY     = (string)$setting('INGEST_KEY', '');
$ALLOWED_ORIGIN = (string)$setting('ALLOWED_ORIGIN', 'https://luna.alsob.de');
$MAX_PER_MINUTE = (int)$setting('MAX_PER_MINUTE', 120);   // across all senders; 0 switches the limit off

ini_set('display_errors', '0');            // never leak a server path into a response
header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('Access-Control-Allow-Origin: ' . $ALLOWED_ORIGIN);
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Vary: Origin');

// The game treats every 4xx as final (the run is parked on the device and never re-sent) and every
// 5xx or network error as "try again later". Answers below follow that contract.
function done($code, $msg) { http_response_code($code); exit($msg); }

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($method === 'OPTIONS') done(204, '');
if ($method === 'GET')     done(200, 'luna collector is live');
if ($method !== 'POST')    done(405, 'err: method');
if ($INGEST_KEY === '' || !$DB_NAME || !$DB_USER) { error_log('luna collect: not configured'); done(503, 'err: config'); }
if (!hash_equals($INGEST_KEY, (string)($_GET['k'] ?? ''))) done(403, 'err: key');

// A global limit, so a flood cannot fill the database. It counts requests per minute in one small
// file and stores nothing about the sender. 503 makes a real device keep its run and retry later.
if ($MAX_PER_MINUTE > 0) {
  $f = @fopen(sys_get_temp_dir() . '/luna_collect_rate', 'c+');
  if ($f && flock($f, LOCK_EX)) {
    $now = (int)floor(time() / 60);
    [$min, $n] = array_map('intval', explode(' ', trim(stream_get_contents($f)) ?: '0 0') + [0, 0]);
    $n = ($min === $now) ? $n + 1 : 1;
    ftruncate($f, 0); rewind($f); fwrite($f, $now . ' ' . $n); fflush($f); flock($f, LOCK_UN); fclose($f);
    if ($n > $MAX_PER_MINUTE) { header('Retry-After: 60'); done(503, 'err: busy'); }
  }
}

$raw = file_get_contents('php://input', false, null, 0, MAX_BYTES + 1);
if (!is_string($raw) || $raw === '' || strlen($raw) > MAX_BYTES) done(400, 'err: size');
$d = json_decode($raw, true, 32);
if (!is_array($d)) done(400, 'err: json');

// Shape. Lenient on purpose: records from every Luna version since 1.0 must still go in.
if (!in_array($d['primary'] ?? null, POLES, true))                       done(400, 'err: shape');
if (isset($d['secondary']) && $d['secondary'] !== '' && !in_array($d['secondary'], POLES, true)) done(400, 'err: shape');
if (!is_array($d['responses'] ?? null) || count($d['responses']) > MAX_RESPONSES) done(400, 'err: shape');
// Consent is enforced here, not only recorded: the ingest key ships inside the page, so it proves a
// copy of our bundle, not a trusted caller. The database cannot hold a row without consent.
if (empty($d['consent']['agreed']))                                     done(403, 'err: consent');

$dom = [];
foreach ((is_array($d['dimensions'] ?? null) ? $d['dimensions'] : []) as $x) {
  if (is_array($x) && isset($x['dimension']) && is_scalar($x['dimension'])) $dom[(string)$x['dimension']] = is_scalar($x['dominant'] ?? null) ? (string)$x['dominant'] : '';
}
$p   = is_array($d['profile'] ?? null) ? $d['profile'] : [];
$str = function ($v, $n) {
  $v = is_scalar($v) ? (string)$v : '';
  if (function_exists('mb_substr')) return mb_substr($v, 0, $n);
  return preg_match('/^.{0,' . $n . '}/us', $v, $m) ? $m[0] : '';
};
$list = function ($v) use ($str) { return is_array($v) ? $str(implode('; ', array_map(function ($x) { return is_scalar($x) ? (string)$x : ''; }, $v)), 4000) : ''; };
$jsn  = function ($v) { return json_encode($v ?? new stdClass(), JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); };
$jsnOrNull = function ($v) use ($jsn) { return $v === null ? null : $jsn($v); };   // keeps `core_totals IS NULL` for old clients

try {
  $pdo = new PDO('mysql:host=' . $DB_HOST . ';dbname=' . $DB_NAME . ';charset=utf8mb4', $DB_USER, $DB_PASS,
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]);
  $st = $pdo->prepare(
    'INSERT INTO runs
      (client_id, client_ts, app_version, event, primary_pole, secondary_pole,
       age_band, play, preferred_play,
       learning, deciding, creating, contributing, coping, communicating, collaborating, `leading`,
       consent_agreed, consent_ts, totals, core_totals, responses, summary)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE id = id');     // a re-sent run (same client_id) is a no-op, never a duplicate row
  $st->execute([
    (isset($d['id']) && $d['id'] !== '') ? $str($d['id'], 40) : null,
    $str($d['timestamp']   ?? '', 40),
    $str($d['app_version'] ?? '', 40),
    $str($d['event']       ?? '', 120),
    $str($d['primary'], 20),
    $str($d['secondary']   ?? '', 20),
    $str($p['age']         ?? '', 30),
    $list($p['play'] ?? null),
    $list($p['pref'] ?? null),
    $str($dom['learning']      ?? '', 20),
    $str($dom['deciding']      ?? '', 20),
    $str($dom['creating']      ?? '', 20),
    $str($dom['contributing']  ?? '', 20),
    $str($dom['coping']        ?? '', 20),
    $str($dom['communicating'] ?? '', 20),
    $str($dom['collaborating'] ?? '', 20),
    $str($dom['leading']       ?? '', 20),
    1,
    $str($d['consent']['ts'] ?? '', 40),
    $jsn($d['totals']     ?? null),
    $jsnOrNull($d['coreTotals'] ?? null),
    $jsn($d['responses']),
    $jsn($d['summary']    ?? null),
  ]);
  echo 'ok';
} catch (Throwable $e) {
  error_log('luna collect: ' . $e->getMessage());    // details only in the server log
  done(500, 'err: db');
}
