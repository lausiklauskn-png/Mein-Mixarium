// Gegenprobe zu „Quanto costa?“ im Mixarium (Klaus 01.12./07.12.2026, nach dem Muster von Mein Rezeptbuch tests/gegenprobe_kosten.mjs):
// je Fall eine Wegwerf-Kopie, eine Sabotage an genau einer Stelle, dann die Probe. Jeder Fall muss ROT werden, und zwar mit dem NAMEN
// seiner Zusicherung (eine andere rote Zeile oder ein Absturz ohne sie zählt als „aus falschem Grund“).
//   WFPDF_KLON=<Workflow-PDF-Klon> node tests/gegenprobe_kosten.mjs   alle Fälle
//   NUR_ANKER=1 node tests/gegenprobe_kosten.mjs                      nur prüfen, dass jeder Anker genau einmal trifft (Sekunden)
//   NUR_FALL=<teil des Namens> …                                      nur passende Fälle
// Kein Bau-Schritt: die neue App unter neu/ wird so gemessen, wie sie liegt (die alte index.html/QC ist nicht beteiligt).
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd(), KLON = process.env.WFPDF_KLON || resolve(WURZEL, '..', 'Workflow-PDF');
const FAELLE = [
  { name: 'Start lädt den Rechner immer', datei: 'neu/app.mjs', alt: '  tresorAutoPlanen(8000);   /*', neu: '  kostenUi(); tresorAutoPlanen(8000);   /*', probe: 'browser', rot: 'der Start lädt weder den Rechner' },
  { name: 'Knopf mit Text', datei: 'neu/app.mjs', alt: 'title="Quanto costa?">${I(\'rechner\')}</button>', neu: 'title="Quanto costa?">${I(\'rechner\')}<small>Kosten</small></button>', probe: 'browser', rot: 'nur das Symbol, kein Text' },
  { name: 'ganze Packung statt verbrauchtem Anteil', datei: 'kern/modell/kosten.mjs', alt: 'return { betrag: (Number(preis.preis) / packBasis) * brauch, ungefaehr };', neu: 'return { betrag: Number(preis.preis), ungefaehr };', probe: 'browser', rot: '5 cl aus der 0,7-l-Flasche' },
  { name: 'Mengen folgen den Portionen nicht', datei: 'neu/kosten.mjs', alt: 'menge = [skaliere(z.amt, f), z.unit]', neu: 'menge = [skaliere(z.amt, 1), z.unit]', probe: 'browser', rot: 'die Mengen folgen' },
  { name: 'Portionen-Knopf trägt data-d (öffnet ein Getränk, schließt das Fenster)', datei: 'neu/kosten.mjs', alt: 'data-a="ko-port" data-schritt="1"', neu: 'data-a="ko-port" data-d="1" data-schritt="1"', probe: 'browser', rot: 'die Mengen folgen' },
  { name: 'Neuzeichnen verliert den getippten Einkauf', datei: 'neu/kosten.mjs', alt: 'function feldMerken() { const t = $(\'ko-einkauf\'); if (t && K) K.text = t.value;', neu: 'function feldMerken() { const t = null;', probe: 'browser', rot: 'ein Neuzeichnen der App' },
  { name: 'Bar-Wörter fehlen (nur der Kern)', datei: 'neu/kosten.mjs', alt: "import { zuordnenBar as zuordnen } from '../getraenke/kosten.mjs';", neu: "import { zuordnen } from '../kern/modell/kosten.mjs';", probe: 'browser', rot: 'Bacardi → weißer Rum' },
  { name: 'Bar-Wörter ordnen still zu', datei: 'getraenke/kosten.mjs', alt: "return mehr.length ? { ...a, vorschlaege: [...a.vorschlaege, ...mehr].slice(0, 3) } : a;", neu: "return mehr.length ? { ...a, sicher: true, zutat: mehr[0], vorschlaege: [...a.vorschlaege, ...mehr].slice(0, 3) } : a;", probe: 'browser', rot: 'NICHT still zugeordnet' },
  { name: 'Marke still zugeordnet (Kern)', datei: 'kern/modell/kosten.mjs', alt: "best.wert >= SICHER_AB && best.art !== 'verwandt' &&", neu: 'best.wert >= 0.5 &&', probe: 'kern-getraenke', rot: 'Marke auf dem Bon wird nur VORSCHLAG' },
  { name: 'kein Wert am Getränk', datei: 'neu/app.mjs', alt: 'return t ? `<p class="kosten-zeile"', neu: 'return t && false ? `<p class="kosten-zeile"', probe: 'browser', rot: 'am Getränk: Kosten · Portionen' },
  { name: 'Fenster zu ohne `zu`', datei: 'neu/app.mjs', alt: '  if (zeichne.fenster && zeichne.fenster !== Z.fenster && zeichne.fenster.zu) { const f = zeichne.fenster; zeichne.fenster = null; f.zu(); }\n', neu: '', probe: 'browser', rot: 'am Getränk: Kosten · Portionen' },
  { name: 'kein Verlauf beim Schließen', datei: 'neu/kosten.mjs', alt: 'if (erg.summe > 0 && (jetzt !== k.vorher || !(kosten.verlauf || []).length)) kosten = verlaufMerken(kosten, erg);', neu: '', probe: 'browser', rot: 'am Getränk: Kosten · Portionen' },
  { name: 'Veränderung fehlt', datei: 'neu/app.mjs', alt: 'if (w.vorher && w.prozent != null) t +=', neu: 'if (false) t +=', probe: 'browser', rot: 'neben dem Wert: vorher' },
  { name: 'Wochenplan-Schalter ohne Wirkung', datei: 'neu/app.mjs', alt: '(r.kosten && r.kosten.plan === false ? null :', neu: '(false ? null :', probe: 'browser', rot: 'abgewählt: im Wochenplan steht nichts' },
  { name: 'Druck ohne Kostenzeile', datei: 'neu/app.mjs', alt: "kosten: roh.kosten && roh.kosten.druck === false ? '' : kostenText(roh, Z.port) });", neu: '});', probe: 'browser', rot: 'im Druck steht die Kostenzeile' },
  { name: 'keine Meldung neuer Bons', datei: 'neu/app.mjs', alt: "(() => bonsPruefen(), { timeout: 10000 })", neu: "(() => {}, { timeout: 10000 })", probe: 'browser', rot: 'die App meldet „3 neue Bons“' },
  { name: 'Bon bleibt liegen', datei: 'neu/kosten.mjs', alt: '      if (n) bonErledigen(P);\n', neu: '', probe: 'browser', rot: 'danach: der Bon liegt in Bons/erledigt' },
  { name: 'erledigt kopiert statt verschoben', datei: 'kern/oberflaeche/tresorordner.mjs', alt: 'await (await ordnerIn(vo, false)).removeEntry(vn); return true;', neu: 'return true;', probe: 'browser', rot: 'verschoben, nicht kopiert' },
  { name: 'PDF ohne Textebene: still', datei: 'neu/kosten.mjs', alt: "if (!t.trim()) throw new Error(L('Dieses PDF hat keine Textebene.", neu: "if (false) throw new Error(L('Dieses PDF hat keine Textebene.", probe: 'browser', rot: 'ein PDF ohne Textebene' },
  { name: 'KI ohne Halt', datei: 'neu/kosten.mjs', alt: '    if (stellen.length) {', neu: '    if (false) {', probe: 'browser', rot: 'die App hält einmal an' },
  { name: 'KI-Vorschlag vorgewählt', datei: 'neu/kosten.mjs', alt: 'P.ki[offen[x.posten].k] = x.zutat;', neu: '{ P.ki[offen[x.posten].k] = x.zutat; P.wahl[offen[x.posten].k] = x.zutat; }', probe: 'browser', rot: 'auch ein „sicher“ der KI ist nicht vorgewählt' },
  { name: 'APK: geteiltes PDF wird übergangen', datei: 'neu/app.mjs', alt: 'if (e.bytes || (text &&', neu: 'if ((text &&', probe: 'browser', rot: 'die App fragt: für welches Getränk?' },
  { name: 'APK: jede Datei gilt als Bon', datei: 'neu/app.mjs', alt: "if (e.bytes || (text && !/^\\s*[{[]/.test(text) &&", neu: "if (e.bytes || (text &&", probe: 'browser', rot: 'eine Sicherung über „Öffnen mit“ bleibt eine Sicherung' },
  { name: 'Kosten im QR-Code', datei: 'kern/teilen/qr.mjs', alt: 'const d = { v: 2, n: r.name,', neu: 'const d = { v: 2, k: r.kosten, n: r.name,', probe: 'browser', rot: 'der QR-Code trägt keine Kosten' },
  { name: 'Kern: Bon-Liste nimmt alles', datei: 'kern/oberflaeche/tresorordner.mjs', alt: '.filter((x) => x && istBonDatei(x.name))', neu: '.filter((x) => x)', probe: 'kern-tresor', rot: 'Bons: Liste nur .pdf/.txt' },
  { name: 'Android: jede Endung', datei: 'paket/android/TresorOrdnerPlugin.java.vorlage', alt: '(x.equals("json") || x.equals("pdf") || x.equals("txt"))', neu: '(true)', probe: 'android', rot: 'Bons: intent-filter' },
  { name: 'Windows: Verschieben ohne Endungsprüfung', datei: 'paket/windows/pfad.cjs', alt: "  if (!TRESOR_ENDUNGEN.includes(endungVon(von)) || endungVon(von) !== endungVon(nach)) return 'Endung abgelehnt';\n", neu: '', probe: 'windows', rot: 'Tresor-Bons' },
  /* Klaus 08.12.2026 (Kern 0.44 wie Mein Rezeptbuch 0.29): Dose, Früchte, Bund und Blatt, eigenes Stückgewicht, nicht mitrechnen */
  { name: 'Fenster: kein Hinweis zur Dose', datei: 'neu/kosten.mjs', alt: '${r.ings.some((z) => istPackungswort(z.unit)) ?', neu: '${false ?', probe: 'browser', rot: 'kurzer Hinweis auf Füllmenge' },
  { name: 'Fenster: kein Gewichtsfeld', datei: 'neu/kosten.mjs', alt: 'const stueckNoetig = (zeile, z) => !zeile.vorrat &&', neu: 'const stueckNoetig = (zeile, z) => false &&', probe: 'browser', rot: 'Granatapfel unbekannt' },
  { name: 'Fenster: Schalter ohne Wirkung', datei: 'neu/kosten.mjs', alt: 'K.kosten = ohneSetzen(K.kosten, z.name, el.checked); nachrechnen();', neu: 'nachrechnen();', probe: 'browser', rot: 'Minze aus dem Garten' },
  { name: 'Kern: Bund gleich Blatt (Kopie)', datei: 'kern/modell/kosten.mjs', alt: 'if (uz !== up && ((uz in KRAUT_G)', neu: 'if (false && uz !== up && ((uz in KRAUT_G)', probe: 'browser', rot: '6 Blatt Minze aus einem Bund' },
  { name: 'Kern: Packungs-Regel weg (Kopie)', datei: 'kern/modell/kosten.mjs', alt: "if (istPackungswort(zutat && zutat.unit) && pe.basis !== 'stk') {", neu: 'if (false) {', probe: 'browser', rot: '„1 Dose Mango“' },
];
const PROBE = { browser: ['node', ['tests/smoke_neu_kosten.mjs']], 'kern-getraenke': ['node', ['--test', 'tests/getraenke/kosten.test.mjs']], 'kern-tresor': ['node', ['--test', 'tests/getraenke/kern-tresorordner.test.mjs']],
  android: ['node', ['--test', 'tests/getraenke/paket-android-teilen.test.mjs']], windows: ['node', ['--test', 'tests/getraenke/paket-windows-dateien.test.mjs']] };
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));

