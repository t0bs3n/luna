// Build configuration. tools/build.py fills these in from the environment (see README);
// the values below are what the unbuilt source and every test build use.
const CLOUD_ENDPOINT="";   // LUNA_ENDPOINT: collector URL with ?k=<ingest key>. Empty: nothing is sent anywhere
const RESULT_URL=new URL("r/",location.href).href;   // LUNA_RESULT_URL: take-home page in the QR code; default r/ next to the game
const OPERATOR_PIN="";   // LUNA_OPERATOR_PIN: PIN for the hidden export of runs stored on a device. Empty: export off
const APP_VERSION="luna-1.12";   // recorded with every run; bump it when the build changes (history: CHANGELOG.md)
