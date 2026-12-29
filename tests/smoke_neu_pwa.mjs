// Probe der neuen PWA (neu/) im echten Browser. Startet einen kleinen Server im Repo-Ordner.
//   node tests/smoke_neu_pwa.mjs        Schlusszeile: „N grün · M ROT“, Rückgabewert 1 bei ROT
import { createServer } from 'node:http';
import { mitThemen, themenAuf } from './neu-hilfe.mjs';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const ART = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = createServer(async (q, a) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, '');
  if (p.endsWith('/')) p += 'index.html';
  try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': ART[extname(p)] || 'application/octet-stream' }); a.end(d); } catch (e) { a.writeHead(404); a.end('fehlt'); }
});
await new Promise((r) => server.listen(0, r));
const U = `http://localhost:${server.address().port}/Mein-Mixarium/`;
let gruen = 0, rot = 0;
const pruefe = (name, ok, mehr = '') => { if (ok) { gruen++; console.log('  ✓ ' + name); } else { rot++; console.log('  ✗ ROT ' + name + (mehr ? ' — ' + mehr : '')); } };
const b = await chromium.launch();
const fehler = [];
const seite = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'de-DE' }); const p = mitThemen(await c.newPage()); p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); }); return p; };
const ruhe = (p) => p.waitForTimeout(350);
const Zs = (p, f) => p.evaluate(f);

