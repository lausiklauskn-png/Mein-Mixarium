// Probe am FERTIGEN PDF: Seitenaufteilung beim Drucken (Paket F, Klaus 08.12.2026, APK 10.0.75 am Tab S6; Gegenstück zu
// Mein-Rezeptbuch tests/smoke_druck_seiten.mjs). Befund im Rezeptbuch: Seite 1 Titel, Bild, Zutaten und nur Schritt 1, Seite 2 der Rest;
// Klaus: „Das Mixarium macht dasselbe.“ Der Druck kommt aus dem Kern (per Pin), hier gemessen an den Start-Getränken und einem langen Getränk.
// Klaus' Regel: passt ein Rezept auf eine Seite, steht es auf einer (notfalls etwas kleiner). Braucht es zwei, stehen Bild und Zutaten auf
// Seite 1 und die Zubereitung geschlossen auf Seite 2. Im Buch beginnt jedes Rezept auf einer neuen Seite.
// Gedruckt wird wie in der App: Dokument aus dem Kern → druckSetzen im Browser (misst, setzt eng1–eng3) → Chromium page.pdf (A4 aus @page).
// Ausgewertet wird das PDF mit pdftotext (poppler), Seite für Seite: wo beginnt ein Rezept, wo steht „Zubereitung“, wo jeder Schritt.
// Aufruf: node tests/smoke_neu_druck_seiten.mjs   (WURZEL=<Kopie> prüft eine Kopie; braucht pdftotext/pdfinfo)
// ⚠ Gedruckt hat hier Chromium am Rechner. Die Android-WebView ist auch Chromium, aber am Gerät ist nichts gemessen.
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import http from 'node:http'; import { join, extname } from 'node:path'; import { tmpdir } from 'node:os';
const WURZEL = process.env.WURZEL || process.cwd();
const { chromium } = createRequire(join(WURZEL, 'package.json'))('playwright');
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const ablage = mkdtempSync(join(tmpdir(), 'druck-seiten-'));
const srv = http.createServer((q, a) => { try { const p = decodeURIComponent(q.url.split('?')[0]); const d = readFileSync(join(WURZEL, p)); a.writeHead(200, { 'content-type': extname(p) === '.mjs' || extname(p) === '.js' ? 'text/javascript' : extname(p) === '.json' ? 'application/json' : 'text/html' }); a.end(d); } catch { a.writeHead(200, { 'content-type': 'text/html' }); a.end('<!doctype html><meta charset="utf-8"><body></body>'); } });
await new Promise((r) => srv.listen(0, r));
const browser = await chromium.launch();
const schluss = async () => { await browser.close().catch(() => {}); srv.close(); rmSync(ablage, { recursive: true, force: true }); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await schluss(); });

const kern = `http://localhost:${srv.address().port}/`;
const { druckRezept } = await import(join(WURZEL, 'kern/ausgabe/druck.mjs')); const { buchTeile } = await import(join(WURZEL, 'kern/ausgabe/buch.mjs'));
const START = JSON.parse(readFileSync(join(WURZEL, 'neu/start-getraenke.json'), 'utf8')), REZEPTE = START.recipes;
const KATS = [...new Set(REZEPTE.map((r) => r.cat))].map((id) => ({ id, name: id }));
const ALS_GETRAENK = (r) => ({ ...r, flavors: [r.glass || '', 'ohne Alkohol'].filter(Boolean) });   /* wie druckGetraenk: Glas und Alkohol als Schilder */
const mess = await browser.newPage(), druck = await browser.newPage(); await mess.goto(kern + 'leer.html');
/** druckSetzen im Browser, wie drucke() es vor dem Druck tut. Zurück { html, wahl: [{ hoehe, seite, stufe, seiten }] }. */
const setze = (html) => mess.evaluate(async (h) => { const m = await import('/kern/ausgabe/druck.mjs'); const wahl = []; if (typeof m.druckSetzen !== 'function') return { html: h, wahl, fehlt: true }; const html = await m.druckSetzen(h, { wahl: (x) => wahl.push(x) }); return { html, wahl }; }, html);
let nrPdf = 0;
/** Druckt ein Dokument zu PDF und liefert je Seite die nicht-leeren Zeilen (Leerraum zusammengezogen). */
async function seiten(html) {
  const f = join(ablage, `d${++nrPdf}.pdf`); await druck.setContent(html, { waitUntil: 'load' }); await druck.pdf({ path: f, preferCSSPageSize: true, printBackground: true });
  const n = +/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [f]).toString())[1], s = [];
  for (let i = 1; i <= n; i++) s.push(execFileSync('pdftotext', ['-f', String(i), '-l', String(i), '-layout', f, '-']).toString().split('\n').map((z) => z.replace(/\s+/g, ' ').trim()).filter(Boolean));
  return s;
}
const dicht = (s) => s.replace(/\s+/g, '').toLowerCase();
const istZub = (z) => dicht(z) === 'zubereitung';
/** Die Regel für ein Rezept über die Seiten pp (nur seine): eine Seite, oder zwei mit der Zubereitung geschlossen oben auf Seite 2. */
function regel(pp) {
  if (pp.length === 1) return '';
  if (pp.length > 2) return `${pp.length} Seiten`;
  if (pp[0].some(istZub)) return '„Zubereitung“ beginnt schon auf Seite 1';
  if (!istZub(pp[1][0] || '')) return `Seite 2 beginnt mit „${pp[1][0]}“ statt mit der Zubereitung`;
  return '';
}

