// Probe im echten Browser (Runde 4c, Klaus 22.12.2026, wie Mein Rezeptbuch 0.40.0, Kern 0.53.0) – drei Teile:
//  1 · Bedeutungssuche mit Schwelle: Modul 04 ist gestellt und antwortet mit den KOSINUSSEN, die mit dem echten Modell (multilingual-e5-small,
//      quantisiert, wie Modul 03) an den 13 Startgetränken gemessen wurden – mit genau den Suchtexten, die diese App an Modul 03 gibt
//      (tests/sinn_messwerte.json, Herkunft in CLAUDE.md). „Irgendwas mit Kaffee“ → Melya und Ingwer-Trunk oben (Ebi Tempura, Gyoza nicht),
//      darunter eingeklappt „Weniger passend · 10“; „passendes Getränk zu Gulasch“ → drei Getränke und der Hinweis auf „KI prüft“;
//      „Steuererklärung abgeben“ → oben ehrlich nichts, unten trotzdem die Rangfolge.
//  2 · Sinn-Suche nach einer Unterbrechung: Modul 03 ist gestellt (hängt / Fehler / gut je Ladung). Nach Verstecken und Zeigen wird eine hängende
//      Ladung verworfen und frisch geladen; der Wächter (globalThis.__semFrist) beendet sie auch ohne Sichtbarkeitswechsel; ein Fehler zeigt
//      „Erneut versuchen“; eingeschaltet ohne Frage bietet die Meldung „Erneut versuchen“.
//  3 · Vollbild am Handy (360 × 740): ⛶ nimmt auch den Griff der fliegenden Leiste weg (der Kopf fehlt dort schon); derselbe Knopf, Esc und die
//      Zurück-Geste holen alles zurück und bleiben beim Getränk; danach führt Zurück wie gewohnt aus dem Getränk.
// Aufruf: node tests/smoke_neu_sinn_vollbild.mjs   (NUR=1,2,3; am Gerät NICHT gemessen; das echte Modell läuft hier nicht im Browser)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { readFileSync } from 'node:fs'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), NUR = (process.env.NUR || '1,2,3').split(',');
const MESS = JSON.parse(readFileSync(join(WURZEL, 'tests/sinn_messwerte.json'), 'utf8'));
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
let beendet = false;
const schluss = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await schluss(); });

/* Gestelltes Modul 04: queryLocal ab dem Boden 0,80 wie das echte, match() für die Rangfolge unten; die Vektoren aus dem gestellten Modul 03 tragen im
   ersten Wert die Nummer des Textes (window.__texte / __fragen). */
const M04 = `(function (g) { var MESS = ${JSON.stringify(MESS)};
  function kos(frage, text) { var l = MESS[String(frage).toLowerCase()] || [], best = null; l.forEach(function (x) { if (String(text).indexOf(x.l) === 0 && (!best || x.l.length > best.l.length)) best = x; }); return best ? best.c : 0.7; }
  function antwort(text, corpus) { var l = (MESS[String(text).toLowerCase()] || []).filter(function (x) { return x.c >= 0.80; }); return l.map(function (x) { var c = corpus.find(function (e) { return e.label === x.l; }); return c ? { label: c.label, score: x.c, anchorId: c.anchorId, bm25: 0 } : null; }).filter(Boolean); }
  g.SbkimMatch = { queryLocal: function (t, k, o) { return Promise.resolve(antwort(t, o.corpus).slice(0, k)); },
    queryLocalMulti: function (q, k, o) { return Promise.resolve(antwort(q[0], o.corpus).slice(0, k)); },
    match: function (q, p) { return kos(g.__fragen[-q[0] - 1], g.__texte[p[0] - 1]); },
    parseExclusions: function () { return null; }, applyExclusions: function (c) { return c.slice(); }, expandQuerySimple: function (t) { return [t]; } }; })(window);`;
