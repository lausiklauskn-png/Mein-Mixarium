// Probe im echten Browser: ein Getränk per QR-Code teilen und empfangen (Klaus 07.12.2026, wie Mein Rezeptbuch 0.23.0).
// Befund damals: aus der APK geteilt, stand https://localhost/… im Code – das andere Handy öffnete sich selbst, „nichts passierte“.
// Geprüft: (1) der Code trägt im Browser die eigene Seite, im Paket die öffentliche Adresse der Ausgabe; (2) ein leeres Gerät beginnt NUR mit
// dem geteilten Getränk, ein Tipp daneben schließt das Fenster nicht; (3) mit Getränken kommt es dazu; (4) „Nein, danke“ gibt den gewöhnlichen
// Start; (5) ein Link über „Teilen“ ist ein Getränk, keine Webseite; (6) Android-Browser: „In meiner App öffnen“ bzw. Hinweis; (7) APK-Start-Adresse.
//   node tests/smoke_neu_teilen.mjs   Schlusszeile „N grün · M ROT“. WURZEL=<Pfad> misst eine Kopie. Am Gerät NICHT gemessen.
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
import { teilLink } from '../kern/teilen/qr.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
const AUSGABE = JSON.parse(await readFile(join(WURZEL, 'ausgaben/mixarium-voll/ausgabe.json'), 'utf8')), OEFF = AUSGABE.teilen.webAdresse;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(), fehler = [];
const GETRAENK = { uid: 'g-teil', name: 'Holunder-Spritz', cat: 'limo', servings: 2, prepTime: 5, flavors: [], ings: [{ amt: '4', unit: 'cl', name: 'Holunderblütensirup' }, { amt: '2', unit: 'dl', name: 'Sprudelwasser' }], steps: [{ txt: 'Sirup ins Glas.' }, { txt: 'Mit Sprudel aufgießen.' }, { txt: 'Minze dazu.' }] };
const LINK = await teilLink(GETRAENK, ORT), LAST = LINK.slice(LINK.indexOf('#share='));

async function seite(adresse, { ua, paket, launch } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 800 }, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'], ...(ua ? { userAgent: ua } : {}) });
  if (paket) await k.addInitScript((u) => { window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { getLaunchUrl: async () => (u ? { url: u } : undefined), addListener: () => ({ remove() {} }) } } }; }, launch || '');
  const p = await k.newPage(); p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(adresse); return { p, k };
}
const namen = (p) => p.evaluate(() => (window.__mixarium ? __mixarium.sammlung.getraenke : []).filter((r) => r && r.name).map((r) => r.name));
const gespeichert = (p) => p.evaluate(() => new Promise((ja) => { const a = indexedDB.open('KuechenKern-mixarium', 1); a.onupgradeneeded = () => a.result.createObjectStore('zustand'); a.onsuccess = () => { const g = a.result.transaction('zustand').objectStore('zustand').get('alles'); g.onsuccess = () => ja((g.result?.getraenke || []).filter((r) => r && r.name).map((r) => r.name)); g.onerror = () => ja(null); }; }));
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
async function qrLink(p) {
  await p.waitForSelector('.karte'); await p.locator('.karte').first().click(); await p.waitForSelector('.held h2');
  if (!(await p.locator('.rwerk').count())) await p.click('[data-a=bildwerk]'); await p.click('.rwerk [data-a=gmenue]'); await p.click('#gmenue [data-a=gm-qr]'); await p.waitForSelector('#qr-bild svg');
  await p.click('[data-a=qr-kopieren]'); await warte(300); return p.evaluate(() => navigator.clipboard.readText());
}

