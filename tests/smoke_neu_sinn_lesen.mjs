// Probe im echten Browser (Auftrag R8, Klaus 26.12.2026, wie Mein Rezeptbuch Draft #607; Befund an der Rezeptbuch-APK 0.43.0).
// Modul 03 und 04 sind gestellt (das echte Modell läuft hier nicht im Browser). Fünf Teile:
//  1 · embedPassage wirft IMMER: Meldung mit Zahl („Keines von 13 …“), kein „Sinn-Suche bereit“, „Erneut versuchen“ steht da; ebenso bei einer Suche.
//      Wirft es nur für einige (Suchtext mit „Mango“): „n von 13 Getränken konnten nicht gelesen werden“, die übrigen sind suchbar.
//  2 · embedPassage wirft nur mit gesetzter SBKIM_MODEL_ROOT: erst vom Gerät neu, dann die Frage „Neu aus dem Netz laden (ca. 120 MB)?“ (Ja/Abbrechen); beim Start keine Frage.
//      Hängt es auch nach dem Neuladen nur ohne Ordner: keine Frage (das Modell kommt dort ohnehin aus dem Netz).
//  3 · Start mit Sinn-Suche an und Modell im Cache des Browsers: der Inhalt wird gelesen, mit sichtbarem Fortschritt, ohne Abruf nach draußen.
//  4 · Start ohne Modell auf dem Gerät: kein Ladeversuch.
//  5 · Ein neues Getränk wird nach Sinn gefunden; nur das neue wird eingebettet.
//  6 · Aus und wieder an ohne Neuladen liest neu (Meldung mit Zahl); ein Index aus einem früheren Fehlschlag wird beim Einschalten neu gelesen.
//  7 · Jede Suche endet: hängt die Suche, steht nach der Frist eine Meldung mit „Erneut versuchen“ da, nie endlos „sucht nach Bedeutung …“.
//  8 · „passt zu …“: der Hinweis auf „KI prüft“ steht auch ohne Treffer nach Bedeutung da.
// Aufruf: node tests/smoke_neu_sinn_lesen.mjs   (NUR=1,2,3,4,5; am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), NUR = (process.env.NUR || '1,2,3,4,5,6,7,8,9,10').split(',');
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const schluss = async () => { await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await schluss(); });
/* Gestelltes Modul 04: „herbstliche süße“ trifft jedes Getränk, in dessen Suchtext „Quittenmus“ steht (0,86); sonst nichts. */
const M04 = `(function (g) {
  function antwort(t, corpus) { if (/hängt/.test(String(t))) return new Promise(function () {}); return /süße/.test(String(t)) ? corpus.filter(function (e) { return /Quittenmus/.test(e.text || ''); }).map(function (e) { return { label: e.label, score: 0.86, anchorId: e.anchorId, bm25: 0 }; }) : []; }
  g.SbkimMatch = { queryLocal: function (t, k, o) { var a = antwort(t, o.corpus); return a && a.then ? a : Promise.resolve(a.slice(0, k)); }, queryLocalMulti: function (q, k, o) { return Promise.resolve(antwort(q[0], o.corpus).slice(0, k)); },
    match: function () { return 0.7; }, parseExclusions: function () { return null; }, applyExclusions: function (c) { return c.slice(); }, expandQuerySimple: function (t) { return [t]; } }; })(window);`;
/* Gestelltes Modul 03. art: 'gut' | 'wirft' (immer) | 'teil' (Texte mit „Mango“) | 'ordner' (nur mit gesetzter SBKIM_MODEL_ROOT). ms: Dauer je Getränk. */
const M03 = (art, ms) => `(function (g) { g.__lad = (g.__lad || []).concat(['${art}']); var ladung = g.__lad.length;
  var bereit = false;
  g.SbkimEmbedding = { init: function () { g.__init = (g.__init || 0) + 1; bereit = true; try { new g.Worker(URL.createObjectURL(new Blob([''], { type: 'text/javascript' })), { type: 'module' }); } catch (e) {} return Promise.resolve(); }, isReady: function () { return bereit; },
    embedPassage: function (t) { if (('${art}' === 'haengt' && ladung === 1) || ('${art}' === 'haengt2' && ladung <= 2)) { g.__haengt = (g.__haengt || 0) + 1; return new Promise(function () {}); }
      return new Promise(function (gut, schlecht) { setTimeout(function () {
      var kaputt = '${art}' === 'wirft' || ('${art}' === 'schalter' && !!g.__kaputt) || ('${art}' === 'teil' && /Mango/.test(t)) || ('${art}' === 'ordner' && !!g.SBKIM_MODEL_ROOT);
      if (kaputt) { g.__fehl = (g.__fehl || 0) + 1; schlecht(new Error('gestellt: Modell kaputt')); return; }
      g.__texte = (g.__texte || []).concat([t]); var v = new Float32Array(384); v[0] = 1; gut(v); }, ${ms}); }); },
    embedQuery: function () { var v = new Float32Array(384); v[0] = 1; return Promise.resolve(v); } }; })(window);`;