console.log('Handy 390 px, leere App');
let p = await seite(390, 800);
await p.goto(U + 'neu/?leer'); await p.waitForSelector('.mx'); await ruhe(p);
pruefe('leere App: ein Bild, eine Zeile, zwei Knöpfe; kein Lesetext', await p.locator('.willkommen .knopf').count() === 2 && await p.locator('.willkommen img').count() === 1 && await p.locator('.willkommen p').count() === 0);
pruefe('unten gibt es keine Leiste, am Rand den Griff', await p.locator('.nav').count() === 0 && await p.locator('.fl-griff').count() === 1);
pruefe('die App füllt den Bildschirm genau', await Zs(p, () => Math.round(document.querySelector('.mx').getBoundingClientRect().height) === innerHeight));
await p.click('[data-a=beispiele]'); await p.waitForSelector('[data-paket]');
pruefe('Pakete werden erst auf Tippen angeboten: 3 Stück (Ohne Alkohol ist aus; seit vor43 dazu Getränke & Fingerfood aus dem Rezeptbuch)', await p.locator('[data-paket]').count() === 3 && await p.locator('[data-paket=getraenke-und-fingerfood-aus-dem-rezeptbuch]').count() === 1);
await p.click('[data-paket=getraenke-ohne-alkohol-start]'); await p.waitForSelector('.karte'); await ruhe(p);
pruefe('Startpaket: 7 Karten', await p.locator('.karte').count() === 7);
pruefe('jedes Beispiel trägt Marke und Kennung', await Zs(p, () => __mixarium.sammlung.getraenke.every((r) => r.beispiel === 'getraenke-ohne-alkohol-start' && r.uid && r.beispielPruef)));
pruefe('kein Querlaufen', await Zs(p, () => document.documentElement.scrollWidth <= innerWidth));
await p.fill('#suche', 'ingwer'); await ruhe(p);
pruefe('Suche findet über die Zutat, das Feld behält den Fokus', await p.locator('.karte').count() === 1 && await Zs(p, () => document.activeElement.id === 'suche'));
await p.fill('#suche', ''); await ruhe(p);
await p.click('.karte >> nth=0'); await p.waitForSelector('.held'); await ruhe(p);
const vor = await p.locator('.zutaten .menge').allTextContents();
await p.click('[data-a=plus]'); await p.click('[data-a=plus]'); await ruhe(p);
const nach = await p.locator('.zutaten .menge').allTextContents();
pruefe('Portionen 1 → 3 rechnet die Mengen um', vor[1] === '2 cl' && nach[1] === '6 cl', vor[1] + ' → ' + nach[1]);
await p.click('[data-e=ml]'); await ruhe(p);
pruefe('Umschalten auf ml: 6 cl → 60 ml', (await p.locator('.zutaten .menge').allTextContents())[1] === '60 ml');
pruefe('„Mixen“ trägt den Shaker, ein eigenes Zeichen', (await p.locator('.rz-aktion [data-go=mix] svg').innerHTML()).includes('M84 104h88'));
pruefe('Gerätschaften stehen am Getränk', await p.locator('.geraete.hell .gk').count() >= 3);
await p.click('.rz-aktion [data-go=mix]'); await p.waitForSelector('.mix'); await ruhe(p);
pruefe('Mix-Ansicht deckt den ganzen Bildschirm', await Zs(p, () => { const r = document.querySelector('.mix').getBoundingClientRect(); return r.top === 0 && Math.round(r.height) === innerHeight; }));
pruefe('Schritt 1 nennt seine Zutaten (Gurke, Sirup) und Geräte (Stößel)', await Zs(p, () => { const t = document.querySelector('.mix .braucht')?.textContent || ''; return /Salatgurke/.test(t) && /Holunderblütensirup/.test(t) && /Stößel/.test(document.querySelector('.mix .geraete')?.textContent || ''); }));
pruefe('Weiter und Zurück sind 46 px hoch', await Zs(p, () => Math.round(document.querySelector('.mix .weiter').getBoundingClientRect().height) >= 46));
await p.click('.mix .weiter'); await ruhe(p);
pruefe('Weiter blättert auf Schritt 2', /2 von 5/.test(await p.locator('.mixnr').textContent()));
await p.keyboard.press('ArrowLeft'); await ruhe(p);
pruefe('Pfeiltaste blättert zurück', /1 von 5/.test(await p.locator('.mixnr').textContent()));
await p.click('[data-a=mixkopf]'); await ruhe(p);
pruefe('Kopfzeile der Mix-Ansicht klappt ein', await p.locator('.mix.kopfzu').count() === 1 && await p.locator('.mix .oben b').count() === 0);
await p.keyboard.press('Escape'); await ruhe(p);
pruefe('Esc schließt die Mix-Ansicht', await Zs(p, () => __mixarium.zustand.view === 'getraenk'));
await p.click('[data-a=einkauf-dazu]'); await ruhe(p);
await p.click('.fl-griff'); await ruhe(p);
pruefe('fliegende Leiste öffnet ihre Bereiche', await p.locator('.fl-knoepfe [data-go]').count() === 5);
await p.click('.fl-knoepfe [data-go=einkauf]'); await ruhe(p);
pruefe('Einkaufsliste hat die 6 Zutaten für 3 Portionen', await p.locator('.posten').count() === 6 && /36 cl/.test(await p.locator('.posten').allTextContents().then((t) => t.join('|'))));
await p.click('.posten >> nth=0'); await ruhe(p);
pruefe('Abhaken wird gemerkt', await Zs(p, () => __mixarium.sammlung.einkauf.filter((x) => x.ok).length === 1));
await p.waitForTimeout(300); await p.reload(); await p.waitForSelector('.karte');
pruefe('nach dem Neuladen ist alles noch da', await p.locator('.karte').count() === 7 && await Zs(p, () => __mixarium.sammlung.einkauf.length === 6));
await p.click('.kopf [data-a=neu]'); await ruhe(p);
pruefe('das Plus öffnet das Blatt mit allen Wegen: acht Kacheln mit Farbfeld, kein Erklärtext', await p.locator('.imp-tabs button').count() === 8 && await p.locator('.imp-tabs .kfeld').count() === 8 && await p.locator('[data-a=neu-form]').count() === 1 && await p.locator('.fenster p').count() === 0);
await p.click('[data-a=neu-form]'); await p.fill('[name=name]', 'Testlimo'); await p.fill('[name=ings]', '4 cl Zitronensaft\n1/2 Stück Limette\nEis'); await p.fill('[name=steps]', 'Alles schütteln.\nAbseihen.'); await p.click('#ed [type=submit]'); await ruhe(p);
pruefe('neues Getränk: Menge, Einheit und Name getrennt, eigene Kennung, kein Beispiel', await Zs(p, () => { const r = __mixarium.sammlung.getraenke[0]; return r.name === 'Testlimo' && r.ings[0].amt === '4' && r.ings[0].unit === 'cl' && r.ings[2].name === 'Eis' && r.uid && !r.beispiel; }));
pruefe('auf dem Foto liegt kein Knopf: nur die zwei Winkel in der Namenszeile', await p.locator('.held .wk-pf').count() === 2 && await p.locator('.held .chip, .held .rund').count() === 0);
const lageHeld = () => Zs(p, () => { const r = document.querySelector('.held').getBoundingClientRect(), n = document.querySelector('.held h2').getBoundingClientRect(); return [Math.round(r.height), Math.round(n.top)].join(); });
const heldVor = await lageHeld();
await p.click('.wk-pf:not(.zur)'); await ruhe(p);
pruefe('der Winkel klappt die Werkzeuge über dem Bild auf, ohne etwas zu verschieben', await p.locator('.rwerk .chip').count() >= 4 && await p.locator('.rwerk [data-a=bearbeiten], .rwerk [data-a=bildblatt], .rwerk [data-a=teilen], .rwerk [data-a=loeschen]').count() === 4 && await lageHeld() === heldVor);   /* seit den Ordnern stehen dort mehr als vier Werkzeuge: gezählt wird nicht, die vier bekannten müssen da sein */
pruefe('die Werkzeuge sind kleine runde Symbole in EINER Reihe (kein „Button-Kino“), jedes mit Namen als Hinweis', await Zs(p, () => { const l = [...document.querySelectorAll('.rwerk .chip')].map((c) => c.getBoundingClientRect()); return l.every((r) => r.width <= 40 && r.height <= 40) && new Set(l.map((r) => Math.round(r.top))).size === 1 && [...document.querySelectorAll('.rwerk .chip')].every((c) => c.title && c.getAttribute('aria-label')); }));
await p.click('.wk-pf:not(.zur)'); await ruhe(p);
await p.click('.held h2'); await ruhe(p);
pruefe('Tipp aufs Bild öffnet das Bild-Blatt (ohne Bild: einfügen, KI-Bild, Gratis-Foto)', await p.locator('.fenster .ezeile').count() === 3 && await p.locator('.fenster [data-a=ki-bild]').count() === 1);
await p.click('.fenster [data-a=ki-bild]'); await ruhe(p);
pruefe('KI-Bild ohne Schlüssel fragt nach dem Schlüssel und lädt nichts', await p.locator('#skform').count() === 1);
await p.keyboard.press('Escape'); await ruhe(p);
await p.click('.wk-pf.zur'); await ruhe(p);
await p.click('.fl-griff'); await p.click('.fl-knoepfe [data-go=mehr]'); await ruhe(p);
await p.click('[data-a=beispiele-weg]'); await ruhe(p); await p.click('[data-a=fenster-ja]'); await ruhe(p);
pruefe('„Alle Beispiele löschen“ lässt nur das eigene Getränk stehen', await Zs(p, () => __mixarium.sammlung.getraenke.map((r) => r.name).join() === 'Testlimo'));
await p.click('.fl-griff'); await p.click('.fl-knoepfe [data-go=mehr]'); await ruhe(p);
await p.click('[data-a=alk]'); await ruhe(p); await p.click('[data-a=beispiele]'); await p.waitForSelector('[data-paket]');
pruefe('mit „Ohne Alkohol“ wird das Alkohol-Paket nicht angeboten', await p.locator('[data-paket]').count() === 2 && await p.locator('[data-paket=getraenke-mit-alkohol-fuer-mixarium]').count() === 0);
await p.context().close();

