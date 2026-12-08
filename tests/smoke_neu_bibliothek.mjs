// Probe im echten Browser: Bibliothek im Tresor-Ordner, Mein Mixarium (wie Mein Rezeptbuch 0.30.0; Klaus 08.12.2026: „aha, das sind meine Rezepte, ich muss nicht lange suchen“ ·
// „die alte Datei überschrieben, keine neue angelegt“ · ein anderes Buch: jedes Mal fragen, Wechseln oder Dazunehmen · Ziehen sortiert um).
// Befund vorher: es gab keine feste Ablage der Bücher; der Speichern-Weg der APK ging über Androids „Speichern unter“, und das legte bei
// gleichem Namen „Name (1).json“ an.
// Geprüft:
//  A · Computer-Browser (Chrome) mit echtem Ordner (Origin Private File System, wie tests/smoke_neu_tresorordner.mjs):
//      Start lädt den Baustein nicht · „Bibliothek“ in der fliegenden Leiste, aufklappbar · ohne Ordner: Satz und „Tresor-Ordner wählen“ ·
//      Neues Buch aus dem jetzigen Stand · ein Tipp fragt (Wechseln/Dazunehmen/Abbrechen) · Dazunehmen verliert nichts · gespeichert wird
//      ins offene Buch, eine Datei, keine zweite · genau eine Sicherheitskopie vor der ersten Änderung, keine zweite in 30 min ·
//      Wechseln speichert erst · beim Verlassen der App gespeichert · Ziehen sortiert um, nach dem Neuladen noch so · offenes Buch gemerkt ·
//      ein vorhandener Name wird nicht überschrieben. Geändert wird hier mit „Dazunehmen“ (das Mixarium hat kein „Beispiele entfernen“).
//  B · Frisches Gerät: Erste Schritte → Tresor-Ordner wählen und wiederherstellen → das Buch wird angeboten und geöffnet.
//  C · Handy-Browser ohne Ordnerwahl: ein ehrlicher Satz.  D · breiter Schirm: die Bibliothek in der Seitenleiste.
//  F · Umbenennen (Paket H): Tipp → „Umbenennen“, Rechtsklick; eine Datei, Inhalt gleich, Folge und offenes Buch ziehen mit, Doppelname → nichts.
//  E · APK mit gestellter Brücke (Plugin TresorOrdner): zweimal speichern → dieselbe Datei, kein „ (2)“.
// Aufruf: node tests/smoke_neu_bibliothek.mjs   Schlusszeile „N grün · M ROT“. WURZEL=<Pfad> misst eine Kopie. Am Gerät NICHT gemessen.
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.svg': 'image/svg+xml', '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const angefragt = [];
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); angefragt.push(p); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(), fehler = [];
let beendet = false;
const ende = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });
process.on('uncaughtException', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const SATZ = 'Lege einen Ordner „Tresor“ an und wähle ihn. Alle Apps wählen denselben.';
const B = 'Mein Mixarium/Bibliothek/', S = 'Mein Mixarium/Sicherungen/';

async function geraet({ picker = true, breite = 420 } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: 860 }, serviceWorkers: 'block' });
  await k.addInitScript((mit) => {
    if (!mit) { try { delete window.showDirectoryPicker; delete Window.prototype.showDirectoryPicker; } catch { /* egal */ } window.showDirectoryPicker = undefined; return; }
    window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor', { create: true });
  }, picker);
  const p = await k.newPage();
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  return { p, k };
}
const ordnerInhalt = (p) => p.evaluate(async () => { const aus = {}; const geh = async (d, pfad) => { for await (const [n, e] of d.entries()) { if (e.kind === 'directory') await geh(e, pfad + n + '/'); else aus[pfad + n] = await (await e.getFile()).text(); } }; try { await geh(await (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor'), ''); } catch { /* leer */ } return aus; });
const legeAb = (p, pfad, text) => p.evaluate(async ([pfad, text]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor', { create: true }); const t = pfad.split('/'); for (const x of t.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); const f = await d.getFileHandle(t.at(-1), { create: true }); const s = await f.createWritable(); await s.write(text); await s.close(); }, [pfad, text]);
const toast = async (p) => ((await p.locator('.mxtoast').count()) ? (await p.locator('.mxtoast').first().innerText().catch(() => '')) : '');
const bis = (p, f, arg, ms = 8000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
/* In Node warten (eine async-Prüfung in waitForFunction wäre sofort „wahr“). */
const bisNode = async (f, ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await warte(300)) { if (await f()) return true; } return false; };
const leisteAuf = async (p) => { if (await p.locator('.fl-leiste .fl-griff').isVisible().catch(() => false)) await p.click('.fl-leiste .fl-griff'); };
const bibAuf = async (p, sel = '.fl-leiste') => { await leisteAuf(p); if ((await p.locator(`${sel} .bib-kopf`).getAttribute('aria-expanded')) !== 'true') await p.click(`${sel} .bib-kopf`); };
const buecher = (p, sel = '.fl-leiste') => p.locator(`${sel} .bib-buch .bib-b`).allInnerTexts();
const karten = (p) => p.evaluate(() => JSON.parse(window.__mixarium.sicherung()).recipes.length);   /* wie die Datei zählt: alle Getränke der Sicherung */
const anzahl = (text) => { try { return JSON.parse(text).recipes.length; } catch { return -1; } };
const tue = (p, a) => p.evaluate((a) => { const b = document.createElement('button'); b.dataset.a = a; b.hidden = true; document.body.append(b); b.click(); b.remove(); }, a);
const verlassen = (p) => p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
const zurueck = (p) => p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true }); });
const kopien = (inh) => Object.keys(inh).filter((x) => x.startsWith(S) && / \(kopie\) /.test(x));

/* eigene Zutaten und kein Bild: sonst meldet die Doppel-Prüfung des Mixariums sie (zu Recht) als „Mögliche Doppel“ */
const buchVon = (t, namen) => JSON.stringify({ ...t, recipes: namen.map((n, i) => ({ ...t.recipes[i], uid: 'b-' + n.replace(/\W/g, '') + '-' + i, name: n, img: '', bildNach: '', dbSource: '', dbId: '', ings: [{ id: 1, amt: String(10 + i), unit: 'cl', name: 'Zutat für ' + n, note: '', ck: false }], steps: ['Mixen ' + n] })) });
/* Die Doppel-Prüfung nach dem Einspielen darf ein Fenster öffnen – das ist ihr Weg, nicht der dieser Probe: zu. */
const doppelZu = async (p) => { await warte(900); const f = p.locator('.fenster[aria-label^="Mögliche Doppel"] [data-a=fenster-zu]'); if (await f.count()) await f.first().click(); };
/* Ein Knopf, den es nicht gibt, ist eine rote Zeile mit dem Namen der Zusicherung – kein 30-s-Absturz. */
const klick = async (p, sel, t) => { const da = await p.locator(sel).count() > 0; if (!da) ok(false, t, sel + ' fehlt'); else await p.click(sel); return da; };
const reihe = (p) => p.evaluate(() => [...document.querySelectorAll('.fl-leiste .bib-b')].map((b) => b.textContent).join('|'));

try {
  console.log('A · Computer-Browser mit echtem Ordner');
  { const { p, k } = await geraet();
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(1500);
    ok(!angefragt.some((x) => /bibliothek\.mjs$|tresorordner\.mjs$|tresor-ordner\.mjs$/.test(x)), 'ohne offenes Buch lädt der Start den Baustein nicht (Lighthouse)', angefragt.filter((x) => /bibliothek|tresor/.test(x)).join(', '));
    await leisteAuf(p);
    ok(await p.locator('.fl-leiste .bib-kopf').count() === 1 && (await p.locator('.fl-leiste .bib-kopf').innerText()).includes('Bibliothek'), 'in der Leiste steht „Bibliothek“');
    ok(await p.locator('.fl-leiste .bib-kopf svg').count() >= 1, 'mit Strich-Symbol');
    await bibAuf(p);
    ok(await bis(p, () => document.querySelector('.fl-leiste [data-bib=frei]')), 'ohne Ordner: aufgeklappt mit dem Satz', await p.locator('.fl-leiste .bib-inhalt').innerText().catch(() => '—'));
    ok((await p.locator('.fl-leiste [data-bib=frei]').innerText()).includes(SATZ), 'der Satz ist wortgleich');
    await p.click('.fl-leiste .bib-inhalt [data-a=bib-ordner]'); await p.click('.fenster [data-a=fenster-ja]'); await warte(400); await bibAuf(p);
    ok(await bis(p, () => document.querySelector('.fl-leiste [data-bib=leer]')), 'Ordner gewählt: „Noch kein Buch“', await p.locator('.fl-leiste .bib-inhalt').innerText().catch(() => '—'));
    const vorher = await karten(p);
    await p.click('.fl-leiste [data-a=bib-neu]'); await p.fill('#bib-name', 'Cocktails & Longdrinks'); await p.click('.fenster [data-a=bib-neu-los]');
    const C = B + 'Cocktails & Longdrinks.json';
    let inh = {}; await bisNode(async () => (inh = await ordnerInhalt(p))[C], 8000);
    ok(anzahl(inh[C]) === vorher && vorher > 5, 'Neues Buch aus dem jetzigen Stand: Mein Mixarium/Bibliothek/Cocktails & Longdrinks.json', `${anzahl(inh[C])} von ${vorher}`);
    const n0 = anzahl(inh[C]), t = JSON.parse(inh[C]);
    ok(!inh[C].includes('"anthropic"'), 'ohne KI-Schlüssel');
    await leisteAuf(p); await bibAuf(p);
    ok(await bis(p, () => document.querySelector('.fl-leiste .bib-b[aria-current]')?.textContent === 'Cocktails & Longdrinks'), 'das offene Buch ist markiert', (await buecher(p)).join(' | '));

    await legeAb(p, B + 'Smoothies.json', buchVon(t, ['Quarzlicht Alpha', 'Quarzlicht Beta', 'Quarzlicht Gamma']));
    await legeAb(p, B + 'Tees.json', buchVon(t, ['Wolkenstrich Eins', 'Wolkenstrich Zwei']));
    await p.click('.fl-leiste .bib-kopf'); await bibAuf(p);
    ok(await bis(p, () => [...document.querySelectorAll('.fl-leiste .bib-b')].some((b) => b.textContent === 'Smoothies')), 'aufklappen liest den Ordner neu', (await buecher(p)).join(' | '));
    await p.click('.fl-leiste .bib-b[data-buch=Smoothies]');
    ok(await p.locator('.fenster [data-a=bib-wechseln]').count() === 1 && await p.locator('.fenster [data-a=bib-dazu]').count() === 1 && await p.locator('.fenster [data-a=fenster-zu]').count() >= 1, 'ein Tipp fragt: Wechseln · Dazunehmen · Abbrechen');
    ok((await p.locator('#bib-frage').innerText()).includes('„Cocktails & Longdrinks“ wird in seine Datei gespeichert'), 'die Frage sagt, was mit dem offenen Buch geschieht');
    await p.click('.fenster .reihe [data-a=fenster-zu]'); await warte(300);
    ok(await karten(p) === vorher, 'Abbrechen ändert nichts');

    /* Dazunehmen → automatisch ins offene Buch, eine Datei, genau eine Kopie (Stand vor der Änderung) */
    await leisteAuf(p); await bibAuf(p); await p.click('.fl-leiste .bib-b[data-buch=Smoothies]'); await p.click('.fenster [data-a=bib-dazu]');
    ok(await bis(p, () => /3 Getränke hinzugefügt/.test(document.querySelector('.mxtoast')?.innerText || '')), 'Dazunehmen: 3 Getränke hinzugefügt', await toast(p)); await doppelZu(p);
    ok(await bisNode(async () => anzahl((inh = await ordnerInhalt(p))[C]) === n0 + 3, 30000), 'im Leerlauf ins offene Buch gespeichert: nichts verloren', String(anzahl(inh[C])));
    ok(Object.keys(inh).filter((x) => x.startsWith(B)).sort().join(' | ') === `${C} | ${B}Smoothies.json | ${B}Tees.json`, 'überschrieben: keine zweite Datei, kein „ (2)“, kein „(1)“', Object.keys(inh).filter((x) => x.startsWith(B)).join(' | '));
    ok(kopien(inh).length === 1 && anzahl(inh[kopien(inh)[0]]) === n0, 'genau eine Sicherheitskopie, mit dem Stand VOR der Änderung', kopien(inh).map((x) => x + ':' + anzahl(inh[x])).join(', '));

    /* zweite Änderung und gleich Wechseln (ohne die 10 s abzuwarten): das offene Buch wird ERST gespeichert */
    await leisteAuf(p); await bibAuf(p); await p.click('.fl-leiste .bib-b[data-buch=Tees]'); await p.click('.fenster [data-a=bib-dazu]');
    await bis(p, () => /2 Getränke hinzugefügt/.test(document.querySelector('.mxtoast')?.innerText || '')); await doppelZu(p);
    await leisteAuf(p); await bibAuf(p); await p.click('.fl-leiste .bib-b[data-buch=Smoothies]'); await p.click('.fenster [data-a=bib-wechseln]');
    ok(await bis(p, () => /Buch „Smoothies“ · 3 Getränke/.test(document.querySelector('.mxtoast')?.innerText || '')), 'Wechseln: das andere Buch ist offen', await toast(p));
    inh = await ordnerInhalt(p);
    ok(anzahl(inh[C]) === n0 + 5, 'Wechseln hat das offene Buch erst gespeichert (die letzte Änderung steckt drin)', String(anzahl(inh[C])));
    ok(kopien(inh).length === 1, 'innerhalb von 30 min keine zweite Kopie', kopien(inh).join(', '));
    ok(await karten(p) === 3, 'die App zeigt die Getränke des neuen Buchs', String(await karten(p)));
    await leisteAuf(p); await bibAuf(p);
    ok(await bis(p, () => document.querySelector('.fl-leiste .bib-b[aria-current]')?.textContent === 'Smoothies'), 'jetzt ist „Smoothies“ markiert');

    /* beim Verlassen der App: sofort gespeichert (nicht erst nach den 10 s) */
    await p.click('.fl-leiste .bib-b[data-buch=Tees]'); await p.click('.fenster [data-a=bib-dazu]'); await bis(p, () => /2 Getränke hinzugefügt/.test(document.querySelector('.mxtoast')?.innerText || '')); await doppelZu(p); await verlassen(p);
    ok(await bisNode(async () => anzahl((await ordnerInhalt(p))[B + 'Smoothies.json']) === 5, 4000), 'beim Verlassen der App gespeichert'); await zurueck(p);

    /* Ziehen: „Tees“ ganz nach oben (am Griff, mit der Maus) */
    await leisteAuf(p); await bibAuf(p);
    ok(await reihe(p) === 'Cocktails & Longdrinks|Smoothies|Tees', 'Folge zuerst nach Namen', await reihe(p));
    { const g = await p.locator('.fl-leiste .bib-buch[data-buch=Tees] .bib-griff').boundingBox(), z = await p.locator('.fl-leiste .bib-buch[data-buch="Cocktails & Longdrinks"]').boundingBox();
      await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await p.mouse.down(); await p.mouse.move(g.x + 4, z.y + 4, { steps: 6 });
      ok(await p.locator('.fl-leiste .bib-buch.davor').count() === 1, 'beim Ziehen zeigt ein Strich, wohin es fällt'); await p.mouse.up(); }
    ok(await bis(p, () => [...document.querySelectorAll('.fl-leiste .bib-b')].map((b) => b.textContent).join('|') === 'Tees|Cocktails & Longdrinks|Smoothies'), 'gezogen: „Tees“ steht oben', await reihe(p));
    await warte(600); await p.reload(); await p.waitForSelector('.karte', { timeout: 30000 }); await bibAuf(p);
    ok(await bis(p, () => [...document.querySelectorAll('.fl-leiste .bib-b')].map((b) => b.textContent).join('|') === 'Tees|Cocktails & Longdrinks|Smoothies'), 'nach dem Neuladen: die Folge bleibt', await reihe(p));
    ok(await bis(p, () => document.querySelector('.fl-leiste .bib-b[aria-current]')?.textContent === 'Smoothies'), 'nach dem Neuladen: das offene Buch ist gemerkt');

    /* ein vorhandener Name wird nicht überschrieben */
    const vor = (await ordnerInhalt(p))[B + 'Tees.json'];
    await p.click('.fl-leiste [data-a=bib-neu]'); await p.fill('#bib-name', 'tees'); await p.click('.fenster [data-a=bib-neu-los]');
    ok(await bis(p, () => document.querySelector('#bib-da')), 'Neues Buch mit vorhandenem Namen: es wird gefragt');
    ok((await ordnerInhalt(p))[B + 'Tees.json'] === vor && Object.keys(await ordnerInhalt(p)).filter((x) => x.startsWith(B)).length === 3, 'und nichts überschrieben, nichts angehängt');
    await k.close(); }

  console.log('B · Frisches Gerät: Erste Schritte bieten das Buch an');
  { const { p, k } = await geraet();
    await p.goto(ORT + '?leer'); await p.waitForSelector('#erste', { timeout: 30000 });
    await legeAb(p, B + 'Cocktails & Longdrinks.json', JSON.stringify({ version: 10, exported: new Date().toISOString(), recipes: [{ uid: 't1', name: 'Sommerbowle', cat: 'bowle', ings: [], steps: ['Mischen'] }, { uid: 't2', name: 'Ingwer-Limo', cat: 'limo', ings: [], steps: ['Mischen'] }], folders: [], menu: [] }));
    await p.click('#erste [data-a=erste-tresor]'); await p.waitForSelector('#to-satz', { timeout: 5000 }).catch(() => {}); await p.click('.fenster [data-a=fenster-ja]');
    ok(await bis(p, () => document.querySelector('#bib-angebot')), 'das Buch aus der Bibliothek wird angeboten');
    await p.click('#bib-angebot [data-buch="Cocktails & Longdrinks"]'); await p.click('.fenster [data-a=bib-wechseln]');
    ok(await bisNode(async () => (await karten(p)) === 2, 8000), 'geöffnet: die zwei Getränke sind da', String(await karten(p)));
    await leisteAuf(p); await bibAuf(p);
    ok(await bis(p, () => document.querySelector('.fl-leiste .bib-b[aria-current]')?.textContent === 'Cocktails & Longdrinks'), 'und es ist das offene Buch');
    await k.close(); }

  console.log('C · Handy-Browser ohne Ordnerwahl');
  { const { p, k } = await geraet({ picker: false });
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await bibAuf(p);
    ok(await bis(p, () => document.querySelector('.fl-leiste [data-bib=keiner]')), 'ein ehrlicher Satz statt eines toten Knopfs', await p.locator('.fl-leiste .bib-inhalt').innerText().catch(() => '—'));
    await k.close(); }

  console.log('D · breiter Schirm: Seitenleiste');
  { const { p, k } = await geraet({ breite: 1280 });
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
    ok(await p.locator('.nav .bib-kopf').count() === 1, 'in der Seitenleiste steht „Bibliothek“');
    await p.click('.nav .bib-kopf'); await p.click('.nav [data-a=bib-ordner]'); await p.click('.fenster [data-a=fenster-ja]');
    ok(await bis(p, () => document.querySelector('.nav [data-bib=leer]')), 'aufgeklappt in der Seitenleiste (die eingeklappte Leiste geht dabei auf)');
    await k.close(); }

  console.log('E · APK mit gestellter Brücke');
  { const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 420, height: 860 }, serviceWorkers: 'block' });
    await k.addInitScript(() => {
      const dateien = (window.__dateien = {}); window.__rufe = [];
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {}, nativePromise: async (pl, m, o = {}) => {
        if (pl !== 'TresorOrdner') throw new Error('not implemented'); window.__rufe.push(m + ' ' + (o.pfad || o.ordner || ''));
        if (m === 'stand') return { gewaehlt: true, ort: 'Tresor' };
        if (m === 'liste') return { dateien: Object.keys(dateien).filter((x) => x.startsWith(o.ordner + '/') && !x.slice(o.ordner.length + 1).includes('/')).map((x) => ({ name: x.slice(o.ordner.length + 1), groesse: dateien[x].length, datum: 1 })) };
        if (m === 'lies') return dateien[o.pfad] == null ? {} : { text: dateien[o.pfad] };
        if (m === 'schreibe') { dateien[o.pfad] = o.text; return { ok: true }; }
        if (m === 'loesche') { const da = o.pfad in dateien; delete dateien[o.pfad]; return { geloescht: da }; }
        if (m === 'verschiebe') { if (!(o.von in dateien) || o.nach in dateien) throw new Error('Dort liegt schon eine Datei'); dateien[o.nach] = dateien[o.von]; delete dateien[o.von]; window.__rufe.push('verschiebe ' + o.von + ' → ' + o.nach); return { ok: true }; }
        return {}; } };
    });
    const p = await k.newPage(); p.on('pageerror', (e) => fehler.push(e.message)); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await bibAuf(p);
    ok(await bis(p, () => document.querySelector('.fl-leiste [data-bib=leer]')), 'APK: Ordner gewählt, die Bibliothek ist leer');
    await p.click('.fl-leiste [data-a=bib-neu]'); await p.fill('#bib-name', 'Limos'); await p.click('.fenster [data-a=bib-neu-los]');
    await bis(p, () => Object.keys(window.__dateien).length > 0);
    const t = await p.evaluate(() => JSON.parse(window.__dateien['Mein Mixarium/Bibliothek/Limos.json']));
    await p.evaluate((x) => { window.__dateien['Mein Mixarium/Bibliothek/Extra.json'] = x; }, buchVon(t, ['Extra Eins']));
    await leisteAuf(p); await p.click('.fl-leiste .bib-kopf'); await bibAuf(p); await p.waitForSelector('.fl-leiste .bib-b[data-buch=Extra]', { timeout: 8000 }).catch(() => {});
    await p.click('.fl-leiste .bib-b[data-buch=Extra]'); await p.click('.fenster [data-a=bib-dazu]'); await warte(500); await verlassen(p);
    ok(await bis(p, () => JSON.parse(window.__dateien['Mein Mixarium/Bibliothek/Limos.json'] || '{"recipes":[]}').recipes.some((r) => r.name === 'Extra Eins')), 'APK: das Buch wird über das Plugin überschrieben');
    const schreib = await p.evaluate(() => window.__rufe.filter((x) => x.startsWith('schreibe') && x.includes('/Bibliothek/')));
    ok(schreib.length >= 2 && schreib.every((x) => x === 'schreibe Mein Mixarium/Bibliothek/Limos.json'), 'immer dieselbe Datei, nie „ (2)“', schreib.join(' · '));
    /* umbenennen in der APK: über TresorOrdner.verschiebe (gibt es seit den Bons) */
    await zurueck(p); await leisteAuf(p); await bibAuf(p); await p.click('.fl-leiste .bib-b[data-buch=Limos]');
    if (await klick(p, '.fenster [data-a=bib-umbenennen]', 'APK: im Fenster steht „Umbenennen“')) { await p.fill('#bib-umname', 'Limonaden'); await p.click('.fenster [data-a=bib-umbenennen-los]'); }
    ok(await bis(p, () => window.__rufe.includes('verschiebe Mein Mixarium/Bibliothek/Limos.json → Mein Mixarium/Bibliothek/Limonaden.json')), 'APK: umbenennen geht über TresorOrdner.verschiebe', (await p.evaluate(() => window.__rufe.filter((x) => x.startsWith('verschiebe')))).join(' · '));
    ok(await bis(p, () => Object.keys(window.__dateien).filter((x) => x.includes('/Bibliothek/')).sort().join('|') === 'Mein Mixarium/Bibliothek/Extra.json|Mein Mixarium/Bibliothek/Limonaden.json'), 'APK: „Limonaden.json“ da, „Limos.json“ weg', await p.evaluate(() => Object.keys(window.__dateien).join(' | ')));
    await k.close(); }

  console.log('F · Umbenennen (Paket H, Klaus 08.12.2026: „Mix Rezepte mit Getränken“ ließ sich nicht umbenennen)');
  { const { p, k } = await geraet();
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await bibAuf(p);
    await p.click('.fl-leiste .bib-inhalt [data-a=bib-ordner]'); await p.click('.fenster [data-a=fenster-ja]'); await warte(400); await bibAuf(p);
    await p.click('.fl-leiste [data-a=bib-neu]'); await p.fill('#bib-name', 'Mix Rezepte mit Getränken'); await p.click('.fenster [data-a=bib-neu-los]');
    const M = B + 'Mix Rezepte mit Getränken.json', AP = B + 'Aperitivo.json';
    let inh = {}; await bisNode(async () => (inh = await ordnerInhalt(p))[M], 8000);
    const t = JSON.parse(inh[M]);
    await legeAb(p, B + 'Extra.json', buchVon(t, ['Nebelgrün Eins'])); await legeAb(p, B + 'Suppen.json', buchVon(t, ['Glimmerkraut Eins'])); await legeAb(p, B + 'Zucker.json', buchVon(t, ['Sternfaden Eins', 'Sternfaden Zwei']));
    await leisteAuf(p); await p.click('.fl-leiste .bib-kopf'); await bibAuf(p); await p.waitForSelector('.fl-leiste .bib-b[data-buch=Extra]', { timeout: 8000 }).catch(() => {});
    /* eine Änderung, beim Verlassen gespeichert: das legt die Sicherheitskopie unter dem ALTEN Namen an */
    await p.click('.fl-leiste .bib-b[data-buch=Extra]'); await p.click('.fenster [data-a=bib-dazu]'); await doppelZu(p); await verlassen(p);
    ok(await bisNode(async () => kopien(inh = await ordnerInhalt(p)).some((x) => x.includes('Mix Rezepte mit Getränken (kopie)')), 6000), 'vorher: eine Sicherheitskopie unter dem alten Namen', kopien(inh).join(', '));
    await zurueck(p); await bisNode(async () => anzahl((inh = await ordnerInhalt(p))[M]) === anzahl(JSON.stringify(t)) + 1, 6000);
    const kopieAlt = kopien(inh).find((x) => x.includes('Mix Rezepte mit Getränken (kopie)')), inhaltAlt = inh[M];
    await leisteAuf(p); await bibAuf(p);
    ok(await reihe(p) === 'Extra|Mix Rezepte mit Getränken|Suppen|Zucker', 'vier Bücher', await reihe(p));
    { const g = await p.locator('.fl-leiste .bib-buch[data-buch=Zucker] .bib-griff').boundingBox(), z = await p.locator('.fl-leiste .bib-buch[data-buch="Mix Rezepte mit Getränken"]').boundingBox();
      await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await p.mouse.down(); await p.mouse.move(g.x + 4, z.y + 4, { steps: 6 }); await p.mouse.up(); }
    ok(await bis(p, () => [...document.querySelectorAll('.fl-leiste .bib-b')].map((b) => b.textContent).join('|') === 'Extra|Zucker|Mix Rezepte mit Getränken|Suppen'), 'gezogen: Extra | Zucker | Mix | Suppen', await reihe(p));
    await warte(500);
    await p.click('.fl-leiste .bib-b[data-buch="Mix Rezepte mit Getränken"]');
    ok(await p.locator('.fenster [data-a=bib-umbenennen]').count() === 1, 'ein Tipp aufs offene Buch bietet „Umbenennen“ an');
    if (await klick(p, '.fenster [data-a=bib-umbenennen]', '„Umbenennen“ antippen')) {
      ok(await p.inputValue('#bib-umname') === 'Mix Rezepte mit Getränken', 'das Feld trägt den alten Namen');
      await p.fill('#bib-umname', 'Aperitivo'); await p.click('.fenster [data-a=bib-umbenennen-los]'); }
    ok(await bisNode(async () => /„Mix Rezepte mit Getränken“ heißt jetzt „Aperitivo“/.test(await toast(p)), 6000), 'die Meldung sagt es', await toast(p));
    inh = await ordnerInhalt(p);
    ok(Object.keys(inh).filter((x) => x.startsWith(B)).sort().join(' | ') === [AP, B + 'Extra.json', B + 'Suppen.json', B + 'Zucker.json'].join(' | '), 'genau eine Datei mit dem neuen Namen, die alte ist weg', Object.keys(inh).filter((x) => x.startsWith(B)).join(' | '));
    ok(inh[AP] === inhaltAlt, 'der Inhalt ist Byte für Byte derselbe');
    ok(!!inh[kopieAlt], 'die Sicherheitskopie unter dem alten Namen bleibt', String(kopieAlt));
    await leisteAuf(p); await bibAuf(p);
    ok(await bis(p, () => [...document.querySelectorAll('.fl-leiste .bib-b')].map((b) => b.textContent).join('|') === 'Extra|Zucker|Aperitivo|Suppen'), 'die Folge zieht mit: Aperitivo an der Stelle von Mix', await reihe(p));
    ok(await bis(p, () => document.querySelector('.fl-leiste .bib-b[aria-current]')?.textContent === 'Aperitivo'), 'das offene Buch heißt jetzt Aperitivo');
    /* danach eine echte Änderung (Zucker dazunehmen) und gespeichert: in die NEUE Datei, die alte entsteht nicht wieder */
    await p.click('.fl-leiste .bib-b[data-buch=Zucker]'); await p.click('.fenster [data-a=bib-dazu]'); await doppelZu(p);
    const n1 = await karten(p); await verlassen(p);
    ok(await bisNode(async () => anzahl((inh = await ordnerInhalt(p))[AP]) === n1, 6000), 'danach gespeichert: in die neue Datei', String(anzahl(inh[AP])) + ' statt ' + n1);
    ok(!inh[M], 'beim nächsten Speichern entsteht die alte Datei nicht wieder', Object.keys(inh).filter((x) => x.startsWith(B)).join(' | '));
    await zurueck(p);
    await p.reload(); await p.waitForSelector('.karte', { timeout: 30000 }); await bibAuf(p);
    ok(await bis(p, () => [...document.querySelectorAll('.fl-leiste .bib-b')].map((b) => b.textContent).join('|') === 'Extra|Zucker|Aperitivo|Suppen'), 'nach dem Neuladen: Folge gleich', await reihe(p));
    ok(await bis(p, () => document.querySelector('.fl-leiste .bib-b[aria-current]')?.textContent === 'Aperitivo'), 'nach dem Neuladen: Aperitivo ist offen');
    const vorher = JSON.stringify(Object.entries(await ordnerInhalt(p)).filter(([x]) => x.startsWith(B)));
    await p.click('.fl-leiste .bib-b[data-buch=Suppen]', { button: 'right' });
    ok(await bis(p, () => document.querySelector('#bib-umname')?.value === 'Suppen'), 'Rechtsklick (Maus) öffnet „Buch umbenennen“');
    if (await p.locator('#bib-umname').count()) { await p.fill('#bib-umname', 'zucker'); await p.click('.fenster [data-a=bib-umbenennen-los]'); }
    ok(await bis(p, () => document.querySelector('#bib-da')), 'vergebener Name: es wird gefragt');
    ok(JSON.stringify(Object.entries(await ordnerInhalt(p)).filter(([x]) => x.startsWith(B))) === vorher, 'und nichts geändert, nichts überschrieben');
    await k.close(); }

  ok(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await ende();
