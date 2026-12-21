// Probe im echten Browser: Einlese-Fenster mit Bibliothek und gestraffte Fenster der Bibliothek (Paket J mit Nachtrag, Klaus 21.12.2026,
// nachgezogen aus Mein Rezeptbuch 0.36.0/0.37.0). Kommt eine Komplett-Sicherung herein und ein Tresor-Ordner ist gewählt, fragt die App:
//   „„Klassiker“ einlesen – 3 Getränke“ · [In die Bibliothek übernehmen] (eigenes Buch, das offene bleibt) · [Zu „<Buch>“ dazunehmen] · [Abbrechen]
//   und ganz unten nur ein kleiner Textlink „Stattdessen ersetzen …“, der in die Rückfrage führt.
// Geprüft:
//  A · Computer-Browser mit echtem Ordner (OPFS), 420 px: Fenster und Namen (beide Bücher beim Namen) · Abbrechen ändert nichts · Bibliothek legt
//      Bibliothek/Klassiker.json an, das offene Buch und die Getränke bleiben · derselbe Name noch einmal → „Klassiker (2)“, nichts überschrieben ·
//      Dazunehmen · Ersetzen nur über den Textlink und die Rückfrage (Abbrechen dort ändert nichts) · Tresor-Liste geht denselben Weg ·
//      Einzeldatei geht den bisherigen Weg · eine JSON, die man selbst in Bibliothek/ legt, erscheint als Buch, eine Sicherheitskopie nie ·
//      nirgends „json“ · Neues Buch / Umbenennen ohne Beschriftung „Name“, mit Mikrofon im Feld ·
//      Neustart: dasselbe Buch offen, dieselben Getränke, kein leeres Buch von selbst.
//  B · 360 px, kein Buch offen: „Zu meinen Getränken dazunehmen“; Kopf nur „Neues Buch“; nichts läuft quer.
//  E · 1280 px: Kopf „Bibliothek · …“ in einer Zeile.   C · Handy-Browser ohne Ordnerwahl: der bisherige Weg.
//  D · APK mit gestellter Brücke: „Öffnen mit“ beim Start → das Fenster; Bibliothek schreibt über TresorOrdner.
// Teil F des Rezeptbuchs (Navi-Zahl neben dem Symbol) fehlt mit Absicht: im Mixarium ist sie seit Paket G richtig (smoke_neu_navi).
// Aufruf: node tests/smoke_neu_einlesen.mjs   (BILDER=docs/bilder legt Bilder bei 360 und 1280 px ab; am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile, mkdir } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), BILDER = process.env.BILDER || '';
const TYP = { '.svg': 'image/svg+xml', '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(), fehler = [];
let beendet = false;
const ende = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });
process.on('uncaughtException', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const B = 'Mein Mixarium/Bibliothek/', S = 'Mein Mixarium/Sicherungen/';

async function geraet({ picker = true, breite = 420 } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: 860 }, serviceWorkers: 'block' });
  await k.addInitScript((mit) => {
    /* Mikrofon wie in Chrome: eine Browser-Erkennung ist da (sonst zeigt die App keinen Mikrofon-Knopf) */
    window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => this.onend && this.onend(), 0); } stop() {} abort() {} };
    if (!mit) { try { delete window.showDirectoryPicker; delete Window.prototype.showDirectoryPicker; } catch { /* egal */ } window.showDirectoryPicker = undefined; return; }
    window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor', { create: true });
  }, picker);
  const p = await k.newPage();
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && fehler.push(m.text()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  return { p, k };
}
const ordnerInhalt = (p) => p.evaluate(async () => { const aus = {}; const geh = async (d, pfad) => { for await (const [n, e] of d.entries()) { if (e.kind === 'directory') await geh(e, pfad + n + '/'); else aus[pfad + n] = await (await e.getFile()).text(); } }; try { await geh(await (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor'), ''); } catch { /* leer */ } return aus; });
const legeAb = (p, pfad, text) => p.evaluate(async ([pfad, text]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Tresor', { create: true }); const t = pfad.split('/'); for (const x of t.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); const f = await (await d.getFileHandle(t.at(-1), { create: true })).createWritable(); await f.write(text); await f.close(); }, [pfad, text]);
const toast = async (p) => ((await p.locator('.mxtoast').count()) ? (await p.locator('.mxtoast').first().innerText().catch(() => '')) : '');
const bis = (p, f, arg, ms = 8000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
const bisNode = async (f, ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await warte(300)) { if (await f()) return true; } return false; };
const leisteAuf = async (p) => { if (await p.locator('.fl-leiste .fl-griff').isVisible().catch(() => false)) await p.click('.fl-leiste .fl-griff'); };
const bibAuf = async (p, sel = '.fl-leiste') => { if (sel === '.fl-leiste') await leisteAuf(p); if ((await p.locator(`${sel} .bib-kopf`).getAttribute('aria-expanded')) !== 'true') await p.click(`${sel} .bib-kopf`); };
const bibZu = async (p, sel = '.fl-leiste') => { if (sel === '.fl-leiste') await leisteAuf(p); if ((await p.locator(`${sel} .bib-kopf`).getAttribute('aria-expanded')) === 'true') await p.click(`${sel} .bib-kopf`); };
const anzahl = (text) => { try { return JSON.parse(text).recipes.length; } catch { return -1; } };
const getraenke = (p) => p.evaluate(() => JSON.parse(window.__mixarium.sicherung()).recipes.length);
const txt = (p, sel) => p.locator(sel).first().innerText().catch(() => '');
const klick = async (p, sel, t) => { const da = await p.locator(sel).count() > 0; if (!da) ok(false, t, sel + ' fehlt'); else await p.click(sel); return da; };
/* eigene Zutaten und kein Bild: sonst meldet die Doppel-Prüfung sie (zu Recht) als „Mögliche Doppel“ */
const sicherung = (namen) => JSON.stringify({ version: 10, exported: new Date().toISOString(), recipes: namen.map((n, i) => ({ uid: 'ein-' + n.toLowerCase().replace(/\W/g, '') + i, name: n, cat: 'ckt', servings: 1, ings: [{ amt: String(3 + i), unit: 'cl', name: 'Zutat für ' + n }], steps: [{ txt: 'Mixen ' + n }] })), menu: [] });
const kopienDa = (inh) => Object.keys(inh).filter((x) => / \(kopie\) /.test(x)).length;
const KLASSIKER = sicherung(['Mojito Probe', 'Daiquiri Probe', 'Caipirinha Probe']);
const datei = async (p, name, text) => { await p.setInputFiles('#datei', { name, mimeType: 'application/json', buffer: Buffer.from(text) }); };
const fensterDa = (p) => bis(p, () => document.querySelector('#ein-titel'), null, 6000);
const doppelZu = async (p) => { await warte(900); const f = p.locator('.fenster[aria-label^="Mögliche Doppel"] [data-a=fenster-zu]'); if (await f.count()) await f.first().click(); };
/* Sichtbarer Text eines Bereichs: innerText (was ein Mensch liest) plus title/aria-label/placeholder. */
const sichtbar = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => e.innerText + ' ' + [...e.querySelectorAll('[title],[aria-label],[placeholder]')].map((x) => [x.title, x.getAttribute('aria-label'), x.placeholder].join(' ')).join(' ')).join(' '), sel);
const ohneJson = async (p, sel, t) => { const x = await sichtbar(p, sel); ok(x.trim() && !/json/i.test(x), t, (x.match(/.{0,30}json.{0,10}/i) || [x.slice(0, 60)])[0]); };
const bild = async (p, name) => { if (!BILDER) return; await warte(900); await bis(p, () => !document.querySelector('.mxtoast'), null, 5000);   /* eine Meldung von vorher verdeckte sonst den Textlink */ await mkdir(BILDER, { recursive: true }); await p.screenshot({ path: join(BILDER, name) }); };
const quer = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
async function sichernAuf(p) {
  if (await p.locator('.nav [data-go=mehr]').count()) await p.click('.nav [data-go=mehr]'); else { await leisteAuf(p); await p.click('.fl-knoepfe [data-go=mehr]'); }
  await p.waitForSelector('.themen'); if (!(await p.locator('[data-a=einst-auf][data-g=sichern][aria-expanded=true]').count())) await p.click('[data-a=einst-auf][data-g=sichern]');
}

try {
  console.log('A · Computer-Browser mit echtem Ordner');
  { const { p, k } = await geraet();
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(800);
    await bibAuf(p); await p.click('.fl-leiste .bib-inhalt [data-a=bib-ordner]'); await p.click('.fenster [data-a=fenster-ja]'); await warte(400); await bibAuf(p);
    await p.click('.fl-leiste [data-a=bib-neu]'); await p.fill('#bib-name', 'Bar'); await p.click('.fenster [data-a=bib-neu-los]');
    let inh = {}; await bisNode(async () => (inh = await ordnerInhalt(p))[B + 'Bar.json'], 8000);
    const n0 = await getraenke(p), t0 = anzahl(inh[B + 'Bar.json']);
    ok(t0 >= 10 && n0 === t0, 'Ausgangslage: Buch „Bar“ offen', `${t0} · ${n0}`);

    await datei(p, 'Klassiker 2026-12-07 14-30 (auto).json', KLASSIKER);
    ok(await fensterDa(p), 'eine Komplett-Sicherung mit Tresor-Ordner: das Einlese-Fenster');
    ok((await txt(p, '#ein-titel')).includes('„Klassiker“ einlesen – 3 Getränke'), 'Titel: Buchname aus dem Dateinamen (ohne Datum, „(auto)“, .json) und die Zahl', await txt(p, '#ein-titel'));
    ok((await txt(p, '#ein-bib')).includes('In die Bibliothek übernehmen') && (await txt(p, '#ein-bib-hin')).includes('Wird ein eigenes Buch „Klassiker“. „Bar“ bleibt, wie es ist.'), 'erster Knopf nennt beide Bücher beim Namen', await txt(p, '#ein-bib'));
    ok((await txt(p, '#ein-dazu')).includes('Zu „Bar“ dazunehmen') && (await txt(p, '#ein-dazu-hin')).includes('Die 3 Getränke kommen zu deinen dazu.'), 'zweiter Knopf: Zu „Bar“ dazunehmen', await txt(p, '#ein-dazu'));
    ok(await p.locator('.fenster [data-a=datei-ersetzen]').count() === 0 && await p.locator('.fenster .knopf', { hasText: /^Ersetzen$/ }).count() === 0, '„Ersetzen“ steht NICHT als Knopf da');
    ok(await p.locator('#ein-ersetzen.textlink').count() === 1 && (await txt(p, '#ein-ersetzen')).includes('Stattdessen ersetzen'), 'nur ein kleiner Textlink „Stattdessen ersetzen …“');
    { const bb = async (sel) => (await p.locator(sel).count() ? p.locator(sel).boundingBox() : null), b1 = await bb('#ein-bib'), l = await bb('#ein-ersetzen'); ok(b1 && l && l.y > b1.y && l.height < b1.height, 'der Textlink steht unten und ist kleiner als die Knöpfe', JSON.stringify([b1, l])); }
    await ohneJson(p, '.fenster', 'Einlese-Fenster: kein „json“ im sichtbaren Text (auch nicht der Dateiname)');
    await p.click('#ein-ab'); await warte(400);
    inh = await ordnerInhalt(p);
    ok(await getraenke(p) === n0 && !inh[B + 'Klassiker.json'], 'Abbrechen ändert nichts (keine Getränke, kein Buch)');

    await datei(p, 'Klassiker.json', KLASSIKER); await fensterDa(p); await p.click('#ein-bib');
    ok(await bisNode(async () => anzahl((inh = await ordnerInhalt(p))[B + 'Klassiker.json']) === 3, 8000), 'Bibliothek: Bibliothek/Klassiker.json mit 3 Getränken', Object.keys(inh).join(', '));
    ok(await bis(p, () => /„Klassiker“ liegt jetzt in der Bibliothek · 3 Getränke/.test(document.querySelector('.mxtoast')?.innerText || '')), 'Meldung nennt das neue Buch', await toast(p));
    ok(!/json/i.test(await toast(p)), 'die Meldung ohne „json“', await toast(p));
    ok(await getraenke(p) === n0, 'die offenen Getränke bleiben, wie sie sind', String(await getraenke(p)));
    await bibAuf(p);
    ok(await bis(p, () => document.querySelector('.fl-leiste .bib-b[aria-current]')?.textContent === 'Bar' && [...document.querySelectorAll('.fl-leiste .bib-b')].some((b) => b.textContent === 'Klassiker')), '„Klassiker“ steht in der Bibliothek, „Bar“ bleibt offen', (await p.locator('.fl-leiste .bib-b').allInnerTexts()).join(' | '));
    ok(anzahl(inh[B + 'Bar.json']) === t0, '„Bar.json“ ist unverändert', String(anzahl(inh[B + 'Bar.json'])));
    { const t = JSON.parse(inh[B + 'Klassiker.json'] || '{}'); ok(t.version === 10 && Array.isArray(t.folders) && t.kategorienZustand && t.recipes?.[0]?.name === 'Mojito Probe', 'das neue Buch steht im Format dieser App (wie jedes Buch der Bibliothek)', JSON.stringify(Object.keys(t))); }

    const vorher = inh[B + 'Klassiker.json'];
    await datei(p, 'Klassiker.json', KLASSIKER); await fensterDa(p);
    ok((await txt(p, '#ein-da')).includes('Das neue Buch heißt „Klassiker (2)“') && (await txt(p, '#ein-bib-hin')).includes('„Klassiker (2)“'), 'Doppelname: „Klassiker (2)“ wird vorgeschlagen', await txt(p, '#ein-da'));
    await p.click('#ein-bib');
    ok(await bisNode(async () => anzahl((inh = await ordnerInhalt(p))[B + 'Klassiker (2).json']) === 3, 8000) && inh[B + 'Klassiker.json'] === vorher, '„Klassiker (2).json“ angelegt, „Klassiker.json“ nicht überschrieben', Object.keys(inh).filter((x) => x.startsWith(B)).join(' | '));

    await datei(p, 'Klassiker.json', KLASSIKER); await fensterDa(p); await p.click('#ein-dazu');
    ok(await bis(p, () => /3 Getränke hinzugefügt/.test(document.querySelector('.mxtoast')?.innerText || '')), 'Dazunehmen: 3 Getränke hinzugefügt', await toast(p));
    await doppelZu(p);
    ok(await bisNode(async () => (await getraenke(p)) === n0 + 3, 4000), 'die drei sind dazugekommen', String(await getraenke(p)));
    const n1 = n0 + 3;

    await datei(p, 'Klassiker.json', KLASSIKER); await fensterDa(p); await p.click('#ein-ersetzen');
    ok(await bis(p, () => document.querySelector('#ein-rueckfrage')), 'der Textlink führt in die Rückfrage');
    ok((await txt(p, '#ein-rueckfrage')).includes(`Die ${n1} Getränke in „Bar“ werden durch die 3 aus der Datei ersetzt`), 'die Rückfrage nennt Zahl und Buch', await txt(p, '#ein-rueckfrage'));
    await p.click('.fenster [data-a=fenster-zu]'); await warte(400);
    ok(await getraenke(p) === n1, 'Abbrechen in der Rückfrage ersetzt nichts');
    await datei(p, 'Klassiker.json', KLASSIKER); await fensterDa(p); await p.click('#ein-ersetzen'); await bis(p, () => document.querySelector('#ein-rueckfrage')); await p.click('.fenster [data-a=fenster-ja]');
    ok(await bis(p, () => /Ersetzt: 3 Getränke/.test(document.querySelector('.mxtoast')?.innerText || '')) && await bisNode(async () => (await getraenke(p)) === 3, 4000), 'Ersetzen geht nicht verloren: nach „Ersetzen“ 3 Getränke', await toast(p));

    await legeAb(p, S + 'Sommer 2026-12-01 10-00.json', sicherung(['Hugo Probe', 'Aperol Probe']));
    await sichernAuf(p); await p.click('.ezeile[data-a=einspielen]');
    if (await bis(p, () => document.querySelector('[data-a=to-lesen][data-name^="Sommer"]'))) await p.click('[data-a=to-lesen][data-name^="Sommer"]'); else ok(false, 'Tresor-Liste zeigt die Sicherung', 'fehlt');
    ok(await fensterDa(p) && (await txt(p, '#ein-titel')).includes('„Sommer“ einlesen – 2 Getränke'), 'Tresor-Liste: dasselbe Fenster', await txt(p, '#ein-titel'));
    await p.click('#ein-ab'); await warte(300);

    const einzel = JSON.stringify({ ...JSON.parse(sicherung(['Einzelstück Probe'])), einzeln: true });
    await datei(p, 'Einzelstück Probe.json', einzel);
    ok(await bis(p, () => document.querySelector('#datei-inhalt')) && await p.locator('#ein-titel').count() === 0, 'eine Einzeldatei geht den bisherigen Weg');
    await p.click('.fenster [data-a=fenster-zu]'); await warte(300);
    await legeAb(p, 'Mein Mixarium/Getränke/Einzelstück Probe.json', einzel);
    await sichernAuf(p); await p.click('.ezeile[data-a=einspielen]');
    if (await bis(p, () => document.querySelector('[data-a=to-lesen][data-name^="Einzelstück"]'))) await p.click('[data-a=to-lesen][data-name^="Einzelstück"]'); else ok(false, 'Tresor-Liste zeigt das einzelne Getränk', 'fehlt');
    ok(await bis(p, () => document.querySelector('#datei-name')) && (await txt(p, '#datei-name')).includes('Einzelstück Probe'), 'Tresor-Liste, einzelnes Getränk: der bisherige Weg mit Namen', await txt(p, '#datei-name'));
    await ohneJson(p, '.fenster', 'alter Weg: kein „json“ im sichtbaren Text');
    await p.click('.fenster [data-a=fenster-zu]'); await warte(300);

    await legeAb(p, B + 'Selbst gelegt.json', sicherung(['Hefebowle Probe']));
    await bibZu(p); await bibAuf(p);
    ok(await bis(p, () => [...document.querySelectorAll('.fl-leiste .bib-b')].some((b) => b.textContent === 'Selbst gelegt')), 'eine JSON, die man selbst in Bibliothek/ legt, erscheint als Buch');
    ok(await bisNode(async () => kopienDa(await ordnerInhalt(p)) >= 1, 25000), 'Selbst-Riegel: im Ordner liegt mindestens eine Sicherheitskopie');
    await legeAb(p, B + 'Bar (kopie) 2026-12-08 10-15.json', sicherung(['Kopie Probe']));
    await legeAb(p, B + 'Mein Mixarium 2026-12-01 08-00 (auto).json', sicherung(['Auto Probe']));
    await bibZu(p); await bibAuf(p); await bis(p, () => [...document.querySelectorAll('.fl-leiste .bib-b')].some((b) => b.textContent === 'Selbst gelegt'));
    ok(!(await p.locator('.fl-leiste .bib-b').allInnerTexts()).some((x) => /kopie|\(auto\)/i.test(x)), 'eine Sicherheitskopie oder automatische Sicherung erscheint nie als Buch, auch nicht in Bibliothek/', (await p.locator('.fl-leiste .bib-b').allInnerTexts()).join(' | '));
    await ohneJson(p, '.fl-leiste .bib-inhalt', 'Bibliothek in der Navi: kein „json“ im sichtbaren Text');
    /* Fenster „Neues Buch“ und „Umbenennen“ (Klaus 21.12.2026: straffen, Mikrofon) */
    await p.click('.fl-leiste [data-a=bib-neu]');
    ok(await p.locator('.fenster #bib-name').count() === 1 && !/(^|\n)\s*Name\s*($|\n)/.test(await txt(p, '.fenster')) && await p.locator('.fenster label:has(#bib-name)').count() === 0, 'Neues Buch: keine Beschriftung „Name“ vor dem Feld');
    ok((await p.locator('#bib-name').getAttribute('aria-label')) === 'Name des Buches', 'Neues Buch: das Feld heißt für Vorleser „Name des Buches“');
    ok(await p.locator('.fenster .bib-feld .mikro[data-ziel="#bib-name"]').count() === 1, 'Neues Buch: Mikrofon im Feld');
    ok(await p.evaluate(() => { const f = document.querySelector('#bib-name').getBoundingClientRect(), w = document.querySelector('.fenster').getBoundingClientRect(), m = document.querySelector('.fenster .bib-feld .mikro')?.getBoundingClientRect(); return !!m && f.width >= w.width - 60 && m.left >= f.left && m.right <= f.right && m.top >= f.top && m.bottom <= f.bottom; }), 'Neues Buch: Feld volle Breite, Mikrofon im Feld rechts');
    await ohneJson(p, '.fenster', 'Neues Buch: kein „json“');
    await p.click('.fenster [data-a=fenster-zu]'); await warte(200);
    await bibAuf(p); await p.click('.fl-leiste .bib-b:text-is("Klassiker")'); await klick(p, '.fenster [data-a=bib-umbenennen]', 'Umbenennen-Knopf');
    ok(await p.locator('.fenster .bib-feld .mikro[data-ziel="#bib-umname"]').count() === 1 && await p.locator('.fenster label:has(#bib-umname)').count() === 0, 'Umbenennen: Feld ohne Beschriftung, mit Mikrofon');
    ok((await txt(p, '.fenster .bib-fkopf')).includes('„Klassiker“ umbenennen'), 'Umbenennen: Kopf „„Klassiker“ umbenennen“', await txt(p, '.fenster .bib-fkopf'));
    await p.click('.fenster [data-a=fenster-zu]'); await warte(200);

    /* Neustart: dasselbe Buch offen, dieselben Getränke, kein leeres Buch von selbst */
    await bisNode(async () => anzahl((await ordnerInhalt(p))[B + 'Bar.json']) === 3, 20000);
    const vorNeu = Object.keys(await ordnerInhalt(p)).filter((x) => x.startsWith(B)).sort().join('|'), kVor = await getraenke(p);
    await p.reload(); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(1500); await bibAuf(p);
    ok(await bis(p, () => document.querySelector('.fl-leiste .bib-b[aria-current]')?.textContent === 'Bar'), 'Neustart: „Bar“ ist wieder offen');
    ok(await getraenke(p) === kVor && kVor === 3, 'Neustart: dieselben Getränke', `${await getraenke(p)} statt ${kVor}`);
    await warte(1500);
    ok(Object.keys(await ordnerInhalt(p)).filter((x) => x.startsWith(B)).sort().join('|') === vorNeu, 'Neustart: kein leeres Buch von selbst', Object.keys(await ordnerInhalt(p)).filter((x) => x.startsWith(B)).join('|'));
    await k.close(); }

  console.log('B · 360 px, kein Buch offen');
  { const { p, k } = await geraet({ breite: 360 });
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
    await datei(p, 'Klassiker.json', KLASSIKER);
    ok(await bis(p, () => document.querySelector('#datei-inhalt')) && await p.locator('#ein-titel').count() === 0, 'Computer-Browser, Ordner noch nicht gewählt: der bisherige Weg');
    await p.click('.fenster [data-a=fenster-zu]'); await warte(300);
    await bibAuf(p); await p.click('.fl-leiste .bib-inhalt [data-a=bib-ordner]'); await p.click('.fenster [data-a=fenster-ja]'); await warte(500);
    await datei(p, 'Klassiker.json', KLASSIKER); await fensterDa(p);
    ok((await txt(p, '#ein-dazu')).includes('Zu meinen Getränken dazunehmen'), 'ohne offenes Buch: „Zu meinen Getränken dazunehmen“', await txt(p, '#ein-dazu'));
    ok((await txt(p, '#ein-bib-hin')).includes('Deine Getränke bleiben, wie sie sind'), 'und „Deine Getränke bleiben, wie sie sind“', await txt(p, '#ein-bib-hin'));
    ok((await txt(p, '#ein-titel')) === '„Klassiker“ einlesen – 3 Getränke', '360 px: Kopf ohne „Bibliothek · “', await txt(p, '#ein-titel'));
    ok(await quer(p), '360 px: nichts läuft quer');
    await bild(p, 'einlesen-360.png');
    await p.click('#ein-ab'); await warte(300); await bibAuf(p); await p.click('.fl-leiste [data-a=bib-neu]');
    ok((await txt(p, '.fenster .bib-fkopf')) === 'Neues Buch', '360 px: Kopf nur „Neues Buch“', await txt(p, '.fenster .bib-fkopf'));
    ok(await quer(p), '360 px: Neues Buch läuft nicht quer');
    await bild(p, 'neues-buch-360.png');
    await p.click('.fenster [data-a=fenster-zu]'); await warte(200);
    await k.close(); }

  console.log('E · breiter Schirm');
  { const { p, k } = await geraet({ breite: 1280 });
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
    await bibAuf(p, '.nav'); await p.click('.nav [data-a=bib-ordner]'); await p.click('.fenster [data-a=fenster-ja]'); await warte(500);
    await datei(p, 'Klassiker 2026-12-07 14-30 (auto).json', KLASSIKER);
    ok(await fensterDa(p) && (await txt(p, '#ein-titel')).includes('„Klassiker“ einlesen – 3 Getränke'), '1280 px: das Fenster steht da');
    { const f = await p.locator('.fenster').boundingBox(); ok(f && f.width <= 700, '1280 px: das Fenster bleibt schmal', JSON.stringify(f)); }
    await bild(p, 'einlesen-1280.png');
    const einzeilig = (sel) => p.evaluate((sel) => { const h = document.querySelector(sel); if (!h) return false; const sp = h.querySelector(':scope>span'); const lh = parseFloat(getComputedStyle(sp).lineHeight) || 24; return sp.getBoundingClientRect().height < lh * 1.6 && !h.querySelector('small') && sp.scrollWidth <= sp.clientWidth + 1; }, sel);
    ok(await einzeilig('#ein-titel') && (await txt(p, '#ein-titel')).startsWith('Bibliothek · „Klassiker“ einlesen'), '1280 px: Kopf „Bibliothek · „Klassiker“ einlesen – 3 Getränke“ in einer Zeile', await txt(p, '#ein-titel'));
    await p.click('#ein-ab'); await warte(300);
    await bibAuf(p, '.nav'); await p.click('.nav [data-a=bib-neu]');
    ok(await einzeilig('.fenster .bib-fkopf') && (await txt(p, '.fenster .bib-fkopf')) === 'Bibliothek · Neues Buch', '1280 px: Kopf „Bibliothek · Neues Buch“ in einer Zeile', await txt(p, '.fenster .bib-fkopf'));
    await bild(p, 'neues-buch-1280.png');
    await p.click('.fenster [data-a=fenster-zu]'); await warte(200);
    await k.close(); }

  console.log('C · Handy-Browser ohne Ordnerwahl');
  { const { p, k } = await geraet({ picker: false });
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
    await datei(p, 'Klassiker.json', KLASSIKER);
    ok(await bis(p, () => document.querySelector('#datei-inhalt')) && await p.locator('#ein-titel').count() === 0, 'ohne Tresor-Ordner: kein neues Fenster, der bisherige Weg');
    ok(!/json/i.test(await txt(p, '.fenster')), 'auch dort kein „json“', await txt(p, '.fenster'));
    await k.close(); }

  console.log('D · APK mit gestellter Brücke („Öffnen mit“)');
  { const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 420, height: 860 }, serviceWorkers: 'block' });
    await k.addInitScript((text) => {
      const dateien = (window.__dateien = {}); let eingang = { name: 'Klassiker.json', text };
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { App: { getLaunchUrl: async () => undefined, addListener: () => ({ remove() {} }) } }, nativePromise: async (pl, m, o = {}) => {
        if (pl === 'AppDatei') { if (m === 'eingang') { const x = eingang; eingang = null; return x || {}; } return {}; }
        if (pl !== 'TresorOrdner') throw Object.assign(new Error('not implemented'), { code: 'UNIMPLEMENTED' });
        if (m === 'stand') return { gewaehlt: true, ort: 'Tresor' };
        if (m === 'liste') return { dateien: Object.keys(dateien).filter((x) => x.startsWith(o.ordner + '/') && !x.slice(o.ordner.length + 1).includes('/')).map((x) => ({ name: x.slice(o.ordner.length + 1), groesse: dateien[x].length, datum: 1 })) };
        if (m === 'lies') return dateien[o.pfad] == null ? {} : { text: dateien[o.pfad] };
        if (m === 'schreibe') { dateien[o.pfad] = o.text; return { ok: true }; }
        if (m === 'loesche') { const da = o.pfad in dateien; delete dateien[o.pfad]; return { geloescht: da }; }
        return {}; } };
    }, KLASSIKER);
    const p = await k.newPage(); p.on('pageerror', (e) => fehler.push(e.message)); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
    ok(await fensterDa(p), 'APK: „Öffnen mit“ → das Einlese-Fenster');
    if (await klick(p, '#ein-bib', 'APK: Knopf „In die Bibliothek übernehmen“')) ok(await bis(p, () => (window.__dateien['Mein Mixarium/Bibliothek/Klassiker.json'] || '').includes('Daiquiri Probe')), 'APK: Bibliothek/Klassiker.json über TresorOrdner geschrieben', await p.evaluate(() => Object.keys(window.__dateien).join(', ')));
    await k.close(); }

  ok(!fehler.length, 'keine Fehler auf der Seite', fehler.slice(0, 3).join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await ende();
