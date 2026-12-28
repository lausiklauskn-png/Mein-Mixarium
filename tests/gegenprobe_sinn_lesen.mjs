// Gegenprobe zu tests/smoke_neu_sinn_lesen.mjs (Auftrag R8, Klaus 26.12.2026, wie Mein Rezeptbuch Draft #607). Je Fall eine Wegwerf-Kopie, eine
// Sabotage, dann der betroffene Teil der Probe. Die Kern-Fälle stehen im Rezeptbuch (der Kern ist byte-gleich, test/kern-sinn-lesen.test.js). Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_sinn_lesen.mjs · NUR_ANKER=1 … · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const APP = 'neu/app.mjs', LES = 'neu/sinn-lesen.mjs';
const FAELLE = [
  { teil: '6', name: 'Meldung ohne Zahl', datei: LES, alt: "semStatus(''); melde(fuelle(L('Sinn-Suche bereit · {0} Getränke gelesen', 'Meaning search ready · {0} drinks read'), sem.korpus?.length || 0));", neu: "semStatus(''); melde('Sinn-Suche bereit');", rot: 'nach Aus/An' },
  { teil: '7', name: 'Suche ohne Frist', datei: APP, alt: 'const st = await semMitFrist(sucheBedeutungStufen(', neu: 'const st = await ((x) => x)(sucheBedeutungStufen(', rot: 'nach der Frist' },
  { teil: '8', name: 'kein Hinweis ohne Treffer', datei: APP, alt: 'const st = semTreffer(), passt = an && !st.length && istPasstFrage(Z.suche) ?', neu: 'const st = semTreffer(), passt = false ?', rot: 'Hinweis auf „KI prüft“' },
  { teil: '1', name: 'einige gescheitert: nicht gemeldet', datei: LES, alt: "sem.teil = k.fehler ? semTeilText(k) : '';", neu: "sem.teil = '';", rot: 'scheitern einige' },
  { teil: '1', name: 'mit Fehlschlägen trotzdem eine Signatur', datei: LES, alt: "sem.sig = k.fehler ? '' : sig;", neu: 'sem.sig = sig;', rot: 'die nächste Suche versucht' },
  { teil: '1', name: 'Meldung ohne Grund', datei: LES, alt: "const semGrund = (k) => String(k.fehlerText || '').slice(0, 160);", neu: "const semGrund = () => '';", rot: 'den Grund' },
  { teil: '1', name: 'Statuszeile der Suche ohne Lesefehler', datei: APP, alt: 'semStatus(e && (e.lesen || e.frist) ? e.message : e && e.art ?', neu: 'semStatus(e && e.frist ? e.message : e && e.art ?', rot: 'Statuszeile mit Zahl' },
  { teil: '1', name: 'beim Scheitern kein Lesen zu sehen', datei: LES, alt: "semStatus(t); w?.text(t); w?.anteil(", neu: "semStatus(t); w?.anteil(", rot: 'das Lesen ist sichtbar' },
  { teil: '2', name: 'kein Neuladen vom Gerät', datei: LES, alt: '        r = await neuVom(false);\n', neu: '', rot: 'vom Gerät' },
  { teil: '2', name: 'Netz ohne Frage', datei: LES, alt: "!sem.geheilt && await c.frage(", neu: "!sem.geheilt && await (async () => true)(", rot: 'Frage' },
  { teil: '2', name: 'Netz behält den Ordner', datei: LES, alt: "if (sem.ohneOrdner) { try { delete globalThis.SBKIM_MODEL_ROOT; }", neu: "if (false) { try { delete globalThis.SBKIM_MODEL_ROOT; }", rot: 'ohne Ordner geladen' },
  { teil: '2', name: 'Frage auch beim Start', datei: LES, alt: 'await semBereit({ heilen: false, vorbereitet: vor });', neu: 'await semBereit({ vorbereitet: vor });', rot: 'Start: keine Frage' },
  { teil: '1', name: 'Frage auch ohne Ordner', datei: LES, alt: 'const netz = heilen && ausOrdner && !sem.geheilt', neu: 'const netz = heilen && !sem.geheilt', rot: 'ohne Ordner keine Frage' },
  { teil: '1', name: 'Meldung bietet das Netz auch ohne Ordner an', datei: LES, alt: ", ausOrdner && !sem.geheilt); }", neu: ", true); }", rot: 'ohne Ordner kein Angebot' },
  { teil: '9', name: 'keine Frist je Einbettung', datei: LES, alt: 'const einbetten = (t) => mitWachfrist(window.SbkimEmbedding.embedPassage(t), einbettFrist(), { fehler: haengt });', neu: 'const einbetten = (t) => window.SbkimEmbedding.embedPassage(t);', rot: 'Hängen' },
  { teil: '9', name: 'Hängen bricht das Lesen nicht ab', datei: 'kern/suche/bedeutung.mjs', alt: 'catch (f) { if (f && f.abbruch) throw f;', neu: 'catch (f) {', rot: 'beim ersten Hängen ab' },
  { teil: '9', name: 'alter Worker bleibt', datei: 'kern/suche/bedeutung.mjs', alt: 'export function frischLaden(basis, doc = document, w = window) {\n  alteWorkerBeenden();', neu: 'export function frischLaden(basis, doc = document, w = window) {', rot: 'Worker' },
  { teil: '10', name: 'Frist zählt auch verborgen', datei: 'kern/suche/bedeutung.mjs', alt: "const verborgen = () => !!doc && doc.visibilityState === 'hidden';", neu: 'const verborgen = () => false;', rot: 'verborgen' },
  { teil: '1', name: 'das Lese-Modul liegt auf dem Startweg', datei: APP, alt: "import { sucheBedeutungStufen, frischLaden as semFrisch, istPasstFrage, nachPassung, mitWachfrist } from '../kern/suche/bedeutung.mjs';", neu: "import { sucheBedeutungStufen, frischLaden as semFrisch, istPasstFrage, nachPassung, mitWachfrist } from '../kern/suche/bedeutung.mjs'; import './sinn-lesen.mjs';", rot: 'beim Start nicht geladen' },
  { teil: '3', name: 'kein Lesen beim Start', datei: APP, alt: "  if (E.sinn) setTimeout(() => (window.requestIdleCallback", neu: "  if (false) setTimeout(() => (window.requestIdleCallback", rot: 'nach dem Start, ohne Tipp' },
  { teil: '3', name: 'der Cache zählt nicht als „auf dem Gerät“', datei: LES, alt: 'return modellImCache(); }', neu: 'return false; }', rot: 'nach dem Start, ohne Tipp' },
  { teil: '3', name: 'Lesen beim Start ohne Fortschritt im Balken', datei: LES, alt: "semStatus(t); w?.text(t); w?.anteil(o.zuLesen < n ? (o.gelesen + (o.fehler || 0)) / o.zuLesen : (n ? i / n : null)); } });", neu: "semStatus(t); } });", rot: 'Fortschritt ist sichtbar' },
  { teil: '4', name: 'Start liest auch ohne Modell', datei: LES, alt: '      if (vor.zuLesen && !(await semModellDa())) return;\n', neu: '', rot: 'Modul 03 wird nicht geholt' },
  { teil: '5', name: 'das Modell startet bei jeder Suche neu', datei: LES, alt: 'if (window.SbkimEmbedding?.isReady?.()) return;   /* einmal je Ladung', neu: 'if (false) return;   /* einmal je Ladung', rot: 'nicht bei jeder Suche neu gestartet' },
  { teil: '5', name: 'die Suche rechnet nach einer Änderung nicht nach', datei: LES, alt: 'if (sem.korpus?.length && sem.sig === sig && (!suche ||', neu: 'if (sem.korpus?.length && (!suche ||', rot: 'das neue Getränk steht unter den Treffern' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }];
let tot = 0;
for (const f of faelle) for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_sinn_lesen.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-mx-sinnlesen-'));   /* jede Kopie hat ihre eigenen Ablagen */
  try {
    for (const d of ['neu', 'kern', 'getraenke', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true, filter: (q) => !q.includes('node_modules') });
    for (const s of stellen(f)) { const p = join(ort, s.datei), t = readFileSync(p, 'utf8'); if (t.split(s.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); return; } writeFileSync(p, t.replace(s.alt, s.neu)); }
    const r = await lauf(ort, f.teil), rote = r.aus.split('\n').filter((z) => /✗ ROT|^not ok/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ').slice(0, 300) || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
const schlange = [...faelle], P = +(process.env.PARALLEL || 3);
await Promise.all(Array.from({ length: P }, async () => { while (schlange.length) await fall(schlange.shift()); }));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
