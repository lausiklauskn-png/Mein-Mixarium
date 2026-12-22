// Gegenprobe zu tests/smoke_neu_navi.mjs (Paket G, Klaus 08.12.2026). Je Fall eine Wegwerf-Kopie, eine Sabotage, dann der betroffene Teil der
// Probe im Browser. Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_navi.mjs · NUR_ANKER=1 … (nur die Anker) · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const CSS = 'neu/app.css', APP = 'neu/app.mjs';
const FAELLE = [
  // 1 · Erste Schritte
  { teil: '1', name: 'langer Titel zurück', datei: APP, alt: "L('Aus dem Tresor holen', 'Restore from vault')", neu: "L('Tresor-Ordner wählen und wiederherstellen', 'Choose vault folder and restore')", rot: 'kurzer Titel' },
  { teil: '1', name: 'kein Umbruch im Kacheltext und langer Titel (zwei Riegel decken einander)', stellen: [
    { datei: CSS, alt: '.mx .erste-k span,.mx .erste-k strong,.mx .erste-k small{min-width:0;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;-webkit-hyphens:auto;hyphens:auto}', neu: '' },
    { datei: APP, alt: "L('Aus dem Tresor holen', 'Restore from vault')", neu: "L('Tresor-Ordner wählen und wiederherstellen', 'Choose vault folder and restore')" }], rot: 'kein Kacheltext breiter' },
  // 2 · Breite ziehen
  { teil: '2', name: 'kein Griff', datei: APP, alt: "${zu || seite === 'u' ? '' : `<div class=\"nav-breite\"", neu: "${true ? '' : `<div class=\"nav-breite\"", rot: 'Griff am Rand der Seitenleiste vorhanden' },
  { teil: '2', name: 'Breite nicht gemerkt', datei: APP, alt: 'else E.navBreite = Math.max(NAV_MIN, z.jetzt);', neu: 'else navBreiteSetzen(Math.max(NAV_MIN, z.jetzt));', rot: 'nach dem Neuladen gleich breit' },
  { teil: '2', name: 'keine Obergrenze (JS und CSS decken einander)', stellen: [
    { datei: APP, alt: 'const navMax = () => Math.max(NAV_MIN, Math.round(innerWidth / 2));', neu: 'const navMax = () => 5000;' },
    { datei: CSS, alt: '{grid-template-columns:min(var(--nav-b,212px),50vw) 1fr}', neu: '{grid-template-columns:var(--nav-b,212px) 1fr}' }], rot: 'höchstens die Hälfte' },
  { teil: '2', name: 'Obergrenze nur in JS (Fenster wird schmaler)', datei: CSS, alt: '{grid-template-columns:min(var(--nav-b,212px),50vw) 1fr}', neu: '{grid-template-columns:var(--nav-b,212px) 1fr}', rot: 'schmaleres Fenster' },
  { teil: '2', name: 'Doppelklick setzt nicht zurück', datei: APP, alt: 'nbTipp = 0; delete E.navBreite;', neu: 'nbTipp = 0;', rot: 'Doppelklick auf den Griff' },
  { teil: '2', name: 'unter 120 px klappt nicht ein', datei: APP, alt: 'if (z.jetzt < NAV_ZU) E.navZu = true; else', neu: 'if (false) E.navZu = true; else', rot: 'unter 120 px gezogen' },
  { teil: '2', name: 'Browser zieht selbst mit', datei: APP, alt: 'ev.button > 0) return; ev.preventDefault();', neu: 'ev.button > 0) return;', rot: 'unter 120 px gezogen' },
  { teil: '2', name: 'Tastatur tut nichts', datei: APP, alt: "['ArrowLeft', 'ArrowRight', 'Home'].includes(ev.key)", neu: '[].includes(ev.key)', rot: 'Tastatur' },
  // 3 · Zahl-Pillen
  { teil: '3', name: 'offen: Zahl wieder auf dem Symbol', datei: CSS, alt: '.mx.breit .nav:not(.zu) button[data-go] .nzahl,.mx .fl-knoepfe button .nzahl{', neu: '.mx .fl-knoepfe button .nzahl{', rot: 'offen: keine Zahl liegt auf ihrem Symbol' },
  { teil: '3', name: 'eingeklappt: Zahl wieder auf dem Symbol', datei: CSS, alt: ';top:auto;right:auto;bottom:calc(50% + 11px);left:calc(50% + 1px)}', neu: ';top:auto;right:auto;bottom:calc(50% - 11px);left:calc(50% - 11px)}', rot: 'eingeklappt: keine Zahl liegt auf ihrem Symbol' },
  { teil: '3', name: 'fliegende Leiste: Zahl wieder auf dem Symbol', datei: CSS, alt: '.mx.breit .nav:not(.zu) button[data-go] .nzahl,.mx .fl-knoepfe button .nzahl{', neu: '.mx.breit .nav:not(.zu) button[data-go] .nzahl{', rot: 'fliegende Leiste: keine Zahl liegt' },
  // 4 · Drucken
  { teil: '4', name: 'kein Drucken in der Seitenleiste', datei: APP, alt: "${druckNavi('rail')}${bibNavi('rail')}", neu: "${bibNavi('rail')}", rot: 'Seitenleiste: Eintrag „Drucken“ vorhanden' },
  { teil: '4', name: 'kein Drucken in der fliegenden Leiste', datei: APP, alt: "${druckNavi('fl')}${bibNavi('fl')}", neu: "${bibNavi('fl')}", rot: 'fliegende Leiste: Eintrag vorhanden' },
  { teil: '4', name: '„Dieses Getränk“ immer', datei: APP, alt: "const r = (Z.view === 'getraenk' || Z.view === 'mix') && Z.uid ? getr(Z.uid) : null;", neu: 'const r = A.getraenke.find((x) => x.name);', rot: 'fehlt, solange keins offen' },
  { teil: '4', name: 'Einkaufsliste über print() der Seite', datei: APP, alt: "z('ek-drucken', 'cart'", neu: "z('drucken', 'cart'", rot: 'Einkaufsliste leer' },
  { teil: '4', name: 'Karte über print() der Seite (in der APK stumm)', datei: APP, alt: "z('karte-drucken', 'plan'", neu: "z('drucken', 'plan'", rot: 'Getränkekarte: druckt' },
  { teil: '4', name: 'Karte ohne Getränke', datei: APP, alt: "gerichte: an.posten.filter((p) => p.abschnitt === ai && getr(p.uid)).map(", neu: "gerichte: an.posten.filter(() => false).map(", rot: 'Getränkekarte: druckt' },
  { teil: '4', name: 'keine Karte in der Liste', datei: APP, alt: '.filter((x) => x.posten.some((p) => getr(p.uid))).sort(', neu: '.filter(() => false).sort(', rot: 'Getränkekarte · Gartenfest' },
  { teil: '4', name: 'eingeklappt: Drucken klappt nicht aus', datei: APP, alt: "Z.druckAuf = !Z.druckAuf; if (Z.druckAuf && E.navZu && breit()) { E.navZu = false; einstSichern(); }", neu: 'Z.druckAuf = !Z.druckAuf;', rot: 'eingeklappte Leiste' },
  { teil: '4', name: 'nicht übersetzt', datei: APP, alt: "t = L('Drucken', 'Print')", neu: "t = L('Drucken', 'Drucken')", rot: 'Englisch' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }];
let tot = 0;
for (const f of faelle) for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_navi.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-navi-mx-'));
  try {
    for (const d of ['neu', 'kern', 'getraenke', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true });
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
