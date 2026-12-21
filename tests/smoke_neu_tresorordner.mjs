// Probe im echten Browser: gemeinsamer Tresor-Ordner (Klaus 07.12.2026: „Die Sicherungen können als JSON gemacht werden, aber das Backup
// der App, und das soll alles im Prinzip alles an einem Ort sein. Auch von meinem Mixarium.“), wie Mein Rezeptbuch 0.27.0.
// Befund vorher: im Browser landete jede Sicherung im Download-Ordner, in der APK fragte Android jedes Mal, unter Windows „Speichern unter“.
// Geprüft:
//  A · Computer-Browser (Chrome): der Ordner ist ein echter Ordner der Dateisystem-API (Origin Private File System), showDirectoryPicker
//      gibt ihn zurück. Satz vor der Wahl (wortgleich wie im Rezeptbuch) · Sichern legt in <Ordner>/Mein Mixarium/Sicherungen ab, kein
//      Download · automatisch im Leerlauf, fünf bleiben (bis Kern 0.44 zehn; Klaus 08.12.2026, Bibliothek), von Hand gespeicherte bleiben, der Ordner des Rezeptbuchs bleibt unberührt ·
//      einzelne Getränke je Datei unter „Getränke“, Doppelte mit Zusatz · „Sicherung einspielen“ zeigt die Dateien, neueste zuerst, getrennt ·
//      „Ersetzen“ mit einem einzelnen Getränk lässt Getränkekarten und eigene Kategorien stehen · nach dem Neuladen gemerkt · ohne Ordner
//      lädt der Start den Kern-Baustein nicht.
//  B · Frisches Gerät: „Erste Schritte“ → Tresor-Ordner wählen → neueste Sicherung einspielen → Ersetzen.
//  C · Handy-Browser (ohne showDirectoryPicker): die Einstellungen sagen es, kein Knopf in „Erste Schritte“, Sichern bleibt ein Download.
//  D · APK mit gestellter Brücke (Plugin TresorOrdner wie paket/android/TresorOrdnerPlugin.java.vorlage); ältere APK ohne Plugin.
// Aufruf: node tests/smoke_neu_tresorordner.mjs   Schlusszeile „N grün · M ROT“. WURZEL=<Pfad> misst eine Kopie. Am Gerät NICHT gemessen.
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const angefragt = [];
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); angefragt.push(p); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(), fehler = [];
const ende = async () => { await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); process.exit(1); });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const SATZ = 'Lege einen Ordner „Tresor“ an und wähle ihn. Alle Apps wählen denselben.';
const S = 'Mein Mixarium/Sicherungen/', G = 'Mein Mixarium/Getränke/';
const AUTO = /\(auto\)(?: \(\d+\))?\.json$/;

