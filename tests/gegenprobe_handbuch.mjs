// Gegenprobe zu tests/smoke_neu_handbuch.mjs (Handbuch neu, Klaus 22.12.2026, PWA 10.0.85, seit 10.0.86 mit dem Handbuch-Kern). Je Fall eine Wegwerf-Kopie, eine Sabotage, dann der
// betroffene Teil der Probe im Browser. Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_handbuch.mjs · NUR_ANKER=1 … (nur die Anker) · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const APP = 'neu/app.mjs', HB = 'neu/handbuch.mjs', SW = 'neu/sw.js', ES = 'neu/sprachen/es.mjs';
const FAELLE = [
  /* Seit 10.0.86 kommen Fenster, Suche, Vorschau und Ring aus dem Kern (kern/oberflaeche/handbuch.mjs, per Pin, nie von Hand geändert). Dessen eigenes
     Verhalten (Fokus nur :focus-visible, 400 ms am 🖼, Lage der Vorschau, Ring ohne Puls bei weniger Bewegung) ist im Rezeptbuch gegengeprüft; hier wird
     sabotiert, was die App beiträgt: Inhalt, Verdrahtung, Wege, Bilder, Übersetzung. */
  { teil: '1', name: 'Handbuch wieder auf dem Startweg', datei: APP, alt: "import { zusatz } from './zusatz.mjs';", neu: "import { zusatz } from './zusatz.mjs';\nimport './handbuch.mjs';", rot: 'laden beim Start nicht' },
  { teil: '1', name: 'Einleitung zu kurz', stellen: [{ datei: HB, alt: "export const einleitung = (L) => [", neu: "export const einleitung = (L) => ([" }, { datei: HB, alt: "  L('Acht Sprachen, Farben, Schriftgröße, Leiste links, rechts oder unten.', 'Eight languages, colours, text size, bar on the left, right or bottom.'),\n];", neu: "  L('Acht Sprachen, Farben, Schriftgröße, Leiste links, rechts oder unten.', 'Eight languages, colours, text size, bar on the left, right or bottom.'),\n]).slice(0, 5);" }], rot: '8–12 Stichpunkten' },
  { teil: '1', name: 'Stil des Kerns nicht eingesetzt', datei: APP, alt: 'HBk.handbuchStil(); ', neu: '', rot: 'aus dem Kern' },
  { teil: '1', name: 'Punkte ohne Ziel (kein Zeigen, keine Vorschau)', datei: APP, alt: 'return { ...HBk.punkt(text).zeig(weg, wahl, id), art };', neu: 'return { ...HBk.punkt(text), bild: id, art };', rot: 'mindestens 25 Punkte' },
  { teil: '1', name: 'Vorschaubild fehlt', loesche: 'neu/handbuch-bilder/kosten.webp', rot: 'liegt ein Vorschaubild' },
  { teil: '1', name: 'Vorschaubild zu groß', gross: 'neu/handbuch-bilder/sinn.webp', rot: 'höchstens 25 KB' },
  { teil: '1', name: 'Bilder im Start-Vorrat des Service Workers', datei: SW, alt: "'./handbuch.mjs',", neu: "'./handbuch.mjs', './handbuch-bilder/kosten.webp',", rot: 'Start-Vorrat' },
  { teil: '1', name: 'Ziel ohne Punkt (Waise)', datei: HB, alt: "  handbuch: ['einst:ueber', '[data-a=handbuch]', ''],", neu: "  handbuch: ['einst:ueber', '[data-a=handbuch]', ''],\n  waise: ['start', '#suche', ''],", rot: 'keine Waisen' },
  { teil: '1', name: 'Suche nicht verdrahtet (Binden fehlt)', datei: APP, alt: 'if (w) HBk.handbuchBinden(w.parentElement,', neu: 'if (false) HBk.handbuchBinden(w.parentElement,', rot: 'Suchfeld „Laden“' },
  { teil: '2', name: 'veralteter Selektor', datei: HB, alt: "kosten: ['getraenk', '[data-a=kosten]', ''],", neu: "kosten: ['getraenk', '[data-a=kosten-alt]', ''],", rot: '1280 px: ' },
  { teil: '2', name: 'Selektor trifft zwei Elemente', datei: HB, alt: "buch: ['einst:sichern', '.thema [data-a=buch][data-art=pdf]', ''],", neu: "buch: ['einst:sichern', '.thema [data-a=buch]', ''],", rot: '412 px: ' },
  { teil: '2', name: 'Weg wartet nicht auf nachgeladene Seiten', datei: APP, alt: 'const el = await HBk.warteAuf(wahl, { frist: 2500 });', neu: 'const el = HBk.sichtbar(wahl)[0] || null;', rot: '1280 px: ' },
  { teil: '2', name: 'Weg vergisst das Fenster zu schließen (Stelle verdeckt)', datei: APP, alt: 'Object.assign(Z, { fenster: null, menue: null,', neu: 'Object.assign(Z, { menue: null,', rot: '1280 px: ' },
  { teil: '3', name: 'kein Hover (Binden fehlt)', datei: APP, alt: 'if (w) HBk.handbuchBinden(w.parentElement,', neu: 'if (false) HBk.handbuchBinden(w.parentElement,', rot: 'Hover über einen Punkt' },
  { teil: '3', name: 'falscher Bildpfad', datei: APP, alt: "new URL('./handbuch-bilder/' + id + '.webp', import.meta.url)", neu: "new URL('./handbuch-bild/' + id + '.webp', import.meta.url)", rot: 'Hover über einen Punkt' },
  { teil: '4', name: 'kein Ring', datei: APP, alt: '  HBk.zeigeRing(r.el, { dauer: 4500 });\n', neu: '\n', rot: 'roter Ring genau um die Stelle' },
  { teil: '4', name: 'Zeigen nimmt die falsche Kennung', datei: APP, alt: 'zeigen: (x) => hbZeige(x.bild)', neu: 'zeigen: (x) => hbZeige(x.weg)', rot: 'roter Ring genau um die Stelle' },
  { teil: '4', name: 'Handbuch bleibt beim Zeigen offen', datei: APP, alt: 'Object.assign(Z, { fenster: null, menue: null,', neu: 'Object.assign(Z, { menue: null,', rot: 'Handbuch zu' },
  { teil: '5', name: 'Spanisch fehlt ein Punkt', datei: ES, alt: "  'Planen → Getränk in den Wochenplan.': 'Planificar → bebida al plan semanal.',\n", neu: '', rot: 'auf Spanisch' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => (f.loesche || f.gross ? [] : f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }]);
let tot = 0;
for (const f of faelle) { for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
  for (const d of [f.loesche, f.gross].filter(Boolean)) if (!existsSync(join(WURZEL, d))) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name} — ${d} fehlt`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_handbuch.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-handbuch-mx-'));
  try {
    for (const d of ['neu', 'kern', 'getraenke', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true });
    for (const s of stellen(f)) { const p = join(ort, s.datei), t = readFileSync(p, 'utf8'); if (t.split(s.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); return; } writeFileSync(p, t.replace(s.alt, s.neu)); }
    if (f.loesche) unlinkSync(join(ort, f.loesche));
    if (f.gross) { const p = join(ort, f.gross); writeFileSync(p, Buffer.concat([readFileSync(p), Buffer.alloc(30 * 1024)])); }
    const r = await lauf(ort, f.teil), rote = r.aus.split('\n').filter((z) => /✗ ROT/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot) && !/Absturz/.test(z))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ').slice(0, 300) || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
const schlange = [...faelle], P = +(process.env.PARALLEL || 3);
await Promise.all(Array.from({ length: P }, async () => { while (schlange.length) await fall(schlange.shift()); }));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
