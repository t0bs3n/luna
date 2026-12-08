<?php
// Copy to collect.config.php ON THE SERVER ONLY, ideally one folder above the web root, fill in,
// and make it readable by the web server only (chmod 600 or 640). Never commit the filled copy.
define('DB_HOST',        'localhost');
define('DB_NAME',        'YOUR_DB_NAME');
define('DB_USER',        'YOUR_DB_USER');
define('DB_PASS',        'YOUR_DB_PASSWORD');
define('INGEST_KEY',     'YOUR_INGEST_KEY');        // long random string; the game's LUNA_ENDPOINT ends in ?k=<this>
// Optional:
// define('ALLOWED_ORIGIN', 'https://luna.alsob.de'); // where the game is served from
// define('MAX_PER_MINUTE', 120);                     // runs accepted per minute in total; 0 = no limit