/* Computer-Browser: showDirectoryPicker gibt einen echten Ordner im Origin Private File System zurück. */
async function computer(mitPicker = true) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 420, height: 860 }, serviceWorkers: 'block', acceptDownloads: true });
  await k.addInitScript((mit) => {
    window.__abbruch = false;
    if (!mit) { try { delete window.showDirectoryPicker; delete Window.prototype.showDirectoryPicker; } catch { /* egal */ } window.showDirectoryPicker = undefined; return; }
    window.showDirectoryPicker = async () => { if (window.__abbruch) throw new DOMException('abgebrochen', 'AbortError'); return (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor', { create: true }); };
  }, mitPicker);
  const p = await k.newPage(); p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|net::/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  return { p, k };
}
/* Dateien im gestellten Ordner (OPFS): { 'Mein Mixarium/Sicherungen/x.json': text } */
const ordnerInhalt = (p) => p.evaluate(async () => { const aus = {}; const geh = async (d, pfad) => { for await (const [n, e] of d.entries()) { if (e.kind === 'directory') await geh(e, pfad + n + '/'); else aus[pfad + n] = await (await e.getFile()).text(); } }; try { await geh(await (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor'), ''); } catch { /* leer */ } return aus; });
const legeAb = (p, pfad, text) => p.evaluate(async ([pfad, text]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor', { create: true }); const t = pfad.split('/'); for (const x of t.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); const f = await d.getFileHandle(t.at(-1), { create: true }); const s = await f.createWritable(); await s.write(text); await s.close(); }, [pfad, text]);
const toast = async (p) => ((await p.locator('.mxtoast').count()) ? (await p.locator('.mxtoast').first().innerText().catch(() => '')) : '');
const bis = (p, f, arg, ms = 8000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
/* Einstellungen → Sichern aufklappen und warten, bis die Tresor-Zeile ihren Stand kennt. */
async function einstellungen(p) {
  if (await p.locator('.nav [data-go=mehr]').count()) await p.click('.nav [data-go=mehr]'); else { await p.click('.fl-griff'); await p.click('.fl-knoepfe [data-go=mehr]'); }
  await p.waitForSelector('.themen'); if (!(await p.locator('[data-a=einst-auf][data-g=sichern][aria-expanded=true]').count())) await p.click('[data-a=einst-auf][data-g=sichern]');
  await bis(p, () => document.querySelector('#to-stand')?.dataset.to);
}
const zeile = (p) => p.locator('#to-stand').innerText().catch(() => '—');

try {
  console.log('A · Computer-Browser mit echtem Ordner (Dateisystem-API)');
  let sicherungText = '';
  { const { p, k } = await computer();
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(1500);
    ok(!angefragt.some((x) => /tresor-?ordner\.mjs$/.test(x)), 'ohne gewählten Ordner lädt der Start den Baustein nicht (Lighthouse)', angefragt.filter((x) => /tresor/.test(x)).join(','));
    /* elf alte automatische und eine von Hand; die von Hand ZUERST: sie ist dann die älteste Datei – nimmt das Aufräumen sie mit, fällt genau ihre Zusicherung */
    await legeAb(p, `${S}Mein Mixarium 2025-12-24 18-00.json`, '{"recipes":[]}'); await warte(20);
    for (let i = 1; i <= 11; i++) await legeAb(p, `${S}Mein Mixarium 2026-01-${String(i).padStart(2, '0')} 12-00 (auto).json`, '{"recipes":[]}');
    await legeAb(p, 'Mein Rezeptbuch/Sicherungen/fremd.json', '{"recipes":[]}');
    await einstellungen(p);
    ok(await p.locator('#to-stand[data-to=frei]').count() === 1 && (await zeile(p)).includes(SATZ), 'Einstellungen → Sichern: „Tresor-Ordner wählen“ mit dem Satz', await zeile(p));
    await p.click('#to-stand'); await p.waitForSelector('#to-satz', { timeout: 5000 }).catch(() => {});
    ok((await p.locator('#to-satz').innerText().catch(() => '')) === SATZ, 'vor der Wahl steht der Satz, wortgleich für alle Apps');
    ok((await p.locator('.fenster').innerText().catch(() => '')).includes('„Mein Mixarium“') && (await p.locator('.fenster').innerText()).includes('„Getränke“'), 'das Fenster nennt den eigenen Ordner „Mein Mixarium“ mit „Getränke“');
    await p.evaluate(() => { window.__abbruch = true; }); await p.click('.fenster [data-a=fenster-ja]'); await warte(500);
    ok((await toast(p)).includes('Kein Ordner gewählt') && await p.locator('#to-stand[data-to=frei]').count() === 1, 'abgebrochen: kein Ordner, die Zeile bleibt „wählen“', await toast(p));
    await p.evaluate(() => { window.__abbruch = false; }); await p.click('#to-stand'); await p.click('.fenster [data-a=fenster-ja]');
    ok(await bis(p, () => document.querySelector('#to-stand')?.dataset.to === 'gewaehlt'), 'gewählt: die Zeile nennt den Ordner');
    ok((await zeile(p)).includes('„Tresor“'), 'der Name des Ordners steht da', await zeile(p));
    /* fertig ist die automatische erst, wenn sie Inhalt hat und das Aufräumen durch ist. Gewartet wird in Node: ein waitForFunction mit
       async-Prüfung ist sofort „wahr“ (eine Zusage ist ein Objekt) – im Rezeptbuch war der Wächter so zuerst blind. */
    const autoFertig = async (ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await warte(300)) { const i = await ordnerInhalt(p), a = Object.keys(i).filter((x) => x.startsWith(S) && AUTO.test(x)); if (a.some((x) => !x.includes('2026-01-') && i[x].length > 0) && a.length <= 5) return true; } return false; };
    ok(await autoFertig(15000), 'kurz nach der Wahl: eine automatische Sicherung im Leerlauf');
    let inh = await ordnerInhalt(p);
    const auto = Object.keys(inh).filter((x) => x.startsWith(S) && AUTO.test(x));
    ok(auto.length === 5, 'fünf automatische bleiben', String(auto.length) + ' ' + auto.map((x) => x.slice(S.length) + ':' + inh[x].length).join(', '));
    ok(!(S + 'Mein Mixarium 2026-01-01 12-00 (auto).json' in inh) && !(S + 'Mein Mixarium 2026-01-07 12-00 (auto).json' in inh) && (S + 'Mein Mixarium 2026-01-08 12-00 (auto).json' in inh), 'die sieben ältesten automatischen sind gelöscht');
    ok(S + 'Mein Mixarium 2025-12-24 18-00.json' in inh, 'die von Hand gespeicherte bleibt, auch wenn sie älter ist');
    ok('Mein Rezeptbuch/Sicherungen/fremd.json' in inh, 'der Ordner des Rezeptbuchs im selben Tresor bleibt unberührt');
    const neuAuto = auto.find((x) => !x.includes('2026-01-')); let a = null; try { a = JSON.parse(inh[neuAuto]); } catch { /* bleibt null */ }
    ok(a?.recipes?.length > 0 && a.version === 10 && Array.isArray(a.menu) && !JSON.stringify(a).match(/sk-ant|"anthropic"\s*:\s*"sk/), 'die automatische ist eine Komplett-Sicherung (Format der App, Fassung 10), ohne KI-Schlüssel', String(a?.recipes?.length));
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await warte(1200);
    inh = await ordnerInhalt(p); ok(Object.keys(inh).filter((x) => AUTO.test(x) && !x.includes('2026-01-')).length === 1, 'beim Verlassen am selben Tag keine zweite automatische');
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); });

    let dl = false; p.on('download', () => { dl = true; });
    await einstellungen(p);
    ok((await p.locator('.ezeile[data-a=sichern]').innerText()).includes('Sicherung in den Tresor-Ordner'), 'die Zeile heißt jetzt „Sicherung in den Tresor-Ordner“', await p.locator('.ezeile[data-a=sichern]').innerText());
    await p.click('.ezeile[data-a=sichern]'); await warte(900);
    inh = await ordnerInhalt(p); const hand = Object.keys(inh).filter((x) => x.startsWith(S) && /\d\d-\d\d\.json$/.test(x) && !x.includes('2025-12-24'));
    ok(hand.length === 1 && !dl, 'Sichern legt die Sicherung in den Ordner, kein Download', hand.join(', '));
    ok((await toast(p)).includes('Sicherung gespeichert') && (await toast(p)).includes(hand[0]?.slice(S.length) || '§'), 'die Meldung nennt die Datei', await toast(p));
    sicherungText = inh[hand[0]] || ''; let h = null; try { h = JSON.parse(sicherungText); } catch { /* null */ }
    ok(h?.recipes?.length === a?.recipes?.length && h.recipes.length > 0, 'von Hand: dieselbe Komplett-Sicherung', `${h?.recipes?.length}`);

    console.log('   einzelne Getränke');
    await p.click('[data-a=to-getraenke]'); await p.waitForSelector('.to-wahl', { timeout: 5000 }).catch(() => {});
    const namen = await p.locator('.to-wahl').evaluateAll((l) => l.slice(0, 2).map((x) => x.closest('label').querySelector('b').textContent));
    await p.locator('.to-wahl').nth(0).check(); await p.locator('.to-wahl').nth(1).check();
    ok((await p.locator('#to-anzahl').innerText()) === '2 Getränke speichern', 'der Knopf zählt mit', await p.locator('#to-anzahl').innerText());
    await p.evaluate(() => window.__mixarium.zeichne()); await warte(200);
    ok(await p.locator('.to-wahl:checked').count() === 2, 'ein Neuzeichnen behält die Haken (das Fenster zeichnet sich aus TR)');
    await p.click('[data-a=to-getraenke-los]'); await warte(900); inh = await ordnerInhalt(p);
    const gz = Object.keys(inh).filter((x) => x.startsWith(G));
    ok(gz.length === 2 && namen.every((nm) => gz.includes(G + nm.replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim() + '.json')), 'je Getränk eine Datei unter seinem Namen, im Ordner „Getränke“', gz.join(' · ') + ' / ' + namen.join(' · '));
    let e1 = null; try { e1 = JSON.parse(inh[gz.find((x) => x.includes(namen[0]))]); } catch { /* null */ }
    ok(e1?.recipes?.length === 1 && e1.recipes[0].name === namen[0] && e1.einzeln === true && e1.version === 10, 'Format: eine Sicherung mit genau diesem Getränk, als einzeln markiert', JSON.stringify(e1?.recipes?.map((r) => r.name)));
    ok(e1 && !['menu', 'anlaesse', 'einkauf', 'plan', 'einkaufLaeden'].some((x) => x in e1), 'ohne Karten, Anlässe, Einkauf und Plan', e1 ? Object.keys(e1).join(',') : '—');
    await p.click('[data-a=to-getraenke]'); await p.waitForSelector('.to-wahl'); await p.locator('.to-wahl').nth(0).check(); await p.click('[data-a=to-getraenke-los]'); await warte(900);
    inh = await ordnerInhalt(p); ok(Object.keys(inh).some((x) => x === G + namen[0] + ' (2).json'), 'derselbe Name noch einmal → „ (2)“, nichts überschrieben', Object.keys(inh).filter((x) => x.startsWith(G)).join(' · '));

    console.log('   Sicherung einspielen');
    await einstellungen(p); await p.click('.ezeile[data-a=einspielen]'); await p.waitForSelector('[data-teil=sicherungen]', { timeout: 5000 }).catch(() => {});
    const sl = await p.locator('[data-teil=sicherungen] [data-a=to-lesen]').evaluateAll((l) => l.map((x) => x.dataset.name));
    ok(sl.length === 7 && sl[0] === hand[0].slice(S.length), 'Sicherungen: alle sieben, die neueste zuerst', `${sl.length} · ${sl[0]}`);
    ok(!sl.includes('fremd.json'), 'die Sicherungen des Rezeptbuchs stehen nicht darin');
    ok(await p.locator('[data-teil=rezepte] [data-a=to-lesen]').count() === 3, 'einzelne Getränke getrennt darunter', String(await p.locator('[data-teil=rezepte] [data-a=to-lesen]').count()));
    ok(await p.locator('.fenster [data-a=einspielen-datei]').count() === 1, 'der Dateiwähler bleibt als zweiter Weg');
    await p.locator(`[data-teil=rezepte] [data-name="${namen[1]}.json"]`).click(); await p.waitForSelector('#datei-inhalt', { timeout: 5000 }).catch(() => {});
    ok((await p.locator('#datei-inhalt').innerText().catch(() => '')) === '1 Getränk in der Datei' && (await p.locator('#datei-name').innerText().catch(() => '')) === namen[1], 'ein Tipp liest die Datei: Frage Hinzufügen/Ersetzen mit Dateinamen (ohne „.json“, Paket J 21.12.2026: nirgends „json“)');
    await p.click('[data-a=datei-dazu]'); await warte(600); ok((await toast(p)).includes('schon da'), 'Hinzufügen erkennt das vorhandene Getränk', await toast(p));

    console.log('   Ersetzen mit einem einzelnen Getränk');
    await p.evaluate(() => { const A = window.__mixarium.sammlung; A.anlaesse.push({ id: 'an-probe', titel: 'Probe-Fest', posten: [] }); A.karten = [...(A.karten || []), { id: 'k-probe', name: 'Probe-Karte' }]; A.kategorien.eigene = [...A.kategorien.eigene, { id: 'k_probe', de: 'Probe-Kategorie' }]; });
    await einstellungen(p); await p.click('.ezeile[data-a=einspielen]'); await p.waitForSelector('[data-teil=rezepte]');
    await p.locator(`[data-teil=rezepte] [data-name="${namen[0]}.json"]`).click(); await p.waitForSelector('#datei-inhalt'); await p.click('[data-a=datei-ersetzen]'); await warte(700);
    const nach = await p.evaluate(() => { const A = window.__mixarium.sammlung; return { n: A.getraenke.filter((r) => r.name).length, an: A.anlaesse.some((x) => x.id === 'an-probe'), ka: (A.karten || []).some((x) => x.id === 'k-probe'), kat: A.kategorien.eigene.some((c) => c.id === 'k_probe') }; });
    ok(nach.n === 1, 'Ersetzen: danach steht genau das eine Getränk da', JSON.stringify(nach));
    ok(nach.an && nach.ka && nach.kat, 'Getränkekarten, Anlässe und eigene Kategorien bleiben (die Einzeldatei trägt keine)', JSON.stringify(nach));

    console.log('   neu laden');
    await p.reload(); await p.waitForSelector('.innen-p', { timeout: 30000 }); await einstellungen(p);
    ok(await p.locator('#to-stand[data-to=gewaehlt]').count() === 1 && (await zeile(p)).includes('automatisch zuletzt'), 'nach dem Neuladen gemerkt, mit der letzten automatischen', await zeile(p));
    await k.close(); }

  console.log('B · Frisches Gerät: Erste Schritte → wiederherstellen');
  { const { p, k } = await computer();
    await p.goto(ORT + '?leer'); await p.waitForSelector('#erste', { timeout: 30000 });
    await legeAb(p, S + 'Mein Mixarium 2026-12-01 08-00 (auto).json', '{"version":10,"recipes":[{"uid":"r-alt","name":"Alter Saft","cat":"limo","ings":[],"steps":[]}]}');
    await legeAb(p, S + 'Mein Mixarium 2026-12-07 09-00.json', sicherungText);
    const n = JSON.parse(sicherungText).recipes.filter((r) => r && r.name && !r.blank).length;
    ok(await p.locator('#erste [data-a=erste-tresor]').count() === 1, '„Tresor-Ordner wählen und wiederherstellen“ steht in den ersten Schritten');
    await p.click('#erste [data-a=erste-tresor]'); await p.waitForSelector('#to-satz', { timeout: 5000 }).catch(() => {}); await p.click('.fenster [data-a=fenster-ja]');
    await p.waitForSelector('#datei-inhalt', { timeout: 8000 }).catch(() => {});
    ok((await p.locator('#datei-name').innerText().catch(() => '')) === 'Mein Mixarium 2026-12-07 09-00', 'die neueste Komplett-Sicherung wird gelesen (Name ohne „.json“, Paket J)', await p.locator('#datei-name').innerText().catch(() => '—'));
    await p.click('[data-a=datei-ersetzen]'); await warte(900);
    ok((await toast(p)).includes(`Ersetzt: ${n} Getränke`), 'Ersetzen: alle Getränke der Sicherung sind da', await toast(p));
    await k.close(); }

  console.log('C · Handy-Browser ohne Ordnerwahl');
  { const { p, k } = await computer(false);
    await p.goto(ORT + '?leer'); await p.waitForSelector('#erste', { timeout: 30000 });
    ok(await p.locator('#erste [data-a=erste-tresor]').count() === 0, 'kein Tresor-Knopf in den ersten Schritten');
    await einstellungen(p);
    ok(await p.locator('#to-stand[data-to=keiner]').count() === 1 && /Download-Ordner/.test(await zeile(p)), 'die Einstellungen sagen ehrlich: hier landen Sicherungen im Download-Ordner', await zeile(p));
    const dl = p.waitForEvent('download', { timeout: 5000 }).then((d) => d.suggestedFilename()).catch(() => '');
    await p.click('.ezeile[data-a=sichern]');
    ok(/\.json$/.test(await dl), 'Sichern bleibt ein Download');
    await k.close(); }

  console.log('D · APK (gestellte Brücke)');
  async function apk(mitPlugin = true) {
    const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
    await k.addInitScript((mit) => {
      window.__dateien = {}; window.__rufe = []; window.__gewaehlt = false;
      window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { getLaunchUrl: async () => undefined, addListener: () => ({ remove() {} }) } },
        nativePromise: async (plugin, m, o) => {
          window.__rufe.push(plugin + '.' + m);
          if (plugin !== 'TresorOrdner' || !mit) throw Object.assign(new Error(`"${plugin}" plugin is not implemented on android`), { code: 'UNIMPLEMENTED' });
          const D = window.__dateien;
          if (m === 'stand') return { gewaehlt: window.__gewaehlt, ort: window.__gewaehlt ? 'Tresor' : '' };
          if (m === 'waehlen') { window.__gewaehlt = true; return { ort: 'Tresor' }; }
          if (!window.__gewaehlt) throw new Error('kein Ordner gewählt');
          if (m === 'liste') return { dateien: Object.keys(D).filter((x) => x.startsWith(o.ordner + '/') && !x.slice(o.ordner.length + 1).includes('/')).map((x) => ({ name: x.slice(o.ordner.length + 1), groesse: D[x].length, datum: Date.now() })) };
          if (m === 'lies') return D[o.pfad] != null ? { text: D[o.pfad] } : {};
          if (m === 'schreibe') { D[o.pfad] = o.text; return { ok: true }; }
          if (m === 'loesche') { const da = o.pfad in D; delete D[o.pfad]; return { geloescht: da }; }
          return {};
        } };
    }, mitPlugin);
    const p = await k.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => fehler.push(e.message));
    await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); return { p, k };
  }
  { const { p, k } = await apk();
    await einstellungen(p);
    ok(await p.locator('#to-stand[data-to=frei]').count() === 1, 'APK: „Tresor-Ordner wählen“ steht da');
    await p.click('#to-stand'); await p.click('.fenster [data-a=fenster-ja]');
    ok(await bis(p, () => document.querySelector('#to-stand')?.dataset.to === 'gewaehlt'), 'APK: Ordnerwahl über das Plugin (waehlen)');
    ok(await bis(p, () => Object.keys(window.__dateien).some((x) => x.endsWith('(auto).json')), null, 15000), 'APK: automatische Sicherung über das Plugin');
    await p.click('.ezeile[data-a=sichern]'); await warte(700);
    const d = await p.evaluate(() => Object.keys(window.__dateien));
    ok(d.some((x) => /^Mein Mixarium\/Sicherungen\/Mein Mixarium \d{4}-\d\d-\d\d \d\d-\d\d\.json$/.test(x)), 'APK: Sichern schreibt in Sicherungen/, ohne Android-Dialog', d.join(' · '));
    /* AppDatei.eingang (das Hören auf „Öffnen mit“ beim Start) ist kein Speichern; gefragt wird nach jedem anderen AppDatei-Aufruf */
    ok(!(await p.evaluate(() => window.__rufe)).some((x) => x.startsWith('AppDatei.') && x !== 'AppDatei.eingang'), 'APK: der Speichern-Dialog (AppDatei) wird nicht gerufen', (await p.evaluate(() => window.__rufe)).filter((x) => x.startsWith('AppDatei.')).join(','));
    await k.close(); }
  { const { p, k } = await apk(false);
    await einstellungen(p); await p.click('#to-stand'); await p.click('.fenster [data-a=fenster-ja]'); await warte(600);
    ok((await toast(p)).includes('kennt den Tresor-Ordner noch nicht'), 'ältere APK ohne Plugin: sagt es, statt still nichts zu tun', await toast(p));
    await k.close(); }

  ok(!fehler.length, 'keine Fehler auf der Seite', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.stack || f)); }
await ende();
