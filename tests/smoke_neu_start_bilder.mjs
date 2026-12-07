// Probe im echten Browser: erster Start mit dem Geschenk mit Bildern, aber mit Vorschaubildern (Klaus 07.12.2026, wie Mein Rezeptbuch).
// Klaus: „Das Starten der App darf durch die großen Bilder nicht behindert werden. Die Bilder sollen dann Stück für Stück nach hinten
// geladen werden.“ Geprüft: (1) erster Start → die 13 Getränke & Fingerfood, Vorschau ≤ 64 px, weich gezeichnet;
// (2) auf dem Startweg weder das 2,2-MB-Paket noch ein scharfes Bild; (3) danach kommen die scharfen Bilder eins nach dem anderen, an Ort
// und Stelle, ohne dass etwas springt; ein unverändertes Beispiel bleibt unverändert; (4) zweiter Start holt nichts mehr; (5) ohne Netz für
// die Bilder bleibt die Vorschau, der nächste Start macht weiter; (6) …/neu/?leer holt nichts.
//   node tests/smoke_neu_start_bilder.mjs   Schlusszeile „N grün · M ROT“. WURZEL=<Pfad> misst eine Kopie. Am Gerät NICHT gemessen.
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const LANGSAM = Number(process.env.BILD_LANGSAM || 120);   /* ein scharfes Bild braucht hier so lange: sonst wäre „eins nach dem anderen“ nicht von „alle zugleich“ zu unterscheiden */
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); if (p.includes('/start-bilder/')) await new Promise((r) => setTimeout(r, LANGSAM)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
const GESCHENK = 'getraenke-und-fingerfood-aus-dem-rezeptbuch';
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
process.on('unhandledRejection', (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); });
const browser = await chromium.launch(), fehler = [];
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const getraenke = (p) => p.evaluate(() => (window.__mixarium ? __mixarium.sammlung.getraenke : []).filter((r) => r && r.name).map((r) => ({ uid: r.uid, beispiel: r.beispiel, bildNach: r.bildNach || '', imgLaenge: String(r.img || '').length, pruefOk: null })));

