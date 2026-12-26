// Probe im echten Browser (Auftrag R7, Klaus 25.12.2026, wie Mein Rezeptbuch Draft #606): die Bedeutungssuche läuft auch, wenn die Wortsuche etwas findet.
//  1 · Modell geladen: „Mango“ findet 2 nach Wort, die Bedeutungssuche bringt 2 weitere (Bora Bora, Tropical Creamwave – gemessen mit dem echten Modell
//      an den Suchtexten dieser App, tests/sinn_messwerte.json) unter „Passt auch nach Bedeutung“. Nichts doppelt, „Weniger passend“ füllt auf (hier 9:
//      13 Getränke − 2 − 2), Statuszeile nennt beides; Worttreffer bleiben dieselben Elemente, Scrollposition bleibt. „Ananas“: 4 nach Wort, dazu Frucht-Shake.
//  2 · Modell NICHT geladen: mit Worttreffern kein Laden (init nicht gerufen, Modul 03 nicht geholt, kein „Modell lädt …“); ohne Worttreffer lädt es.
//  3 · Sinn-Suche aus: kein Laden, kein Bedeutungsteil.
// Aufruf: node tests/smoke_neu_sinn_wort.mjs   (NUR=1,2,3; am Gerät NICHT gemessen; das echte Modell läuft hier nicht im Browser)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { readFileSync } from 'node:fs'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), NUR = (process.env.NUR || '1,2,3,4').split(',');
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
  var init = function () { g.__init = (g.__init || 0) + 1; ${art === 'gut' ? 'return Promise.resolve();' : art === 'fehler' ? 'return Promise.reject(new Error("gestellt"));' : 'return new Promise(function () {});'} };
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

const namen = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel + ' .karte .txt strong')].map((e) => e.textContent.trim()), sel);
const ueberSinn = (p) => p.evaluate(() => document.getElementById('sinn-treffer')?.previousElementSibling?.querySelector('h3')?.textContent.trim() || '');