console.log('Monitor 1280 px, Übernahme aus der bisherigen App');
p = await seite(1280, 800);
await p.goto(U + 'impressum.html');
await Zs(p, () => { localStorage.setItem('mix9m', JSON.stringify([{ id: 1, name: 'Alter Mojito', cat: 'ckt', ings: [{ amt: '4 cl', unit: '', name: 'Rum' }], steps: [{ txt: 'Rühren.' }], servings: 2 }, { id: 2, name: 'Alte Limo', cat: 'limo', ings: [], steps: [] }])); localStorage.setItem('mxNoAlc9', '1'); localStorage.setItem('mxkey9m', 'sk-geheim-123'); });
const altVorher = await Zs(p, () => localStorage.getItem('mix9m'));
await p.goto(U + 'neu/?leer'); await p.waitForSelector('.karte'); await ruhe(p);
pruefe('beide alten Getränke sind übernommen, „4 cl“ ist getrennt', await Zs(p, () => { const g = __mixarium.sammlung.getraenke; return g.length === 2 && g.find((r) => r.name === 'Alter Mojito').ings[0].unit === 'cl'; }));
pruefe('der Schalter „Ohne Alkohol“ kommt mit: nur 1 Karte sichtbar', await p.locator('.karte').count() === 1 && await Zs(p, () => __mixarium.sammlung.einstellungen.ohneAlkohol === true));
pruefe('der KI-Schlüssel ist NICHT übernommen', await Zs(p, () => !JSON.stringify(__mixarium.sammlung).includes('geheim')));
pruefe('die alten Daten sind unverändert', await Zs(p, () => localStorage.getItem('mix9m')) === altVorher && await Zs(p, () => localStorage.getItem('mxkey9m') === 'sk-geheim-123'));
pruefe('die alte Datenbank ist beim Nachsehen nicht entstanden', await Zs(p, async () => !(await indexedDB.databases()).some((d) => d.name === 'MeinMxBackup1')));
pruefe('am Monitor steht die Leiste links', await p.locator('.mx.breit .nav').count() === 1 && await p.locator('.fl-griff').count() === 0);
await p.click('.karte >> nth=0'); await ruhe(p);
pruefe('Liste links, Getränk rechts', await p.locator('.md .liste').count() === 1 && await p.locator('.md .detail').count() === 1);
pruefe('am Monitor liegt auf dem Bild nur der Vollbild-Knopf (R32); der Winkel steht neben dem Bild in der Namenszeile (Klaus 23.11.)', await p.locator('.held button').count() === 1 && await p.locator('.held .held-voll').count() === 1 && await p.locator('.seite .tzeile [data-a=bildwerk]').count() === 1);
pruefe('der Winkel liegt rechts neben dem Bild, nicht darauf', await Zs(p, () => document.querySelector('.seite [data-a=bildwerk]').getBoundingClientRect().left >= document.querySelector('.detail .held').getBoundingClientRect().right - 1));
await p.click('.seite [data-a=bildwerk]'); await ruhe(p);
pruefe('der Winkel klappt „Bild“ und „Getränk löschen“ auf; „Nur dieses Getränk“ ist der Vollbild-Knopf geworden (R32)', await p.locator('.seite .rwerk [data-a=bildblatt]').count() === 1 && await p.locator('.seite .rwerk [data-a=fokus]').count() === 0 && await p.locator('.seite .rwerk [data-a=loeschen]').count() === 1);
await Zs(p, () => { const c = document.createElement('canvas'); c.width = 400; c.height = 900; const x = c.getContext('2d'); x.fillStyle = '#c33'; x.fillRect(0, 0, 400, 900); __mixarium.sammlung.getraenke.find((r) => r.name === 'Alte Limo').img = c.toDataURL('image/jpeg'); });
await p.click('.held-voll'); await ruhe(p); await p.click('.held-voll'); await ruhe(p);
pruefe('am breiten Schirm ist das ganze Bild zu sehen (nicht beschnitten)', await Zs(p, () => getComputedStyle(document.querySelector('.detail .held img')).objectFit === 'contain'));
await p.click('.detail .held'); await ruhe(p);
pruefe('Tipp aufs Bild öffnet das Vollbild mit „Bild bearbeiten“ (Klaus 23.11.)', await p.locator('.bildvoll').count() === 1 && await p.locator('.bildvoll [data-a=bildvoll-werk]').count() === 1);
await p.click('.bildvoll [data-a=bildvoll-werk]'); await ruhe(p);
/* Klaus 27.11.: „Bild bearbeiten“ führt direkt in die Ansicht wie im Rezeptbuch (ziehen, Lagen, Zoom, Vorschau, Werkzeuge am Bild).
   Ersetzt die Zusicherungen vom 23.11. (Bild-Blatt mit Menü, dann Ausschnitt mit zwei Reglern). */
