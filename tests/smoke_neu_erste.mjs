// Probe im echten Browser: „Erste Schritte“ und „🎁 Getränke holen“ (Klaus 07.12.2026, Schritt 3.3, wie Mein Rezeptbuch 0.25.0).
// Geprüft: (1) erster Start (seit vor66 mit dem Geschenk, siehe smoke_neu_start_bilder) → Leiste mit Beispiele behalten, Pakete, Sicherung,
// Leer anfangen, ohne das Geschenk noch einmal; (2) × blendet aus, auch nach dem Neuladen; (3) Einstellungen → „Erste Schritte zeigen“ holt
// sie zurück; (4) leer begonnen (…/neu/?leer): die Leiste bietet das Geschenk an (13, Größe) und lädt 13 Getränke mit Bildern;
// (5) „Beispiele behalten“ → eigene, Leiste weg; (6) „Leer anfangen“ → leer, Leiste weg; (7) APK nachgestellt: Katalog von der öffentlichen
// Adresse (neues Paket ohne neue App, Prüfsumme), ohne Netz aus dem Paket.
//   node tests/smoke_neu_erste.mjs   Schlusszeile „N grün · M ROT“. WURZEL=<Pfad> misst eine Kopie. Am Gerät NICHT gemessen.
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path'; import { createHash } from 'node:crypto';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
process.on('unhandledRejection', (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); });
const browser = await chromium.launch(), fehler = [];
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
async function seite(adresse = ORT, vorher = null) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 820 }, serviceWorkers: 'block' });
  if (vorher) await vorher(k); else await k.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  const p = await k.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::/.test(m.text()) && fehler.push(m.text()));
  await p.goto(adresse); await p.waitForSelector('.karte, .willkommen', { timeout: 30000 }); return p;
}
const knoepfe = (p) => p.$$eval('#erste .erste-k', (l) => l.map((b) => b.dataset.a));
const namen = (p) => p.evaluate(() => (window.__mixarium ? __mixarium.sammlung.getraenke : []).filter((r) => r && r.name));
const einst = async (p) => { if (await p.locator('.nav [data-go=mehr]').count()) await p.click('.nav [data-go=mehr]'); else { await p.click('.fl-griff'); await p.click('.fl-knoepfe [data-go=mehr]'); } await p.waitForSelector('.themen'); if (!(await p.locator('[data-a=erste-zeigen]').count())) await p.click('[data-a=einst-auf][data-g=beispiele]'); };
const toast = async (p) => ((await p.locator('.mxtoast').count()) ? (await p.locator('.mxtoast').first().innerText()) : '');

