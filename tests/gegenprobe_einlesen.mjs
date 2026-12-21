// Gegenprobe zum Einlese-Fenster, zu den gestrafften Fenstern der Bibliothek und zu den Sicherheitskopien je Buch (Paket J mit Nachtrag,
// Klaus 21.12.2026, nachgezogen aus Mein Rezeptbuch): je Fall eine Wegwerf-Kopie, eine Sabotage
// an genau einer Stelle, dann die Probe. Jeder Fall muss ROT werden, und zwar mit dem NAMEN seiner Zusicherung.
//   node tests/gegenprobe_einlesen.mjs              alle Fälle
//   NUR_ANKER=1 node tests/gegenprobe_einlesen.mjs  nur prüfen, dass jeder Anker genau einmal trifft (Sekunden)
//   NUR_FALL=<teil des Namens> …                    nur passende Fälle
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const K = 'kern/oberflaeche/tresorordner.mjs', A = 'neu/app.mjs', BI = 'neu/bibliothek.mjs', T = 'neu/tresor-ordner.mjs';
const FAELLE = [
  /* Kern (über den Pin; hier gegen die Probe des Mixariums) */
  { name: 'Kopien wieder über alle Bücher', datei: K, alt: 'const b = kopieBuch(x.name);', neu: "const b = '';", probe: 'node', rot: 'Je Buch 5 Kopien' },
  { name: 'Buchname behält Datum und (auto)', datei: K, alt: "  for (let alt = ''; alt !== n;) {", neu: '  for (let alt = n; alt !== n;) {', probe: 'browser', rot: 'Titel: Buchname aus dem Dateinamen' },
  { name: 'Doppelname überschreibt', datei: K, alt: '  if (!da.has(n.toLowerCase())) return n;', neu: '  return n;', probe: 'browser', rot: 'Doppelname' },
  { name: 'Kopie als Buch (Kern)', datei: K, alt: '.filter((x) => !istKopie(x.name) && !istAuto(x.name));', neu: ';', probe: 'node', rot: 'NUR Bücher' },
  { name: 'Kopie als Buch (Browser)', datei: K, alt: '.filter((x) => !istKopie(x.name) && !istAuto(x.name));', neu: ';', probe: 'browser', rot: 'erscheint nie als Buch' },
  /* App: Einlese-Fenster */
  { name: 'Ersetzen als großer Knopf', datei: A, alt: '<button class="knopf hell" data-a="fenster-zu" id="ein-ab">', neu: '<button class="knopf" data-a="datei-ersetzen">Ersetzen</button><button class="knopf hell" data-a="fenster-zu" id="ein-ab">', probe: 'browser', rot: '„Ersetzen“ steht NICHT als Knopf da' },
  { name: 'Ersetzen ohne Rückfrage', datei: A, alt: "  const ja = await frageP(L('Wirklich ersetzen?'", neu: "  const ja = true || await frageP(L('Wirklich ersetzen?'", probe: 'browser', rot: 'der Textlink führt in die Rückfrage' },
  { name: 'Bibliothek nimmt die Getränke auch dazu', datei: A, alt: '  Z.bibAuf = true; if (E.navZu && breit())', neu: '  await einspielenDatei(w.text); Z.bibAuf = true; if (E.navZu && breit())', probe: 'browser', rot: 'die offenen Getränke bleiben, wie sie sind' },
  { name: 'Buch im fremden Format (rohe Datei)', datei: A, alt: '  const text = sicherungText(sammlungAus(w.roh,', neu: '  const text = w.text || sicherungText(sammlungAus(w.roh,', probe: 'browser', rot: 'im Format dieser App' },
  { name: 'offenes Buch ohne Namen', datei: A, alt: "Wird ein eigenes Buch „{0}“. „{1}“ bleibt, wie es ist.'", neu: "Wird ein eigenes Buch „{0}“. Das offene Buch bleibt, wie es ist.'", probe: 'browser', rot: 'erster Knopf nennt beide Bücher beim Namen' },
  { name: 'Dazunehmen ohne Namen', datei: A, alt: "fuelle(L('Zu „{0}“ dazunehmen', 'Add to “{0}”'), offen)", neu: "L('Zum offenen Buch dazunehmen', 'Add to the open book')", probe: 'browser', rot: 'zweiter Knopf: Zu „Bar“ dazunehmen' },
  { name: 'ohne Buch kein eigener Text', datei: A, alt: ": L('Zu meinen Getränken dazunehmen', 'Add to my drinks'))", neu: ": fuelle(L('Zu „{0}“ dazunehmen', 'Add to “{0}”'), ''))", probe: 'browser', rot: 'ohne offenes Buch' },
  { name: 'Einzeldatei nicht ausgenommen', datei: A, alt: 'if (!alt && !roh.einzeln && n && tresorMoeglich())', neu: 'if (!alt && n && tresorMoeglich())', probe: 'browser', rot: 'Einzeldatei' },
  { name: 'Fenster auch ohne Ordner', datei: A, alt: 'ja = !!(t.kann && st && st.gewaehlt);', neu: 'ja = true;', probe: 'browser', rot: 'Ordner noch nicht gewählt' },
  { name: 'Tresor-Liste am Fenster vorbei', datei: T, alt: 'await dateiGewaehlt({ text: async () => text, name }, name, alt);', neu: 'await dateiGewaehlt({ text: async () => text, name }, name, true);', probe: 'browser', rot: 'Tresor-Liste' },
  { name: 'Öffnen mit am Fenster vorbei', datei: A, alt: "    await dateiGewaehlt({ text: async () => text, name: e.name || '' }); zeichne(true); });", neu: "    await dateiGewaehlt({ text: async () => text, name: e.name || '' }, '', true); zeichne(true); });", probe: 'browser', rot: 'APK: „Öffnen mit“' },
  { name: 'Buchname ohne Dateinamen', datei: A, alt: "return einleseFenster({ text, roh, n }, herkunft || datei.name || '');", neu: "return einleseFenster({ text, roh, n }, herkunft);", probe: 'browser', rot: 'Titel: Buchname aus dem Dateinamen' },
  { name: 'Neustart vergisst das Buch', datei: A, alt: '    if (e) E = { ...E, ...e, fl: { ...E.fl, ...(e.fl || {}) } };', neu: '    if (e) E = { ...E, ...e, fl: { ...E.fl, ...(e.fl || {}) }, buch: null };', probe: 'browser', rot: 'Neustart: „Bar“ ist wieder offen' },
  { name: 'Einlese-Kopf mit Dateinamen', datei: A, alt: "wunsch, nT))}</span></h2>`,", neu: "wunsch, nT))} (${esc(datei)})</span></h2>`,", probe: 'browser', rot: 'Einlese-Fenster: kein „json“' },
  { name: 'alter Weg zeigt „.json“', datei: A, alt: '<p class="ftext" id="datei-name">${esc(ohneJson(herkunft))}</p>', neu: '<p class="ftext" id="datei-name">${esc(herkunft)}</p><p hidden></p>', probe: 'browser', rot: 'alter Weg: kein „json“' },
  /* App: Bibliothek */
  { name: 'Navi zeigt „.json“', datei: BI, alt: 'title="${esc(x.name)}">${esc(x.name)}</button>', neu: 'title="${esc(x.name)}">${esc(x.name)}.json</button>', probe: 'browser', rot: 'Bibliothek in der Navi: kein „json“' },
  { name: 'Beschriftung „Name“ zurück', datei: BI, alt: '=> `<span class="bib-feld">', neu: '=> `<label class="feld">Name</label><span class="bib-feld">', probe: 'browser', rot: 'keine Beschriftung „Name“' },
  { name: 'kein Mikrofon im Namensfeld', datei: BI, alt: "${app.mik ? app.mik('#' + id) : ''}", neu: '', probe: 'browser', rot: 'Neues Buch: Mikrofon im Feld' },
  { name: 'Mikrofon nicht übergeben', datei: A, alt: 'BIB.ui = m.bibliothek({ L, esc, ic: I, s: Z, mik: mikro, ', neu: 'BIB.ui = m.bibliothek({ L, esc, ic: I, s: Z, ', probe: 'browser', rot: 'Neues Buch: Mikrofon im Feld' },
  { name: 'Mikrofon unter dem Feld', datei: 'neu/app.css', alt: '.mx .bib-feld .mikro{position:absolute;right:6px;top:50%;transform:translateY(-50%)}', neu: '', probe: 'browser', rot: 'Mikrofon im Feld rechts' },
  { name: 'Kopf zweizeilig', datei: BI, alt: "<span class=\"bib-vor\">${L('Bibliothek', 'Library')} · </span>${text}</span></h2>", neu: "${text}<small>${L('Bibliothek', 'Library')}</small></span></h2>", probe: 'browser', rot: 'Kopf „Bibliothek · Neues Buch“ in einer Zeile' },
  { name: 'Handy-Kopf mit „Bibliothek ·“', datei: 'neu/app.css', alt: '@media (max-width:479px){.mx .bib-vor{display:none}}', neu: '', probe: 'browser', rot: '360 px: Kopf nur „Neues Buch“' },
];
const PROBE = { browser: ['node', ['tests/smoke_neu_einlesen.mjs']], node: ['node', ['--test', 'tests/getraenke/kern-bibliothek.test.mjs']] };
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));

let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length - tot} Anker gut · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }

const lauf = (befehl, args, cwd) => new Promise((fertig) => { let aus = ''; const k = spawn(befehl, args, { cwd, env: { ...process.env, WURZEL: cwd } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0, uebersprungen = 0;
for (const f of faelle) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-einlesen-'));
  try {
    for (const d of ['neu', 'kern', 'ausgaben', 'icons', 'getraenke', 'assets', 'sbkim', 'tests', 'paket', 'tools', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true });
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