const M03 = (art) => `(function (g) { g.__lad = (g.__lad || []).concat(['${art}']);
  var init = function () { ${art === 'gut' ? 'return Promise.resolve();' : art === 'fehler' ? 'return Promise.reject(new Error("gestellt"));' : 'return new Promise(function () {});'} };
  g.SbkimEmbedding = { init: init, isReady: function () { return ${art === 'gut'}; }, embedPassage: function (t) { g.__texte = g.__texte || []; g.__texte.push(t); var v = new Float32Array(384); v[0] = g.__texte.length; return Promise.resolve(v); },
    embedQuery: function (t) { g.__fragen = g.__fragen || []; g.__fragen.push(t); var v = new Float32Array(384); v[0] = -g.__fragen.length; return Promise.resolve(v); } }; })(window);`;

async function seite({ breite = 412, hoehe = 900, folge = ['gut'], frist = 0, sinn = true } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: hoehe }, serviceWorkers: 'block', hasTouch: breite < 1000 });
  if (frist) await k.addInitScript((f) => { globalThis.__semFrist = f; }, frist);
  const p = await k.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  let n = 0;
  await p.route(/\/sbkim\/03_embedding\.js/, (r) => { const art = folge[n] || 'gut'; n++; r.fulfill({ status: 200, contentType: 'text/javascript', body: M03(art) }); });
  await p.route(/\/sbkim\/04_match\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: M04 }));
  await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(700);
  if (sinn) await p.evaluate(() => { window.__mixarium.einstellungen.sinn = true; window.__mixarium.zeichne(); });
  return p;
}
const frage = async (p, t) => { await p.fill('#suche', ''); await p.fill('#suche', t); };
const treffer = (p) => p.evaluate(() => [...document.querySelectorAll('#sinn-treffer .karte')].map((e) => (e.querySelector('h3, strong, .titel, .name') || e).textContent.trim()));
const weniger = (p) => p.evaluate(() => { const d = document.getElementById('sinn-weniger'); return { offen: d ? d.open : null, titel: d?.querySelector('summary')?.textContent.trim() || '', namen: d ? [...d.querySelectorAll('.karte')].map((e) => (e.querySelector('h3, strong, .titel, .name') || e).textContent.trim()) : [] }; });
const status = (p) => p.evaluate(() => document.getElementById('sinn-status')?.textContent.trim() || '');
async function warteAuf(p, fn, ms = 8000) { const bis = Date.now() + ms; while (Date.now() < bis) { if (await p.evaluate(fn)) return true; await warte(150); } return false; }