try {
  console.log('1 · Erster Start');
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 820 }, serviceWorkers: 'block' });
  await k.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await k.addInitScript(() => { window.__schub = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__schub += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) { /* */ } });
  const rufe = [];
  k.on('request', (q) => rufe.push({ url: q.url(), t: Date.now() })); k.on('requestfinished', (q) => { const x = rufe.find((z) => z.url === q.url() && !z.ende); if (x) x.ende = Date.now(); });
  const p = await k.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::/.test(m.text()) && fehler.push(m.text()));
  const t0 = Date.now();
  await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
  await p.waitForFunction(() => document.querySelectorAll('.karte img.foto').length > 0, null, { timeout: 8000 }).catch(() => {});
  const da = await getraenke(p);
  ok(da.length === 13 && da.every((r) => r.beispiel === GESCHENK), 'die 13 Getränke & Fingerfood aus dem Geschenk, als Beispiele markiert', `${da.length}, ${[...new Set(da.map((r) => r.beispiel))].join(',')}`);
  ok(da.every((r) => r.bildNach.startsWith('start-bilder/') && r.imgLaenge > 0 && r.imgLaenge < 8000), 'jedes trägt zuerst nur ein eingebettetes Vorschaubild (< 8000 Zeichen) und den Weg zum scharfen', da.map((r) => r.imgLaenge).join(','));
  const vor = await p.$$eval('.karte img.foto', (l) => l.map((i) => ({ w: i.naturalWidth, h: i.naturalHeight, v: i.classList.contains('vorschau'), f: getComputedStyle(i).filter })));
  ok(vor.length > 0 && vor.every((i) => i.w > 0 && i.w <= 64 && i.h <= 64), 'die Vorschaubilder sind höchstens 64 px groß', JSON.stringify(vor.slice(0, 3)));
  ok(vor.every((i) => i.v && /blur/.test(i.f)), 'und weich gezeichnet', JSON.stringify(vor.slice(0, 2)));
  const leiste = await p.$$eval('#erste .erste-k', (l) => l.map((b) => b.dataset.a));
  ok(!leiste.includes('erste-paket') && leiste.includes('erste-behalten'), '„Erste Schritte“ bietet das Geschenk nicht noch einmal an', leiste.join(','));
  const kachel = await p.locator('.karte img.foto').first().boundingBox();

  console.log('2 · Der Startweg bleibt leicht');
  const frueh = rufe.filter((r) => r.t - t0 < 3500);
  ok(!rufe.some((r) => r.url.includes(GESCHENK + '.json')), 'das 2,2-MB-Paket wird beim Start gar nicht geholt');
  ok(rufe.filter((r) => r.url.endsWith('/start-getraenke.json')).length === 1, 'die Startgetränke kommen genau einmal (28 KB)', String(rufe.filter((r) => r.url.endsWith('/start-getraenke.json')).length));
  ok(!frueh.some((r) => r.url.includes('/start-bilder/')), 'in den ersten 3,5 s kommt kein scharfes Bild', frueh.filter((r) => r.url.includes('/start-bilder/')).map((r) => r.url.split('/').pop()).join(','));

  console.log('3 · Die scharfen Bilder kommen nach, eins nach dem anderen');
  await p.waitForFunction(() => (window.__mixarium?.sammlung.getraenke || []).filter((r) => r && r.name).every((r) => !r.bildNach), null, { timeout: 40000 }).catch(() => {});
  const nach = await p.evaluate(() => __mixarium.sammlung.getraenke.filter((r) => r && r.name).map((r) => ({ img: String(r.img || '').length, bildNach: r.bildNach })));
  ok(nach.length === 13 && nach.every((r) => !r.bildNach && r.img > 20000), 'alle 13 tragen danach das scharfe Bild', nach.map((r) => r.img).join(','));
  const bilder = rufe.filter((r) => r.url.includes('/start-bilder/')).sort((a, b) => a.t - b.t);
  ok(bilder.length === 13, 'jedes scharfe Bild wird genau einmal geholt', String(bilder.length));
  ok(bilder.every((r, i) => i === 0 || (bilder[i - 1].ende && r.t >= bilder[i - 1].ende)), 'eins nach dem anderen: keines beginnt, bevor das vorige da ist', bilder.map((r) => `${r.t - t0}-${(r.ende || 0) - t0}`).join(' '));
  const scharf = await p.$$eval('.karte img.foto', (l) => l.map((i) => ({ w: i.naturalWidth, v: i.classList.contains('vorschau'), f: getComputedStyle(i).filter })));
  ok(scharf.length && scharf.every((i) => i.w > 64 && !i.v && !/blur/.test(i.f)), 'die Bilder auf dem Schirm sind an Ort und Stelle getauscht, nicht mehr weich', JSON.stringify(scharf.slice(0, 2)));
  const kachel2 = await p.locator('.karte img.foto').first().boundingBox();
  ok(kachel && kachel2 && Math.abs(kachel.width - kachel2.width) < 0.5 && Math.abs(kachel.height - kachel2.height) < 0.5 && Math.abs(kachel.y - kachel2.y) < 0.5, 'die Kachel behält ihre Maße', JSON.stringify([kachel, kachel2]));
  ok(await p.evaluate(() => window.__schub) === 0, 'kein Layout-Sprung (CLS 0) über den ganzen Lauf', String(await p.evaluate(() => window.__schub)));
  const pruef = await p.evaluate(async () => { const G = await import('../getraenke/index.mjs'); return __mixarium.sammlung.getraenke.filter((r) => r && r.name).every((r) => r.beispielPruef === G.inhaltsPruefwert(r)); });
  ok(pruef, 'ein unverändertes Beispiel bleibt unverändert (sein Prüfwert wandert mit dem Bild)');

  console.log('4 · Zweiter Start');
  await warte(500); rufe.length = 0; await p.reload(); await p.waitForSelector('.karte', { timeout: 20000 }); await warte(6500);
  ok(!rufe.some((r) => /start-getraenke\.json|\/start-bilder\//.test(r.url)), 'holt weder Startgetränke noch Bilder', rufe.filter((r) => /start-/.test(r.url)).map((r) => r.url.split('/').pop()).join(','));
  ok((await getraenke(p)).every((r) => r.imgLaenge > 20000), 'die scharfen Bilder sind gespeichert');
  await k.close();

  console.log('5 · Ohne Netz für die Bilder');
  const k2 = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 820 }, serviceWorkers: 'block' });
  await k2.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); let netz = false; await k2.route(/\/start-bilder\//, (r) => (netz ? r.continue() : r.abort()));
  const p2 = await k2.newPage(); p2.on('pageerror', (e) => fehler.push(e.message));
  await p2.goto(ORT); await p2.waitForSelector('.karte', { timeout: 30000 }); await warte(7000);
  const ohne = await getraenke(p2);
  ok(ohne.length === 13 && ohne.every((r) => r.bildNach && r.imgLaenge < 8000), 'die Vorschau bleibt, nichts geht verloren', ohne.map((r) => r.imgLaenge).join(','));
  netz = true; await p2.reload(); await p2.waitForSelector('.karte', { timeout: 20000 });
  await p2.waitForFunction(() => (window.__mixarium?.sammlung.getraenke || []).filter((r) => r && r.name).every((r) => !r.bildNach), null, { timeout: 40000 }).catch(() => {});
  ok((await getraenke(p2)).every((r) => !r.bildNach && r.imgLaenge > 20000), 'der nächste Start mit Netz macht weiter');
  await k2.close();

  console.log('6 · …/neu/?leer');
  const k3 = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 820 }, serviceWorkers: 'block' }); const r3 = [];
  await k3.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); k3.on('request', (q) => r3.push(q.url()));
  const p3 = await k3.newPage(); await p3.goto(ORT + '?leer'); await p3.waitForSelector('.willkommen', { timeout: 30000 }); await warte(1500);
  ok(!r3.some((u) => /start-getraenke|start-bilder/.test(u)) && !(await getraenke(p3)).length, 'beginnt leer und holt nichts');
  await k3.close();

  ok(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + f.message); }
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