pruefe('„Bild bearbeiten“ schließt das Vollbild und öffnet „Bild anpassen“ direkt (kein Menü dazwischen)', await p.locator('.bildvoll').count() === 0 && await p.locator('.bildanpassen #zs-rahmen').count() === 1 && await p.locator('.fenster').count() === 0);
pruefe('am Bild: ersetzen, gerade ziehen & verbessern (28.11.), KI-Bild, Gratis-Foto, entfernen', (await p.$$eval('.bildanpassen .bv-werk .bv-k', (l) => l.map((x) => x.dataset.a))).join() === 'zs-datei,zs-blatt,zs-ki,zs-gratis,zs-weg');
{ const r = await p.locator('#zs-rahmen').boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2 + 60, { steps: 4 }); await p.mouse.up(); }
pruefe('das helle Feld (Maske) folgt dem Finger', await Zs(p, () => __mixarium.zustand.zs && __mixarium.zustand.zs.y !== 50));
await p.click('[data-a=zs-lage][data-l="50,0"]'); await p.locator('#zs-zoom').fill('150'); await ruhe(p);
pruefe('Lage „Oben“ und Zoom wirken sofort: die Maske steht oben, die Vorschau zeigt den Zoom', await Zs(p, () => document.querySelector('#zs-mh').style.top === '0%' && document.querySelector('.zs-vor img').style.transform === 'scale(1.5)'));
await p.click('[data-a=zs-ok]'); await ruhe(p);
pruefe('Ausschnitt und Zoom werden am Getränk gespeichert, die Ansicht schließt', await Zs(p, () => { const c = __mixarium.sammlung.getraenke.find((r) => r.name === 'Alte Limo').imgCrop; return c.y === 0 && c.scale === 1.5; }) && await p.locator('.bildanpassen').count() === 0);
await p.click('.detail .held'); await ruhe(p);
pruefe('Bild im Vollbild füllt den ganzen Schirm', await Zs(p, () => { const r = document.querySelector('.bildvoll').getBoundingClientRect(); return r.left === 0 && r.top === 0 && Math.round(r.width) === innerWidth && Math.round(r.height) === innerHeight; }));
await p.keyboard.press('Escape'); await ruhe(p);
pruefe('Esc schließt das Vollbild, das Getränk bleibt offen', await p.locator('.bildvoll').count() === 0 && await Zs(p, () => __mixarium.zustand.view === 'getraenk'));
await p.click('.held-voll'); await ruhe(p);
pruefe('R32: der Vollbild-Knopf zeigt nur das Getränk (Liste und Leiste weg), er ist gedrückt', (await p.locator('.held-voll').getAttribute('aria-pressed')) === 'true' && await p.locator('.md .liste').count() === 0 && await p.locator('.nav').count() === 0);
pruefe('die App füllt den Bildschirm genau', await Zs(p, () => Math.round(document.querySelector('.mx').getBoundingClientRect().height) === innerHeight));
await p.click('.held-voll'); await ruhe(p); pruefe('derselbe Knopf führt zurück: Liste und Leiste wieder da', await p.locator('.md .liste').count() === 1 && await p.locator('.nav').count() === 1); await p.click('.nav [data-go=mehr]'); await ruhe(p);
await p.click('[data-a=schluessel][data-anbieter=openai]'); await p.fill('#skform [name=k]', 'sk-probe-geheim-456'); await p.click('#skform [type=submit]'); await ruhe(p);
pruefe('der OpenAI-Schlüssel steht weder in der Sammlung noch in der Sicherung', await Zs(p, () => !JSON.stringify(__mixarium.sammlung).includes('geheim-456') && !__mixarium.sicherung().includes('geheim-456')));
{ // Kern 0.11: das Mixarium schickt einen Getränke-Auftrag, keinen „angerichteten Teller“ (Netz nachgestellt, nichts geht hinaus)
  const auftraege = [], fehlerVorher = fehler.length;
  await p.route('https://api.openai.com/**', async (r) => { if (r.request().method() === 'GET') return r.fulfill({ contentType: 'application/json', body: '{"data":[]}' }); /* Kern 0.27.1: fragt die Bildmodelle des Schlüssels */ auftraege.push(JSON.parse(r.request().postData()).prompt); await new Promise((f) => setTimeout(f, 1500)); await r.fulfill({ status: 400, contentType: 'application/json', body: '{"error":{"message":"Probe"}}' }); });
  await p.route(/https:\/\/(image|gen)\.pollinations\.ai\//, async (r) => { if (/\/image\/models/.test(r.request().url())) return r.fulfill({ contentType: 'application/json', body: '[]' }); auftraege.push(decodeURIComponent(r.request().url())); await r.fulfill({ status: 502, body: '' }); });
  await p.click('.nav [data-go=start]'); await ruhe(p); await p.click('.karte >> nth=0'); await ruhe(p);
  const werkAuf = async () => { if (!(await p.locator('.seite [data-a=bildblatt]').count())) await p.click('.seite [data-a=bildwerk]'); await ruhe(p); };
  await werkAuf(); await p.click('.seite [data-a=bildblatt]'); await ruhe(p);
  pruefe('Kosten-Hinweis im Bild-Blatt kommt aus dem Kern', /4 Cent je Bild/.test(await p.locator('.fenster').innerText()));
  await p.click('.fenster [data-a=ki-bild]'); await p.waitForTimeout(700);
  pruefe('Ladebalken (Klaus 23.11.): während das KI-Bild entsteht, stehen Balken und Zeile da', await p.locator('#warten-zeile.an').isVisible().catch(() => false) && /KI-Bild/.test(await p.locator('#warten-zeile').innerText().catch(() => '')) && await p.locator('#warten-balken.an').count() === 1);
  /* kiBild versucht zwei Modelle nacheinander (je 1,5 s gestellte Wartezeit): auf das Ende warten, nicht auf die Uhr */
  await p.waitForFunction(() => !document.querySelector('#warten-zeile.an'), null, { timeout: 8000 }).catch(() => {}); pruefe('Ladebalken: auch nach einem Fehler ist er wieder weg', await p.locator('#warten-zeile.an, #warten-balken.an').count() === 0);
  await werkAuf(); await p.click('.seite [data-a=bildblatt]'); await ruhe(p); const vorGratis = auftraege.length; await p.click('.fenster [data-a=gratis-bild]'); await ruhe(p);
  pruefe('R1: ohne Pollinations-Schlüssel fragt das Foto danach (Pollinations verlangt einen eigenen)', await p.locator('#pkform').count() === 1 && auftraege.length === vorGratis);
  await p.fill('#pkform [name=k]', 'sk_probe_pollinations'); await p.click('#pkform [type=submit]'); await p.waitForTimeout(800);
  pruefe('R1: danach geht der Auftrag mit dem Schlüssel an gen.pollinations.ai', auftraege.some((t) => /gen\.pollinations\.ai\/image\/.*key=sk_probe_pollinations/.test(t)));
  pruefe('KI-Bild und Gratis-Foto fragen ein GETRÄNK an, kein Essen', auftraege.length >= 2 && auftraege.every((t) => /drink/i.test(t) && !/plated|food/i.test(t)), auftraege.join(' | ').slice(0, 300));
  await p.unroute('https://api.openai.com/**'); await p.unroute('https://image.pollinations.ai/**');
  // die nachgestellten Fehlerantworten (400/502) meldet der Browser als „Failed to load resource“; nur diese fallen heraus
  const neu = fehler.splice(fehlerVorher); fehler.push(...neu.filter((m) => !/Failed to load resource: the server responded with a status of (400|502)/.test(m)));
  await p.click('.nav [data-go=mehr]'); await ruhe(p);
}
await p.click('[data-a=tresor]'); await p.waitForSelector('#trform'); await p.fill('#trform [name=name]', 'Probe-Stand'); await p.click('#trform [type=submit]'); await p.waitForSelector('.fenster .slot');
pruefe('Tresor: ein benannter Stand liegt drin', await p.locator('.fenster .slot').count() === 1 && /Probe-Stand/.test(await p.locator('.fenster .slot').textContent()));
await p.click('[data-a=fenster-zu]'); await ruhe(p);
await p.click('[data-a=leeren]'); await ruhe(p); await p.click('[data-a=fenster-ja]'); await p.waitForTimeout(700);
pruefe('Sammlung leeren: die App ist leer', await Zs(p, () => __mixarium.sammlung.getraenke.length === 0));
await p.click('.nav [data-go=mehr]'); await ruhe(p); await p.click('[data-a=tresor]'); await p.waitForSelector('.fenster .slot');
pruefe('vor dem Leeren hat der Tresor von selbst einen Stand abgelegt', await p.locator('.fenster .slot').count() === 2);
await p.click('.fenster [data-a=tresor-holen] >> nth=0'); await ruhe(p); await p.click('[data-a=fenster-ja]'); await p.waitForTimeout(700);
pruefe('Zurückholen bringt beide Getränke wieder', await Zs(p, () => __mixarium.sammlung.getraenke.length === 2));
await p.context().close();
console.log('Sprache der Inhalte');
{
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, locale: 'de-DE' }); p = mitThemen(await c.newPage()); p.on('pageerror', (e) => fehler.push(e.message));
  await p.goto(U + 'neu/?leer'); await p.waitForSelector('.mx'); await ruhe(p);
  await p.click('[data-a=beispiele]'); await p.click('[data-paket=getraenke-mit-alkohol-fuer-mixarium]'); await p.waitForSelector('.karte'); await ruhe(p);
  const engl = await Zs(p, () => __mixarium.sammlung.getraenke.flatMap((r) => r.ings.map((z) => z.name).concat(r.steps.map((x) => x.txt))).filter((t) => /\b(juice|wine|with|glass|pour|together|garnish|lime|milk|peel)\b/i.test(t)));
  pruefe('im Beispielpaket steht keine englische Zutat und kein englischer Schritt mehr', engl.length === 0, engl.join(' · '));
  await Zs(p, () => { __mixarium.sammlung.getraenke[0].name = 'Tropische Kokostraum Bowl mit sehr langem Namen über drei Zeilen'; });
  await p.click('.karte >> nth=0'); await ruhe(p); await p.click('.wk-pf:not(.zur)'); await ruhe(p);
  pruefe('langer Name: die aufgeklappten Werkzeuge verdecken den Winkel nicht, „Löschen“ liegt nicht darüber', await Zs(p, () => { const w = document.querySelector('.wk-pf:not(.zur)').getBoundingClientRect(); const oben = document.elementFromPoint(w.left + w.width / 2, w.top + w.height / 2); return !!oben.closest('.wk-pf') && [...document.querySelectorAll('.rwerk .chip')].every((c) => c.getBoundingClientRect().bottom <= w.top + 2); }));
  await p.click('.wk-pf:not(.zur)'); await ruhe(p); await p.click('.wk-pf.zur'); await ruhe(p);
  await Zs(p, () => { const r = __mixarium.sammlung.getraenke[0]; r.ings = [{ id: 0, amt: '2', unit: 'oz', name: 'Red wine' }]; r.steps = [{ id: 0, txt: 'Pour.' }]; r.translations = { de: { name: r.name, ingredients: ['Rotwein'], steps: ['Eingießen.'] } }; });
  await p.click('.karte >> nth=0'); await ruhe(p);
  pruefe('liegt eine deutsche Übersetzung am Getränk, wird sie gezeigt (Zutat und Schritt)', /Rotwein/.test(await p.locator('.zutaten').textContent()) && /Eingießen/.test(await p.locator('.schritte').textContent()));
  pruefe('freie Glas-Angabe „Collins glass“ steht nicht roh da', !/Collins glass|Highball glass/.test(await p.locator('.haupt').textContent()));
  await c.close();
}
console.log('Handy dunkel: Kopf, Schrift-Regler, Farben');
{
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, locale: 'de-DE', colorScheme: 'dark' }); p = mitThemen(await c.newPage()); p.on('pageerror', (e) => fehler.push(e.message));
  await p.goto(U + 'neu/?leer'); await p.waitForSelector('.mx'); await ruhe(p);
  await p.click('[data-a=beispiele]'); await p.click('[data-paket=getraenke-ohne-alkohol-start]'); await p.waitForSelector('.karte'); await ruhe(p);
  /* Klaus 23.11. abends: am schmalen Schirm bleiben oben Suche, Farbpalette und das Plus; alles andere steht in der fliegenden Leiste. */
  const k = await Zs(p, () => { const o = document.querySelector('.kopf'); return { ueber: o.scrollWidth - o.clientWidth, knoepfe: [...o.querySelectorAll('button')].map((x) => x.dataset.m || x.dataset.a).join(' '), zeilen: new Set([...o.querySelectorAll('button:not(.ver)')].map((x) => Math.round(x.getBoundingClientRect().top + x.getBoundingClientRect().height / 2))).size, klapp: o.querySelectorAll('.klapp').length }; });
  pruefe('Kopf am Handy: Versionsnummer (im Namen), Installieren, Suche, Farbpalette und das Plus in EINER Zeile; kein Pfeil zum Aufklappen', k.knoepfe === 'aktualisieren installieren zur-suche farbe neu' && k.zeilen === 1 && k.ueber <= 0 && k.klapp === 0, JSON.stringify(k));
  await p.click('.fl-griff'); await ruhe(p);
  const fw = await Zs(p, () => [...document.querySelectorAll('.fl-werk button')].map((x) => (x.dataset.ton || x.dataset.m || x.dataset.a)).join(' '));
  pruefe('fliegende Leiste: Sonne und Mond, Farbe, Schrift, Sprache, Ohne Alkohol, Verschieben (R35), Sichern; kein „Neues Getränk“', fw === 'hell dunkel farbe schrift sprache alk fl-pos sichern' && await p.locator('.fl-knoepfe [data-a=neu]').count() === 0 && await p.locator('.fl-werk [data-ton] svg').count() === 2, fw);
  pruefe('die aufgeklappte Leiste passt ganz auf den Schirm, kein Wort ist abgeschnitten', await Zs(p, () => { const o = document.querySelector('.fl-knoepfe').getBoundingClientRect(); return o.right <= innerWidth + 1 && o.bottom <= innerHeight && o.top >= 0 && [...document.querySelectorAll('.fl-werk button')].every((x) => x.scrollWidth <= x.clientWidth + 1 && x.getBoundingClientRect().right <= innerWidth + 1); }));
  await p.click('.fl-werk [data-ton=hell]'); await ruhe(p); pruefe('die Sonne schaltet auf Hell, die Leiste klappt zu', await Zs(p, () => !document.querySelector('.mx').classList.contains('dunkel') && !document.querySelector('.fl-knoepfe')));
  await p.click('.fl-griff'); await p.click('.fl-werk [data-ton=dunkel]'); await ruhe(p); pruefe('der Mond schaltet auf Dunkel', await Zs(p, () => document.querySelector('.mx').classList.contains('dunkel')));
  { await p.click('.fl-griff'); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('.fl-werk [data-a=sichern]')]); pruefe('„Sichern“ in der Leiste speichert die Sicherung sofort', /\.json$/.test(dl.suggestedFilename())); await ruhe(p); }
  const weiss = (f) => { const m = f.match(/[\d.]+/g).map(Number); return f.startsWith('color(') ? m[0] > 0.6 && m[1] > 0.6 && m[2] > 0.6 : m[0] > 150 && m[1] > 150 && m[2] > 150; };
  pruefe('Symbole im Kopf sind im Dunkeln hell', weiss(await Zs(p, () => getComputedStyle(document.querySelector('.kopf [data-a=zur-suche] .ico')).fill)));
  const schriftVor = await Zs(p, () => document.querySelector('.karte strong').getBoundingClientRect().height);
  await p.click('.fl-griff'); await p.click('.fl-werk [data-m=schrift]'); await p.waitForSelector('#schriftregler');
  await p.locator('#schriftregler').evaluate((e) => { e.value = '130'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await ruhe(p);
  pruefe('Schrift-Regler: die Schrift wächst sofort, der Regler bleibt offen, Anzeige „130 %“', await Zs(p, () => document.querySelector('.karte strong').getBoundingClientRect().height) > schriftVor * 1.2 && await p.locator('#schriftregler').count() === 1 && (await p.locator('#schriftzahl').textContent()).trim() === '130 %');
  await p.waitForTimeout(500); await p.reload(); await p.waitForSelector('.karte'); await ruhe(p);
  pruefe('130 % bleibt nach dem Neuladen', await Zs(p, () => __mixarium.einstellungen.schrift === 130));
  await p.click('.fl-griff'); await p.click('.fl-werk [data-m=schrift]'); await p.click('[data-a=schrift-100]'); await ruhe(p);
  pruefe('„Zurück auf 100 %“ setzt zurück', await Zs(p, () => __mixarium.einstellungen.schrift === 100));
  await p.keyboard.press('Escape');
  const ton = async (f) => { await p.click('[data-m=farbe]'); await p.click(`[data-farbe=${f}]`); await p.keyboard.press('Escape'); await ruhe(p); return Zs(p, () => [getComputedStyle(document.querySelector('.karte')).backgroundColor, getComputedStyle(document.querySelector('.haupt')).color, getComputedStyle(document.querySelector('.mx')).backgroundColor].join('|')); };
  const alle = []; for (const f of ['blau', 'gruen', 'see', 'flieder', 'gelb', 'koralle', 'kraeftig']) alle.push(await ton(f));
  pruefe('Dunkel: jede der 7 Farben tönt Grund und Karten anders (nicht nur den Kopf)', new Set(alle).size === 7, String(new Set(alle).size));
  await p.click('.fl-griff'); await p.click('.fl-knoepfe [data-go=mehr]'); await ruhe(p);
  pruefe('Symbole in den Einstellungen sind im Dunkeln hell', weiss(await Zs(p, () => getComputedStyle(document.querySelector('.ezeile .ico')).fill)));
  await c.close();
}
console.log('Erster Start mit Startgetränken; Einstellungen als Themen; Sterne; Entdecken');
{
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, locale: 'de-DE', serviceWorkers: 'block' }); const q = await c.newPage(); /* ohne mitThemen: hier wird das Einklappen selbst gemessen */ q.on('pageerror', (e) => fehler.push(e.message));
  const db = []; const MARG = { idDrink: '11007', strDrink: 'Margarita', strCategory: 'Ordinary Drink', strAlcoholic: 'Alcoholic', strGlass: 'Cocktail glass', strInstructions: 'Shake with ice. Strain into glass.', strInstructionsDE: 'Mit Eis schütteln. In das Glas abseihen.', strDrinkThumb: 'https://www.thecocktaildb.com/images/media/drink/5noda61589575158.jpg', strIngredient1: 'Tequila', strMeasure1: '1 1/2 oz ', strIngredient2: 'Triple sec', strMeasure2: '1/2 oz ', strIngredient3: 'Lime juice', strMeasure3: '1 oz ' };
  const LIMO = { ...MARG, idDrink: '12702', strDrink: 'Lemonade', strAlcoholic: 'Non alcoholic', strCategory: 'Soft Drink', strIngredient1: 'Lemon', strMeasure1: '2 ', strIngredient2: 'Sugar', strMeasure2: '1 tblsp ', strIngredient3: 'Water', strMeasure3: '25 cl ', strInstructionsDE: 'Zitronen auspressen. Mit Zucker und Wasser verrühren.' };
  await q.route(/^https?:\/\/(?!localhost)/, (r) => { const u = r.request().url(); db.push(u); if (/thecocktaildb\.com\/api/.test(u)) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ drinks: [MARG, LIMO] }) }); return r.abort(); });
  await q.goto(U + 'neu/'); await q.waitForSelector('.karte', { timeout: 20000 }); await ruhe(q);
  pruefe('der erste Start zeigt die 13 Startgetränke (das Geschenk, seit vor66), ohne Frage und ohne Meldung', await q.locator('.karte').count() === 13 && await q.locator('.willkommen').count() === 0 && await q.locator('.mxtoast').count() === 0 && await q.locator('.fenster').count() === 0, String(await q.locator('.karte').count()));
  pruefe('sie sind als Beispiele markiert, ohne Alkohol; das Wort „Beispiel“ steht nicht auf jeder Karte', await Zs(q, () => __mixarium.sammlung.getraenke.length === 13 && __mixarium.sammlung.getraenke.every((r) => r.beispiel && !r.alcohol)) && !/Beispiel/.test(await q.locator('.karten').innerText()));
  pruefe('Kategorie-Sticker: Name und Zahl auf einer Zeile, keiner läuft in den nächsten, keiner ist abgeschnitten', await Zs(q, () => { const l = [...document.querySelectorAll('.stk-name')].map((e) => ({ r: e.getBoundingClientRect(), ab: e.scrollWidth > e.clientWidth + 1 })); return l.length >= 4 && l.every((x) => x.r.height < 20 && !x.ab) && l.slice(1).every((x, i) => x.r.left >= l[i].r.right - 0.5); }));
  await q.locator('.karte').first().click(); await ruhe(q);
  /* seit vor70 („Quanto costa?“) steht der Rechner als fünftes Element in der Zeile: nur das Symbol, ohne Untertext – ersetzt „k.length === 4“ */
  pruefe('am Getränk (R34): Mixen, Einkaufen, Planen als Symbol-Knöpfe mit Untertext, der Rechner nur als Symbol und die Portionen kompakt in EINER Zeile, fünf Sterne', await Zs(q, () => { const k = [...document.querySelectorAll('.rz-aktion > *')].map((x) => Math.round(x.getBoundingClientRect().top)); return k.length === 5 && new Set(k).size === 1 && document.querySelectorAll('.rz-aktion .sym small').length === 3 && !!document.querySelector('.rz-aktion .sym.rechner[data-a=kosten]') && !!document.querySelector('.rz-aktion .portion.kompakt [data-a=plus]') && document.querySelectorAll('.sterne .stern').length === 5 && document.documentElement.scrollWidth <= innerWidth; }));
  await q.click('.stern[data-n="4"]'); await ruhe(q);
  pruefe('ein Tipp auf den vierten Stern bewertet mit 4; derselbe Tipp nimmt es zurück', await Zs(q, () => __mixarium.sammlung.getraenke.find((r) => r.uid === __mixarium.zustand.uid).rating.stars === 4) && await q.locator('.stern.an').count() === 4);
  await q.click('.stern[data-n="4"]'); await ruhe(q); pruefe('zurückgenommen: 0 Sterne', await q.locator('.stern.an').count() === 0);
  await q.click('.wk-pf.zur'); await ruhe(q); await q.click('.fl-griff'); await q.click('.fl-knoepfe [data-go=mehr]'); await q.waitForSelector('.themen');
  pruefe('Einstellungen: acht Themen mit Farbfeld (seit 30.11. mit „Spracherkennung“), alle eingeklappt, kein Erklärtext, kein Verweis auf die bisherige App', await q.locator('.themen .thema').count() === 8 && await q.locator('.themen .kfeld').count() === 8 && await q.locator('.themen .ezeile').count() === 0 && await q.locator('.haupt .frag').count() === 0 && await q.locator('.haupt a[href*="index.html"]').count() === 0);
  await q.click('[data-a=einst-auf][data-g=sichern]'); await ruhe(q);
  pruefe('ein Tipp klappt ein Thema auf; seine Erklärung steht hinter „?“ in der Kopfzeile', await q.locator('.thema.auf').count() === 1 && await q.locator('.thema.auf .ezeile').count() === 9 &&   /* Sichern: sieben Zeilen (seit 10.0.91 mit „Mit anderen Geräten abgleichen“ – ersetzt die Acht, benannt; seit vor66 mit „Mehrere Getränke per QR-Code“, seit vor69 mit der Zeile „Tresor-Ordner“ – ersetzt die Sieben, benannt) und die zwei des Getränkebuchs */ await q.locator('.thema.auf .gkopf-zeile .frag').count() === 1 && (await q.locator('.thema.auf .gkopf-zeile').boundingBox()).height < 60);
  await q.click('[data-a=einst-auf][data-g=ueber]'); await ruhe(q); pruefe('unter „Über“ stehen Handbuch, Fassung und Impressum, kein Verweis auf die bisherige App', (await q.locator('.thema[data-g=ueber] .ezeile').evaluateAll((l) => l.map((e) => e.dataset.a || e.getAttribute('href')).join(' '))) === 'handbuch ueber ../impressum.html' && await q.locator('.thema[data-g=ueber] a[href*="index.html"]').count() === 0);
  db.length = 0; await q.click('.fl-griff'); await q.click('.fl-knoepfe [data-go=start]'); await ruhe(q); await q.click('.kopf [data-a=neu]'); await q.click('.imp-tabs [data-t=entdecken]'); await q.waitForSelector('#entd-frage');
  /* Klaus 26.11.2026: stöbern statt nur suchen. Das Öffnen ist der Knopfdruck: sechs Vorschläge, hinaus gehen nur Zufalls-Abrufe. */
  await q.waitForSelector('.entd-k', { timeout: 20000 });
  pruefe('Entdecken: Gruppen der Datenbank (ohne Knabbereien und Fingerfood), „Neue Vorschläge“ in voller Breite, Namenssuche, kein Erklärtext', await q.locator('.entd-gruppen [data-a=entd-gruppe]').count() === 12 && !/Knabber|Fingerfood/.test(await q.locator('.entd-gruppen').innerText()) && await q.locator('.entd-gruppen [aria-pressed=true]').innerText() === 'Alle' && await q.locator('.entd-neu').count() === 1 && await Zs(q, () => { const n = document.querySelector('.entd-neu').getBoundingClientRect(), g = document.querySelector('.entd-gitter').getBoundingClientRect(); return n.width >= g.width - 2; }) && await q.locator('.imp-p p').count() === 0 && (await q.locator('[data-a=entd-suchen]').getAttribute('title')).includes('thecocktaildb.com'));
  const api = () => db.filter((u) => /\/api\//.test(u));   /* Vorschaubilder (…/preview) kommen dazu, sie tragen nichts von uns */
  pruefe('beim Öffnen gehen nur Zufalls-Abrufe hinaus (random.php) und Vorschaubilder, keiner trägt Daten aus der Sammlung', api().length >= 1 && api().length <= 6 && api().every((u) => /thecocktaildb\.com\/api\/json\/v1\/1\/random\.php$/.test(u)) && db.every((u) => /^https:\/\/www\.thecocktaildb\.com\/(api\/json\/v1\/1\/random\.php|images\/media\/drink\/[\w.-]+\/preview)$/.test(u)), db.join(' '));
  db.length = 0; await q.click('.entd-gruppen [data-g=bowle]'); await q.waitForFunction(() => document.querySelector('.entd-gruppen [data-g=bowle]')?.getAttribute('aria-pressed') === 'true' && document.querySelectorAll('.entd-k').length > 0, null, { timeout: 20000 });
  pruefe('ein Tipp auf „Bowlen & Punsch“ holt Vorschläge genau aus dieser Gruppe (filter.php?c=Punch / Party Drink)', api().length === 1 && /filter\.php\?c=Punch%20%2F%20Party%20Drink$/.test(api()[0]), db.join(' '));
  db.length = 0; await q.click('.entd-neu'); await q.waitForFunction(() => document.querySelectorAll('.entd-k').length > 0, null, { timeout: 20000 }); await q.waitForFunction(() => !document.querySelector('.warten, .wait'), null, { timeout: 20000 }).catch(() => {});
  await q.waitForFunction(() => true); for (let i = 0; i < 40 && !api().length; i++) await q.waitForTimeout(50);
  pruefe('„Neue Vorschläge“ fragt dieselbe Gruppe noch einmal', api().length === 1 && /filter\.php\?c=Punch/.test(api()[0]), db.join(' '));
  db.length = 0; await q.fill('#entd-frage', 'marg'); await q.keyboard.press('Enter'); await q.waitForSelector('.entd-k', { timeout: 20000 });
  for (let i = 0; i < 100 && !api().some((u) => /search\.php/.test(u)); i++) await q.waitForTimeout(50);
  await q.waitForFunction(() => document.querySelectorAll('.entd-k').length === 2 && /Margarita/.test(document.querySelector('.entd-k').innerText), null, { timeout: 10000 }).catch(() => {});   /* vorher standen schon Vorschläge da: auf die Antwort der Suche warten, nicht auf irgendeine Karte */
  pruefe('die Suche fragt thecocktaildb.com nach dem Suchtext und zeigt die Treffer als Bilder mit Namen', db.some((u) => /search\.php\?s=marg/.test(u)) && await q.locator('.entd-k').count() === 2 && (await q.locator('.entd-k').first().innerText()).includes('Margarita'), JSON.stringify({ db, n: await q.locator('.entd-k').count(), erste: await q.locator('.entd-k').first().innerText(), frage: await q.locator('#entd-frage').inputValue() }));
  await q.locator('.entd-k', { hasText: 'Margarita' }).click(); await q.waitForSelector('#ed', { timeout: 20000 });
  const ed = await Zs(q, () => { const f = document.querySelector('#ed'); return { name: f.name.value, ings: f.ings.value.split('\n'), alk: f.alcohol.checked, steps: f.steps.value }; });
  pruefe('ein Tipp holt den Drink ins Formular: Name, Zutaten mit Menge und Einheit, deutsche Anleitung, Alkohol erkannt', ed.name === 'Margarita' && ed.ings.length === 3 && /^1 ?1\/2 oz |^1½ oz /.test(ed.ings[0]) && ed.alk && /schütteln/.test(ed.steps), JSON.stringify(ed));
  await q.click('#ed [type=submit]'); await ruhe(q);
  pruefe('gespeichert: mit der Nummer bei TheCocktailDB und der Quelle', await Zs(q, () => { const r = __mixarium.sammlung.getraenke[0]; return r.name === 'Margarita' && r.dbId === '11007' && /thecocktaildb/.test(r.source || ''); }));
  await q.click('.wk-pf.zur'); await ruhe(q); await q.click('.kopf [data-a=neu]'); await q.click('.imp-tabs [data-t=entdecken]'); await q.fill('#entd-frage', 'marg'); await q.click('[data-a=entd-suchen]'); await q.waitForSelector('.entd-k');
  pruefe('derselbe Drink trägt jetzt einen Haken: schon da', await q.locator('.entd-k[data-da]').count() === 1);
  await q.keyboard.press('Escape'); await ruhe(q); await q.click('.fl-griff'); await q.click('.fl-werk [data-a=alk]'); await ruhe(q); await q.click('.kopf [data-a=neu]'); await q.click('.imp-tabs [data-t=entdecken]'); await q.fill('#entd-frage', 'marg'); await q.click('[data-a=entd-suchen]'); await q.waitForSelector('.entd-k');
  pruefe('„Ohne Alkohol“ gilt auch beim Entdecken: nur der alkoholfreie Treffer bleibt', await q.locator('.entd-k').count() === 1 && (await q.locator('.entd-k').first().innerText()).includes('Lemonade'), JSON.stringify(await Zs(q, () => ({ n: document.querySelectorAll('.entd-k').length, alk: __mixarium.sammlung.einstellungen.ohneAlkohol, t: document.querySelector('.entd-gitter')?.innerText }))));
  await c.close();
}
{ const sw = await readFile(join(WURZEL, 'Mein-Mixarium', 'neu', 'sw.js'), 'utf8').catch(() => readFile(join(WURZEL, 'neu', 'sw.js'), 'utf8')); pruefe('der neue Baustein liegt im Offline-Vorrat', sw.includes("'../getraenke/entdecken.mjs'")); }
pruefe('keine Fehler in der Konsole', fehler.length === 0, fehler.join(' | '));
await b.close(); server.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exit(rot ? 1 : 0);