try {
  if (NUR.includes('1')) {
    console.log('1 · Bedeutungssuche mit Schwelle (gemessene Kosinusse des echten Modells, Suchtexte dieser App)');
    const p = await seite();
    await frage(p, 'Irgendwas mit Kaffee'); await warteAuf(p, () => /nach Bedeutung|nichts gefunden/.test(document.getElementById('sinn-status')?.textContent || ''));
    let t = await treffer(p);
    ok(t.length === 2 && t.some((x) => x.startsWith('Melya')) && t.some((x) => x.startsWith('Heißer Ingwer')), '„Irgendwas mit Kaffee“: Melya und Ingwer-Trunk oben, zwei Treffer statt zwölf', JSON.stringify(t));
    ok(!t.some((x) => /Ebi Tempura|Gyoza/.test(x)), '„Irgendwas mit Kaffee“: Ebi Tempura und Gyoza stehen nicht oben', JSON.stringify(t));
    ok(/2 nach Bedeutung · 10 weniger passend/.test(await status(p)), 'die Statuszeile nennt beides: 2 nach Bedeutung · 10 weniger passend', await status(p));
    let w = await weniger(p);
    ok(w.offen === false && w.namen.length === 10 && /Weniger passend · 10/.test(w.titel), 'darunter eingeklappt „Weniger passend · 10“', JSON.stringify(w));
    ok(w.namen[0]?.startsWith('Frucht-Shake') && !w.namen.some((x) => x.startsWith('Melya')), 'unten in Rangfolge, ohne die Treffer von oben', JSON.stringify(w.namen));
    ok(!(await p.locator('#sinn-passt').count()), 'keine „passt zu“-Frage: kein Hinweis auf „KI prüft“');
    await frage(p, 'passendes Getränk zu Gulasch'); await warteAuf(p, () => /3 nach Bedeutung/.test(document.getElementById('sinn-status')?.textContent || ''));
    t = await treffer(p);
    ok(t.length === 3 && ['Frucht-Shake', 'Würziger Pfirsich-Punsch', 'Tropical-Sunrise-Bowle'].every((n) => t.some((x) => x.startsWith(n))), '„passendes Getränk zu Gulasch“: drei Getränke statt neun', JSON.stringify(t));
    ok(await p.locator('#sinn-passt').isVisible(), 'unter den Treffern steht der Hinweis, dass „KI prüft“ so etwas beurteilen kann', await p.evaluate(() => document.getElementById('sinn-passt')?.textContent || 'fehlt'));
    await frage(p, 'Steuererklärung abgeben'); await warteAuf(p, () => /Auch nach Bedeutung nichts gefunden/.test(document.getElementById('sinn-status')?.textContent || ''));
    w = await weniger(p);
    ok((await treffer(p)).length === 0 && w.namen.length === 12 && /Auch nach Bedeutung nichts gefunden · 12 weniger passend/.test(await status(p)), 'Fremdes: oben ehrlich nichts, unten trotzdem die Rangfolge (12, eingeklappt)', JSON.stringify({ st: await status(p), w }));
    if (w.namen.length) { await p.click('#sinn-weniger summary'); const sicht = await p.evaluate(() => { const k = document.querySelector('#sinn-weniger .karte'); return k ? k.getBoundingClientRect().height > 0 : false; });
      ok(sicht, 'aufgeklappt sind die weniger passenden Getränke zu sehen'); }
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
  }
  if (NUR.includes('2')) {
    console.log('2 · Sinn-Suche nach einer Unterbrechung');
    let p = await seite({ folge: ['haengt', 'gut'] });
    await frage(p, 'Irgendwas mit Kaffee'); await warte(1500);
    ok((await treffer(p)).length === 0 && (await p.evaluate(() => window.__lad)).join() === 'haengt', 'Selbst-Riegel: die erste Ladung hängt, noch keine Treffer', JSON.stringify(await p.evaluate(() => window.__lad)));
    const sicht = (z) => p.evaluate((z) => { Object.defineProperty(document, 'visibilityState', { value: z, configurable: true }); Object.defineProperty(document, 'hidden', { value: z === 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, z);
    await sicht('hidden'); await warte(300); await sicht('visible');
    ok(await warteAuf(p, () => document.querySelectorAll('#sinn-treffer .karte').length === 2, 12000), 'nach dem Wieder-Zeigen wird die hängende Ladung verworfen, der zweite Versuch bringt die Treffer', JSON.stringify({ lad: await p.evaluate(() => window.__lad), status: await status(p) }));
    ok((await p.evaluate(() => window.__lad)).length === 2, 'Modul 03 wurde dafür genau einmal frisch geladen', JSON.stringify(await p.evaluate(() => window.__lad)));
    await p.context().close();
    p = await seite({ folge: ['haengt', 'gut'], frist: 1500 });
    await frage(p, 'Irgendwas mit Kaffee');
    ok(await warteAuf(p, () => document.querySelectorAll('#sinn-treffer .karte').length === 2, 10000), 'der Wächter beendet eine hängende Ladung nach der Frist ohne Fortschritt, der zweite Versuch gelingt', JSON.stringify({ lad: await p.evaluate(() => window.__lad), status: await status(p) }));
    await p.context().close();
    p = await seite({ folge: ['fehler', 'gut'] });
    await frage(p, 'Irgendwas mit Kaffee');
    const knopf = await warteAuf(p, () => !!document.querySelector('#sinn-status [data-a="sinn-erneut"]'), 8000);
    ok(knopf, 'nach einem Fehler steht in der Statuszeile „Erneut versuchen“', await status(p));
    if (knopf) { await p.click('#sinn-status [data-a="sinn-erneut"]');
      ok(await warteAuf(p, () => document.querySelectorAll('#sinn-treffer .karte').length === 2, 8000), '„Erneut versuchen“ bringt die Treffer', JSON.stringify({ lad: await p.evaluate(() => window.__lad), status: await status(p) })); }
    await p.context().close();
    p = await seite({ folge: ['fehler', 'gut'], sinn: false });
    await p.click('.suchfeld [data-a="sinn"]'); await warte(300);   /* ✦ im Suchfeld, ohne Frage darin */
    const ja = p.locator('.fenster button', { hasText: 'Einschalten' }).first(); if (await ja.count()) await ja.click(); await warte(1500);
    const meld = await p.evaluate(() => document.querySelector('.mxtoast')?.textContent || '');
    ok(/nicht laden/.test(meld) && await p.locator('.mxtoast [data-a="toast-tun"]').count() === 1, 'eingeschaltet ohne Frage: die Meldung „ließ sich nicht laden“ bietet „Erneut versuchen“', meld);
    if (await p.locator('.mxtoast [data-a="toast-tun"]').count()) { await p.click('.mxtoast [data-a="toast-tun"]');
      ok(await warteAuf(p, () => /bereit/.test(document.querySelector('.mxtoast')?.textContent || ''), 6000), '„Erneut versuchen“: Sinn-Suche bereit', await p.evaluate(() => document.querySelector('.mxtoast')?.textContent || '')); }
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
  }
  if (NUR.includes('3')) {
    console.log('3 · Vollbild am Handy (360 × 740)');
    const p = await seite({ breite: 360, hoehe: 740, sinn: false });
    await p.locator('.karte').first().click(); await p.waitForSelector('.held-voll', { timeout: 8000 }); await warte(300);
    const lage = () => p.evaluate(() => { if (!window.__mixarium) return { weg: true }; const sicht = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0; const k = document.querySelector('.held-voll'), kr = k?.getBoundingClientRect();
      return { view: window.__mixarium.zustand.view, kopf: sicht(document.querySelector('.mx .kopf')), griff: sicht(document.querySelector('.mx .fl-leiste')), knopf: !!kr && document.elementFromPoint(kr.left + kr.width / 2, kr.top + kr.height / 2)?.closest('.held-voll') === k }; });
    const vor = await lage(); ok(vor.view === 'getraenk' && vor.griff && !vor.kopf, 'Selbst-Riegel: Getränk offen, der Griff ist da (einen Kopf gibt es hier ohnehin nicht)', JSON.stringify(vor));
    await p.click('.held-voll'); await warte(400); let an = await lage();
    ok(!an.griff && !an.kopf && an.knopf, 'Vollbild an: der Griff ist weg, ⛶ bleibt erreichbar', JSON.stringify(an));
    await p.click('.held-voll'); await warte(400); let aus = await lage();
    ok(aus.griff && aus.view === 'getraenk', 'derselbe Knopf: der Griff ist wieder da, das Getränk bleibt offen', JSON.stringify(aus));
    await p.click('.held-voll'); await warte(400); await p.goBack(); await warte(500); aus = await lage();
    ok(aus.griff && aus.view === 'getraenk', 'die Zurück-Geste beendet das Vollbild und bleibt beim Getränk', JSON.stringify(aus));
    await p.click('.held-voll'); await warte(400); await p.keyboard.press('Escape'); await warte(500); aus = await lage();
    ok(aus.griff && aus.view === 'getraenk', 'Esc beendet das Vollbild', JSON.stringify(aus));
    await p.goBack(); await warte(600); aus = await lage();
    ok(!aus.weg && aus.view === 'start', 'danach führt Zurück wie gewohnt aus dem Getränk (kein verbrauchter Schritt, die App bleibt offen)', JSON.stringify(aus));
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
    const b = await seite({ breite: 1280, hoehe: 800, sinn: false });
    await b.locator('.karte').first().click(); await b.waitForSelector('.held-voll'); await b.click('.held-voll'); await warte(400);
    ok(await b.evaluate(() => !!document.querySelector('.mx.fokus') && !document.querySelector('.mx .nav') && history.state && !history.state.fokus), 'am breiten Schirm bleibt es wie bisher (fokus ohne eigenen Verlaufsschritt)');
    await b.context().close();
  }
} catch (e) { rot++; console.log('  ✗ ROT: Absturz — ' + (e?.message || e)); }
await schluss();
