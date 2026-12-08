// Probe im echten Browser: Text/Link teilen (Paket H, Klaus 08.12.2026 mit APK 10.0.75: „Teilen wird nur in die Zwischenablage kopiert.“,
// wie Mein Rezeptbuch tests/smoke_neu_text_teilen.mjs). Befund vorher: „Teilen“ am Getränk und an der Einkaufsliste ging über navigator.share,
// das es in der WebView der APK nicht gibt, und fiel still in die Zwischenablage; im QR-Fenster fehlte „Link teilen“ ganz. Kern teileText
// (kern/oberflaeche/dateiausgabe.mjs) geht in der APK über Androids Teilen-Menü (Plugin AppDatei „teileText“, ACTION_SEND text/plain).
// Geprüft:
//  1 · APK (gestellte Brücke): „Teilen“ am Getränk ruft AppDatei.teileText mit Name, Zutaten und Schritten – NICHT die Zwischenablage;
//      ebenso die Einkaufsliste und „Link teilen“ im QR-Fenster (das dort jetzt auch in der APK steht).
//  2 · ältere APK ohne teileText: Zwischenablage, und die Meldung sagt es samt „bitte aktualisieren“.
//  3 · Browser mit navigator.share: Teilen-Menü des Browsers.  4 · ohne Teilen (Windows-Hülle): kein „Link teilen“, Teilen kopiert und sagt es.
//   node tests/smoke_neu_text_teilen.mjs   Schlusszeile „N grün · M ROT“. WURZEL=<Pfad> misst eine Kopie. Am Gerät NICHT gemessen, Gradle läuft im Release.
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
const OEFF = JSON.parse(await readFile(join(WURZEL, 'ausgaben/mixarium-voll/ausgabe.json'), 'utf8')).teilen.webAdresse;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(), fehler = [];
let beendet = false;
const ende = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const bis = (p, f, arg, ms = 6000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
const toast = async (p) => ((await p.locator('.mxtoast').count()) ? (await p.locator('.mxtoast').first().innerText().catch(() => '')) : '');

async function seite(art) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
  await k.addInitScript((art) => {
    window.__ablage = []; window.__rufe = []; window.__share = [];
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__ablage.push(t); }, readText: async () => window.__ablage.at(-1) || '' }, configurable: true });
    if (art === 'share') navigator.share = async (o) => { window.__share.push(o); };
    else { try { delete Navigator.prototype.share; delete Navigator.prototype.canShare; } catch { /* egal */ } navigator.share = undefined; }
    if (art.startsWith('apk')) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { App: { getLaunchUrl: async () => undefined, addListener: () => ({ remove() {} }) } },
      nativePromise: async (pl, m, o = {}) => {
        window.__rufe.push([pl, m, o]);
        if (pl === 'AppDatei' && m === 'teileText') { if (art === 'apk-alt') { const f = new Error(`"AppDatei.teileText()" is not implemented on android`); f.code = 'UNIMPLEMENTED'; throw f; } return {}; }
        if (pl === 'AppDatei' && m === 'eingang') return {};
        throw Object.assign(new Error('not implemented'), { code: 'UNIMPLEMENTED' }); } };
  }, art);
  const p = await k.newPage(); p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
  await p.locator('.karte').first().click(); await p.waitForSelector('.held h2');
  if (!(await p.locator('.rwerk').count())) await p.click('[data-a=bildwerk]');
  return { p, k, name: (await p.locator('.seite h2, .held h2').first().innerText()).trim() };
}
const teilRufe = (p) => p.evaluate(() => window.__rufe.filter(([pl, m]) => pl === 'AppDatei' && m === 'teileText'));
const qr = async (p) => { await p.click('.rwerk [data-a=gmenue]'); await p.click('#gmenue [data-a=gm-qr]'); await p.waitForSelector('#qr-bild svg'); };

