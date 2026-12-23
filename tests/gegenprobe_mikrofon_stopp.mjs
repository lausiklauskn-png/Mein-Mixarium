// Gegenprobe zu tests/smoke_mikrofon_stopp.mjs: jeder Fall sabotiert in einer Wegwerf-Kopie genau eine Stelle des Mikrofon-Fixes
// (Kern 0.55.1 und die App-Seite im Mixarium) und verlangt, dass die Probe ROT wird – mit dem Namen der Zusicherung in der roten Zeile.
// NUR_ANKER=1 prüft nur, ob jeder Anker genau einmal trifft. NUR_FALL=<Teil des Namens> fährt einzelne Fälle.
// Benannte Grenze: „ein zweiter start() derselben Erkennung stoppt die alte Aufnahme“ und „ein neues aufnehmen() schliesst das alte“
// decken einander (beide Riegel lassen keinen zweiten Strom offen) – sie haben einen gemeinsamen Fall.
// Nachgezogen aus Mein Rezeptbuch (#605); dazu die App-Fälle (neu/spracherkennung.mjs). Die Kopie trägt alles, was neu/ lädt (kern, getraenke, ausgaben, beispiele, sbkim, icons) und tests.
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path'; import { tmpdir } from 'node:os';
const D = 'kern/oberflaeche/spracherkennung.mjs', A = 'neu/spracherkennung.mjs';
const FAELLE = [
  { name: 'früher Stopp wartet aufs Mikrofon', anker: [[D, 'const strom = await Promise.race([warten, abbruch]);', 'const strom = await warten;']], rot: 'sie endet sofort' },
  { name: 'spät aufgehendes Mikrofon bleibt offen', anker: [[D, 'warten.then((strom) => { if (gestoppt) zu(strom); }, () => {});', '']], rot: 'keine Spur „live“' },
  { name: 'zweite Aufnahme schliesst die erste nicht', anker: [[D, 'if (offeneAufnahme && offeneAufnahme !== ich) offeneAufnahme.stopp();', ''], [D, 'if (this._a) this._a.stopp();   /*', '/*']], rot: 'höchstens ein' },
  { name: 'abgebrochene Aufnahme geht weiter Richtung Whisper', anker: [[D, 'if (this._aus || abgebrochen) return;', 'if (this._aus) return;']], rot: 'nur ein Ende' },
  { name: 'keine Phase „startet“', anker: [[D, "this._a = a; melde('onstart'); phase('startet');", "this._a = a; melde('onstart'); phase('hoert');"]], rot: 'Phase „startet“' },
  { name: 'beiOffen schon vor dem Mikrofon', anker: [[D, "const warten = medien.getUserMedia(", "try { beiOffen(); } catch { /* */ } const warten = medien.getUserMedia("]], rot: 'beiOffen kommt erst' },
  { name: 'abgebrochen fehlt im normalen Ergebnis', anker: [[D, 'sek: audio.length / 16000, abgebrochen: false });', 'sek: audio.length / 16000 });']], rot: 'gibt ein Aufnahme-Ergebnis' },
  { name: 'Aufbau wirft: Mikrofon bleibt offen', anker: [[D, 'catch (f) { zu(strom); try { if (ctx) Promise', 'catch (f) { try { if (ctx) Promise']], rot: 'ScriptProcessor wirft: danach ist das Mikrofon zu' },
  { name: 'App: Testfeld ohne Phase „startet“', anker: [[A, "T.laeuft = 'startet'; zeichne();", "T.laeuft = 'hoert'; zeichne();"]], rot: 'vor dem Mikrofon steht „Mikrofon startet …“' },
  { name: 'App: Testfeld-Knopf ohne Text „Mikrofon startet …“', anker: [[A, ": T.laeuft === 'startet' ? L('Mikrofon startet …', 'Microphone is starting …') : L('Erkennt …'", ": L('Erkennt …'"]], rot: 'vor dem Mikrofon steht „Mikrofon startet …“' },
  { name: 'App: „Fertig“ fehlt, solange das Mikrofon startet', anker: [[A, "T.laeuft === 'hoert' || T.laeuft === 'startet' || sofort", "T.laeuft === 'hoert' || sofort"]], rot: '„Fertig“ ist schon da' },
  { name: 'App: beiOffen schaltet nicht auf „hört zu“', anker: [[A, "stilleEnde: Infinity, beiOffen: () => { if (T.laeuft === 'startet') { T.laeuft = 'hoert'; zeichne(); } } });", 'stilleEnde: Infinity });']], rot: 'schaltet es auf „Whisper hört zu …“' },
  { name: 'App: abgebrochenes Ergebnis geht an die Stufen', anker: [[A, "if (ton.abgebrochen) { T.laeuft = ''; zeichne(); return; }", '']], rot: 'keine Zeile, nichts an Whisper' },
  { name: 'App: Diktat ohne Text für die Phase „startet“', anker: [[A, "startet: L('Mikrofon startet …', 'Microphone is starting …'), laedt:", 'laedt:']], rot: 'unter dem Suchfeld steht „Mikrofon startet …“' },
  { name: 'Verbinden wirft: Mikrofon bleibt offen', anker: [[D, 'catch (f) { beendet = true; knoten.onaudioprocess = null; zu(strom);', 'catch (f) { beendet = true; knoten.onaudioprocess = null;']], rot: 'Verbinden wirft: danach' },
];
const nur = process.env.NUR_FALL, nurAnker = !!process.env.NUR_ANKER;
let gefangen = 0, durch = 0, falsch = 0, tot = 0;
for (const f of FAELLE) {
  if (nur && !f.name.includes(nur)) continue;
  const toteHier = f.anker.filter(([d, a]) => readFileSync(d, 'utf8').split(a).length !== 2);
  if (toteHier.length) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name} — ${toteHier.map((x) => x[1]).join(' | ')}`); continue; }
  if (nurAnker) { console.log(`  ✓ Anker trifft: ${f.name}`); continue; }
  const w = mkdtempSync(join(tmpdir(), 'gp-mikro-'));
  try {
    for (const o of ['kern', 'neu', 'tests', 'sbkim', 'icons', 'ausgaben', 'getraenke', 'beispiele']) cpSync(o, join(w, o), { recursive: true, filter: (q) => !q.includes('handbuch-bilder') });
    for (const [d, a, n] of f.anker) { const p = join(w, d); writeFileSync(p, readFileSync(p, 'utf8').replace(a, n)); }
    const r = spawnSync('node', [join(w, 'tests/smoke_mikrofon_stopp.mjs')], { env: { ...process.env, WURZEL: w }, encoding: 'utf8', timeout: 180000 });
    const rote = (r.stdout || '').split('\n').filter((z) => z.includes('ROT:'));
    if (!rote.length && !/ grün · 0 ROT/.test(r.stdout || '')) { falsch++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — die Probe lief nicht bis zur Schlusszeile`); }
    else if (!rote.length) { durch++; console.log(`  ✗ NICHT GEFANGEN: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { falsch++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote[0].trim()}`); }
  } finally { rmSync(w, { recursive: true, force: true }); }
}
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${falsch} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || falsch || tot ? 1 : 0;
