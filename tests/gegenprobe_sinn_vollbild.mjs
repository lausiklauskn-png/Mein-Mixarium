// Gegenprobe zu tests/smoke_neu_sinn_vollbild.mjs (Runde 4c, Klaus 22.12.2026, PWA 10.0.84). Je Fall eine Wegwerf-Kopie, eine Sabotage, dann der
// betroffene Teil der Probe im Browser. Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_sinn_vollbild.mjs · NUR_ANKER=1 … (nur die Anker) · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const CSS = 'neu/app.css', APP = 'neu/app.mjs', ZU = 'neu/zusatz.mjs';
const FAELLE = [
  { teil: '1', name: 'Schwelle weg (wieder bis zu 12 oben)', datei: APP, alt: 'const st = await sucheBedeutungStufen(window.SbkimMatch, f, c, { ohne:', neu: 'const st = await sucheBedeutungStufen(window.SbkimMatch, f, c, { min: 0, abstand: 1, hoechstens: 12, ohne:', rot: 'zwei Treffer statt zwölf' },
  { teil: '1', name: 'nichts eingeklappt darunter', datei: APP, alt: 'sem.ids = st.oben; sem.weniger = st.weniger;', neu: 'sem.ids = st.oben; sem.weniger = [];', rot: 'Weniger passend · 10' },
  { teil: '1', name: 'Statuszeile ohne „weniger passend“', datei: APP, alt: "+ (rest ? ' · ' + fuelle(L('{0} weniger passend', '{0} less fitting'), rest) : '');", neu: ";", rot: 'die Statuszeile nennt beides' },
  { teil: '1', name: 'kein Hinweis auf „KI prüft“', datei: ZU, alt: 'const passt = !da && istPasstFrage(Z.suche) ?', neu: 'const passt = false ?', rot: 'so etwas beurteilen kann' },
  { teil: '1', name: 'Hinweis immer', datei: ZU, alt: 'const passt = !da && istPasstFrage(Z.suche) ?', neu: 'const passt = !da ?', rot: 'kein Hinweis auf' },
  { teil: '2', name: 'ohne Wächter', datei: APP, alt: 'sem.laden = semWaechter(window.SbkimEmbedding.init(), { frist: semFrist() }); await sem.laden.zusage;', neu: 'await window.SbkimEmbedding.init();', rot: 'der Wächter beendet' },
  { teil: '2', name: 'Rückkehr in den Vordergrund prüft nicht', datei: APP, alt: "setTimeout(() => { if (sem.laden === l && l.zuletzt() < zurueck) l.abbrechen('unterbrochen'); }, 4000);", neu: '', rot: 'nach dem Wieder-Zeigen' },
  { teil: '2', name: 'Modul 03 nicht frisch geladen', datei: APP, alt: "try { await semFrisch('../sbkim/'); } catch (e)", neu: 'try { } catch (e)', rot: 'genau einmal frisch geladen' },
  { teil: '2', name: 'kein Versuch von selbst', datei: APP, alt: 'sem.nochmal < 1 && Z.suche', neu: 'sem.nochmal < 0 && Z.suche', rot: 'nach dem Wieder-Zeigen' },
  { teil: '2', name: 'kein „Erneut versuchen“ in der Statuszeile', datei: APP, alt: "'Meaning search is not available right now. Word search keeps working.'), true); }", neu: "'Meaning search is not available right now. Word search keeps working.'), false); }", rot: 'steht in der Statuszeile „Erneut versuchen“' },
  { teil: '2', name: 'Meldung ohne „Erneut versuchen“', datei: APP, alt: "melde(L('Die Sinn-Suche ließ sich nicht laden.', 'The meaning search could not be loaded.'), L('Erneut versuchen', 'Try again'), () => TUN['sinn-erneut']());", neu: "melde(L('Die Sinn-Suche ließ sich nicht laden.', 'The meaning search could not be loaded.'));", rot: 'bietet „Erneut versuchen“' },
  { teil: '3', name: 'Vollbild lässt den Griff stehen', datei: APP, alt: "${br || mix || fokus ? '' : flLeiste()}", neu: "${br || mix ? '' : flLeiste()}", rot: 'der Griff ist weg' },
  { teil: '3', name: 'kein eigener Verlaufsschritt', datei: APP, alt: "Z.fokus = an; if (an && !breit()) history.pushState({ ...(history.state || {}), fokus: true }, '');", neu: 'Z.fokus = an;', rot: 'danach führt Zurück' },
  { teil: '3', name: 'das popstate nach dem Knopf zählt doch', datei: APP, alt: 'if (fokusZurueck) { fokusZurueck = false; return; } zurueck();', neu: 'zurueck();', rot: 'derselbe Knopf' },
  { teil: '3', name: 'Esc beendet das Vollbild nicht', datei: APP, alt: "if (Z.fokus && !breit() && Z.view === 'getraenk' && !Z.fenster && !Z.menue) { TUN.vollbild(); return zeichne(); }", neu: '', rot: 'Esc beendet' },
  { teil: '3', name: 'auch am breiten Schirm ein Verlaufsschritt', datei: APP, alt: "Z.fokus = an; if (an && !breit()) history.pushState(", neu: "Z.fokus = an; if (an) history.pushState(", rot: 'am breiten Schirm bleibt' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }];
let tot = 0;
for (const f of faelle) for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_sinn_vollbild.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-sinn-mx-'));
  try {
    for (const d of ['neu', 'kern', 'getraenke', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true });
    for (const s of stellen(f)) { const p = join(ort, s.datei), t = readFileSync(p, 'utf8'); if (t.split(s.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); return; } writeFileSync(p, t.replace(s.alt, s.neu)); }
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