try {
  if (NUR.includes('1')) {
    console.log('1 · Modell geladen: Wort- und Bedeutungstreffer zusammen');
    const p = await seite({ hoehe: 420 });
    await frage(p, 'Irgendwas mit Kaffee'); await warteAuf(p, () => /nach Bedeutung/.test(document.getElementById('sinn-status')?.textContent || ''));
    ok((await p.evaluate(() => window.__init)) === 1, 'Selbst-Riegel: das Modell ist geladen (eine Frage ohne Worttreffer)', String(await p.evaluate(() => window.__init)));
    await frage(p, 'Mango'); await warte(120);
    const vorher = await p.evaluate(() => { const g = document.getElementById('wort-treffer'); if (!g) return null; g.firstElementChild.__marke = 'alt';
      /* das Mixarium scrollt in einem inneren Kasten, nicht im Fenster: den nächsten scrollenden Vorfahren nehmen */
      let k = g.parentElement; while (k && !(/(auto|scroll)/.test(getComputedStyle(k).overflowY) && k.scrollHeight > k.clientHeight)) k = k.parentElement;
      window.__roller = k || document.scrollingElement; window.__roller.scrollTop = 160;
      return { y: window.__roller.scrollTop, top: g.getBoundingClientRect().top, n: g.children.length, sinn: !!document.getElementById('sinn-treffer') }; });
    ok(vorher && vorher.n === 2 && !vorher.sinn, 'die Worttreffer stehen sofort da (2), noch vor der Bedeutungssuche', JSON.stringify(vorher));
    ok(vorher && vorher.y > 0, 'Selbst-Riegel: die Seite ist gescrollt (sonst misst „Scrollposition bleibt“ nichts)', JSON.stringify(vorher));
    const da = await warteAuf(p, () => document.querySelectorAll('#sinn-treffer .karte').length > 0);
    ok(da, 'danach kommen Bedeutungstreffer dazu, obwohl die Wortsuche etwas fand', await status(p));
    const wort = await namen(p, '#wort-treffer'), sinn = await namen(p, '#sinn-treffer'), wen = await p.evaluate(() => [...document.querySelectorAll('#sinn-weniger .karte .txt strong')].map((e) => e.textContent.trim()));
    ok(wort.length === 2 && wort.some((x) => x.startsWith('Tropische Kokostraum')) && wort.some((x) => x.startsWith('Tropical-Sunrise')), 'nach Wort: Tropische Kokostraum-Bowle und Tropical-Sunrise-Bowle', JSON.stringify(wort));
    ok(sinn.length === 2 && sinn.includes('Bora Bora') && sinn.includes('Tropical Creamwave'), 'nach Bedeutung dazu: Bora Bora und Tropical Creamwave (gemessen)', JSON.stringify(sinn));
    ok(!wort.some((x) => sinn.includes(x) || wen.includes(x)), 'nichts doppelt: kein Worttreffer steht oben oder unten bei der Bedeutung', JSON.stringify({ wort, sinn, wen }));
    /* ersetzt (R8, Klaus 26.12.2026): mit Worttreffern unten nur ab dem Boden 0,80, höchstens 5, Kosinus absteigend – nicht mehr aufgefüllt */
    const kosM = (n) => (MESS.mango.find((x) => x.l === n) || {}).c;
    ok(wen.length >= 1 && wen.length <= 5 && wen[0] === 'Melya' && wen.every((n) => kosM(n) >= 0.80) && wen.every((n, i) => i === 0 || kosM(wen[i - 1]) >= kosM(n)), '„Weniger passend“ mit Worttreffern: nur ab 0,80, höchstens 5, absteigend (Melya zuerst)', JSON.stringify(wen.map((n) => n + ' ' + kosM(n))));
    ok(/^Passt auch nach Bedeutung/.test(await ueberSinn(p)), 'die Überschrift heißt „Passt auch nach Bedeutung“', await ueberSinn(p));
    ok(new RegExp('2 nach Wort · 2 nach Bedeutung · ' + wen.length + ' weniger passend').test(await status(p)), 'die Statuszeile nennt beides: 2 nach Wort · 2 nach Bedeutung · n weniger passend', await status(p));
    const nachher = await p.evaluate(() => { const g = document.getElementById('wort-treffer'); return { y: window.__roller.scrollTop, top: g.getBoundingClientRect().top, marke: [...g.children].some((e) => e.__marke === 'alt') ? 'alt' : '' }; });
    ok(nachher.marke === 'alt', 'die Worttreffer sind dieselben Elemente (nicht neu gezeichnet)', JSON.stringify(nachher));
    ok(Math.abs(nachher.y - vorher.y) < 1 && Math.abs(nachher.top - vorher.top) < 1, 'die Liste springt nicht: Scrollposition und Lage der Worttreffer bleiben', JSON.stringify({ vorher, nachher }));
    await frage(p, 'Ananas'); await warteAuf(p, () => /4 nach Wort · /.test(document.getElementById('sinn-status')?.textContent || ''));
    const w2 = await namen(p, '#wort-treffer'), s2 = await namen(p, '#sinn-treffer');
    ok(w2.length === 4 && s2.length === 1 && s2[0] === 'Frucht-Shake' && /4 nach Wort · 1 nach Bedeutung/.test(await status(p)), '„Ananas“: 4 nach Wort, Frucht-Shake nach Bedeutung dazu', JSON.stringify({ w2, s2, st: await status(p) }));
    ok((await p.evaluate(() => (window.__lad || []).length)) === 1, 'Modul 03 wurde dafür nicht noch einmal geholt', JSON.stringify(await p.evaluate(() => window.__lad)));
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
  }
  if (NUR.includes('2')) {
    console.log('2 · Modell nicht geladen: mit Worttreffern kein Laden');
    const p = await seite();
    await p.evaluate(() => { window.__denkt = []; new MutationObserver(() => { const t = document.body.innerText; if (/Modell lädt|Sprachmodell wird geladen|vorbereitet/.test(t)) window.__denkt.push(1); }).observe(document.body, { subtree: true, childList: true, characterData: true }); });
    await frage(p, 'Mango'); await warte(1500);
    const z = await p.evaluate(() => ({ init: window.__init || 0, lad: window.__lad || [], denkt: window.__denkt.length, sinn: !!document.getElementById('sinn-treffer'), wort: document.querySelectorAll('#wort-treffer .karte').length, st: document.getElementById('sinn-status')?.textContent.trim() || '' }));
    ok(z.wort === 2, 'Selbst-Riegel: die Worttreffer stehen da', JSON.stringify(z));
    ok(z.init === 0 && z.lad.length === 0, 'mit Worttreffern und ohne geladenes Modell: init nicht gerufen, Modul 03 nicht geholt', JSON.stringify(z));
    ok(z.denkt === 0 && !z.st && !z.sinn, 'kein „Modell lädt …“, keine Statusmeldung, kein Bedeutungsteil', JSON.stringify(z));
    await frage(p, 'Irgendwas mit Kaffee');
    ok(await warteAuf(p, () => (window.__init || 0) === 1 && document.querySelectorAll('#sinn-treffer .karte').length === 2), 'ohne Worttreffer lädt das Modell wie bisher und bringt Treffer', JSON.stringify(await p.evaluate(() => ({ init: window.__init, st: document.getElementById('sinn-status')?.textContent }))));
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
  }
  if (NUR.includes('3')) {
    console.log('3 · Sinn-Suche aus');
    const p = await seite({ sinn: false });
    await frage(p, 'Mango'); await warte(1200);
    const z = await p.evaluate(() => ({ init: window.__init || 0, sinn: !!document.getElementById('sinn-treffer'), st: !!document.getElementById('sinn-status'), wort: document.querySelectorAll('#wort-treffer .karte').length }));
    ok(z.wort === 2 && z.init === 0 && !z.sinn && !z.st, 'Sinn-Suche aus: nur die Worttreffer, kein Laden, keine Statuszeile', JSON.stringify(z));
    await p.context().close();
  }
  if (NUR.includes('4')) {
    console.log('4 · „Nach Passung“ (Klaus 26.12.2026): Sinn-Suche an und Index da → Worttreffer nach Kosinus; Sinn-Suche aus → eigene Reihenfolge');
    const kos = (n) => (MESS.ananas.find((x) => n.startsWith(x.l)) || {}).c;
    const aus_ = await seite({ sinn: false });
    await frage(aus_, 'Ananas'); await warte(1200);
    const eigen = await namen(aus_, '#wort-treffer');
    ok(eigen.length >= 3, 'Selbst-Riegel: „Ananas“ hat mehrere Worttreffer', JSON.stringify(eigen));
    ok(!eigen.every((n, i) => i === 0 || kos(eigen[i - 1]) >= kos(n)), 'Selbst-Riegel: die eigene Reihenfolge ist NICHT schon nach Kosinus (sonst misst das Sortieren nichts)', JSON.stringify(eigen.map((n) => n + ' ' + kos(n))));
    await frage(aus_, ''); await frage(aus_, 'Ananas'); await warte(900);
    ok(JSON.stringify(await namen(aus_, '#wort-treffer')) === JSON.stringify(eigen), 'Sinn-Suche aus: die Folge bleibt die eigene', JSON.stringify(await namen(aus_, '#wort-treffer')));
    await aus_.context().close();
    const p = await seite({ hoehe: 420 });
    await frage(p, 'Irgendwas mit Kaffee'); await warteAuf(p, () => /nach Bedeutung/.test(document.getElementById('sinn-status')?.textContent || ''));
    await frage(p, 'Ananas'); await warte(100);
    const vor = await p.evaluate(() => { const g = document.getElementById('wort-treffer'); [...g.children].forEach((e) => { e.__marke = e.dataset.d; }); let k = g.parentElement; while (k && !(/(auto|scroll)/.test(getComputedStyle(k).overflowY) && k.scrollHeight > k.clientHeight)) k = k.parentElement; window.__roller = k || document.scrollingElement; window.__roller.scrollTop = 120; return { y: window.__roller.scrollTop, n: g.children.length }; });
    ok(JSON.stringify(await namen(p, '#wort-treffer')) === JSON.stringify(eigen), 'bevor die Bedeutungssuche fertig ist: die eigene Reihenfolge', JSON.stringify(await namen(p, '#wort-treffer')));
    await warteAuf(p, () => /nach Wort/.test(document.getElementById('sinn-status')?.textContent || ''));
    const neu = await namen(p, '#wort-treffer');
    ok(neu.length === eigen.length && neu.every((n, i) => i === 0 || kos(neu[i - 1]) >= kos(n)), 'danach: die Worttreffer stehen nach Kosinus absteigend', JSON.stringify(neu.map((n) => n + ' ' + kos(n))));
    ok(neu.slice(0, 4).map((n) => n.split(' ')[0]).join(',') === 'Bora,Tropical-Sunrise-Bowle,Tropical,Tropische', 'Bora Bora vor Sunrise vor Creamwave vor Kokostraum', JSON.stringify(neu));
    const nach = await p.evaluate(() => { const g = document.getElementById('wort-treffer'); return { y: window.__roller.scrollTop, gleich: [...g.children].every((e) => e.__marke === e.dataset.d) }; });
    ok(nach.gleich, 'dieselben Elemente, nur umgestellt (nicht neu gezeichnet)', JSON.stringify(nach));
    ok(Math.abs(nach.y - vor.y) < 1, 'die Scrollposition bleibt', JSON.stringify({ vor, nach }));
    await p.fill('#suche', 'Ananas '); await warte(60);   /* dieselbe Frage, neu gezeichnet – noch bevor die Suche erneut läuft */
    const neu2 = await namen(p, '#wort-treffer');
    ok(JSON.stringify(neu2) === JSON.stringify(neu), 'neu gezeichnet bei derselben Frage: gleich nach Passung, ohne zu warten', JSON.stringify(neu2));
    await p.locator('[data-a=sinn]:visible').first().click(); await warte(300);
    ok(JSON.stringify(await namen(p, '#wort-treffer')) === JSON.stringify(eigen), 'Sinn-Suche ausgeschaltet: wieder die eigene Reihenfolge', JSON.stringify(await namen(p, '#wort-treffer')));
    await p.context().close();
  }
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await schluss();