try {
  console.log('1 · APK: Androids Teilen-Menü statt Zwischenablage');
  { const { p, k, name } = await seite('apk');
    await p.click('.rwerk [data-a=teilen]');
    await bis(p, () => window.__rufe.some(([, m]) => m === 'teileText'));
    let r = await teilRufe(p);
    ok(r.length === 1 && r[0][2].titel === name && r[0][2].text.startsWith(name + '\n'), '„Teilen“ am Getränk ruft AppDatei.teileText mit Name und Text', String(JSON.stringify(r[0] ?? null)).slice(0, 140));
    ok((await p.evaluate(() => window.__ablage.length)) === 0 && !/Zwischenablage/.test(await toast(p)), 'nichts in der Zwischenablage, keine Meldung dazu');
    await qr(p);
    ok(await p.locator('[data-a=qr-teilen]').count() === 1, 'im QR-Fenster steht in der APK „Link teilen“');
    if (await p.locator('[data-a=qr-teilen]').count()) await p.click('[data-a=qr-teilen]');
    await bis(p, () => window.__rufe.filter(([, m]) => m === 'teileText').length === 2);
    r = await teilRufe(p);
    ok(r.length === 2 && (r[1]?.[2]?.text || '').startsWith(OEFF + '#share='), 'und „Link teilen“ gibt den Link (öffentliche Adresse) an AppDatei.teileText', String(JSON.stringify(r[1] ?? null)).slice(0, 120));
    /* Einkaufsliste */
    await p.evaluate(() => { const b = document.querySelector('.fenster [data-a=fenster-zu]'); b?.click(); });
    await p.click('[data-a=auf-liste]').catch(() => {}); await warte(300);
    await p.evaluate(() => { const b = document.createElement('button'); b.dataset.a = 'einkauf-teilen'; b.hidden = true; document.body.append(b); b.click(); b.remove(); });
    await bis(p, () => window.__rufe.filter(([, m]) => m === 'teileText').length === 3);
    r = await teilRufe(p);
    ok(r.length === 3 && r[2]?.[2]?.titel === 'Einkaufsliste', 'die Einkaufsliste geht denselben Weg', String(JSON.stringify(r[2] ?? null)).slice(0, 120));
    await k.close(); }

  console.log('2 · ältere APK ohne teileText');
  { const { p, k } = await seite('apk-alt');
    await p.click('.rwerk [data-a=teilen]');
    ok(await bis(p, () => window.__ablage.length === 1), 'der Text landet in der Zwischenablage');
    ok(await p.waitForFunction(() => /Diese Fassung der App kann noch nicht teilen – in die Zwischenablage kopiert/.test(document.querySelector('.mxtoast')?.innerText || ''), null, { timeout: 6000 }).then(() => true).catch(() => false), 'und die Meldung sagt es ehrlich, mit „bitte aktualisieren“', await toast(p));
    await k.close(); }

  console.log('3 · Browser mit navigator.share');
  { const { p, k, name } = await seite('share');
    await p.click('.rwerk [data-a=teilen]');
    ok(await bis(p, () => window.__share.length === 1), 'geteilt über das Teilen-Menü des Browsers');
    const o = await p.evaluate(() => window.__share[0]);
    ok(o?.title === name && (o?.text || '').startsWith(name), 'mit Titel und Text', String(JSON.stringify(o ?? null)).slice(0, 100));
    ok((await p.evaluate(() => window.__ablage.length)) === 0, 'nichts in der Zwischenablage');
    await k.close(); }

  console.log('4 · ohne Teilen (Windows-Hülle, Electron)');
  { const { p, k } = await seite('ohne');
    await p.click('.rwerk [data-a=teilen]');
    ok(await bis(p, () => window.__ablage.length === 1), 'Teilen kopiert in die Zwischenablage');
    ok(await p.waitForFunction(() => /Teilen geht hier nicht – in die Zwischenablage kopiert/.test(document.querySelector('.mxtoast')?.innerText || ''), null, { timeout: 6000 }).then(() => true).catch(() => false), 'und sagt es', await toast(p));
    await qr(p);
    ok(await p.locator('[data-a=qr-teilen]').count() === 0 && await p.locator('[data-a=qr-kopieren]').count() === 1, 'im QR-Fenster kein „Link teilen“, nur „Link kopieren“');
    await k.close(); }

  ok(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await ende();