let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length - tot} Anker gut · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }

const lauf = (befehl, args, cwd) => new Promise((fertig) => { let aus = ''; const k = spawn(befehl, args, { cwd, env: { ...process.env, WURZEL: cwd, WFPDF_KLON: KLON } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
for (const f of faelle) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-kosten-mx-'));   /* jede Kopie hat ihre eigenen Ablagen: zwei Läufe teilen nichts */
  try {
    for (const d of ['neu', 'kern', 'getraenke', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'paket', 'tools', 'package.json', 'KERN.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true, filter: (q) => !q.includes('node_modules') });
    const p = join(ort, f.datei), t = readFileSync(p, 'utf8'); if (t.split(f.alt).length !== 2) { tot++; console.log(`  ✗ TOTER ANKER: ${f.name}`); continue; }
    writeFileSync(p, t.replace(f.alt, f.neu));
    const [b, a] = PROBE[f.probe], r = await lauf(b, a, ort);
    const rote = r.aus.split('\n').filter((z) => /✗ ROT|not ok|✖/.test(z));
    if (!rote.length && r.c === 0) { durch++; console.log(`  ✗ DURCHGERUTSCHT: ${f.name}`); }
    else if (rote.some((z) => z.includes(f.rot))) { gefangen++; console.log(`  ✓ gefangen: ${f.name}`); }
    else { gestolpert++; console.log(`  ✗ ROT AUS FALSCHEM GRUND: ${f.name} — ${rote.slice(0, 2).join(' | ') || 'Rückgabe ' + r.c}`); }
  } finally { rmSync(ort, { recursive: true, force: true }); }
}
console.log(`\n${gefangen} gefangen · ${durch} durchgerutscht · ${gestolpert} aus falschem Grund · ${tot} tote Anker`);
process.exitCode = durch || gestolpert || tot ? 1 : 0;