/* Zeichnet jede Meldung (.mxtoast) und jede Zeile des Ladebalkens (#warten-zeile) mit. */
const MITSCHRIFT = () => { const mit = (id, k) => { const t = document.getElementById(id)?.textContent?.trim(); const l = (window[k] = window[k] || []); if (t && l[l.length - 1] !== t) l.push(t); };
  setInterval(() => { const t = document.querySelector('.mxtoast')?.textContent?.trim(); const l = (window.__toasts = window.__toasts || []); if (t && l[l.length - 1] !== t) l.push(t); mit('warten-zeile', '__zeilen'); }, 25); };
const CACHE_FUELLEN = `(async () => { const c = await caches.open('transformers-cache');
  for (const d of ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model_quantized.onnx']) await c.put('https://huggingface.co/Xenova/multilingual-e5-small/resolve/main/' + d, new Response('x')); })()`;

/** art: Modul 03; ordner: SBKIM_MODEL_ROOT vor dem Start gesetzt; sinn: Sinn-Suche an (über den Schalter, dann neu geladen); cache: Modell im Cache. */
async function seite({ art = 'gut', ms = 0, ordner = false, sinn = true, cache = false, vorher = null } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 412, height: 900 }, serviceWorkers: 'block', hasTouch: true });
  await k.addInitScript(MITSCHRIFT); await k.addInitScript(() => { const t0 = Worker.prototype.terminate; Worker.prototype.terminate = function () { window.__beendet = (window.__beendet || 0) + 1; return t0.call(this); }; });
  if (vorher) await k.addInitScript(vorher);
  if (ordner) await k.addInitScript(() => { globalThis.SBKIM_MODEL_ROOT = 'https://localhost/_modellablage/Bedeutungsmodelle/'; });
  const p = await k.newPage(); p.fehler = []; p.draussen = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  p.geholt = []; p.on('request', (q) => { if (/sinn-lesen\.mjs/.test(q.url())) p.geholt.push(q.url()); });
  await p.route(/^https?:\/\/(?!localhost)/, (r) => { p.draussen.push(r.request().url()); r.abort(); });
  await p.route(/\/sbkim\/03_embedding\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: sinn ? M03('gut', 0) : M03(art, ms) }));
  await p.route(/\/sbkim\/04_match\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: M04 }));
  await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(700);
  if (cache) await p.evaluate(CACHE_FUELLEN);
  if (sinn) {   /* einschalten (wird gespeichert), dann mit der gewünschten Art von Modul 03 neu laden */
    await einschalten(p); await warteAuf(p, () => window.__mixarium.einstellungen.sinn === true); await warte(800);
    /* das Einschalten hat schon gelesen und im Vektorspeicher abgelegt: leeren, damit der Start so beginnt, wie der Teil es verlangt */
    await p.evaluate(() => new Promise((ja) => { const d = indexedDB.deleteDatabase('KuechenKern-vektoren-mixarium'); d.onsuccess = d.onerror = d.onblocked = () => ja(); }));
    await p.unroute(/\/sbkim\/03_embedding\.js/); await p.route(/\/sbkim\/03_embedding\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: M03(art, ms) }));
    p.draussen.length = 0; await p.reload(); await p.waitForSelector('.karte', { timeout: 30000 });
  }
  return p;
}
const einschalten = async (p) => { await p.locator('[data-a=sinn]:visible').first().click(); await p.click('[data-a=fenster-ja]'); };
const frage = async (p, t) => { await p.fill('#suche', ''); await p.fill('#suche', t); };
const status = (p) => p.evaluate(() => document.getElementById('sinn-status')?.textContent.trim() || '');
const toasts = (p) => p.evaluate(() => window.__toasts || []);
const aus = async (p) => { await p.locator('[data-a=sinn]:visible').first().click(); await warte(300); };
async function warteAuf(p, fn, ms = 10000, arg) { const bis = Date.now() + ms; while (Date.now() < bis) { if (await p.evaluate(fn, arg)) return true; await warte(120); } return false; }

