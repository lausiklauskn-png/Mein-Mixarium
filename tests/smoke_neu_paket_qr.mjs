// Probe im echten Browser: mehrere Getränke in EINEM QR-Code teilen und empfangen (Klaus 07.12.2026, „#paket=“, wie Mein Rezeptbuch 0.26.0).
// Geprüft: (1) Einstellungen → Sichern → „Mehrere Getränke per QR-Code“: ohne Wahl kein Code; angekreuzt passt es und der Code erscheint
// (die Probe liest den Link selbst NACH: ein eigener Rundlauf über ausPaketLink); Neuzeichnen behält die Haken; (2) zu viele: der Knopf bleibt
// aus, das Fenster sagt „passen nicht“, es erscheint KEIN Code; (3) ein leeres Gerät beginnt nur mit den geteilten Getränken; (4) Gerät mit
// Getränken: alle kommen dazu; (5) „Nein, danke“ und der Link im geteilten Text; (6) Android-Browser: „In meiner App öffnen“ trägt paket=;
// (7) APK-Start über das Schema; (8) ein einzelnes Getränk geht weiter den alten Weg.
//   node tests/smoke_neu_paket_qr.mjs   Schlusszeile „N grün · M ROT“. WURZEL=<Pfad> misst eine Kopie. Am Gerät NICHT gemessen.
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';
const WURZEL = process.env.WURZEL || process.cwd();
const { paketLink, ausPaketLink, teilLink } = await import(pathToFileURL(join(WURZEL, 'kern/teilen/qr.mjs')).href);
const { chromium } = createRequire(import.meta.url)('playwright');
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
const AUSGABE = JSON.parse(await readFile(join(WURZEL, 'ausgaben/mixarium-voll/ausgabe.json'), 'utf8'));
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(), fehler = [];
const R = (n) => ({ name: n, cat: 'limo', servings: 2, flavors: [], ings: [{ amt: '4', unit: 'cl', name: 'Sirup' }, { amt: '2', unit: 'dl', name: 'Sprudel' }], steps: [{ txt: n + ' mischen.' }] });
const PAKET = [R('Holunder-Spritz'), R('Minz-Limo'), R('Ingwer-Fizz')];
const LINK = await paketLink(PAKET, ORT), LAST = LINK.slice(LINK.indexOf('#paket='));

async function seite(adresse, { ua, paket, launch } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 800 }, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'], ...(ua ? { userAgent: ua } : {}) });
  if (paket) await k.addInitScript((u) => { window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { getLaunchUrl: async () => (u ? { url: u } : undefined), addListener: () => ({ remove() {} }) } }, nativePromise: async () => ({}) }; }, launch || '');
  const p = await k.newPage(); p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(adresse); return { p, k };
}
const gespeichert = (p) => p.evaluate(() => new Promise((ja) => { const a = indexedDB.open('KuechenKern-mixarium', 1); a.onupgradeneeded = () => a.result.createObjectStore('zustand'); a.onsuccess = () => { const g = a.result.transaction('zustand').objectStore('zustand').get('alles'); g.onsuccess = () => ja((g.result?.getraenke || []).filter((r) => r && r.name).map((r) => r.name)); g.onerror = () => ja(null); }; }));
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const fensterAuf = async (p) => {
  if (await p.locator('.nav [data-go=mehr]').count()) await p.click('.nav [data-go=mehr]'); else { await p.click('.fl-griff'); await p.click('.fl-knoepfe [data-go=mehr]'); }
  await p.waitForSelector('.themen'); if (!(await p.locator('[data-a=qr-paket]').count())) await p.click('[data-a=einst-auf][data-g=sichern]');
  await p.click('[data-a=qr-paket]'); await p.waitForSelector('#pq-liste');
};
const stand = async (p) => { await warte(250); return { text: await p.locator('#pq-stand').innerText(), passt: await p.locator('#pq-stand').getAttribute('data-passt'), aus: await p.locator('#pq-zeigen').isDisabled() }; };
const toast = async (p) => ((await p.locator('.mxtoast').count()) ? (await p.locator('.mxtoast').first().innerText()) : '');