try {
  console.log('0 · Selbst-Riegel');
  { let da = true; try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); execFileSync('pdfinfo', ['-v'], { stdio: 'ignore' }); } catch { da = false; }
    ok(da, 'pdftotext und pdfinfo sind da (ohne sie misst diese Probe nichts)');
    ok(REZEPTE.length >= 10 && REZEPTE.every((r) => /^data:image\//.test(r.img || '')), `${REZEPTE.length} Start-Getränke, alle mit Bild`); }

  console.log('1 · Einzelgetränk, das knapp nicht auf eine Seite passt (wie das Frikassee im Rezeptbuch)');
  /* gebaut aus der Kokostraum-Bowle: so viele Schritte dazu, bis es ungesetzt eben über eine Seite geht (gemessen, nicht geraten) */
  let basis = ALS_GETRAENK(REZEPTE[0]);   /* das größte Start-Getränk, das ungesetzt noch auf eine Seite passt */
  for (const r of [...REZEPTE].sort((x, y) => (y.ings.length + y.steps.length) - (x.ings.length + x.steps.length))) { const w = (await setze(druckRezept(ALS_GETRAENK(r), { fuss: 'Mein Mixarium' }))).wahl[0]; if (w && w.hoehe <= w.seite) { basis = ALS_GETRAENK(r); break; } }
  let huhn = basis, w0 = {};
  for (let n = 0; n < 40; n++) { const v = { ...basis, name: basis.name + ' für die große Runde', steps: [...basis.steps, ...Array.from({ length: n }, (_, i) => ({ txt: `Zwischenschritt ${i + 1}: Eis nachfüllen, Gläser kühlen und die Früchte für die nächste Runde schneiden.` }))] };
    const g = await setze(druckRezept(v, { kategorieName: 'Bowle', fuss: 'Mein Mixarium' })); w0 = g.wahl[0] || {}; huhn = v; if (w0.hoehe > w0.seite) break; }
  ok(w0.hoehe > w0.seite && w0.hoehe < w0.seite / 0.85, 'Selbst-Riegel: das gebaute Getränk geht ungesetzt knapp über eine Seite', JSON.stringify(w0));
  { const roh = await seiten(druckRezept(huhn, { kategorieName: 'Bowle', fuss: 'Mein Mixarium' })), g = await setze(druckRezept(huhn, { kategorieName: 'Bowle', fuss: 'Mein Mixarium' })), s = await seiten(g.html);
    console.log(`    (ungesetzt ${roh.length} Seiten, gemessen ${g.wahl[0]?.hoehe} px bei ${g.wahl[0]?.seite} px je Seite, Stufe ${g.wahl[0]?.stufe})`);
    ok(s.length === 1 || !regel(s), 'eine Seite, oder Zutaten auf Seite 1 und alle Schritte auf Seite 2', `${s.length} Seiten: ${regel(s)}`);
    ok(s.length === 1, 'es steht auf EINER Seite (passt etwas kleiner)', `${s.length} Seiten`);
    ok(g.wahl[0]?.stufe > 0 && /<article class="rezept eng\d"/.test(g.html), 'dafür ist es etwas kleiner gesetzt (eng1–eng3)', JSON.stringify(g.wahl)); }

  console.log('1b · Getränk mit sehr langer Zutatenliste (wie „Muttis Gulasch“ im Rezeptbuch): Seite 1 passt erst etwas kleiner');
  /* so viele Zutaten dazu, bis UNGESETZT (ohne druckSetzen) die Zutaten auf Seite 2 rutschen – am PDF gemessen, nicht an druckSetzen, damit dieser
     Riegel nicht an dem hängt, was die Gegenprobe sabotiert */
  { const mit = (n) => ({ ...basis, name: basis.name + ' als Bar-Vorrat', ings: [...basis.ings, ...Array.from({ length: n }, (_, i) => ({ amt: String(i + 1), unit: 'cl', name: `Sirup Nr. ${i + 1}`, note: 'selbst gemacht, kühl lagern' }))] });
    let v = null;
    for (let n = 8; n < 60; n++) { const roh = await seiten(druckRezept(mit(n), { fuss: 'Mein Mixarium' })); if (roh.length === 2 && regel(roh)) { v = mit(n); break; } }
    ok(!!v, 'Selbst-Riegel: ungesetzt rutschen die Zutaten auf Seite 2 (der Fall „Muttis Gulasch“)'); v = v || mit(20);
    const s = await seiten((await setze(druckRezept(v, { fuss: 'Mein Mixarium' }))).html);
    ok(s.length === 2 && !regel(s), 'alle Zutaten auf Seite 1, die Zubereitung geschlossen auf Seite 2', `${s.length} Seiten: ${regel(s)} ${s[1] ? '· S.2 beginnt „' + s[1][0] + '“' : ''}`); }

  console.log('2 · alle Start-Getränke einzeln');
  { let fehler = [], eine = 0, enger = 0, falschGesagt = [], zwei = 0;
    for (const r of REZEPTE) {
      const g = await setze(druckRezept(ALS_GETRAENK(r), { kategorieName: r.cat, fuss: 'Mein Mixarium' })), s = await seiten(g.html), w = g.wahl[0] || {}, f = regel(s);
      if (f) fehler.push(`${r.name}: ${f}`);
      if (s.length === 1) eine++; else zwei++;
      if (w.stufe && w.seiten === 1) enger++;
      if (w.seiten === 1 && s.length !== 1) falschGesagt.push(`${r.name} (Stufe ${w.stufe}, ${s.length} Seiten)`);
    }
    console.log(`    (${eine} auf einer Seite, ${enger} davon etwas kleiner; ${zwei} auf zwei)`);
    ok(!fehler.length, 'jedes: eine Seite, oder Zubereitung geschlossen oben auf Seite 2 (kein Schritt reißt, kein Rest-Schritt allein)', fehler.slice(0, 4).join(' · '));
    ok(!falschGesagt.length, 'was druckSetzen „passt auf eine Seite“ nennt, steht im PDF auf einer Seite', falschGesagt.slice(0, 4).join(' · '));
    /* die Start-Getränke sind kurz: hier steht kein Riegel auf „mehrere etwas kleiner“ – den misst Abschnitt 1 am gebauten Getränk */ }

  console.log('3 · Getränkebuch-PDF: Start-Getränke und das lange Getränk, nach Kategorie');
  { const BUCH = [...REZEPTE, { ...huhn, uid: 'lang-1', cat: REZEPTE[0].cat }]; const teile = buchTeile(BUCH, { titel: 'Probe', kategorien: KATS, anzahlText: (n) => n + ' Getränke', bereichText: (v, b) => `Getränke ${v}–${b}` }); let alle = 0, nichtOben = [], fehler = [], duenn = [], ms = 0;
    for (const t of teile) {
      const t0 = Date.now(), g = await setze(t.html); ms += Date.now() - t0;
      const s = await seiten(g.html), namen = [];
      const folge = [...g.html.matchAll(/<article class="rezept[^"]*" id="r(\d+)">\n<p class="rnr">\d+<\/p>\n<h3[^>]*>([^<]*)<\/h3>/g)].map((m) => ({ nr: +m[1], name: m[2].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'") }));
      alle += folge.length; const nachInhalt = s.findIndex((z) => dicht(z[0] || '') === 'inhalt') + 1;   /* das Verzeichnis nennt die Namen auch */
      /* Anfang eines Rezepts: sein Name (die ersten 30 Zeichen ohne Leerraum) in den ersten vier Zeilen einer Seite (davor höchstens Kapitel und
         Nummer; ein langer Name darf umbrechen), und zwar NACH der Seite, auf der das vorige begann – zwei Namen können gleich anfangen */
      for (const e of folge) { const k = dicht(e.name).slice(0, 30), vor = namen.at(-1)?.ab; const p = s.findIndex((z, i) => i >= nachInhalt && (vor == null || vor < 0 || i > vor) && dicht(z.slice(0, 4).join('')).includes(k)); namen.push({ ...e, ab: p }); if (p < 0) nichtOben.push(e.name); }
      for (let i = 0; i < namen.length; i++) {
        const a = namen[i].ab; if (a < 0) continue; const b = i + 1 < namen.length && namen[i + 1].ab > a ? namen[i + 1].ab : (i + 1 < namen.length ? a + 1 : s.length);
        const f = regel(s.slice(a, b)); if (f) fehler.push(`${namen[i].name}: ${f} (S.${a + 1}–${b})`);
      }
      s.forEach((z, i) => { if (i > 0 && z.length < 4) duenn.push(`Teil ${t.teil} S.${i + 1}: ${z.length} Zeilen („${z[0]}“)`); });
    }
    console.log(`    (${teile.length} Teile, druckSetzen zusammen ${ms} ms)`);
    ok(alle === BUCH.length, `alle ${BUCH.length} Getränke stehen im Buch`, String(alle));
    ok(!nichtOben.length, 'jedes Getränk beginnt oben auf einer neuen Seite', nichtOben.slice(0, 4).join(' · '));
    ok(!fehler.length, 'jedes Getränk: eine Seite, oder Zubereitung geschlossen oben auf seiner zweiten Seite', fehler.slice(0, 4).join(' · '));
    ok(!duenn.length, 'keine fast leere Seite (unter 4 Zeilen) außer dem Deckblatt', duenn.slice(0, 4).join(' · ')); }

  console.log('4 · Zubereitung länger als eine Seite: sie läuft weiter, kein Schritt reißt');
  { const lang = { name: 'Langes Rezept', servings: 2, ings: [{ amt: '1', unit: 'kg', name: 'Mehl' }], steps: Array.from({ length: 24 }, (_, i) => ({ txt: `Anfang${i + 1} ` + 'Teig rühren und ruhen lassen, dann weiter rühren. '.repeat(5) + `Ende${i + 1}.` })) };
    const g = await setze(druckRezept(lang)), s = await seiten(g.html), voll = s.map((z) => dicht(z.join(' ')));
    const gerissen = lang.steps.map((_, i) => i + 1).filter((n) => !voll.some((p) => p.includes(`anfang${n}teig`) && p.includes(`ende${n}.`)));
    ok(s.length >= 2, 'mehr als eine Seite', String(s.length));
    ok(!gerissen.length, 'jeder Schritt steht ganz auf einer Seite', 'gerissen: ' + gerissen.join(', '));
    ok(!s.slice(1).some((z) => z.length < 4), 'keine fast leere Seite', s.map((z) => z.length).join('/')); }

  console.log('5 · drucke() setzt vorher – auf dem Weg der APK');
  { const html = druckRezept(huhn, { kategorieName: 'Bowle', fuss: 'Mein Mixarium' });
    const gedruckt = await mess.evaluate(async (h) => {
      const datei = {}; const fenster = { Capacitor: { isNativePlatform: () => true, isPluginAvailable: () => true, nativePromise: async (pl, m, o) => { if (m === 'beginne') { datei.d = ''; return { id: 'd' }; } if (m === 'teil') { datei.d += o.text; return {}; } return { art: 'geoeffnet' }; } } };
      const m = await import('/kern/ausgabe/druck.mjs'); await m.drucke(h, { fenster }); return datei.d; }, html);
    ok(/<article class="rezept eng\d"/.test(gedruckt || ''), 'das Plugin bekommt das gesetzte Dokument (eng1–eng3 am Rezept)', (gedruckt || '').slice(0, 0));
    ok(!(await mess.evaluate(() => document.querySelectorAll('iframe').length)), 'der Mess-Rahmen ist danach wieder weg'); }
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.stack || f)); }
await schluss();
