// Verbinden mit QR-Code: Dateien im Vorrat, der Leser samt Lizenz im Paket, die Kern-Datei wie im Rezeptbuch, und Android darf die Kamera fragen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const lies = (d) => readFileSync(new URL('../../' + d, import.meta.url), 'utf8');
test('beide Dateien liegen im Vorrat', () => { const sw = lies('neu/sw.js'); for (const d of ['./verbinden-qr.mjs', '../kern/abgleich/verbinden-qr.mjs']) assert.ok(sw.includes(`'${d}'`), d); });
test('der Leser kommt mit ins Paket von Android und Windows, samt Lizenz', () => { const inhalt = JSON.parse(lies('paket/ausgaben.json')).inhalt.map((x) => x.datei); for (const d of ['kern/teilen/jsqr/jsQR.js', 'kern/teilen/jsqr/LICENSE']) assert.ok(inhalt.includes(d), d); });
test('Treffpunkt und Leser stimmen mit ihrem Pin überein', () => { const pin = JSON.parse(lies('kern/abgleich/verbinden-qr.herkunft.json')), text = JSON.stringify(pin); for (const d of ['kern/abgleich/verbinden-qr.mjs', 'kern/teilen/jsqr/jsQR.js', 'kern/teilen/jsqr/LICENSE']) assert.ok(text.includes(createHash('sha256').update(readFileSync(new URL('../../' + d, import.meta.url))).digest('hex')), d); });
test('Android: Kamera-Erlaubnis nicht verpflichtend, alte Kamerafotos werden beim Start entfernt', () => { const n = lies('paket/android/nachbessern.mjs'); assert.match(n, /android\.permission\.CAMERA" \/>/); assert.match(n, /android\.hardware\.camera" android:required="false"/); assert.match(n, /super\.onCreate\(savedInstanceState\);\n\s*KameraReste\.raeumen/); assert.match(lies('paket/android/KameraReste.java.vorlage'), /^package \{appId\};/); });