try {
  console.log('1 · Wenige Getränke: der Code erscheint und trägt sie');
  { const { p, k } = await seite(ORT); await p.waitForSelector('.karte'); await warte(500);
    await fensterAuf(p);
    const z = await p.locator('.pq-wahl').count(); ok(z >= 10, 'die Liste zeigt die Getränke der Sammlung', String(z));
    let st = await stand(p); ok(st.aus && !(await p.locator('#qr-bild').count()) && /ankreuzen/.test(st.text), 'ohne Wahl: Knopf aus, kein Code, „Bitte Getränke ankreuzen.“', st.text);
    const namen = [];
    for (let i = 0; i < 3; i++) { await p.locator('.pq-wahl').nth(i).check(); namen.push((await p.locator('.pq-zeile').nth(i).locator('b').innerText()).trim()); }
    st = await stand(p); ok(!st.aus && st.passt === 'ja' && /^3 Getränke · \d+ % eines QR-Codes$/.test(st.text), '3 angekreuzt: passt, Knopf an, „3 Getränke · x % eines QR-Codes“', st.text);
    await p.evaluate(() => window.__mixarium.zeichne()); await warte(200);
    const nachZeichnen = await p.$$eval('.pq-wahl', (l) => l.filter((x) => x.checked).length);
    ok(nachZeichnen === 3 && !(await p.locator('#pq-zeigen').isDisabled()) && /^3 Getränke/.test(await p.locator('#pq-stand').innerText()), 'ein Neuzeichnen der App behält Haken, Stand und Knopf', `${nachZeichnen} Haken`);
    await p.click('#pq-zeigen'); await p.waitForSelector('#qr-bild svg');
    ok(await p.locator('#qr-bild').getAttribute('data-paket') === '3', 'der Code ist für 3 Getränke');
    await p.click('[data-a=qr-kopieren]'); await warte(300); const l = await p.evaluate(() => navigator.clipboard.readText());
    ok(l.startsWith(ORT) && l.includes('#paket=z'), 'der Link trägt die eigene Seite und #paket=', l.slice(0, 70));
    const zurueck = await ausPaketLink(l); ok(zurueck && JSON.stringify(zurueck.rezepte.map((r) => r.name)) === JSON.stringify(namen), 'nachgelesen: genau die angekreuzten Getränke, in dieser Reihenfolge', JSON.stringify(zurueck?.rezepte?.map((r) => r.name)) + ' / ' + JSON.stringify(namen));
    await k.close(); }

  console.log('2 · Zu viele: ehrlich gesagt, kein Code');
  { const { p, k } = await seite(ORT); await p.waitForSelector('.karte'); await warte(500);
    await fensterAuf(p);
    for (const w of await p.locator('.pq-wahl').all()) await w.check();
    const st = await stand(p);
    ok(st.aus && st.passt === 'nein' && /passen nicht in einen QR-Code \(\d+ % zu viel\)/.test(st.text), 'alle angekreuzt: „passen nicht … (x % zu viel)“ und der Knopf bleibt aus', st.text);
    await p.evaluate(() => document.querySelector('#pq-zeigen').removeAttribute('disabled')); await p.click('#pq-zeigen'); await warte(400);
    const t = await toast(p);
    ok(!(await p.locator('#qr-bild').count()) && /passt nicht in einen QR-Code/.test(t), 'auch ein erzwungener Tipp zeigt keinen Code, sondern sagt es', t);
    for (const w of (await p.locator('.pq-wahl').all()).slice(2)) await w.uncheck();
    const st2 = await stand(p); ok(!st2.aus && st2.passt === 'ja', 'zurück auf 2: passt wieder', st2.text);
    await k.close(); }

  console.log('3 · Leeres Gerät: nur die geteilten Getränke');
  { const { p, k } = await seite(ORT + LAST); await p.waitForSelector('#empfang', { timeout: 15000 }).catch(() => {});
    if (!(await p.locator('#empfang[data-paket="3"]').count())) { ok(false, 'das Fenster nennt alle drei Namen', 'kein Paket-Fenster'); throw new Error('ohne Paket-Fenster misst der Abschnitt nichts'); }
    ok((await p.locator('.empf-liste li').allInnerTexts()).join('|') === PAKET.map((r) => r.name).join('|'), 'das Fenster nennt alle drei Namen');
    ok(/3 Getränke empfangen/.test(await p.locator('.fenster h2').innerText()), 'Überschrift „3 Getränke empfangen“');
    await p.mouse.click(195, 30); await p.keyboard.press('Escape'); await warte(300); ok(await p.locator('#empfang').count() === 1, 'ein Tipp daneben und Esc schließen NICHT');
    ok(!(await p.locator('[data-a=empf-ansehen]').count()), 'kein „Erst ansehen“ beim Paket');
    await p.click('[data-a=empf-ja]'); await warte(800);
    const n = await gespeichert(p); ok(n.length === 3 && PAKET.every((r) => n.includes(r.name)), 'in der Sammlung stehen genau diese drei', JSON.stringify(n));
    ok(/3 Getränke sind im Buch/.test(await toast(p)), 'die Meldung sagt es', await toast(p));
    await p.reload(); await p.waitForSelector('.karte'); await warte(400); ok((await gespeichert(p)).length === 3 && !(await p.locator('#empfang').count()), 'nach dem Neuladen: kein zweites Angebot'); await k.close(); }

  console.log('4 · Gerät mit Getränken: alle kommen dazu');
  { const { p, k } = await seite(ORT); await p.waitForSelector('.karte'); await warte(800); const vorher = (await gespeichert(p)).length;
    await p.goto(ORT + 'index.html' + LAST); await p.waitForSelector('#empfang'); await p.click('[data-a=empf-ja]'); await warte(800);
    const n = await gespeichert(p); ok(vorher > 3 && n.length === vorher + 3, `aus ${vorher} werden ${n.length}`); await k.close(); }

  console.log('5 · „Nein, danke“ auf einem leeren Gerät, und der Link im geteilten Text');
  { const { p, k } = await seite(ORT + LAST); await p.waitForSelector('#empfang'); await p.click('[data-a=empf-nein]'); await warte(1500);
    const n = await gespeichert(p); ok(n.length > 3 && !n.includes('Minz-Limo'), 'gewöhnlicher Start, die Paket-Getränke nicht', String(n.length)); await k.close(); }
  { const { p, k } = await seite(ORT + '?text=' + encodeURIComponent('Hier: ' + LINK + ' 🍹')); await p.waitForSelector('#empfang', { timeout: 15000 }).catch(() => {});
    ok(await p.locator('#empfang[data-paket="3"]').count() === 1, 'ein Paket-Link im geteilten Text öffnet das Empfangsfenster'); await k.close(); }

  console.log('6 · Android-Browser und APK');
  const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  { const { p, k } = await seite(ORT + 'index.html' + LAST, { ua: ANDROID }); await p.waitForSelector('#empfang');
    const h = (await p.locator('#empf-app').getAttribute('href').catch(() => '')) || '';
    ok(/^intent:\/\/teilen\?paket=/.test(h) && h.includes(';scheme=' + AUSGABE.teilen.schema + ';'), '„In meiner App öffnen“ trägt paket=', h.slice(0, 50));
    ok(decodeURIComponent((h.match(/browser_fallback_url=([^;]+)/) || [])[1] || '').includes('?keine-app#paket='), 'Rückweg mit ?keine-app#paket='); await k.close(); }
  { const { p, k } = await seite(ORT + '?keine-app' + LAST, { ua: ANDROID }); await p.waitForSelector('#empfang');
    ok(await p.locator('#empf-keine-app').count() === 1 && !(await p.locator('#empf-app').count()), 'ohne App: Hinweis statt Knopf'); await k.close(); }
  { const { p, k } = await seite(ORT, { paket: true, launch: AUSGABE.teilen.schema + '://teilen?paket=' + encodeURIComponent(LAST.slice(7)) });
    await p.waitForSelector('#empfang', { timeout: 15000 }).catch(() => {});
    ok(await p.locator('#empfang[data-paket="3"]').count() === 1, 'APK-Start über das Schema → Paket-Fenster'); await k.close(); }

  console.log('7 · Ein einzelnes Getränk geht weiter den alten Weg');
  { const ein = await teilLink(R('Einzel-Limo'), ORT); const { p, k } = await seite(ORT + 'index.html' + ein.slice(ein.indexOf('#share='))); await p.waitForSelector('#empfang');
    ok(!(await p.locator('#empfang[data-paket]').count()) && await p.locator('[data-a=empf-ansehen]').count() === 1 && /Einzel-Limo/.test(await p.locator('.empf-name').innerText()), '#share= öffnet das Fenster für ein Getränk, mit „Erst ansehen“'); await k.close(); }

  ok(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Abbruch — ' + (f && f.message)); }
await browser.close(); srv.close();
console.log(`\n${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