try {
  console.log('1 · Der Code trägt die richtige Adresse');
  { const { p, k } = await seite(ORT); const l = await qrLink(p);
    ok(l.startsWith(ORT + '#share=') || l.startsWith(ORT + 'index.html#share='), 'im Browser: die Seite, auf der die App läuft', l.slice(0, 60)); await k.close(); }
  { const { p, k } = await seite(ORT, { paket: true }); const l = await qrLink(p);
    ok(l.startsWith(OEFF + '#share=') && !/localhost/.test(l), 'im Paket (APK nachgestellt): die öffentliche Adresse der Ausgabe, kein localhost', l.slice(0, 70)); await k.close(); }

  console.log('2 · Leeres Gerät: nur das geteilte Getränk');
  { const { p, k } = await seite(ORT + LAST);
    await p.waitForSelector('#empfang');
    ok((await p.locator('.empf-name').innerText()).includes(GETRAENK.name) && (await p.locator('.empf-umfang').innerText()).includes('2 Zutaten · 3 Schritte'), 'das Fenster nennt Getränk, Zutaten und Schritte');
    ok(!(await p.locator('#empf-app').count()), 'am Rechner (kein Android) kein „In meiner App öffnen“');
    const fb = await p.locator('.fenster').boundingBox(); await p.mouse.click(195, Math.max(5, fb.y / 2)); await warte(300); await p.keyboard.press('Escape'); await warte(300);
    ok(fb.y > 10 && await p.locator('#empfang').count() === 1, 'ein Tipp daneben und Esc schließen das Fenster NICHT', 'Fenster ab y=' + Math.round(fb.y));
    ok(!(await p.locator('.fenster [data-a=fenster-zu]').count()), 'kein ×: das Getränk geht nicht still verloren');
    ok(!new URL(p.url()).hash, 'der Link steht nicht mehr in der Adressleiste (Neuladen bietet es nicht noch einmal an)');
    await p.click('[data-a=empf-ja]'); await warte(800);
    const n = await gespeichert(p); ok(Array.isArray(n) && n.length === 1 && n[0] === GETRAENK.name, 'gespeichert ist genau dieses eine Getränk, keine Startgetränke', JSON.stringify(n));
    await p.reload(); await p.waitForSelector('.karte'); await warte(500);
    const n2 = await namen(p); ok(n2.length === 1 && !(await p.locator('#empfang').count()), 'nach dem Neuladen: bleibt eins, kein zweites Angebot', JSON.stringify(n2)); await k.close(); }

  console.log('3 · Gerät mit Getränken: kommt dazu');
  { const { p, k } = await seite(ORT); await p.waitForSelector('.karte'); await warte(800); const vorher = (await gespeichert(p)).length;
    await p.goto(ORT + 'index.html' + LAST); await p.waitForSelector('#empfang'); await p.click('[data-a=empf-ja]'); await warte(800);
    const n = await gespeichert(p); ok(vorher > 1 && n.length === vorher + 1 && n.includes(GETRAENK.name), `aus ${vorher} werden ${n.length}`); await k.close(); }

  console.log('4 · „Nein, danke“ auf einem leeren Gerät');
  { const { p, k } = await seite(ORT + LAST); await p.waitForSelector('#empfang'); await p.click('[data-a=empf-nein]'); await p.waitForSelector('.karte'); await warte(800);
    const n = await gespeichert(p); ok(n.length > 1 && !n.includes(GETRAENK.name), 'gewöhnlicher Start mit den Startgetränken, das geteilte nicht', String(n.length)); await k.close(); }

  console.log('5 · Über „Teilen“ an die App (Text mit dem Link)');
  { const { p, k } = await seite(ORT + '?text=' + encodeURIComponent('Schau mal: ' + LINK + ' 🍹'));
    await p.waitForSelector('#empfang').catch(() => {});
    ok(await p.locator('#empfang').count() === 1, 'ein Teil-Link im geteilten Text öffnet das Empfangsfenster');
    ok(!(await p.locator('#webform').count()), 'kein Web-Import der eigenen Seite'); await k.close(); }

  console.log('6 · Im Android-Browser');
  const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  { const { p, k } = await seite(ORT + 'index.html' + LAST, { ua: ANDROID }); await p.waitForSelector('#empfang');
    const h = (await p.locator('#empf-app').getAttribute('href').catch(() => '')) || '';
    ok(/^intent:\/\/teilen\?share=/.test(h) && h.includes(';scheme=' + AUSGABE.teilen.schema + ';') && !/package=/.test(h), '„In meiner App öffnen“ über das Schema der Ausgabe', h.slice(0, 60));
    ok(decodeURIComponent((h.match(/browser_fallback_url=([^;]+)/) || [])[1] || '').includes('?keine-app#share='), 'fehlt die App, kommt Chrome mit ?keine-app zurück'); await k.close(); }
  { const { p, k } = await seite(ORT + 'index.html?keine-app' + LAST, { ua: ANDROID }); await p.waitForSelector('#empfang');
    ok(await p.locator('#empf-keine-app').count() === 1 && !(await p.locator('#empf-app').count()), 'nach ?keine-app: der Hinweis, kein zweiter App-Knopf'); await k.close(); }

  console.log('7 · Die APK wird über ihr Schema gestartet (nachgestellt)');
  { const { p, k } = await seite(ORT, { paket: true, launch: AUSGABE.teilen.schema + '://teilen?share=' + encodeURIComponent(LAST.slice(7)) });
    await p.waitForSelector('#empfang').catch(() => {});
    ok(await p.locator('#empfang').count() === 1 && (await p.locator('.empf-name').innerText()).includes(GETRAENK.name), 'getLaunchUrl → Empfangsfenster');
    ok(!(await p.locator('#empf-app').count()), 'in der App kein „In meiner App öffnen“'); await k.close(); }

  ok(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Abbruch — ' + (f && f.message)); }
await browser.close(); srv.close();
console.log(`${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