try {
  if (NUR.includes('1')) {
    console.log('1 · embedPassage wirft: kein stilles Scheitern');
    let p = await seite({ art: 'wirft', ms: 40, sinn: false });
    ok(p.geholt.length === 0, 'ohne Sinn-Suche wird neu/sinn-lesen.mjs beim Start nicht geladen', JSON.stringify(p.geholt));
    await einschalten(p);
    const kam = await warteAuf(p, () => (window.__toasts || []).some((t) => /Keines von \d+ Getränken konnte gelesen werden/.test(t)));
    const t = await toasts(p);
    ok(kam, 'Einschalten: die Meldung nennt die Zahl („Keines von 13 Getränken konnte gelesen werden“)', JSON.stringify(t));
    ok(t.some((x) => /Keines von 13 Getränken/.test(x) && /gestellt: Modell kaputt/.test(x)), 'die Meldung nennt die 13 Getränke und den Grund', JSON.stringify(t));
    ok(!t.some((x) => /Sinn-Suche bereit/.test(x)), 'kein „Sinn-Suche bereit“', JSON.stringify(t));
    ok(!/Neu aus dem Netz laden/.test(await p.evaluate(() => document.querySelector('.fenster')?.textContent || '')), 'ohne Ordner keine Frage nach dem Netz (das Modell kommt dort ohnehin aus dem Netz)');
    ok(!t.some((x) => /aus dem Netz geladen wird/.test(x)), 'ohne Ordner kein Angebot „Erneut versuchen fragt … Netz“ in der Meldung', JSON.stringify(t));
    ok(await p.evaluate(() => /Erneut versuchen/.test(document.querySelector('[data-a=toast-tun]')?.textContent || '')), 'die Meldung bietet „Erneut versuchen“');
    ok((await p.evaluate(() => window.__zeilen || [])).some((x) => /Sinn-Suche liest: \d+ von 13 Getränken · \d+ nicht lesbar/.test(x)), 'das Lesen ist sichtbar, auch wenn es scheitert („… von 13 · n nicht lesbar“)', JSON.stringify((await p.evaluate(() => window.__zeilen || [])).slice(-3)));
    const f1 = await p.evaluate(() => window.__fehl || 0);   /* das Einschalten las zweimal (einmal nach dem Neuladen vom Gerät) */
    await frage(p, 'herbstliche süße');
    ok(await warteAuf(p, (n) => (window.__fehl || 0) >= n + 13 && !/vorbereitet|liest|sucht/.test(document.getElementById('sinn-status')?.textContent || ''), 15000, f1), 'Selbst-Riegel: die Suche hat noch einmal gelesen und ist fertig', `${f1} → ${await p.evaluate(() => window.__fehl || 0)}`);
    await warte(300);
    ok(/Keines von 13 Getränken/.test(await status(p)) && await p.locator('#sinn-status [data-a=sinn-erneut]').count() === 1, 'bei einer Suche: Statuszeile mit Zahl und „Erneut versuchen“', await status(p));
    const vorher = await p.evaluate(() => window.__fehl || 0);
    await p.click('#sinn-status [data-a=sinn-erneut]');
    ok(await warteAuf(p, (n) => (window.__fehl || 0) >= n + 13, 10000, vorher), '„Erneut versuchen“ liest wirklich noch einmal', String(vorher) + ' → ' + await p.evaluate(() => window.__fehl || 0));
    await p.context().close();

    p = await seite({ art: 'teil', sinn: false });
    await einschalten(p);
    ok(await warteAuf(p, () => (window.__toasts || []).some((t) => /\d+ von 13 Getränken konnten nicht gelesen werden/.test(t))), 'scheitern einige: „n von 13 Getränken konnten nicht gelesen werden“', JSON.stringify(await toasts(p)));
    const n = await p.evaluate(() => window.__fehl || 0);
    ok(n > 0 && n < 13 && (await toasts(p)).some((t) => new RegExp('^' + n + ' von 13').test(t)), 'die Zahl stimmt (Getränke mit „Mango“)', `${n} · ${JSON.stringify(await toasts(p))}`);
    ok(!(await toasts(p)).some((x) => /Sinn-Suche bereit/.test(x)), 'auch dann kein „Sinn-Suche bereit“');
    await frage(p, 'herbstliche süße');
    ok(await warteAuf(p, () => (window.__fehl || 0) >= 2 * (window.__fehl1 = window.__fehl1 || window.__fehl) && / von 13 Getränken konnten/.test(document.getElementById('sinn-status')?.textContent || '')), 'die nächste Suche versucht die nicht lesbaren noch einmal und sagt es', `${n} → ${await p.evaluate(() => window.__fehl || 0)} · ${await status(p)}`);
    await p.context().close();
  }

  if (NUR.includes('2')) {
    console.log('2 · Modell aus dem Ordner kaputt: erst vom Gerät neu, dann fragen, ob aus dem Netz (ersetzt „einmal ohne Ordner aus dem Netz“)');
    let p = await seite({ art: 'ordner', sinn: false, ordner: true });
    await einschalten(p);
    const frage = await warteAuf(p, () => /Neu aus dem Netz laden \(ca\. 120 MB\)/.test(document.querySelector('.fenster')?.textContent || ''));
    const vor = await p.evaluate(() => ({ lad: window.__lad.length, root: globalThis.SBKIM_MODEL_ROOT ?? null, t: window.__toasts || [] }));
    ok(vor.t.some((x) => /vom Gerät neu geladen/.test(x)), 'zuerst: „Das Sprachmodell antwortet nicht – es wird vom Gerät neu geladen.“', JSON.stringify(vor.t));
    ok(vor.lad === 2 && vor.root !== null, 'vom Gerät: Modul 03 einmal frisch geladen, der Ordner bleibt die Quelle', JSON.stringify(vor));
    ok(frage, 'scheitert es wieder: die Frage „Neu aus dem Netz laden (ca. 120 MB)?“', await p.evaluate(() => document.querySelector('.fenster')?.textContent || ''));
    ok(p.draussen.length === 0, 'bis zur Antwort kein Abruf nach draußen', JSON.stringify(p.draussen.slice(0, 2)));
    await p.click('.fenster [data-a=fenster-ja]');
    const heil = await warteAuf(p, () => (window.__toasts || []).some((t) => /Sinn-Suche bereit/.test(t)));
    const z = await p.evaluate(() => ({ lad: window.__lad.length, texte: (window.__texte || []).length, root: globalThis.SBKIM_MODEL_ROOT ?? null }));
    ok(heil && z.lad === 3 && z.root === null && z.texte === 13, 'nach „Neu aus dem Netz laden“: ohne Ordner geladen, Korpus voll', JSON.stringify(z));
    await p.context().close();

    console.log('   … „Abbrechen“: nichts aus dem Netz, Meldung mit „Erneut versuchen“');
    p = await seite({ art: 'ordner', sinn: false, ordner: true });
    await einschalten(p);
    await warteAuf(p, () => !!document.querySelector('.fenster [data-a=fenster-ja]'));
    await p.click('.fenster [data-a=fenster-zu]');
    ok(await warteAuf(p, () => (window.__toasts || []).some((t) => /auf dem Gerät antwortet nicht/.test(t))), 'Meldung „Das Sprachmodell auf dem Gerät antwortet nicht …“', JSON.stringify(await toasts(p)));
    const ab = await p.evaluate(() => ({ lad: window.__lad.length, root: globalThis.SBKIM_MODEL_ROOT ?? null }));
    // Nach dem Fehler wird Modul 03 lokal neu eingebunden (frischNachFehler, ../sbkim/), damit „Erneut versuchen“ sauber beginnt – kein Netz.
    ok(ab.lad <= 3 && ab.root !== null && p.draussen.length === 0 && !(await p.$('.fenster [data-a=fenster-ja]')), 'nach „Abbrechen“: der Ordner bleibt die Quelle, kein Abruf nach draußen, keine zweite Frage', JSON.stringify(ab));
    await p.context().close();

    console.log('   … beim Start: vom Gerät ja, aus dem Netz nie, keine Frage');
    p = await seite({ art: 'ordner', ordner: true, cache: true });
    const kam = await warteAuf(p, () => (window.__toasts || []).some((t) => /„Erneut versuchen“ fragt/.test(t)), 15000);
    const st = await p.evaluate(() => ({ lad: window.__lad.length, fenster: !!document.querySelector('.fenster [data-a=fenster-ja]'), root: globalThis.SBKIM_MODEL_ROOT ?? null, t: window.__toasts || [] }));
    ok(kam, 'Start: Meldung „… „Erneut versuchen“ fragt, ob es neu aus dem Netz geladen wird“', JSON.stringify(st.t));
    ok(!st.fenster && st.root !== null && p.draussen.length === 0, 'Start: keine Frage, nichts aus dem Netz', JSON.stringify(st));
    await p.click('[data-a=toast-tun]');
    ok(await warteAuf(p, () => !!document.querySelector('.fenster [data-a=fenster-ja]')), 'nach „Erneut versuchen“: jetzt kommt die Frage');
    await p.click('.fenster [data-a=fenster-ja]');
    ok(await warteAuf(p, () => (window.__toasts || []).some((t) => /Sinn-Suche bereit/.test(t)) && (window.__texte || []).length === 13), 'nach „Neu aus dem Netz laden“: Korpus voll', JSON.stringify(await p.evaluate(() => ({ lad: window.__lad, n: (window.__texte || []).length }))));
    await p.context().close();
  }

  if (NUR.includes('3') || NUR.includes('5')) {
    console.log('3 · Start mit Sinn-Suche an und Modell im Cache: der Inhalt wird gelesen');
    const p = await seite({ art: 'gut', ms: 40, cache: true });
    const fertig = await warteAuf(p, () => (window.__toasts || []).some((t) => /Sinn-Suche bereit · 13 Getränke gelesen/.test(t)), 20000);
    const z = await p.evaluate(() => ({ zeilen: window.__zeilen || [], init: window.__init || 0, texte: (window.__texte || []).length }));
    if (NUR.includes('3')) {
      ok(fertig, 'nach dem Start, ohne Tipp: „Sinn-Suche bereit · 13 Getränke gelesen“', JSON.stringify(await toasts(p)));
      ok(z.zeilen.some((x) => /Sinn-Suche liest: \d+ von 13 Getränken/.test(x)) && z.zeilen.filter((x) => /liest: \d+ von 13/.test(x)).length >= 3, 'der Fortschritt ist sichtbar („Sinn-Suche liest: x von 13 Getränken“, mehrfach)', JSON.stringify(z.zeilen.slice(0, 4)));
      ok(z.init === 1 && z.texte === 13, 'das Modell wird gestartet und alle 13 gelesen', JSON.stringify({ init: z.init, texte: z.texte }));
      ok(p.draussen.length === 0, 'kein Abruf nach draußen (kein Download)', JSON.stringify(p.draussen.slice(0, 3)));
      ok(!p.fehler.length, 'keine Seitenfehler', JSON.stringify(p.fehler));
    }
    if (NUR.includes('5')) {
      console.log('5 · ein neues Getränk wird nach Sinn gefunden');
      const vorher = z.texte;
      await p.evaluate(() => { const A = window.__mixarium.sammlung, v = A.getraenke.find((r) => r.name); A.getraenke.push({ ...JSON.parse(JSON.stringify(v)), uid: 'neu-herbst', id: undefined, name: 'Omas Herbstschnitte', ings: [{ name: 'Quittenmus', menge: '200', einheit: 'g' }], flavors: [] }); window.__mixarium.zeichne(); });
      ok(await p.evaluate(() => window.__mixarium.sammlung.getraenke.some((r) => r.name === 'Omas Herbstschnitte')), 'Selbst-Riegel: das neue Getränk ist im Bestand');
      await frage(p, 'herbstliche süße');
      const da = await warteAuf(p, () => /Omas Herbstschnitte/.test(document.getElementById('sinn-treffer')?.textContent || ''), 10000);
      ok(da, 'das neue Getränk steht unter den Treffern nach Bedeutung', JSON.stringify(await p.evaluate(() => ({ st: document.getElementById('sinn-status')?.textContent, tr: document.getElementById('sinn-treffer')?.textContent?.slice(0, 120) }))));
      const nach = await p.evaluate(() => (window.__texte || []).length);
      ok(await p.evaluate(() => window.__init) === 1, 'das Modell wird nicht bei jeder Suche neu gestartet', String(await p.evaluate(() => window.__init)));
      ok(nach - vorher === 1, 'nur das neue Getränk wurde eingebettet (die übrigen behält der Kern)', `${vorher} → ${nach}`);
    }
    await p.context().close();
  }

  if (NUR.includes('4')) {
    console.log('4 · Start ohne Modell auf dem Gerät: kein Ladeversuch');
    const p = await seite({ art: 'gut', cache: false });
    await warte(6000);
    const z = await p.evaluate(() => ({ lad: window.__lad || [], init: window.__init || 0, zeilen: window.__zeilen || [] }));
    ok(z.lad.length === 0 && z.init === 0, 'Modul 03 wird nicht geholt, nicht gestartet', JSON.stringify(z));
    ok(!z.zeilen.some((x) => /Sinn-Suche/.test(x)), 'kein Lesen, kein Ladebalken', JSON.stringify(z.zeilen));
    ok(p.draussen.length === 0, 'kein Abruf nach draußen', JSON.stringify(p.draussen.slice(0, 3)));
    await p.context().close();
  }
  if (NUR.includes('6')) {
    console.log('6 · Aus und wieder an ohne Neuladen: neu gelesen, Meldung mit Zahl');
    const p = await seite({ art: 'schalter', ms: 5, sinn: false });
    await p.evaluate(() => { window.__kaputt = true; });
    await einschalten(p);
    ok(await warteAuf(p, () => (window.__toasts || []).some((t) => /Keines von 13/.test(t))), 'Selbst-Riegel: der erste Versuch scheitert ganz', JSON.stringify(await toasts(p)));
    await p.evaluate(() => { window.__kaputt = false; window.__toasts = []; });
    await aus(p); await einschalten(p);
    ok(await warteAuf(p, () => (window.__toasts || []).some((t) => /Sinn-Suche bereit · 13 Getränke gelesen/.test(t))), 'nach Aus/An: neu gelesen, „Sinn-Suche bereit · 13 Getränke gelesen“', JSON.stringify(await toasts(p)));
    ok(await p.evaluate(() => (window.__texte || []).length) === 13, 'der Index aus dem Fehlschlag wurde verworfen: 13 Getränke eingebettet', String(await p.evaluate(() => (window.__texte || []).length)));
    await p.evaluate(() => { window.__toasts = []; });
    await aus(p); await einschalten(p);
    ok(await warteAuf(p, () => (window.__toasts || []).some((t) => /Sinn-Suche bereit · 13 Getränke gelesen/.test(t))), 'auch beim dritten Einschalten eine Meldung mit Zahl, nie nur „bereit“', JSON.stringify(await toasts(p)));
    ok(!(await toasts(p)).some((t) => /^Sinn-Suche bereit$/.test(t)), 'kein „Sinn-Suche bereit“ ohne Zahl');
    await p.context().close();
  }

  if (NUR.includes('7')) {
    console.log('7 · jede Suche endet, auch wenn sie hängt');
    const p = await seite({ art: 'gut', cache: true });
    await p.evaluate(() => { globalThis.__semSuchFrist = 1500; });
    ok(await warteAuf(p, () => (window.__toasts || []).some((t) => /Sinn-Suche bereit · 13/.test(t)), 15000), 'Selbst-Riegel: der Index ist gelesen');
    await frage(p, 'das hängt');
    const zuEnde = await warteAuf(p, () => /kam nicht zum Ende/.test(document.getElementById('sinn-status')?.textContent || '') && !!document.querySelector('#sinn-status [data-a=sinn-erneut]'), 6000);
    ok(zuEnde, 'nach der Frist: „Die Suche nach Bedeutung kam nicht zum Ende“ mit „Erneut versuchen“', await status(p));
    ok(!/sucht nach Bedeutung/.test(await status(p)), 'nicht mehr „sucht nach Bedeutung …“', await status(p));
    await p.context().close();
  }

  if (NUR.includes('8')) {
    console.log('8 · „passt zu …“: der Hinweis steht auch ohne Treffer');
    const p = await seite({ art: 'gut', cache: true });
    ok(await warteAuf(p, () => (window.__toasts || []).some((t) => /Sinn-Suche bereit · 13/.test(t)), 15000), 'Selbst-Riegel: der Index ist gelesen');
    await frage(p, 'ein mixgetränk passend zu reis');
    await warteAuf(p, () => /nach Bedeutung/.test(document.getElementById('sinn-status')?.textContent || ''), 6000);
    ok(await p.evaluate(() => !document.querySelector('#sinn-treffer .karte')), 'Selbst-Riegel: keine Treffer nach Bedeutung', await status(p));
    ok(await p.locator('#sinn-passt:visible').count() === 1 && /KI prüft/.test(await p.locator('#sinn-passt').innerText()), 'der Hinweis auf „KI prüft“ steht da');
    await p.context().close();
  }
  if (NUR.includes('9')) {
    console.log('9 · Einbetten hängt (Frist je Einbettung): alter Worker weg, vom Gerät neu, liest weiter');
    let p = await seite({ art: 'haengt', sinn: false, vorher: () => { globalThis.__semEinbettFrist = 800; } });
    await einschalten(p);
    ok(await warteAuf(p, () => (window.__toasts || []).some((t) => /Sinn-Suche bereit · 13/.test(t)), 15000), 'nach dem Hängen: „Sinn-Suche bereit · 13 Rezepte gelesen“', JSON.stringify(await toasts(p)));
    const z = await p.evaluate(() => ({ lad: window.__lad.length, haengt: window.__haengt || 0, beendet: window.__beendet || 0, texte: (window.__texte || []).length, t: window.__toasts || [], fenster: !!document.querySelector('.fenster [data-a=fenster-ja]') }));
    ok(z.haengt >= 1 && z.lad === 2, 'Selbst-Riegel: die erste Ladung hing, Modul 03 wurde einmal frisch geladen', JSON.stringify(z));
    ok(z.beendet >= 1, 'der alte Worker wurde beendet', JSON.stringify(z));
    ok(z.haengt === 1, 'das Lesen bricht beim ersten Hängen ab (nicht jedes Element wartet seine Frist)', JSON.stringify(z));
    ok(z.t.some((x) => /vom Gerät neu geladen/.test(x)) && !z.fenster, 'die App sagt es; keine Frage nach dem Netz', JSON.stringify(z.t));
    ok(z.texte === 13 && p.draussen.length === 0, 'alle 13 gelesen, kein Abruf nach draußen', JSON.stringify(z));
    await p.context().close();

    console.log('   … hängt es auch nach dem Neuladen: Frage; „Abbrechen“ → Meldung');
    p = await seite({ art: 'haengt2', sinn: false, ordner: true, vorher: () => { globalThis.__semEinbettFrist = 600; } });
    await einschalten(p);
    ok(await warteAuf(p, () => /Neu aus dem Netz laden \(ca\. 120 MB\)/.test(document.querySelector('.fenster')?.textContent || ''), 15000), 'die Frage „Neu aus dem Netz laden (ca. 120 MB)?“');
    await p.click('.fenster [data-a=fenster-zu]');
    ok(await warteAuf(p, () => (window.__toasts || []).some((t) => /auf dem Gerät antwortet nicht/.test(t))), 'danach die Meldung mit „Erneut versuchen“', JSON.stringify(await toasts(p)));
    ok(p.draussen.length === 0, 'kein Abruf nach draußen');
    await p.context().close();
  }
  if (NUR.includes('10')) {
    console.log('10 · Fristen in Wachzeit: ist die Seite verborgen, ruht die Uhr');
    const p = await seite({ art: 'haengt', sinn: false, vorher: () => { globalThis.__semEinbettFrist = 1000; } });
    const sicht = (v) => p.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); Object.defineProperty(document, 'hidden', { value: v === 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    await einschalten(p); await warteAuf(p, () => (window.__haengt || 0) >= 1, 5000);
    await sicht('hidden'); await warte(2500);
    ok(await p.evaluate(() => window.__lad.length) === 1, 'verborgen (2,5 s bei 1 s Frist): kein Neuladen', String(await p.evaluate(() => window.__lad.length)));
    await sicht('visible');
    ok(await warteAuf(p, () => window.__lad.length === 2, 5000), 'wieder sichtbar: die Frist läuft weiter und endet, Modul 03 wird neu geladen');
    ok(await warteAuf(p, () => (window.__toasts || []).some((t) => /Sinn-Suche bereit · 13/.test(t)), 15000), 'danach bereit');
    await p.context().close();
  }
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.stack || f)); }
await schluss();
