// Gegenprobe zu Paket H im Mixarium (Klaus 08.12.2026): Buch umbenennen, Text/Link teilen in der APK. Der Kern ist im Rezeptbuch gegengeprüft
// (Mein-Rezeptbuch tests/gegenprobe_paket_h.mjs); hier stehen die Fälle der App dieses Repos. Je Fall eine Wegwerf-Kopie, eine Sabotage, dann die
// Probe; jeder Fall muss ROT werden, mit dem NAMEN seiner Zusicherung.
//   node tests/gegenprobe_paket_h.mjs · NUR_ANKER=1 … · NUR_FALL=<teil des Namens> …
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd(), ELECTRON = process.env.ELECTRON || '';
const BI = 'neu/bibliothek.mjs', APP = 'neu/app.mjs';
const FAELLE = [
  { name: 'Folge nicht mitgezogen', datei: BI, alt: '      E().bibFolge = app.m().folgeUmbenennen(E().bibFolge, r.alt, r.name);\n', neu: '', probe: 'browser-bib', rot: 'die Folge zieht mit' },
  { name: 'offenes Buch nicht mitgezogen', datei: BI, alt: "if (String(E().buch?.name || '').toLowerCase() === r.alt.toLowerCase()) E().buch = { ...E().buch, name: r.name };", neu: '', probe: 'browser-bib', rot: 'das offene Buch heißt jetzt Aperitivo' },
  { name: 'Rechtsklick tut nichts', datei: BI, alt: '    umbenennenFenster(el.dataset.buch);\n', neu: '', probe: 'browser-bib', rot: 'Rechtsklick (Maus) öffnet' },
  { name: 'offenes Buch ohne Umbenennen', datei: BI, alt: '<button class="knopf" data-a="bib-umbenennen" data-buch="${esc(name)}">', neu: '<button class="knopf" data-a="x" data-buch="${esc(name)}">', probe: 'browser-bib', rot: 'ein Tipp aufs offene Buch bietet' },
  { name: 'Umbenennen ruft den Kern nicht', datei: BI, alt: '      try { r = await app.t().buchUmbenennen(alt, name); }', neu: "      try { r = { art: 'gleich', name }; }", probe: 'browser-bib', rot: 'genau eine Datei mit dem neuen Namen' },
  { name: 'Getränk teilen über navigator.share', datei: APP, alt: '  const r = await teileText(text, titel);', neu: "  let r; try { if (navigator.share) { await navigator.share({ title: titel, text }); r = { art: 'geteilt' }; } else { await navigator.clipboard.writeText(text); r = { art: 'kopiert', alt: false }; } } catch { r = { art: 'fehler', text: '' }; }", probe: 'browser-teilen', rot: '„Teilen“ am Getränk ruft AppDatei.teileText' },
  { name: 'Link teilen nur mit navigator.share', datei: APP, alt: 'titel: v.name })}</div><div class="reihe" style="margin-top:12px">${kannTextTeilen() ?', neu: 'titel: v.name })}</div><div class="reihe" style="margin-top:12px">${navigator.share ?', probe: 'browser-teilen', rot: 'im QR-Fenster steht in der APK' },
  { name: 'stille Zwischenablage', datei: APP, alt: "  if (r.art === 'kopiert') melde(", neu: '  if (false) melde(', probe: 'browser-teilen', rot: 'und die Meldung sagt es ehrlich' },
  { name: 'qr-teilen teilt den Titel', datei: APP, alt: "  'qr-teilen'() { teilen(Z.teilTitel || '', Z.teil || ''); return false; },", neu: "  'qr-teilen'() { teilen(Z.teilTitel || '', Z.teilTitel || ''); return false; },", probe: 'browser-teilen', rot: 'und „Link teilen“ gibt den Link' },
];
const PROBE = { 'browser-bib': ['node', ['tests/smoke_neu_bibliothek.mjs']], 'browser-teilen': ['node', ['tests/smoke_neu_text_teilen.mjs']] };
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));

let tot = 0;
for (const f of faelle) { const n = readFileSync(join(WURZEL, f.datei), 'utf8').split(f.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${f.datei}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length - tot} Anker gut · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }

const lauf = (befehl, args, cwd) => new Promise((fertig) => { let aus = ''; const k = spawn(befehl, args, { cwd, env: { ...process.env, WURZEL: cwd, ELECTRON } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0, uebersprungen = 0;
for (const f of faelle) {
  if (f.probe === 'windows' && !ELECTRON) { uebersprungen++; console.log(`  – übersprungen (ELECTRON fehlt): ${f.name}`); continue; }
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-paket-h-'));
  try {
    for (const d of ['neu', 'kern', 'getraenke', 'ausgaben', 'icons', 'beispiele', 'assets', 'sbkim', 'tests', 'test', 'paket/windows', 'tools', 'package.json']) if (existsSync(join(WURZEL, d))) cpSync(join(WURZEL, d), join(ort, d), { recursive: true });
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