try {
  console.log('1 · Erster Start');
  let p = await seite();
  await p.waitForSelector('#erste', { timeout: 8000 }).catch(() => {});
  ok(await p.locator('#erste').isVisible(), 'oben steht die Leiste „Erste Schritte“');
  /* Seit vor69 (Tresor-Ordner, wie Mein Rezeptbuch 0.27.0) steht dort, wo ein Ordner wählbar ist (dieser Chrome: showDirectoryPicker), ein weiterer Weg:
     „Tresor-Ordner wählen und wiederherstellen“. Die Zusicherung „vier Wege“ ist damit ersetzt, nicht stillschweigend getauscht; im Handy-Browser
     bleiben es vier (smoke_neu_tresorordner, Abschnitt C). */
  ok(JSON.stringify(await knoepfe(p)) === JSON.stringify(['erste-behalten', 'beispiele', 'einspielen', 'erste-tresor', 'erste-leer']), 'fünf Wege: behalten, Pakete, Sicherung, Tresor-Ordner, leer anfangen (das Geschenk ist schon da)', String(await knoepfe(p)));
  const kasten = await p.locator('#erste').boundingBox();
  ok(kasten && kasten.x >= 0 && kasten.x + kasten.width <= 390, 'die Leiste läuft nicht über den Rand', JSON.stringify(kasten));

  console.log('2 · Wegklicken');
  await p.click('[data-a=erste-weg]'); await warte(300);
  ok(!(await p.locator('#erste').count()) && (await toast(p)).includes('Ausgeblendet'), '× blendet aus und sagt, wo sie zurückkommt', await toast(p));
  await warte(600); await p.reload(); await p.waitForSelector('.karte', { timeout: 20000 }); await warte(500);
  ok(!(await p.locator('#erste').count()), 'nach dem Neuladen bleibt sie weg');

  console.log('3 · Für Spätentschlossene');
  await einst(p);
  ok(await p.locator('[data-a=erste-zeigen]').count() === 1, 'Einstellungen → Getränke holen: „Erste Schritte zeigen“');
  await p.click('[data-a=erste-zeigen]'); await p.waitForSelector('#erste', { timeout: 5000 }).catch(() => {});
  ok(await p.locator('#erste').isVisible(), '„Erste Schritte zeigen“ holt die Leiste auf den Start zurück');

  console.log('4 · Das Geschenk mit Bildern (leer begonnen)');
  await p.context().close(); p = await seite(ORT + '?leer');
  await p.waitForSelector('#erste', { timeout: 8000 }).catch(() => {});
  await p.waitForFunction(() => /MB/.test(document.querySelector('[data-a=erste-paket]')?.innerText || ''), null, { timeout: 8000 }).catch(() => {});
  ok(JSON.stringify(await knoepfe(p)) === JSON.stringify(['erste-paket', 'beispiele', 'einspielen', 'erste-tresor', 'neu']), 'leer: Geschenk, Pakete, Sicherung, Tresor-Ordner, selbst anfangen', String(await knoepfe(p)));
  ok(/13 Getränke & Fingerfood, 2 MB/.test(await p.locator('[data-a=erste-paket]').innerText()), 'das Geschenk nennt 13 Getränke & Fingerfood und die Größe', await p.locator('[data-a=erste-paket]').innerText());
  const vor = (await namen(p)).length;
  await p.click('[data-a=erste-paket]');
  await p.waitForFunction((n) => (window.__mixarium?.sammlung.getraenke || []).filter((r) => r && r.name).length > n, vor, { timeout: 30000 }).catch(() => {});
  const nach = await namen(p), dazu = nach.filter((r) => r.beispiel === 'getraenke-und-fingerfood-aus-dem-rezeptbuch');
  ok(dazu.length === 13 && dazu.every((r) => String(r.img).length > 20000 && !r.bildNach), '13 Getränke & Fingerfood, alle mit scharfem Bild', `${dazu.length}, mit Bild ${dazu.filter((r) => r.img).length}`);
  await warte(300);
  ok(!(await p.locator('[data-a=erste-paket]').count()) && await p.locator('#erste').count() === 1, 'das Geschenk steht danach nicht mehr in der Leiste');

  console.log('5 · Beispiele behalten');
  await p.click('[data-a=erste-behalten]'); await warte(400);
  const alle = await namen(p);
  ok(alle.length > 0 && alle.every((r) => !r.beispiel), 'alle Beispiele gehören jetzt dir', String(alle.filter((r) => r.beispiel).length));
  await p.context().close();

  console.log('6 · Leer anfangen');
  p = await seite();
  await p.waitForSelector('[data-a=erste-leer]', { timeout: 8000 }).catch(() => {});
  ok((await knoepfe(p)).includes('erste-leer'), 'der Knopf steht da');
  await p.click('[data-a=erste-leer]'); await p.click('[data-a=fenster-ja]'); await warte(600);
  ok(!(await namen(p)).length && !(await p.locator('#erste').count()) && await p.locator('.willkommen').count() === 1, 'keine Getränke, keine Leiste, „Noch keine Getränke“');
  await p.context().close();

  console.log('7 · APK nachgestellt: Katalog von der öffentlichen Adresse');
  const katalog = JSON.parse(await readFile(join(WURZEL, 'beispiele/KATALOG.json'), 'utf8'));
  const g = JSON.stringify({ version: 10, recipes: [{ uid: 'g-neu1', name: 'Winterpunsch neu', cat: 'tee', servings: 4, ings: [], steps: [] }] });
  const fern = { ...katalog, pakete: [...katalog.pakete, { id: 'winter', titel: 'Winter: 1 Getränk', datei: 'winter.json', art: 'rezepte', alkohol: false, anzahl: 1, bytes: g.length, sha256: createHash('sha256').update(g).digest('hex'), fuer: ['mixarium-voll', 'mixarium-store'] }, { id: 'kaputt', titel: 'Kaputt: 1 Getränk', datei: 'kaputt.json', art: 'rezepte', alkohol: false, anzahl: 1, bytes: g.length, sha256: '0'.repeat(64), fuer: ['mixarium-voll'] }] };
  const rufe = [];
  const apk = (netz) => async (k) => {
    await k.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { getLaunchUrl: async () => undefined, addListener: () => ({ remove() {} }) } }, nativePromise: async () => ({}) }; });
    await k.route(/^https?:\/\/(?!localhost)/, (r) => { const u = r.request().url(); rufe.push(u); if (!netz || !u.startsWith('https://lausiklauskn-png.github.io/Mein-Mixarium/beispiele/')) return r.abort(); const h = { 'access-control-allow-origin': '*' };
      if (u.endsWith('/KATALOG.json')) return r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(fern) });
      if (u.endsWith('/winter.json')) return r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: g });
      if (u.endsWith('/kaputt.json')) return r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: g.replace('Winterpunsch neu', 'Fremdpunsch') });
      return r.abort(); });
  };
  p = await seite(ORT, apk(true));
  await p.click('[data-a=erste-weg]').catch(() => {}); await einst(p); await p.click('[data-a=beispiele]'); await p.waitForSelector('[data-paket]', { timeout: 8000 }).catch(() => {});
  ok(await p.locator('[data-paket=winter]').count() === 1, 'ein Paket, das nach dem Bau der App dazukam, steht in der Liste', (await p.$$eval('[data-paket]', (l) => l.map((b) => b.dataset.paket))).join(', '));
  await p.click('[data-paket=winter]'); await warte(1200);
  ok((await namen(p)).some((r) => r.name === 'Winterpunsch neu') && rufe.some((u) => u.endsWith('winter.json')), 'und lädt von dort');
  await einst(p); await p.click('[data-a=beispiele]'); await p.waitForSelector('[data-paket=kaputt]', { timeout: 8000 }).catch(() => {}); await p.click('[data-paket=kaputt]').catch(() => {}); await warte(1200);
  ok(!(await namen(p)).some((r) => r.name === 'Fremdpunsch') && /beschädigt/.test(await p.locator('.fenster').innerText().catch(() => '')), 'ein Paket mit falscher Prüfsumme wird nicht eingelesen', await p.locator('.fenster').innerText().catch(() => '–'));
  await p.context().close();
  rufe.length = 0;
  p = await seite(ORT, apk(false));
  await p.click('[data-a=erste-weg]').catch(() => {}); await einst(p); await p.click('[data-a=beispiele]'); await p.waitForSelector('[data-paket]', { timeout: 8000 }).catch(() => {});
  const ohne = await p.$$eval('[data-paket]', (l) => l.map((b) => b.dataset.paket));
  ok(rufe.some((u) => u.includes('/Mein-Mixarium/beispiele/KATALOG.json')) && ohne.includes('getraenke-und-fingerfood-aus-dem-rezeptbuch') && !ohne.includes('winter'), 'ohne Netz: der Katalog aus dem Paket', ohne.join(', '));
  await p.context().close();

  ok(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + f.message); }
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
