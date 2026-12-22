// Gegenprobe zu tests/smoke_neu_navi_seiten.mjs (Klaus 22.12.2026, PWA 10.0.0-vor82). Je Fall eine Wegwerf-Kopie, eine Sabotage, dann der
// betroffene Teil der Probe im Browser. Jeder Fall muss ROT werden, mit dem Namen seiner Zusicherung.
//   node tests/gegenprobe_navi_seiten.mjs · NUR_ANKER=1 … (nur die Anker) · NUR_FALL=<name> … · PARALLEL=3
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spawn } from 'node:child_process';
const WURZEL = process.cwd();
const CSS = 'neu/app.css', APP = 'neu/app.mjs', NS = 'neu/navi-seite.mjs';
const FAELLE = [
  // Z · Zahl-Pillen
  { teil: 'Z', name: 'Pille wieder mit fester Höhe', datei: CSS, alt: 'span.nzahl{display:inline-block;text-align:center;box-sizing:border-box;height:auto;min-width:1.7em;padding:.42em .45em;line-height:1;text-box:trim-both cap alphabetic}', neu: 'span.nzahl{}', rot: 'Ziffer mittig' },
  { teil: 'Z', name: 'ohne text-box (Zeile statt Versalhöhe)', datei: CSS, alt: 'line-height:1;text-box:trim-both cap alphabetic}', neu: 'line-height:1}', rot: 'Ziffer mittig' },
  { teil: 'Z', name: 'eingeklappt: Pille wächst aufs Symbol', datei: CSS, alt: ';top:auto;right:auto;bottom:calc(50% + 11px);left:calc(50% + 1px)}', neu: '}', rot: 'liegt nicht auf dem Symbol' },
  { teil: 'Z', name: 'eingeklappt: kein Polster über der ersten Pille', datei: CSS, alt: '.mx.breit .nav.zu .nav-mitte{padding-top:12px}', neu: '', rot: 'kein Rahmen schneidet sie ab' },
  // K · Detail-Kopf
  { teil: 'K', name: 'Titel ragt wieder ins Bild', datei: CSS, alt: '.mx .detail-kopf .seite{position:relative;z-index:1}', neu: '.mx .detail-kopf .seite{position:relative;z-index:1;margin-left:clamp(-90px,-6vw,-40px)}', rot: 'schneidet das Bild nicht' },
  { teil: 'K', name: 'Silbentrennung zurück', datei: CSS, alt: '.mx .detail-kopf .tzeile h2{-webkit-hyphens:manual;hyphens:manual;overflow-wrap:break-word}', neu: '', rot: 'keine Silbentrennung' },
  { teil: 'K', name: 'schmale Spalte: Bild nie über dem Titel', datei: CSS, alt: '@container getraenk (max-width:760px){', neu: '@container getraenk (max-width:1px){', rot: 'K · ' },
  { teil: 'K', name: 'Liste bleibt 340 px breit', datei: CSS, alt: '.mx .md:not(.fokus){grid-template-columns:min(340px,40%) minmax(0,1fr)}', neu: '', rot: 'Aktionen und Portionen ganz zu sehen' },
  // S · Seite der Leiste
  { teil: 'SM', name: 'kein Pfeile-Knopf', datei: APP, alt: '<div class="nav-oben"><button class="nav-seite"', neu: '<div class="nav-oben" hidden><button class="nav-seite"', rot: 'Pfeile-Knopf oben' },
  { teil: 'SM', name: 'Tipp öffnet kein Menü', datei: APP, alt: "'nav-seite'() { nsLaden().then((m) => m.menueAuf()); return false; },", neu: "'nav-seite'() { return false; },", rot: 'Menü mit Links, Rechts, Unten' },
  { teil: 'SM', name: 'Menü: jetzige Seite nicht angehakt', datei: NS, alt: 'aria-checked="${seite() === s}"', neu: 'aria-checked="false"', rot: 'angehakt' },
  { teil: 'SM', name: 'Menü bleibt nach der Wahl offen', datei: NS, alt: 'function setzen(s) { Z.navSeiteMenue = false;', neu: 'function setzen(s) {', rot: 'nach der Wahl ist das Menü zu' },
  { teil: 'SM', name: 'Seite nicht gemerkt', datei: NS, alt: 'else E.navSeite = s; einstSichern(); return true;', neu: 'else E.navSeite = s; return true;', rot: 'nach dem Neuladen bleibt sie rechts' },
  { teil: 'SF', name: 'Langdruck löst nie', datei: NS, alt: 'uhr: setTimeout(an, 450) };', neu: 'uhr: setTimeout(an, 1e9) };', rot: 'nach dem Langdruck löst sich' },
  { teil: 'SF', name: 'schon ein kurzer Tipp löst', datei: NS, alt: 'uhr: setTimeout(an, 450) };', neu: 'uhr: setTimeout(an, 450) }; an();', rot: 'ein kurzer Tipp löst nichts' },
  { teil: 'SF', name: 'Finger: Wisch scrollt weiter die Leiste', datei: NS, alt: "document.addEventListener('touchmove', (ev) => { if (zug && zug.weit) ev.preventDefault(); }, { passive: false });", neu: '', rot: 'Loslassen rechts' },
  { teil: 'SF', name: 'Loslassen zählt als Tipp', datei: NS, alt: "document.addEventListener('click', (ev) => { if (Date.now() - gezogen < 450) { ev.preventDefault(); ev.stopPropagation(); } }, true);", neu: '', rot: 'öffnet sich nicht nebenbei' },
  { teil: 'SX', name: 'Maus am Knopf zieht nicht sofort', datei: NS, alt: 'if (zug.knopf && zug.maus) an();', neu: 'if (false) an();', rot: 'am Pfeile-Knopf ziehen' },
  { teil: 'SL', name: 'rechts: Inhalt nicht nach links gerückt', datei: CSS, alt: '.mx.breit.nav-r:not(.fokus) .haupt{grid-column:1;grid-row:2}', neu: '', rot: 'Inhalt nicht verdeckt' },
  { teil: 'SL', name: 'unten: keine eigene Reihe', datei: CSS, alt: '.mx.breit.nav-u:not(.fokus){grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}', neu: '', rot: ', u: Leiste dort' },
  { teil: 'SL', name: 'unten: Bibliothek und Drucken in der Zeile eingesperrt', datei: CSS, alt: '.mx.breit.nav-u .nav :is(.bib-inhalt,.dr-inhalt){position:fixed;', neu: '.mx.breit.nav-u .nav :is(.bib-inhalt,.dr-inhalt){', rot: 'klappt auf und ist ganz zu sehen' },
  { teil: 'SU', name: 'unten: Zeile scrollt nicht', datei: CSS, alt: 'padding:12px 4px 6px;overflow-x:auto;overflow-y:hidden;', neu: 'padding:12px 4px 6px;overflow:visible;flex-wrap:wrap;', rot: 'scrollt sie waagrecht' },
  { teil: 'SU', name: 'unten: Namen fehlen', datei: CSS, alt: '.mx.breit.nav-u .nav button[data-go]{white-space:nowrap}', neu: '.mx.breit.nav-u .nav button[data-go]{white-space:nowrap}.mx.breit.nav-u .nav button[data-go] span:not(.nzahl){display:none}', rot: 'eine Zeile, Symbol und Name' },
  // SG · Griff wie in der Familienakte (Runde 4b, vor83)
  { teil: 'SG', name: 'Ziehen öffnet statt zu verschieben', datei: APP, alt: "clearTimeout(flZug.uhr); flZug.art = 'rand'; }", neu: "clearTimeout(flZug.uhr); flZug = null; Z.flAuf = true; zeichne(); return; }", rot: 'nach oben ziehen verschiebt' },
  { teil: 'SG', name: 'Griff gleitet nicht (nur der Langdruck-Weg zieht)', datei: APP, alt: "E.fl.oben = Math.round(Math.min(92, Math.max(8, flZug.oben0 + d * 100)) * 10) / 10; flZug.el.style[u ? 'left' : 'top'] = E.fl.oben + '%'; return; }", neu: 'return; }', rot: 'gleitet sofort mit' },
  { teil: 'SG', name: 'Lage nicht gemerkt', datei: APP, alt: '  flGezogen = Date.now(); einstSichern(); zeichne(); };', neu: '  flGezogen = Date.now(); zeichne(); };', rot: 'nach dem Neuladen steht der Griff' },
  { teil: 'SG', name: 'kein Andocken', datei: APP, alt: 'if (weg < FL_ANDOCKEN) E.fl.oben = flWerk();', neu: 'if (false) E.fl.oben = flWerk();', rot: 'angedockt' },
  { teil: 'SG', name: 'Berührung macht nicht größer', datei: CSS, alt: '.mx .fl-griff[data-nah],.mx .fl-griff[data-fasst]{width:18px;height:96px}', neu: '.mx .fl-griff[data-nah]{width:18px;height:96px}', rot: 'Finger auf dem Griff macht ihn' },
  { teil: 'SG', name: 'bleibt nach dem Loslassen groß', datei: APP, alt: 'clearTimeout(z.uhr); delete z.g.dataset.fasst;', neu: 'clearTimeout(z.uhr);', rot: 'wieder klein' },
  { teil: 'SG', name: 'Maus-Nähe macht nicht größer', datei: APP, alt: "if (jetzt) el.dataset.nah = 'ja'; else delete el.dataset.nah;", neu: 'if (!jetzt) delete el.dataset.nah;', rot: 'Maus auf 30 px heran' },
  { teil: 'SG', name: 'nach der Maus-Nähe bleibt er groß', datei: APP, alt: "if (jetzt) el.dataset.nah = 'ja'; else delete el.dataset.nah;", neu: "if (jetzt) el.dataset.nah = 'ja';", rot: 'Maus weit weg' },
  { teil: 'SG', name: 'keine Fangzone', datei: APP, alt: 'const g = flInFang(ev.clientX, ev.clientY); if (g && flFrei(ev.target, g)) flZugStart(ev, g, true); }, true);', neu: '}, true);', rot: 'Tipp in die Fangzone' },
  { teil: 'SG', name: 'Fangzone verdeckt Bedienbares', datei: APP, alt: 'const flFrei = (t, g) => !!t && !g.contains(t) && !(t.closest && t.closest(FL_BEDIENBAR));', neu: 'const flFrei = (t, g) => !!t && !g.contains(t);', rot: 'bleibt tippbar' },
  { teil: 'SG', name: 'in der Fangzone scrollt die Seite', datei: APP, alt: 'if (g && flFrei(ev.target, g)) ev.preventDefault(); }, { capture: true, passive: false });', neu: '}, { capture: true, passive: false });', rot: 'die Seite scrollt dabei nicht' },
  { teil: 'SG', name: 'Rand-Wisch öffnet nicht', datei: APP, alt: 'if (hinein >= 24 && hinein > quer * 1.5) { fr = null; flStreichAuf(); }', neu: 'if (false) { fr = null; flStreichAuf(); }', rot: 'Wisch vom Rand herein' },
  { teil: 'SG', name: 'am Rand entlang öffnet (Scrollen nicht erkannt)', datei: APP, alt: 'if (hinein >= 24 && hinein > quer * 1.5) { fr = null; flStreichAuf(); } else if (quer > 24 && quer > hinein) fr = null;', neu: 'if (Math.max(hinein, quer) >= 24) { fr = null; flStreichAuf(); }', rot: 'am Rand entlang' },
  { teil: 'SG', name: 'Rand-Streifen über die ganze Seite', datei: APP, alt: "return (s === 'l' ? x <= 16 : x >= innerWidth - 16) && Math.abs(y - (r.top + r.height / 2)) <= r.height / 2 + 120; };", neu: 'return true; };', rot: 'waagrecht wischen in der Mitte' },
  { teil: 'SG', name: 'Langdruck setzt nicht mehr frei', datei: APP, alt: "if (flZug && flZug.art === '?') { flZug.art = 'frei';", neu: "if (false) { flZug.art = 'frei';", rot: 'Langdruck und Ziehen setzt die Leiste frei' },
  { teil: 'SG', name: 'eingeklappte Seitenleiste wächst nicht', datei: CSS, alt: ':is(button[data-go],.bib-kopf,.dr-kopf,.navgriff,.nav-seite)>.ico{transform:scale(1.25)}', neu: ':is(button[data-go],.bib-kopf,.dr-kopf,.navgriff,.nav-seite)>.ico{}', rot: 'eingeklappt: Maus nah' },
  { teil: 'ST', name: 'Tablet-Teilansicht bekommt die Seitenleiste', datei: APP, alt: 'const breit = () => innerWidth >= 1000;', neu: 'const breit = () => innerWidth >= 600;', rot: 'fliegende Leiste' },
];
const nur = process.env.NUR_FALL || '', faelle = FAELLE.filter((f) => !nur || f.name.includes(nur));
const stellen = (f) => f.stellen || [{ datei: f.datei, alt: f.alt, neu: f.neu }];
let tot = 0;
for (const f of faelle) for (const s of stellen(f)) { const n = readFileSync(join(WURZEL, s.datei), 'utf8').split(s.alt).length - 1; if (n !== 1) { tot++; console.log(`  ✗ TOTER ANKER (${n}×): ${f.name} — ${s.datei}: ${s.alt.slice(0, 60)}`); } }
if (process.env.NUR_ANKER) { console.log(`\n${faelle.length} Fälle · ${tot} tote Anker`); process.exit(tot ? 1 : 0); }
const lauf = (cwd, teil) => new Promise((fertig) => { let aus = ''; const k = spawn('node', ['tests/smoke_neu_navi_seiten.mjs'], { cwd, env: { ...process.env, WURZEL: cwd, NUR: teil } }); k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; }); k.on('close', (c) => fertig({ c, aus })); });
let gefangen = 0, durch = 0, gestolpert = 0;
async function fall(f) {
  const ort = mkdtempSync(join(tmpdir(), 'gegenprobe-navi-seiten-mx-'));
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
