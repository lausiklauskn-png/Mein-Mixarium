// Gegenprobe zum Tresor-Ordner (Klaus 07.12.2026, wie Mein Rezeptbuch 0.27.0; kein Bau-Schritt, die Probe misst die Kopie direkt): je Fall eine Wegwerf-Kopie, eine Sabotage an genau einer Stelle, dann die Probe.
// Jeder Fall muss ROT werden, und zwar mit dem NAMEN seiner Zusicherung (eine andere rote Zeile oder ein Absturz zählt als „gestolpert“).
//   node tests/gegenprobe_tresorordner.mjs              alle Fälle (Browser, Node, Windows-Hülle wenn ELECTRON gesetzt ist)
//   NUR_ANKER=1 node tests/gegenprobe_tresorordner.mjs  nur prüfen, dass jeder Anker genau einmal trifft (Sekunden)
//   NUR_FALL=<teil des Namens> …                        nur passende Fälle
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd(), ELECTRON = process.env.ELECTRON || '';
const FAELLE = [
  { name: 'Satz vor der Wahl fehlt', datei: 'neu/tresor-ordner.mjs', alt: '`<p class="ftext" id="to-satz">${esc(toSatz())}</p>', neu: '`<p class="ftext" id="to-satz"></p>', probe: 'browser', rot: 'vor der Wahl steht der Satz' },
  { name: 'Sichern geht am Ordner vorbei', datei: 'neu/app.mjs', alt: 'async sichern() { if (E.tresorOrdner) { const t = await tresorTeilLaden(); if (await t.klar(false)) return t.sichern(); } sichernDatei();', neu: 'async sichern() { sichernDatei();', probe: 'browser', rot: 'Sichern legt die Sicherung in den Ordner' },
  { name: 'Aufräumen nimmt auch von Hand gespeicherte', datei: 'kern/oberflaeche/tresorordner.mjs', alt: 'liste.filter((x) => istAuto(x.name) && /\\.json$/i.test(x.name))', neu: 'liste.filter((x) => /\\.json$/i.test(x.name))', probe: 'browser', rot: 'die von Hand gespeicherte bleibt' },
  { name: 'sechs statt fünf bleiben', datei: 'kern/oberflaeche/tresorordner.mjs', alt: 'export const AUTO_BEHALTEN = 5;', neu: 'export const AUTO_BEHALTEN = 6;', probe: 'browser', rot: 'fünf automatische bleiben' },
  { name: 'keine automatische nach der Wahl', datei: 'neu/tresor-ordner.mjs', alt: "melde(fuelle(L('Tresor-Ordner: „{0}“', 'Vault folder: “{0}”'), (st && st.ort) || '')); tresorAutoPlanen(1500);", neu: "melde(fuelle(L('Tresor-Ordner: „{0}“', 'Vault folder: “{0}”'), (st && st.ort) || ''));", probe: 'browser', rot: 'kurz nach der Wahl: eine automatische Sicherung' },
  { name: 'zweimal am selben Tag', datei: 'kern/oberflaeche/tresorordner.mjs', alt: 'return m.tag !== tagVon(jetzt) && m.pruef !== pruef;', neu: 'return m.pruef !== pruef || true;', probe: 'browser', rot: 'beim Verlassen am selben Tag keine zweite' },
  { name: 'Start lädt den Baustein immer', datei: 'neu/app.mjs', alt: '  tresorAutoPlanen(8000);   /*', neu: '  tresorTeilLaden().then((t) => t.bereit()); tresorAutoPlanen(8000);   /*', probe: 'browser', rot: 'ohne gewählten Ordner lädt der Start den Baustein nicht' },
  { name: 'Einzeldatei trägt die Getränkekarten', datei: 'neu/tresor-ordner.mjs', alt: 'einzeln: true, knoten:', neu: 'einzeln: true, menu: h.A.karten || [], knoten:', probe: 'browser', rot: 'ohne Karten, Anlässe, Einkauf und Plan' },
  { name: 'Ersetzen mit Einzeldatei löscht Karten', datei: 'neu/app.mjs', alt: 'karten: ein ? A.karten : g.karten', neu: 'karten: g.karten', probe: 'browser', rot: 'Getränkekarten, Anlässe und eigene Kategorien bleiben' },
  { name: 'Ordner heißt „Rezepte“ statt „Getränke“', datei: 'neu/tresor-ordner.mjs', alt: "rezepte: 'Getränke', nativ:", neu: 'nativ:', probe: 'browser', rot: 'je Getränk eine Datei unter seinem Namen' },
  { name: 'Haken zählen nicht mit', datei: 'neu/tresor-ordner.mjs', alt: "wahl: (x) => { if (x.checked) TR.wahl.add(x.value); else TR.wahl.delete(x.value);", neu: "wahl: (x) => {", probe: 'browser', rot: 'der Knopf zählt mit' },
  { name: 'Doppelte Namen überschreiben', datei: 'kern/oberflaeche/tresorordner.mjs', alt: "  if (!da.has((basis + endung).toLowerCase())) return basis + endung;", neu: '  return basis + endung;', probe: 'browser', rot: 'derselbe Name noch einmal' },
  { name: 'älteste zuerst', datei: 'kern/oberflaeche/tresorordner.mjs', alt: '(b.datum || 0) - (a.datum || 0) || String(b.name).localeCompare(String(a.name))', neu: '(a.datum || 0) - (b.datum || 0) || String(a.name).localeCompare(String(b.name))', probe: 'browser', rot: 'Sicherungen: alle sieben, die neueste zuerst' },
  { name: 'kein Wiederherstellen in Erste Schritte', datei: 'neu/app.mjs', alt: "(tresorMoeglich() ? k('erste-tresor'", neu: "(false ? k('erste-tresor'", probe: 'browser', rot: 'steht in den ersten Schritten' },
  { name: 'Handy-Browser schweigt', datei: 'neu/tresor-ordner.mjs', alt: "Sicherungen landen im Download-Ordner. In der App und am Computer (Chrome, Edge) geht es.', 'This browser", neu: "', 'This browser", probe: 'browser', rot: 'die Einstellungen sagen ehrlich' },
  { name: 'ältere APK: still', datei: 'neu/tresor-ordner.mjs', alt: "? L('Diese Fassung der App kennt den Tresor-Ordner noch nicht. Bitte die App aktualisieren.', 'This version of the app does not know the vault folder yet. Please update the app.') :", neu: "? '' :", probe: 'browser', rot: 'ältere APK ohne Plugin' },
  { name: 'Kern nicht app-neutral', datei: 'kern/oberflaeche/tresorordner.mjs', alt: "const app = dateiName(titel, 'App')", neu: "const app = 'Mein Rezeptbuch'", probe: 'node', rot: 'Mixarium mit eigenem Ordner' },
  /* tresorPfad hat drei Riegel, die einander decken (im Rezeptbuch gemessen); sabotiert wird die ganze Prüfung. Benannte Grenze wie dort. */
  { name: 'Hülle ohne Pfadprüfung', datei: 'paket/windows/pfad.cjs', alt: "  const teile = r.split('/');\n", neu: "  return path.resolve(wurzel, r);\n", probe: 'windows', rot: '„..“, absolute Pfade' },
  { name: 'Hülle folgt Verknüpfungen', datei: 'paket/windows/pfad.cjs', alt: "if (echt !== echteW && !echt.startsWith(echteW + path.sep)) return '';", neu: '', probe: 'windows', rot: '„..“, absolute Pfade' },
];
const PROBE = { browser: ['node', ['tests/smoke_neu_tresorordner.mjs']], node: ['node', ['--test', 'tests/getraenke/kern-tresorordner.test.mjs']], windows: ['xvfb-run', ['-a', 'node', 'tests/smoke_windows_tresor.mjs']] };
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));

let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length - tot} Anker gut · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }

const lauf = (befehl, args, cwd) => new Promise((fertig) => { let aus = ''; const k = spawn(befehl, args, { cwd, env: { ...process.env, WURZEL: cwd, ELECTRON } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0, uebersprungen = 0;
for (const f of faelle) {
  if (f.probe === 'windows' && !ELECTRON) { uebersprungen++; console.log(`  – übersprungen (ELECTRON fehlt): ${f.name}`); continue; }
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-tresor-'));
  try {
    for (const d of ['neu', 'kern', 'getraenke', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'paket/windows', 'tools', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true });
    const p = join(ort, f.datei), t = readFileSync(p, 'utf8'); if (t.split(f.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); continue; }
    writeFileSync(p, t.replace(f.alt, f.neu));
    const [b, a] = PROBE[f.probe], r = await lauf(b, a, ort);
    const rote = r.aus.split('\n').filter((z) => /✗ ROT|not ok|✖/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ') || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker${uebersprungen ? ` · ${uebersprungen} übersprungen` : ''}`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
