// Gegenprobe zu tests/smoke_neu_einkauf_laeden.mjs (Paket K, Klaus 21.12.2026, wie Mein Rezeptbuch). Je Fall eine Wegwerf-Kopie, eine Sabotage, dann der betroffene
// Block der Probe im Browser (A = 1280 px mit der Maus, B = Mitscrollen, C = 360 px mit dem Finger). Die Fälle des Kerns stehen im Rezeptbuch.. Jeder Fall muss ROT werden,
// mit dem Namen seiner Zusicherung.   node tests/gegenprobe_einkauf_laeden.mjs · NUR_ANKER=1 … · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const CSS = 'neu/einkauf.css', APP = 'neu/app.mjs', ZIEH = 'neu/einkauf-ziehen.mjs';
const FAELLE = [
  { teil: 'A', name: 'breit untereinander statt nebeneinander', datei: CSS, alt: '.mx .ek-laeden.breit{flex-direction:row;', neu: '.mx .ek-laeden.breit{flex-direction:column;', rot: 'breit: die Läden stehen nebeneinander' },
  { teil: 'A', name: 'kurze Spalte endet oben', datei: CSS, alt: '.mx .ek-laeden.breit{flex-direction:row;align-items:stretch;', neu: '.mx .ek-laeden.breit{flex-direction:row;align-items:flex-start;', rot: 'auch weit unter dem Inhalt einer kurzen Spalte' },
  { teil: 'A', name: 'Spalten werden gequetscht', datei: CSS, alt: '.mx .ek-laeden.breit .ek-laden{flex:1 0 290px;', neu: '.mx .ek-laeden.breit .ek-laden{flex:1 1 100px;', rot: 'keine Spalte schmaler als 280 px' },
  { teil: 'A', name: 'kein Rahmen um den Ziel-Laden', datei: ZIEH, alt: "laden.classList.add('ek-ziel-in'); ez.ziel = { laden: laden.dataset.l, gruppe: null };", neu: 'ez.ziel = { laden: laden.dataset.l, gruppe: null };', rot: 'ein Rahmen zeigt den Ziel-Laden' },
  { teil: 'A', name: 'Ziehen speichert nicht', datei: ZIEH, alt: 'app.A().einkaufLaeden = LM.zeileVerschieben(app.A().einkaufLaeden, k, { ...ziel, natur }); sichern();', neu: 'sichern();', rot: 'der Rum steht jetzt im Getränkemarkt' },
  { teil: 'A', name: 'kein Strich am Zielposten', datei: ZIEH, alt: "zeile.classList.add(vorher ? 'ek-ziel-vor' : 'ek-ziel-nach'); ", neu: '', rot: 'ein Strich zeigt' },
  { teil: 'A', name: 'Gruppe des Ziels vergessen', datei: ZIEH, alt: "ez.ziel = { laden: laden.dataset.l, gruppe: gr.dataset.g, vor: null, reihe: folg.map((x) => x.dataset.k) }; return; }", neu: "ez.ziel = { laden: laden.dataset.l, gruppe: null }; return; }", rot: 'in eine andere Warengruppe gezogen' },
  { teil: 'A', name: 'jeder Klick wird verschluckt', datei: ZIEH, alt: 'ezMarkenWeg(); if (!e.weit) return;', neu: 'ezMarkenWeg(); if (false) return;', rot: 'ein kurzer Klick hakt ab' },
  { teil: 'A', name: 'notiert landet im ersten Laden', datei: ZIEH, alt: "if (l && l !== ladenListe(app.A().einkaufLaeden)[0]) app.A().einkaufLaeden = LM.zeilenInLaden(app.A().einkaufLaeden, [String(p.id)], l);", neu: '', rot: 'im Getränkemarkt notiert' },
  { teil: 'A', name: 'Umbenennen tut nichts', datei: ZIEH, alt: "if (a.art !== 'ok') return; app.A().einkaufLaeden = a.lae; sichern(); Z.fenster = null; melde(L('Laden umbenannt'", neu: "if (a.art !== 'ok') return; sichern(); Z.fenster = null; melde(L('Laden umbenannt'", rot: 'umbenannt' },
  { teil: 'A', name: 'Löschen sagt nicht, wohin', datei: ZIEH, alt: "L('Seine {0} Posten gehen zurück in „{1}“.'", neu: "L('Seine {0} Posten gehen weg.'", rot: 'Löschen fragt vorher' },
  { teil: 'A', name: 'Druck ohne Läden', datei: APP, alt: '...(mehr ? { abschnitt: laden } : {}) });', neu: '...({}) });', rot: 'gedruckt wird je Laden' },
  { teil: 'A', name: 'Start lädt den Baustein immer', datei: APP, alt: 'const EKZ = { m: null, laedt: null };', neu: 'const EKZ = { m: null, laedt: null }; setTimeout(() => ekZiehen(), 0);', rot: 'der Start lädt den Baustein' },
  { teil: 'B', name: 'Gruppe ziehen ohne Mitscrollen', datei: APP, alt: 'if (EKZ.m && EKZ.m.randScroll(gz.x, gz.cy, gz.gr)) gzZiel();', neu: 'if (false) gzZiel();', rot: 'eine ganze Warengruppe: am oberen Rand' },
  { teil: 'B', name: 'Gruppe wandert beim Mitscrollen nicht mit', datei: APP, alt: 'gz.gr.style.transform = `translateY(${gz.cy - gz.y + gzRahmenTop() - gz.s0}px)`;', neu: 'gz.gr.style.transform = `translateY(${gz.cy - gz.y}px)`;', rot: 'bleibt beim Mitscrollen unter dem Zeiger' },
  { teil: 'B', name: 'Posten ziehen ohne Mitscrollen', datei: ZIEH, alt: 'if (randScroll(ez.x, ez.y, ez.el)) ezZiel();', neu: 'if (false) ezZiel();', rot: 'ein Posten: am oberen Rand' },
  { teil: 'B', name: 'Zeiger über der Kopfleiste zählt nicht als Rand', datei: ZIEH, alt: "if (q < qa || q > qe) continue;", neu: "if (q < qa || q > qe || p < a - 40) continue;", rot: 'am oberen Rand scrollt' },
  { teil: 'C', name: 'schmal nebeneinander', datei: CSS, alt: '.mx .ek-laeden{display:flex;flex-direction:column;', neu: '.mx .ek-laeden{display:flex;flex-direction:row;', rot: 'schmal: die Läden stehen untereinander' },
  { teil: 'C', name: 'Finger zieht ohne Mitscrollen', datei: ZIEH, alt: 'if (randScroll(ez.x, ez.y, ez.el)) ezZiel();', neu: 'if (false) ezZiel();', rot: 'unter dem Finger mit' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }];
let tot = 0;
for (const f of faelle) for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_einkauf_laeden.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-einkauf-'));   /* jede Kopie hat ihre eigenen Ablagen */
  try {
    for (const d of ['neu', 'kern', 'getraenke', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'impressum.html', 'package.json', 'KERN.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true, filter: (q) => !q.includes('node_modules') });
    for (const s of stellen(f)) { const p = join(ort, s.datei), t = readFileSync(p, 'utf8'); if (t.split(s.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); return; } writeFileSync(p, t.replace(s.alt, s.neu)); }
    const r = await lauf(ort, f.teil), rote = r.aus.split('\n').filter((z) => /✗ ROT/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ').slice(0, 300) || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
const schlange = [...faelle], P = +(process.env.PARALLEL || 3);
await Promise.all(Array.from({ length: P }, async () => { while (schlange.length) await fall(schlange.shift()); }));
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
