/* Mein Mixarium – neue Fassung (PWA). Oberfläche nach docs/vorschau/mixarium-neu.html, von Klaus am 23.11.2026 abgenommen.
   Getränke-Logik: ../getraenke/ (mit Proben). Alles unter ./vorlaeufig/ und die Oberfläche hier sind VORLÄUFIG und werden
   gegen den Küchen-Kern aus Mein Rezeptbuch getauscht, sobald er sie liefert (siehe README.md).
   Die alte App (../index.html) und ihre Daten werden nur gelesen, nie geändert. */
import * as G from '../getraenke/index.mjs';
import { sym as I } from './getraenke-symbole.mjs';
import { platzbild } from './platzbild.mjs';
import { alteAppLesen, vorabLesen } from './alt.mjs';
import { speicher } from '../kern/speicher/speicher.mjs';
import { tresor } from '../kern/speicher/tresor.mjs';
import { FARBEN, TOENE, istDunkel, farbeSetzen, farbName as kernFarbName, tonName } from '../kern/oberflaeche/farben.mjs';
import { schriftWert, schriftSetzen, schriftRegler } from '../kern/oberflaeche/schrift.mjs';
import { bildAusDatei, platzSparen, datenGroesse, ausschnittRechteck } from '../kern/oberflaeche/bild.mjs';
import { blattFenster } from '../kern/oberflaeche/blatt-fenster.mjs';
import { kiBild, gratisBild, KOSTEN } from '../kern/ki/bild.mjs';
import { sicht as kernSicht } from '../kern/modell/rezept.mjs';
import { diktat, diktatAus, diktatLaeuft } from '../kern/oberflaeche/diktat.mjs';
import { weiterNachStart } from '../kern/oberflaeche/modellablage.mjs';
import { kategorienMit, beschriftung as katBeschr, anzahl as katZahl, anlegen as katAnlegen, umbenennen as katUmbenennen, KATEGORIEN_FEST, katBild, bildWaehlen } from '../kern/modell/kategorien.mjs';
import { katVonRezept, ordnerVonRezept, KAT_OHNE, istInhalt } from '../kern/modell/rezept.mjs';
import { anlegen as ordAnlegen, umbenennen as ordUmbenennen, loeschen as ordLoeschen, legeIn, umsortieren as ordUmsortieren, uebersicht as ordUebersicht, findeOrdner, ordnerName } from '../kern/modell/ordner.mjs';
import { einkaufMit, zuordnungAufraeumen, ladenListe } from '../kern/modell/einkauf.mjs';
import { rezeptAusText } from '../kern/import/text.mjs';
import { woche, tagIso, planen, entplanen, ausAltemMenu, planAufraeumen } from '../kern/modell/plan.mjs';
import { sucheBedeutungStufen, frischLaden as semFrisch, istPasstFrage, nachPassung, mitWachfrist } from '../kern/suche/bedeutung.mjs';
import * as LAB from '../getraenke/labor.mjs';
import { hinweiseEinrichten } from '../kern/oberflaeche/hinweis.mjs';
import { wartenEinrichten, bytesMitAnteil } from '../kern/oberflaeche/warten.mjs';
import { text as spText, fuelle, ladeTabelle } from '../kern/oberflaeche/sprache.mjs';
import { schluessel as schluesselLager, ANBIETER, erklaerung as schlErklaerung, formPasst, pruefeSchluessel, schluesselAdresse } from '../kern/ki/schluessel.mjs';
import { STUFEN } from '../kern/ki/claude.mjs';
import { vorbereiten, erkennen, rezeptAusScan, wasGehtHinaus, wohinKurz, istPdf, istBild } from '../kern/import/scan.mjs';
import { vermerken, vermerkHtml, fundeZumEntscheiden, fundName, bildFuersNetz } from '../kern/ki/reinigung.mjs';
import { dateiPruefen, pruefHtml, kiAnweisungen } from '../kern/pruefung/datei.mjs';
import * as DB from '../getraenke/entdecken.mjs';
import { webAdresse, holeSeite, ausEingefuegtem, ohneKi, fuerKi, mitKi, holeBild } from '../kern/import/web.mjs';
import { naehrwerte, naehrwerteAnRezept, naehrwertZeilen, rechtschreibung, rechtschreibungAnwenden, uebersetze, uebersetzungAnRezept, uebersetzungPasst, uebersetzeMit, rateSprache, alsUebersetzung, alsHauptfassung, SPRACH_CODES, kostenSchaetzung, wasGehtHinaus as helferHinaus, wasKurz } from '../kern/ki/helfer.mjs';
import { druckRezept, drucke, druckListe, druckMenuekarte } from '../kern/ausgabe/druck.mjs';
import { teilLink, ausTeilLink, qrSvg, passtInQr, teilBasis, teilLinkIn, appLink, paketPruefen, ausPaketLink, istPaketLink, PAKET_MAX_REZEPTE } from '../kern/teilen/qr.mjs';
import { zusatz } from './zusatz.mjs';
import { spracherkennung, WEITER_SCHLUESSEL } from './spracherkennung.mjs';
import { findeDoppel, findeDoppelImBuch, wendeAn, dHash } from '../kern/modell/doppel.mjs';
import { installation, istApple, aktualisieren, imPaket } from '../kern/oberflaeche/app-pflege.mjs';
import { updateFahne } from '../kern/oberflaeche/update-fahne.mjs';
import { vollbildSetzen } from '../kern/oberflaeche/vollbild.mjs';
import { dateiSpeichern, dateiTeilen, dateiBruecke, dateiEingangHoeren, teileText, kannTextTeilen } from '../kern/oberflaeche/dateiausgabe.mjs';

/* Kategorien und Einkauf aus dem Küchen-Kern (ab 10.0.0-vor8), mit den Getränke-Kategorien und -Warengruppen dieser Ausgabe.
   Eine mitgebrachte Kennung (z. B. „vorsp“ aus einem Rezeptbuch-Paket) trägt den Namen aus der Familie, nie die rohe Kennung. */
const K = kategorienMit(G.KATEGORIEN, { familie: KATEGORIEN_FEST });
const EK = einkaufMit({ gruppen: G.GETRAENKE_WARENGRUPPEN, einheiten: G.GETRAENKE_EINKAUF_EINHEITEN });

/* Kern-Speicher: eine Datenbank für das Mixarium (beide Ausgaben teilen die Sammlung nicht – Web und App sind getrennte Orte). */
const lager = speicher('KuechenKern-mixarium'), tr = tresor(lager);
/* KI-Schlüssel (Kern 0.18): nur im Kern-Speicher dieses Geräts, in keiner Sicherung. Ein Schlüssel der bisherigen App gilt weiter;
   die alte App wird dabei nur gelesen. SK hält den Stand für die Anzeige. */
const S = schluesselLager(lager, { altNamen: { anthropic: ['mxkey9m'], openai: ['mxoaiimg9m'], mistral: ['mxmistralkey9m'] } }), SK = { anthropic: '', openai: '', mistral: '', pollinations: '' };
async function schlLaden() { for (const a of Object.keys(SK)) SK[a] = await S.hol(a).catch(() => ''); }

export const FASSUNG = '10.0.93';
/* Modul 04 (Sage 77bce5d3) verdeckt vor dem KI-Richter Namen; Getränke sind keine persönlichen Inhalte. Gesetzt, bevor die Sinn-Suche 04 lädt.
   „KI prüft“ dieser App läuft ohnehin über kern/suche/richter.mjs, nur auf Knopfdruck. */
window.SAGE_KI_MASKE_AUS = true;
const $ = (s, w = document) => w.querySelector(s);
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Wasserfarben des Familienbüros, wie in der Private Akte. */
/* Farben, Ton (hell/dunkel) und Schrift-Regler kommen aus dem Küchen-Kern. Englische Farbnamen hat der Kern nicht; sie stehen hier. */
const farbName = (k) => kernFarbName(FARBEN[k] ? k : 'blau', sprache());   // Namen de/en stehen seit Kern 0.11 im Kern
const SPRACHEN = [['de', 'Deutsch'], ['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['it', 'Italiano'], ['pt', 'Português'], ['ru', 'Русский'], ['zh', '中文']];
/* Klaus 26.11.: die Zahl der Einträge steht nicht mehr oben im Kopf („8 Getränke“ machte die Leiste dick), sondern als kleine Zahl an
   dem Punkt der Navi-Leiste, zu dem sie gehört: Getränke (sichtbar, „Ohne Alkohol“ gilt), Karte (Getränkekarten), Einkauf (noch offene
   Posten), Labor (Getränke im Labor). Null zeigt keine Zahl. */
const navZahl = (v) => { try {
  if (v === 'start') return G.filterOhneAlkohol(A.getraenke, ohneAlk()).filter(G.istSichtbar).length;
  if (v === 'karte') return (A.anlaesse || []).length;
  if (v === 'einkauf') return (A.einkauf || []).filter((x) => !x.ok).length;
  if (v === 'labor') return LAB.imLabor(A.getraenke).length;
} catch (e) { /* keine Zahl */ } return 0; };
const navZahlHtml = (v) => { const z = navZahl(v); return z ? `<span class="nzahl${v === 'einkauf' && ekNeuZahl() ? ' neu' : ''}" aria-label="${esc(fuelle(L('{0} Einträge', '{0} entries'), z))}">${z}</span>` : ''; };
const NAV = [['start', ['Getränke', 'Drinks'], 'drinks'], ['karte', ['Karte', 'Drinks list'], 'plan'], ['einkauf', ['Einkauf', 'Shopping'], 'cart'], ['labor', ['Labor', 'Lab'], 'lab'], ['mehr', ['Einstellungen', 'Settings'], 'settings']];
const KAT_SYM = { all: 'drinks', mock: 'drinks', afckt: 'drinks', ckt: 'wine', smooth: 'glass', limo: 'citrus', tee: 'coffee', sirup: 'drop', bowle: 'users', knab: 'box', finger: 'box' };

/* ── Zustand ── E: Einstellungen des Geräts · A: die Sammlung · Z: was gerade zu sehen ist (flüchtig) */
let E = { sprache: null, farbe: 'blau', ton: 'geraet', schrift: 100, einheit: 'auto', fl: { seite: 'r', oben: 64 }, navZu: true, scan: { anbieter: 'anthropic', stufe: 'schnell' } };
let A = null;
const Z = { einstAuf: new Set(), entd: null, scanMehr: false, scan: null, web: null, lab: { kat: 'mock', geschmack: [], zutaten: '', entwurf: null, laeuft: false, fehler: '', entfernteAuf: false }, planTag: new Date(), bilder: { gross: false, filter: 'alle', wahl: new Set() }, view: 'start', uid: null, step: 0, port: 1, einheit: null, kat: 'all', suche: '', kopfAuf: false, flAuf: false, fokus: false, mixKopf: true, menue: null, fenster: null, toast: '', anlass: null, willkommen: false, pakete: null };

const sprache = () => E.sprache || (A && A.einstellungen && A.einstellungen.sprache) || ((navigator.language || 'de').slice(0, 2));
const L = (de, en) => spText(sprache(), de, en);
/* Die sechs übrigen Sprachen: erst die Tabelle des Kerns, dann die der App (bei gleichem Schlüssel gewinnt die der App). Fehlt eine, steht Englisch da. */
const tabellenLaden = (code = sprache()) => ladeTabelle(code, [new URL('../kern/sprachen/' + code + '.mjs', import.meta.url).href, new URL('./sprachen/' + code + '.mjs', import.meta.url).href]).catch(() => false);   /* Deutsch und Englisch im Code; die übrigen Sprachen über Tabellen des Kerns, sonst Englisch */
const dunkel = () => istDunkel(E.farbe, E.ton);
const breit = () => innerWidth >= 1000;
const ohneAlk = () => !!(A.einstellungen && A.einstellungen.ohneAlkohol);
const lage = () => ({ getraenke: G.filterOhneAlkohol(A.getraenke, ohneAlk()), ordner: A.ordner, kategorien: A.kategorien, sprache: sprache() });
/* Freie Glas-Angaben (TheCocktailDB schreibt „Collins glass“, „Highball glass“) lesbar und in der Sprache zeigen. */
const GLAS_FREI = [[/highball/i, 'highball'], [/martini|cocktail|coupe/i, 'martini'], [/wine|wein/i, 'wine'], [/shot/i, 'shot'], [/mug|cup|tasse|becher/i, 'mug'], [/old.fashioned|tumbler|rocks|whiskey/i, 'tumbler']];
const glasText = (g) => { const n = G.glasName(g, sprache()); if (n !== g) return n; const t = String(g); const m = GLAS_FREI.find(([re]) => re.test(t)); if (m) return G.glasName(m[1], sprache()); if (/collins/i.test(t)) return L('Collins-Glas', 'Collins glass'); if (/^jar$/i.test(t)) return L('Einmachglas', 'Jar'); return t.charAt(0).toUpperCase() + t.slice(1); };
/* Übersetzung am Getränk zeigen (auch Deutsch): aus dem Küchen-Kern, `sicht(r, sprache)`. Ersetzt wird nur, wenn die Zahl der
   Zutaten und Schritte passt; bearbeitet wird immer das Original. */
const sicht = (r) => (r ? kernSicht(r, sprache()) : r);
/* Am offenen Getränk lässt sich aufs Original umschalten (Z.original); Liste, Karte und Plan zeigen immer die Fassung der Sprache. */
/* R28 (wie im Rezeptbuch 0.17.2): nach dem Übersetzen steht die neue Fassung da; Sprach-Chips (Original · EN · IT …) wählen sie (Z.lese, nur am offenen Getränk). */
const leseSprache = (r) => (Z.lese && r && Z.lese.uid === r.uid ? Z.lese.s : sprache());
const zeig = (r) => (r && !Z.original ? kernSicht(r, leseSprache(r)) : r);
const uebGezeigt = (roh) => (roh && !Z.original && kernSicht(roh, leseSprache(roh)) !== roh ? leseSprache(roh) : '');
const sprName = (k) => (SPRACHEN.find((x) => x[0] === k) || [k, k])[1];
const getr = (uid) => A.getraenke.find((r) => r.uid === uid) || null;
const zahl = (t) => (sprache() === 'de' ? String(t).replace('.', ',') : String(t));
/* ── Quanto costa? (Klaus 01.12./07.12.2026, wie Mein Rezeptbuch 0.28.0): Kostenrechner je Getränk – Fenster in ./kosten.mjs, Rechnung im
   Kern (modell/kosten.mjs). Beides wird erst geladen, wenn ein Getränk Kosten trägt oder jemand den Rechner antippt: der Start bleibt, wie er war.
   Am Getränk steht nur der Wert, im Druck und im Wochenplan auch (abwählbar im Rechner). Die Kosten gehen nicht in einen QR-Code. ── */
const KOS = { m: null, laedt: null, ui: null, uiLaedt: null };
const kostenKern = () => (KOS.laedt = KOS.laedt || import('../kern/modell/kosten.mjs').then((m) => { KOS.m = m; return m; }).catch((f) => { KOS.laedt = null; throw f; }));
function kostenUi() {
  return (KOS.uiLaedt = KOS.uiLaedt || import('./kosten.mjs').then((m) => {
    KOS.ui = m.kostenRechner({ L, I, esc, fuelle, melde, sichern, zeichne: () => zeichne(), Z: () => Z, getr, getraenke: () => A.getraenke, istSichtbar: G.istSichtbar, sicht, bild, mikro, befehlFrage: (st) => befehlFrage(st),
      schluesselFenster: (a) => { schluesselFenster(a); zeichne(); }, SK, tresor: () => tresorTeilLaden().then((t) => t.bereit()), euro, portionenText, oeffne, sprache });
    Object.assign(TUN, KOS.ui.A); return KOS.ui;
  }).catch((f) => { KOS.uiLaedt = null; throw f; }));
}
const euro = (v) => new Intl.NumberFormat(sprache(), { style: 'currency', currency: 'EUR' }).format(v);
const portionenText = (n) => (n === 1 ? L('1 Portion', '1 serving') : fuelle(L('{0} Portionen', '{0} servings'), n));
const monatText = (d) => { const x = new Date(String(d) + 'T12:00:00'); return Number.isNaN(+x) ? String(d) : x.toLocaleDateString(sprache(), { month: 'long', year: x.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); };   /* „vorher 1,10 € (März)“; ein anderes Jahr steht dabei */
/** Werte für `n` Portionen, oder null (nie berechnet; Kern noch nicht geladen – dann wird er geholt und neu gezeichnet). */
function kostenWert(r, n) { if (!r || !r.kosten || !(r.kosten.verlauf || []).length) return null; if (!KOS.m) { kostenKern().then(() => zeichne()).catch(() => {}); return null; } return KOS.m.kostenWerte(r.kosten, n); }
/** „Kosten 1,23 € · 1 Portion · 1,23 € pro Portion · vorher 1,10 € (März) · +12 %“ – '' wenn nichts berechnet ist. */
function kostenText(r, n) {
  const w = kostenWert(r, n); if (!w) return '';
  let t = fuelle(L('Kosten {0} · {1} · {2} pro Portion', 'Cost {0} · {1} · {2} per serving'), (w.ungefaehr ? L('ca. ', 'approx. ') : '') + euro(w.summe), portionenText(w.portionen), euro(w.proPortion));
  if (w.vorher && w.prozent != null) t += ' · ' + fuelle(L('vorher {0} ({1}) · {2}', 'before {0} ({1}) · {2}'), euro(w.vorher.proPortion), monatText(w.vorher.datum), (w.prozent > 0 ? '+' : w.prozent < 0 ? '−' : '±') + Math.abs(w.prozent) + ' %');
  if (w.fehlen) t += ' · ' + (w.fehlen === 1 ? L('1 Zutat ohne Preis', '1 ingredient without price') : fuelle(L('{0} Zutaten ohne Preis', '{0} ingredients without price'), w.fehlen));
  return t;
}

/* ── Abgleich mit anderen Geräten (Klaus 29.12.2026, wie Mein Rezeptbuch): neu/abgleich.mjs, Kern kern/abgleich/, Übersetzer getraenke/abgleich.mjs. Lädt nur, wenn er an ist (E.abgleich)
   oder das Fenster geöffnet wird. ABG.siegel gehört zum gespeicherten Stand (A.abgSiegel nur auf der Platte): Sammlung und Merker werden zusammen geschrieben. Wer den ganzen Stand austauscht,
   setzt das Siegel: '' = anderes Buch, 'ersetzt' = erst fragen. */
const ABG = { ui: null, laedt: null, siegel: {} };
const gespeichert = () => ({ ...A, abgSiegel: ABG.siegel });
const abgUi = () => (ABG.laedt ||= import('./abgleich.mjs').then((m) => (ABG.ui = m.abgleichUi({ L, esc, I, frag, fuelle, Z, TUN, A: () => A, setzeA: (a) => { A = a; }, E, einstSichern, sichern, zeichne, melde, fZu, getr, lager, siegel: ABG.siegel, gespeichert, diktatLaeuft, sprache }))).catch((f) => { ABG.laedt = null; throw f; }));
/* Gemeinsame Bücher auf dem Server (Klaus 29.12.2026, wie Mein Rezeptbuch 0.47.0): Fenster in neu/regal.mjs, Ablauf in kern/abgleich/regal.mjs. Lädt erst, wenn es jemand öffnet oder schon welche hat (E.regal).
   Woran ein Buch zum gemeinsamen gehört, steht IM Buch (A.regal). Wer den ganzen Stand austauscht, setzt A.regal.s = '' (sonst gälte Fehlendes als weggenommen); eine Abschrift verliert die Marke. */
const RG = { ui: null, laedt: null, zuletzt: 0, fuerAlle: null };
/** Liegt das Getränk schon im gemeinsamen Buch, gibt es nichts hineinzulegen. */
const rgZeigt = (r) => r.eigen || !E.regal || !A.regal || !RG.ui?.geteilt(r.uid);
const getraenkText = (r) => JSON.stringify([r.name, r.servings, (r.ings || []).map((z) => [z.amt, z.unit, z.name, z.note]), (r.steps || []).map((x) => x.txt), r.glass || '', r.temp || '', r.notes || '', !!r.alcohol, r.img || '']);
/** Vor jeder Änderung am Text oder Bild: wie es jetzt aussieht (Getränke ändern sich an Ort und Stelle). Nur im gemeinsamen Buch. */
const gemVorher = (r) => (r && E.regal && A.regal && !r.eigen ? structuredClone(r) : null);
/** ⛔ Jeder Weg, der Text oder Bild eines Getränks ändert, muss hier durch. Ein Getränk, das allen gehört, ändert niemand still: die Änderung steht in einer eigenen Fassung, und die App fragt, ob sie für alle gelten soll. */
function geteiltesGeaendert(alt) {
  const neu = alt && getr(alt.uid); if (!neu || (RG.ui && !RG.ui.geteilt(alt.uid)) || getraenkText(alt) === getraenkText(neu)) return;
  if (RG.fuerAlle === alt.uid && Z.uid === alt.uid) { rgUi().then((u) => u.fuerAlle(alt)).catch(() => {}); return; }   /* für dieses Getränk schon gesagt, solange es offen ist */
  RG.fuerAlle = null; const uid = G.neueUid(A.knoten), name = neu.name === alt.name ? `${alt.name} (${L('eigene Fassung', 'my version')})` : neu.name;
  if (Z.uid === alt.uid) Z.uid = uid;
  A.getraenke = A.getraenke.flatMap((r) => (r.uid === alt.uid ? [alt, Object.assign(neu, { uid, id: A.getraenke.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1, name, eigen: 1 }) /* dasselbe Objekt: wer es gerade in der Hand hat, schreibt in die eigene Fassung */] : [r])); sichern(); zeichne();
  setTimeout(() => rgUi().then((u) => u.frageAlle(alt, uid)).catch(() => {}), 250);   /* erst schließt sich das Fenster, aus dem die Änderung kam */
}
function alleAendern(war, uid) {
  const k = getr(uid); if (!k || !getr(war.uid)) return; const { eigen: _e, ...r } = k, name = k.name === `${war.name} (${L('eigene Fassung', 'my version')})` ? war.name : k.name; RG.fuerAlle = war.uid; if (Z.uid === uid) Z.uid = war.uid;
  A.getraenke = A.getraenke.filter((x) => x.uid !== uid).map((x) => (x.uid === war.uid ? { ...r, uid: war.uid, id: war.id, name, rating: x.rating, modified: Date.now() } : x)); sichern(); zeichne(); return RG.ui.fuerAlle(war);
}
const rgUi = () => (RG.laedt ||= import('./regal.mjs').then(async (m) => { RG.ui = m.regalUi({ L, esc, I, frag, Z, TUN, A: () => A, setzeA: (a) => { A = a; RG.zuletzt = Date.now(); ABG.ui?.geaendert(); if (E.buch) bibPlanen(); }, E: () => E, einstSichern, sichern, zeichne, melde, frage, fZu, getr, getraenkNeu: (uid, tun) => { A.getraenke = A.getraenke.flatMap((r) => (r.uid === uid ? [tun(r)] : [r])); sichern(); zeichne(); }, alleAendern, lager, gespeichert, diktatLaeuft, teilText: async (t) => { await teilen(L('Gemeinsame Bibliothek', 'Shared library'), t); return true; }, bib: { bereit: () => bibUi().then(() => TT.klar(true)), neuesBuch: (n) => bibUi().then((u) => u.leeresBuch(n)), da: (n) => BIB.ui?.da(n) !== false } }); await RG.ui.laden(); await bibUi().catch(() => {}); return RG.ui; }).catch((f) => { RG.laedt = null; throw f; }));
const abgStarten = () => abgUi().then((u) => u.start()).catch(() => {});

let speicherUhr = 0;
function sichern() { ABG.ui?.geaendert(); if (E.buch) bibPlanen(); /* Bibliothek: das offene Buch wird gebündelt in seine Datei geschrieben */ clearTimeout(speicherUhr); speicherUhr = setTimeout(() => { lager.schreibe(gespeichert()).catch(() => melde(L('Speichern ist fehlgeschlagen. Bitte eine Sicherung anlegen.', 'Saving failed. Please make a backup.'))); }, 150); }
function einstSichern() { lager.setz('einst', E).catch(() => {}); }
/* Meldung, eine Zeile. Mit `knopf` trägt sie einen Knopf (z. B. „Rückgängig“) und bleibt länger stehen. */
let toastTun = null;
function melde(t, knopf = '', tun = null) { Z.toast = t; Z.toastKnopf = knopf;
  const seit = tun && (E.abgleich || E.regal) && knopf === L('Rückgängig', 'Undo') && !tun.einzeln ? Date.now() : null;   /* Abgleich: „Rückgängig“ setzt einen alten Stand zurück. Was inzwischen von einem anderen Gerät kam, muss darin wieder stehen, sonst gälte es als hier gelöscht. */
  toastTun = !knopf ? null : seit == null ? tun : () => { const r = tun(), nach = () => { if (A.regal && RG.zuletzt >= seit - 5000) { A.regal = { ...A.regal, s: '' }; sichern(); }   /* inzwischen kam etwas vom gemeinsamen Buch: der alte Stand kennt es nicht, es gilt nicht als weggenommen */ if (ABG.ui?.nachtragen(seit)) { sichern(); zeichne(true); } }; if (r?.then) r.then(nach, nach); else nach(); return r; }; zeichne(); clearTimeout(melde.uhr); melde.uhr = setTimeout(() => { Z.toast = ''; Z.toastKnopf = ''; toastTun = null; const o = $('.mxtoast'); if (o) o.remove(); }, knopf ? 7000 : 2600); }

/* ── Auswahl ── */
/* Ordner (Kern: modell/ordner.mjs; Vorbild Mein Rezeptbuch): eigene Sammlungen neben den Kategorien. Ist in der Leiste ein Ordner
   gewählt, steht Z.kat auf 'ordner:<Kennung>'. Ein Ordner frisst die Kategorie nicht; ein Ordner, den es nicht gibt, ist keiner.
   Gezählt wird, was zu sehen ist: „Ohne Alkohol“ gilt auch im Ordner. */
const ordWahl = () => (Z.kat.startsWith('ordner:') ? Z.kat.slice(7) : '');
const ordListe = () => ordUebersicht(G.filterOhneAlkohol(A.getraenke, ohneAlk()), A.ordner);
const ordTitel = (o) => ordnerName(o) || L('Ordner', 'Folder');
/* „Ordner“ ist Einzahl UND Mehrzahl. Die Mehrzahl trägt ein leeres {0} im Schlüssel, damit die Sprach-Tabellen beide Fälle
   verschieden übersetzen können (Carpeta / Carpetas); am Bildschirm steht auf Deutsch und Englisch dasselbe wie bisher. */
const ordMehr = () => fuelle(L('Ordner{0}', 'Folders{0}'), '');
const inWahl = (r) => Z.kat === 'all' || (ordWahl() ? ordnerVonRezept(r, A.ordner) === ordWahl() : katVonRezept(r) === Z.kat);
const katOffen = () => (Z.kat !== 'all' && !ordWahl() ? Z.kat : '');   /* die gewählte Kategorie; ein Ordner ist keine */
/* ── Handbuch (Klaus 22.12.2026, gleiche Bauart wie Mein Rezeptbuch): neu/handbuch.mjs lädt erst beim Öffnen. Je Punkt mit Kennung ein Vorschaubild
   (neu/handbuch-bilder/<kennung>.webp, roter Kreis eingezeichnet; geladen erst bei Hover, Fokus oder Tipp aufs Bild-Symbol) und „Zeigen“: die App schlägt
   die Seite auf (HB_WEG) und legt einen pulsierenden roten Ring um die Stelle. ── */
let HBm = null, HBk = null, HBh = null;
/* Kern 0.55.0 (kern/oberflaeche/handbuch.mjs, mit Mein Rezeptbuch abgestimmt): Fenster, Suche, Vorschau und Ring. App-eigen bleiben Inhalt, Wege und Bilder. */
const hbLaden = () => (hbLaden.z = hbLaden.z || Promise.all([import('./handbuch.mjs'), import('../kern/oberflaeche/handbuch.mjs')]).then(([m, k]) => { HBm = m; HBk = k; return m; }).catch((f) => { hbLaden.z = null; throw f; }));
/* Inhalt in der Form des Kerns: Punkte mit Kennung tragen weg, wahl, bild (= Kennung) und art (b/h/''; der Kern übergeht unbekannte Felder). */
const hbInhalt = () => ({ titel: L('Was das Mixarium kann', 'What the Mixarium can do'), einleitung: HBm.einleitung(L),
  themen: HBm.handbuch(L).map(([i, titel, punkte]) => [i, titel, punkte.map(([text, id]) => { if (!id) return text; const [weg, wahl, art] = HBm.ZIELE[id]; return { ...HBk.punkt(text).zeig(weg, wahl, id), art }; })]) });
function hbOeffnen() {
  hbLaden().then(() => {
    HBk.handbuchStil(); HBh = hbInhalt();
    Z.fenster = { titel: L('Handbuch', 'Manual'), html: HBk.handbuchHtml(HBh, { sprache: sprache(), ic: I, esc }) };
    zeichne();
    const w = document.getElementById('handbuch'); if (w) HBk.handbuchBinden(w.parentElement, { h: HBh, bildPfad: (id) => new URL('./handbuch-bilder/' + id + '.webp', import.meta.url).href, zeigen: (x) => hbZeige(x.bild) });
  }).catch(() => melde(L('Das Handbuch ließ sich nicht laden.', 'The manual could not be loaded.')));
}
/* Wege: welche Seite für einen Punkt aufgeschlagen wird. Jeder Weg stellt nur Z (und schlägt ein Getränk auf, wenn er eines braucht). */
const hbGetraenk = () => { const r = getr(Z.uid) && G.istSichtbar(getr(Z.uid)) ? getr(Z.uid) : sichtbar()[0]; if (!r) return false; Z.uid = r.uid; Z.port = Number(r.servings) || 1; Z.view = 'getraenk'; return true; };
const HB_WEG = {
  start: () => { Z.view = 'start'; Z.uid = null; },
  kopf: () => { Z.view = 'start'; Z.kopfAuf = true; },
  getraenk: hbGetraenk,
  werk: () => hbGetraenk() && (Z.bildWerk = true),
  gmenue: () => hbGetraenk() && (getraenkMenue(), true),
  mix: () => hbGetraenk() && (Z.view = 'mix', Z.step = 0, true),
  neu: () => { Z.view = 'start'; neuBlatt(''); },
  navoffen: () => { Z.view = 'start'; if (hbWeg.navWar == null) hbWeg.navWar = E.navZu; E.navZu = false; },   /* nur fürs Zeigen aufgeklappt, nicht gespeichert */
  einkauf: () => { Z.view = 'einkauf'; }, karte: () => { Z.view = 'karte'; }, plan: () => { Z.view = 'plan'; }, labor: () => { Z.view = 'labor'; },
};
const hbRoh = (wahl) => { try { return [...document.querySelectorAll(wahl)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); } catch (f) { return []; } };
/* Schlägt die Seite auf und gibt { roh, el } zurück: roh = wie viele sichtbare Elemente der Selektor trifft (die Wache will genau eines), el = die Stelle,
   sichtbar und obenauf (warteAuf aus dem Kern; manche Seiten zeichnen nach, die Einkaufsliste lädt ihren Baustein bei Bedarf). */
async function hbWeg(id) {
  const z = HBm && HBm.ZIELE[id]; if (!z) return null;
  document.querySelectorAll('.hb-ring').forEach((e) => e.remove());
  if (hbWeg.navWar != null) { E.navZu = hbWeg.navWar; hbWeg.navWar = null; }
  Object.assign(Z, { fenster: null, menue: null, flAuf: false, flPos: false, anlass: null, fokus: false, bildVoll: false, bildWerk: false, kopfAuf: false, navSeiteMenue: false, zs: null });
  const [weg, wahl] = z, w = weg.startsWith('einst:') ? () => { Z.view = 'mehr'; Z.einstAuf = new Set([weg.slice(6)]); } : HB_WEG[weg];
  if (!w || w() === false) { zeichne(); return null; }
  if (history.state?.v !== Z.view) history.pushState({ v: Z.view }, '');
  zeichne();
  const el = await HBk.warteAuf(wahl, { frist: 2500 });
  return { roh: hbRoh(wahl).length, el };
}
async function hbZeige(id) {
  const r = await hbWeg(id);
  if (!r || !r.el) return melde(L('Diese Stelle ist hier gerade nicht zu sehen (am Handy und am breiten Schirm stehen manche Knöpfe anders).', 'This spot cannot be seen here right now (some buttons are placed differently on a phone and on a wide screen).'));
  HBk.zeigeRing(r.el, { dauer: 4500 });
}

function sichtbar() {
  const q = Z.suche.trim().toLowerCase();
  return G.filterOhneAlkohol(A.getraenke, ohneAlk()).filter((r) => G.istSichtbar(r)
    && inWahl(r)
    && (!q || String(r.name).toLowerCase().includes(q) || (r.ings || []).some((z) => String(z.name).toLowerCase().includes(q)) || (r.tags || []).some((t) => String(t).toLowerCase().includes(q))));
}
function kats() { const gl = G.filterOhneAlkohol(A.getraenke, ohneAlk()); return K.alleKategorien(gl, A.kategorien).map((c) => ({ c, n: katZahl(gl, c.id) })).filter((x) => x.n > 0); }
const katText = (c) => katBeschr(c, sprache(), A.kategorien);
const katNameVon = (r) => { const id = katVonRezept(r); const c = K.alleKategorien(A.getraenke, A.kategorien).find((x) => x.id === id); return c ? katText(c) : (id === KAT_OHNE ? L('Ohne Kategorie', 'No category') : id); };
/* Zeichen einer Kategorie: ein selbst gewähltes Emoji, sonst das gezeichnete Symbol. */
const katZeichen = (c) => { const e = (A.kategorien.namen && A.kategorien.namen[c.id] && A.kategorien.namen[c.id].emoji) || c.emoji; return e ? `<span class="kemoji" aria-hidden="true">${esc(e)}</span>` : I(KAT_SYM[c.id] || (c.art === 'ohne' ? 'frage' : c.art === 'unbekannt' ? 'paket' : 'box')); };
/* Sticker einer Kategorie (Klaus 23.11.: „kleine Bilderchen sprechen mehr als Emojis … wie kleine Sticker“): ein Foto aus der
   EIGENEN Kategorie (gewählt, sonst das erste mit Bild), sonst das Zeichen. Der Name steht immer darunter. */
const katSticker = (c, liste = A.getraenke) => {
  const b = katBild(liste, A.kategorien, c.id); if (b) return `<img class="sticker" src="${esc(b.img)}" alt="" loading="lazy">`;   // 1. Foto aus der Kategorie
  if ((A.kategorien.namen[c.id] && A.kategorien.namen[c.id].emoji) || c.emoji) return katZeichen(c);                                             // 2. selbst gewähltes Zeichen
  const r = liste.find((x) => G.istSichtbar(x) && katVonRezept(x) === c.id);                                                          // 3. das gezeichnete Bild des ersten Getränks
  return r ? `<span class="sticker gezeichnet" aria-hidden="true">${platzbild(r)}</span>` : katZeichen(c);                            // 4. Zeichen
};
/* Eine Form für alle Wege herein (Start, Einspielen, Tresor, Übernahme): Kategorie-Zustand im Kern-Format; ein altes
   cat: "fld_…" ist ein Ordner und zieht nach `folder` (Familien-Regel: ein Ordner frisst die Kategorie nicht). */
/* Klaus 08.12.2026: ein gelöschtes Getränk bleibt nicht als unsichtbare Kennung im Wochenplan liegen. Gibt zurück, ob etwas wegkam. */
function planWaisenWeg() { const r = planAufraeumen(A.plan || {}, null, new Set((A.getraenke || []).map((x) => x.uid))); if (r.weg) A.plan = r.plan; return r.weg > 0; }
function inForm() {
  if (!A) return;
  A.kategorien = G.katZustandZuKern(A.kategorien);
  for (const r of A.getraenke || []) if (typeof r.cat === 'string' && r.cat.startsWith('fld_')) { if (!r.folder) r.folder = r.cat.slice(4); r.cat = ''; }
  if (!A.plan || typeof A.plan !== 'object' || Array.isArray(A.plan)) A.plan = {};
  /* Wochenplan der alten App EINMAL in die Kern-Form (A.karten bleibt unberührt). Gemerkt wird, DASS übernommen wurde – nicht nur,
     dass es einen Plan gibt: beim ersten Start zeichnet die App, bevor sie die alten Daten gelesen hat. */
  if (!A.planUebernommen && (A.karten || []).length && (A.getraenke || []).length) { const alt = ausAltemMenu(A.karten, A.getraenke); for (const [tag, l] of Object.entries(alt)) for (const u of l) A.plan = planen(A.plan, tag, u); A.planUebernommen = true; }
  A.einkaufLaeden = A.einkaufLaeden && A.einkaufLaeden.laeden ? A.einkaufLaeden : { laeden: { [L('Supermarkt', 'Supermarket')]: [] }, laden: L('Supermarkt', 'Supermarket') };
  ekAufraeumen();
}

/* ── Bausteine ── */
/* R32 (Klaus 25.11., wie im Rezeptbuch 0.17.4): ein runder Knopf mit vier Ecken unten rechts im Bild zeigt NUR das Getränk (Liste und Leisten weg)
   und schaltet den Browser auf Vollbild; derselbe Knopf, Esc oder die Zurück-Geste führen zurück. Ohne Browser-Vollbild (iPhone) steht das Getränk trotzdem allein da. */
const vollAn = () => !!document.fullscreenElement;
const ecken = (innen) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${innen ? 'M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5' : 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'}"/></svg>`;
const vollKnopf = () => { const an = vollAn() || !!Z.fokus, t = an ? L('Zurück zur ganzen App', 'Back to the whole app') : L('Nur das Getränk, im Vollbild', 'Only the drink, full screen'); return `<button class="held-voll" data-a="vollbild" aria-pressed="${an}" aria-label="${t}" title="${t}">${ecken(an)}</button>`; };
document.addEventListener('fullscreenchange', () => { if (!vollAn() && Z.fokus) { Z.fokus = false; if (!breit() && history.state && history.state.fokus) { fokusZurueck = true; history.back(); } zeichne(); return; } document.querySelectorAll('.held-voll').forEach((k) => { k.outerHTML = vollKnopf(); }); });
function bild(r, klasse = '') {
  if (r.img) { const c = r.imgCrop || {}, x = Number(c.x) >= 0 ? Number(c.x) : 50, y = Number(c.y) >= 0 ? Number(c.y) : 50, z = Math.min(3, Math.max(1, Number(c.scale) || 1)); return `<img class="foto ${klasse}${istVorschau(r) ? ' vorschau' : ''}" src="${esc(r.img)}" alt="" loading="lazy" decoding="async" style="object-position:${x}% ${y}%${z > 1 ? `;transform:scale(${z});transform-origin:${x}% ${y}%` : ''}">`; }
  return platzbild(r);
}
function logo() { return `<img class="logo" src="../icons/mixarium-neu-192.png?v=2" alt="" width="34" height="34">`; }   /* das App-Zeichen (Klaus 24.11.), wie auf dem Startbildschirm */
/* Spracheingabe (Küchen-Kern, `diktat`): nur wo der Browser sie kann. Der Ton geht zur Erkennung an den Dienst des Browsers. */
const sprachCode = () => ({ de: 'de-DE', en: 'en-US', es: 'es-ES', fr: 'fr-FR', it: 'it-IT', pt: 'pt-PT', ru: 'ru-RU', zh: 'zh-CN' }[sprache()] || 'de-DE');
const mikro = (ziel) => (SR.moeglich() ? `<button type="button" class="mikro" data-a="diktat" data-ziel="${ziel}" aria-pressed="false" aria-label="${L('Diktieren', 'Dictate')}" title="${L('Diktieren', 'Dictate')}">${I('mic')}</button>` : '');
function suchfeld(voll) { return `<label class="suchfeld" ${voll ? 'style="width:100%;margin-top:12px"' : ''}>${I('search')}<input id="suche" type="search" value="${esc(Z.suche)}" placeholder="${L('Getränk oder Zutat suchen', 'Search drink or ingredient')}" aria-label="${L('Suchen', 'Search')}" autocomplete="off">${mikro('#suche')}<button type="button" class="sinn" data-a="sinn" aria-pressed="${!!E.sinn}" aria-label="${L('Sinn-Suche: auch nach Bedeutung suchen', 'Meaning search: also search by meaning')}" title="${L('Sinn-Suche', 'Meaning search')}">${I('sparkle')}</button></label>`; }
const INST = installation(() => zeichne());   /* Knopf „Installieren“ oben; weg, sobald die Seite als App läuft oder installiert wurde (Klaus 24.11.) */
/* P2 (Klaus 26.11., Brief Pro im Rezeptbuch, „Mein Mixarium Pro“): in der Hülle (Android-APK oder Windows) steht unter dem Namen „Pro“ und direkt
   dahinter die Versionsnummer als Knopf für Updates; liegt ein neues Update bereit, steht daneben ein kleines rotes Schild „Update“ (wie in Private
   Akte). Gemeldet wird es über den Update-Baustein der Hülle (DoUpdates wie in Private Akte); solange der fehlt, erscheint das Schild nie.
   In der PWA bleibt alles wie bisher (Versionsnummer tippen = aktualisieren). */
const PRO = (() => { try { const c = window.Capacitor; return location.protocol === 'app:' || !!(c && c.isNativePlatform && c.isNativePlatform()); } catch (e) { return false; } })();
/* Update-Fähnchen (Klaus 01.12.2026): Kern oberflaeche/update-fahne mit dem Plugin DoUpdates aus dem Datei-Organizer (paket/android/update/).
   Ohne Plugin (Windows, ältere APK) öffnet ein Tipp auf die Fassung wie bisher die Seite mit der neuesten Fassung. */
const UPD = updateFahne({ beiAenderung: () => zeichne(), melde: (t) => melde(t), L: L, fassung: FASSUNG });
const kopfInstall = () => (!PRO && INST.zeigen() ? `<button class="rund" data-a="installieren" aria-label="${L('Als App installieren', 'Install as an app')}" title="${L('Als App installieren', 'Install as an app')}">${I('download')}</button>` : '');
const proZeile = () => `<span class="pro-zeile"><b>Pro</b><button class="ver" data-a="pro-update" title="${L('Tippen: nach einem Update sehen', 'Tap: check for an update')}" aria-label="${fuelle(L('Fassung {0} – tippen: nach einem Update sehen', 'Version {0} – tap to check for an update'), FASSUNG)}">${FASSUNG}</button>${UPD.text() ? `<button class="upd-schild" data-a="pro-update-laden" aria-label="${esc(L('Update laden und installieren', 'Download and install the update'))}">${esc(UPD.text())}</button>` : ''}</span>`;
const kopfFassung = () => PRO ? proZeile() : `<button class="ver" data-a="aktualisieren" title="${L('Tippen: App aktualisieren', 'Tap: update the app')}" aria-label="${fuelle(L('Fassung {0} – tippen zum Aktualisieren', 'Version {0} – tap to update'), FASSUNG)}">${FASSUNG}</button>`;
function kopf(br) {
  const auf = Z.kopfAuf;
  /* Aufgeklappt bleibt der Kopf EINE Zeile (Klaus 23.11.): am Handy weicht der Name, die Werkzeuge sind nur Symbole. */
  const alk = br ? `<button class="schalter ${ohneAlk() ? '' : 'aus'}" data-a="alk" aria-pressed="${ohneAlk()}">${I('noalc')}${ohneAlk() ? L('Ohne Alkohol', 'Alcohol-free') : L('Alkohol an', 'Alcohol on')}</button>` : `<button class="alkmini ${ohneAlk() ? '' : 'aus'}" data-a="alk" aria-pressed="${ohneAlk()}" aria-label="${L('Ohne Alkohol', 'Alcohol-free')}" title="${L('Ohne Alkohol', 'Alcohol-free')}">${I('noalc')}</button>`;
  const werk = `${alk}<button class="rund schriftknopf" data-a="menue" data-m="schrift" aria-label="${L('Schriftgröße', 'Text size')}" title="${L('Schriftgröße', 'Text size')}"><span aria-hidden="true">A<b>A</b></span></button><button class="rund" data-a="menue" data-m="sprache" aria-label="${L('Sprache', 'Language')}" title="${L('Sprache', 'Language')}">${I('lang')}</button><button class="rund farbknopf" data-a="menue" data-m="farbe" aria-label="${L('Farbe', 'Colour')}" title="${L('Farbe', 'Colour')}"></button><button class="rund" data-go="mehr" aria-label="${L('Einstellungen', 'Settings')}" title="${L('Einstellungen', 'Settings')}">${I('settings')}</button>`;
  const mini = ohneAlk() ? `<button class="alkmini" data-a="alk" aria-pressed="true" aria-label="${L('Ohne Alkohol ist an', 'Alcohol-free is on')}" title="${L('Ohne Alkohol', 'Alcohol-free')}">${I('noalc')}</button>` : '';
  const name = !br && auf ? '<span class="name"></span>' : `<div class="name">Mein Mixarium${kopfFassung()}</div>${kopfInstall()}`;
  if (!br) return `<header class="kopf">${logo()}<div class="name">Mein Mixarium${kopfFassung()}</div>${kopfInstall()}${mini}<button class="rund" data-a="zur-suche" aria-label="${L('Suchen', 'Search')}" title="${L('Suchen', 'Search')}">${I('search')}</button><button class="rund farbknopf" data-a="menue" data-m="farbe" aria-label="${L('Farbe', 'Colour')}" title="${L('Farbe', 'Colour')}"></button><button class="rund neu" data-a="neu" aria-label="${L('Neues Getränk', 'New drink')}" title="${L('Neues Getränk', 'New drink')}">${I('plus')}</button></header>`;
  return `<header class="kopf ${auf ? 'auf' : ''}">${logo()}${name}${br ? suchfeld(false) : ''}${auf ? werk : mini}<button class="rund neu" data-a="neu" aria-label="${L('Neues Getränk', 'New drink')}" title="${L('Neues Getränk', 'New drink')}">${I('plus')}</button><button class="klapp" data-a="kopf" aria-expanded="${auf}" aria-label="${auf ? L('Werkzeuge einklappen', 'Collapse tools') : L('Werkzeuge aufklappen', 'Expand tools')}">${I(auf ? 'right' : 'left')}</button></header>`;
}
function navLinks() {
  const akt = Z.view === 'getraenk' ? 'start' : Z.view === 'plan' ? 'karte' : Z.view, zu = E.navZu;
  const seite = navSeite(), tS = L('Leiste verschieben: Tipp wählt die Seite, langer Druck löst die Leiste, Loslassen legt sie hin', 'Move the bar: a tap picks the side, a long press lifts the bar, letting go places it');
  return `<nav class="nav ${zu ? 'zu' : ''} seite-${seite}" aria-label="${L('Bereiche', 'Sections')}"><div class="nav-oben"><button class="nav-seite" data-a="nav-seite" aria-haspopup="menu" aria-expanded="${!!Z.navSeiteMenue}" aria-label="${esc(tS)}" title="${L('Leiste verschieben', 'Move the bar')}">${I('pfeile')}</button></div><div class="nav-mitte">${NAV.map(([v, n, i]) => `<button data-go="${v}" ${akt === v ? 'aria-current="page"' : ''} ${zu ? `aria-label="${L(...n)}" title="${L(...n)}"` : ''}>${navZahlHtml(v)}${I(i)}<span>${L(...n)}</span></button>`).join('')}${druckNavi('rail')}${bibNavi('rail')}<button class="navgriff" data-a="navzu" aria-expanded="${!zu}" aria-label="${zu ? L('Leiste aufklappen', 'Expand bar') : L('Leiste einklappen', 'Collapse bar')}">${I(zu === (seite !== 'r') ? 'right' : 'left')}</button></div>${zu || seite === 'u' ? '' : `<div class="nav-breite" role="separator" aria-orientation="vertical" tabindex="0" aria-valuemin="${NAV_MIN}" aria-valuemax="${navMax()}" aria-valuenow="${navBreite()}" aria-label="${L('Breite der Leiste: ziehen; Doppeltipp setzt sie zurück', 'Width of the bar: drag; double-tap resets it')}" title="${L('Breite ziehen · Doppeltipp: Standard', 'Drag the width · double-tap: default')}"></div>`}</nav>`;
}
function flLeiste() {
  const f = E.fl, akt = Z.view === 'getraenk' ? 'start' : Z.view === 'plan' ? 'karte' : Z.view;
  const cls = `fl-leiste ${f.seite === 'l' ? 'links' : ''} ${f.seite === 'u' ? 'unten' : ''}`;
  const ort = f.seite === 'u' ? `left:${Z.flAuf ? 50 : f.oben}%` : `top:${Z.flAuf ? Math.min(66, Math.max(34, f.oben)) : f.oben}%`;
  /* R35 (Klaus 25.11., wie im Rezeptbuch 0.17.5): verschieben mit Pfeilen – nur vier Pfeile im Viereck, dort, wo die Leiste sitzt; jeder Tipp
     bewegt sie sichtbar, kein Bestätigen; ein Tipp daneben schließt, die Leiste steht dann als Griff an ihrem neuen Platz. */
  if (Z.flAuf && Z.flPos) return `<aside class="${cls}" style="${f.seite === 'u' ? `left:clamp(70px, ${f.oben}%, calc(100% - 70px))` : `top:clamp(110px, ${f.oben}%, calc(100% - 110px))`}"><div class="fl-knoepfe fl-nur-pos" role="group" aria-label="${L('Leiste verschieben', 'Move the bar')}"><div class="fl-pos">${[['hoch', 'up', L('nach oben', 'up')], ['runter', 'up', L('nach unten', 'down')], ['links', 'left', L('nach links', 'left')], ['rechts', 'right', L('nach rechts', 'right')]].map(([rr, i, t]) => `<button data-a="fl-schieb" data-r="${rr}" class="${rr === 'runter' ? 'dreh' : ''}" aria-label="${esc(t)}" title="${esc(t)}">${I(i)}</button>`).join('')}</div></div></aside>`;
  if (!Z.flAuf) return `<aside class="${cls}" style="${ort}"><button class="fl-griff" data-a="fl-auf" aria-label="${L('Leiste öffnen. Ziehen verschiebt sie.', 'Open bar. Drag to move it.')}"><span aria-hidden="true"></span></button></aside>`;
  const k = (attr, i, t, cur) => `<button ${attr} ${cur ? 'aria-current="page"' : ''}>${i}<span>${t}</span></button>`;
  const w = (attr, i, t, an) => `<button ${attr} ${an == null ? '' : `aria-pressed="${an}"`}>${i}<span>${t}</span></button>`;
  return `<aside class="${cls}" style="${ort}"><div class="fl-knoepfe" role="menu"><button class="fl-zu" data-a="fl-zu" aria-label="${L('Schließen', 'Close')}">${I('x')}</button>${k('data-a="oben"', I('up'), L('Nach oben', 'To top'))}${Z.view !== 'start' ? k('data-a="zurueck"', I('left'), L('Zurück', 'Back')) : ''}${NAV.map(([v, n, i]) => k(`data-go="${v}"`, navZahlHtml(v) + I(i), L(...n), akt === v)).join('')}${druckNavi('fl')}${bibNavi('fl')}<hr><div class="fl-werk" role="group" aria-label="${L('Werkzeuge', 'Tools')}">${w('data-ton="hell"', I('sun'), L('Hell', 'Light'), !dunkel())}${w('data-ton="dunkel"', I('moon'), L('Dunkel', 'Dark'), dunkel())}${w('data-a="menue" data-m="farbe"', '<span class="fleck farbknopf"></span>', L('Farbe', 'Colour'))}${w('data-a="menue" data-m="schrift"', '<span class="aa" aria-hidden="true">A<b>A</b></span>', L('Schrift', 'Text'))}${w('data-a="menue" data-m="sprache"', I('lang'), L('Sprache', 'Language'))}${w(`data-a="alk" title="${L('Ohne Alkohol: Getränke mit Alkohol ausblenden', 'Alcohol-free: hide drinks with alcohol')}"`, I('noalc'), L('Ohne Alk.', 'No alc.'), ohneAlk())}${w(`data-a="fl-pos" class="breit" title="${L('Leiste verschieben', 'Move the bar')}"`, I('pfeile'), L('Leiste verschieben', 'Move the bar'))}${w(`data-a="sichern" class="breit" title="${E.tresorOrdner ? L('Sicherung in den Tresor-Ordner', 'Backup to the vault folder') : L('Sicherung als Datei speichern', 'Save a backup file')}"`, I('download'), L('Sichern', 'Backup'))}</div></div></aside>`;
}
function menue() {
  if (Z.menue === 'sprache') return `<div class="sprachmenue" role="menu"><h3>${L('Sprache der App', 'App language')}</h3><button role="menuitemradio" aria-checked="${!E.sprache}" data-lang="">${L('Wie das Gerät', 'Same as device')}${!E.sprache ? I('check') : ''}</button>${SPRACHEN.map(([k, n]) => `<button role="menuitemradio" aria-checked="${E.sprache === k}" data-lang="${k}">${n}${E.sprache === k ? I('check') : ''}</button>`).join('')}</div>`;
  if (Z.menue === 'schrift') return `<div class="farbmenue schriftfeld" role="dialog" aria-label="${L('Schriftgröße', 'Text size')}"><h3>${L('Schriftgröße', 'Text size')}</h3>${schriftRegler(E.schrift, sprache())}<p>${L('Die Schrift ändert sich sofort, während du schiebst. Gilt für die ganze App, auch für die Mix-Ansicht.', 'The text changes right away while you slide. Applies to the whole app, including the mix view.')}</p><button data-a="schrift-100">${L('Zurück auf 100 %', 'Back to 100 %')}</button></div>`;
  if (Z.menue === 'farbe') return `<div class="farbmenue" role="menu"><h3>${L('Farbe der App', 'App colour')}</h3>${Object.entries(FARBEN).map(([k, f]) => `<button role="menuitemradio" aria-checked="${E.farbe === k}" data-farbe="${k}"><span class="fleck" style="background:linear-gradient(135deg,${f.k[0]},${f.k[2]})"></span>${farbName(k)}</button>`).join('')}<hr><h3>${L('Hell oder dunkel', 'Light or dark')}</h3>${['hell', 'dunkel'].map((k) => `<button role="menuitemradio" aria-checked="${E.ton === k}" data-ton="${k}">${I(k === 'dunkel' ? 'moon' : 'sun')}${tonName(k, sprache())}</button>`).join('')}</div>`;
  return '';
}
function leiste() {
  const l = lage(), alle = l.getraenke.filter(G.istSichtbar).length;
  const gl = l.getraenke, alleBild = katBild(gl, A.kategorien, 'alle'), ordner = ordListe().filter((o) => o.anzahl > 0);   /* ein leerer Ordner steht nicht in der Leiste */
  const stk = (id, bildHtml, name, n) => `<button class="chip stk" data-kat="${esc(id)}" aria-pressed="${Z.kat === id}"><span class="stk-bild">${bildHtml}</span><span class="stk-name">${esc(name)} <span class="zahl">${n}</span>${id !== 'all' && Z.kat === id ? `<i class="kat-stift" title="${L('Noch einmal tippen: umbenennen oder alle verschieben', 'Tap again: rename or move all')}">${I('pencil')}</i>` : ''}</span></button>`;
  return `<div class="leiste stickers" role="group" aria-label="${L('Kategorien', 'Categories')}">${stk('all', alleBild ? `<img class="sticker" src="${esc(alleBild.img)}" alt="" loading="lazy">` : I('book'), L('Alle', 'All'), alle)}${kats().map(({ c, n }) => stk(c.id, katSticker(c, gl), katText(c), n)).join('')}${ordner.map((o) => `<button class="chip stk ord" data-kat="ordner:${esc(o.id)}" aria-pressed="${Z.kat === 'ordner:' + o.id}" title="${L('Ordner', 'Folder')}"><span class="stk-bild">${o.bild ? `<img class="sticker" src="${esc(o.bild)}" alt="" loading="lazy">` : ''}<i class="ord-marke">${o.ico ? esc(o.ico) : I('folder')}</i></span><span class="stk-name">${esc(ordTitel(o))} <span class="zahl">${o.anzahl}</span></span></button>`).join('')}</div>`;
}
function karte(r, i) { r = sicht(r); return `<button class="karte" style="--i:${Math.min(i || 0, 7)}" data-d="${esc(r.uid)}"><div class="bild">${bild(r)}${G.hatAlkohol(r) ? `<span class="marke">${I('wine')}${L('mit Alkohol', 'with alcohol')}</span>` : ''}${r.labGen && r.labStatus && r.labStatus !== 'accepted' ? `<span class="marke rechts">${I('lab')}${L('Labor', 'Lab')}${r.labScore ? ' · ' + zahl(r.labScore.toFixed(1)) : ''}</span>` : ''}</div><div class="txt"><strong>${esc(r.name)}</strong><small><span class="nw">${I('glass')}${esc(r.glass ? glasText(r.glass) : katNameVon(r))}</span>${r.prepTime ? `<span class="nw">${I('timer')}${Number(r.prepTime)} min</span>` : ''}</small></div></button>`; }
function kartenHtml() {
  const l = wortFolge(sichtbar()), sinn = semTreffer();
  if (!l.length) return (sinn.length ? '' : `<p class="leer">${Z.suche ? L('Nichts gefunden. Anderes Wort versuchen oder die Kategorie „Alle“ wählen.', 'Nothing found. Try another word or choose “All”.') : L('In dieser Kategorie ist noch nichts.', 'Nothing in this category yet.')}</p>`) + sinnTeil(l);
  return `<div class="karten" id="wort-treffer">${l.map(karte).join('')}</div><div id="sinn-teil">${sinnTeil(l)}</div>`;
}
/* Statuszeile und Bedeutungstreffer unter den Worttreffern; mit Worttreffern heißt die Überschrift „Passt auch nach Bedeutung“ (Auftrag R7, Klaus 25.12.2026). */
function sinnTeil(l = sichtbar()) {
  const an = E.sinn && Z.suche.trim();
  const status = an ? `<p class="sinn-status" id="sinn-status" role="status">${semStatusHtml()}</p>` : '';
  const st = semTreffer(), passt = an && !st.length && istPasstFrage(Z.suche) ? `<p class="sinn-hinweis" id="sinn-passt">${I('sparkle')}${esc(L('Ob etwas wirklich dazu passt, kann „KI prüft“ beurteilen – die Suche nach Bedeutung findet nur Ähnliches.', 'Whether something really goes with it can be judged by “AI check” – the meaning search only finds similar things.'))}</p>` : '';   /* „passt zu …“: der Hinweis steht schon, während gesucht wird */
  return status + passt + ZU.sinnBlock(st, karte, semWeniger(), l.length && Z.suche.trim() ? L('Passt auch nach Bedeutung', 'Also fits by meaning') : '');   /* „Nach Bedeutung“ mit dem KI-Richter (neu/zusatz.mjs), darunter eingeklappt „Weniger passend“ */
}

/* ── Sinn-Suche (Kern: suche/bedeutung.mjs; Vorbild Mein Rezeptbuch). Lädt Modul 03 und 04 aus sbkim/ ERST beim Einschalten,
   sonst kein SBKIM-Baustein. Beim ersten Mal kommt das Sprachmodell aus dem Netz; danach rechnet das Gerät. ── */
const sem = { kos: null, ids: [], weniger: [], fuer: '', status: '', uhr: null, laeuft: false, korpus: null, sig: '', erneut: false, laden: null, nochmal: 0, teil: '', ohneOrdner: false, geheilt: false };
/* Runde 4c (Klaus 22.12.2026, wie Mein Rezeptbuch 0.40.0): hängt das Laden (Handy kurz zu, danach tot bis zum Neustart), endet es über den Wächter
   (SEM_FRIST ohne Fortschritt) oder bei der Rückkehr in den Vordergrund, wenn seitdem nichts mehr kam. Dann wird Modul 03 frisch geladen, einmal von
   selbst neu versucht, sonst steht in der Statuszeile „Erneut versuchen“. globalThis.__semFrist: kürzere Frist nur für Proben. */
const SEM_FRIST = 90000, semFrist = () => Number(globalThis.__semFrist) || SEM_FRIST;
const semStatusHtml = () => esc(sem.status) + (sem.erneut ? ` <button class="knopf klein" data-a="sinn-erneut">${esc(L('Erneut versuchen', 'Try again'))}</button>` : '');
const semStatus = (t, erneut = false) => { sem.status = t; sem.erneut = erneut; const el = $('#sinn-status'); if (el) el.innerHTML = semStatusHtml(); };
function semTreffer(welche = sem.ids) {
  /* Klaus 25.12.2026 (Auftrag R7, ersetzt die Regel vom 24.11. „nach Bedeutung nur, wenn die Wortsuche nichts findet“): ein ungefährer Worttreffer
     verhinderte sonst die Bedeutungssuche ganz. Die Bedeutungstreffer kommen unter den Worttreffern dazu, ohne die, die schon nach Wort dastehen. */
  const q = Z.suche.trim().toLowerCase(); if (!E.sinn || !q || sem.fuer !== q) return [];
  const da = new Set(sichtbar().map((r) => r.uid)), erlaubt = new Set(G.filterOhneAlkohol(A.getraenke, ohneAlk()).map((r) => r.uid));
  return welche.map(getr).filter((r) => r && G.istSichtbar(r) && !da.has(r.uid) && erlaubt.has(r.uid) && inWahl(r));
}
/* Die übrigen in Rangfolge (bis 12), eingeklappt unter „Weniger passend“: die Schwelle entscheidet nur, was oben steht – nichts verschwindet still. */
const semWeniger = () => semTreffer(sem.weniger);
/* „Nach Passung“ (Klaus 26.12.2026, wie Mein Rezeptbuch 0.44.0): Sinn-Suche an und Index gelesen → Worttreffer nach Kosinus; sonst die eigene
   Reihenfolge. Ausnahme vom „nichts springt“ aus R7: umsortiert wird nur innerhalb der Worttreffer, dieselben Elemente, die Scrollposition bleibt. */
const wortFolge = (l) => (E.sinn && sem.korpus?.length && sem.kos && sem.fuer === Z.suche.trim().toLowerCase() ? nachPassung(l, sem.kos) : l);
function wortUmsortieren() {
  const g = $('#wort-treffer'); if (!g) return;
  const el = new Map([...g.children].map((e) => [e.dataset.d, e]));
  for (const r of wortFolge(sichtbar())) { const e = el.get(String(r.uid)); if (e) g.appendChild(e); }
}
/* Ladebalken (Klaus 23.11., Kern 0.17): jede Wartezeit zeigt Balken und Zeile, damit die App nie abgestürzt wirkt. */
const W = wartenEinrichten(document);
/* Lesen, Selbstheilung, Lesen beim Start (R8, Klaus 26.12.2026, wie Mein Rezeptbuch 0.44.0; CLAUDE.md): neu/sinn-lesen.mjs, erst geladen, wenn die
   Sinn-Suche gebraucht wird. */
let semMod = null;
const semUi = () => (semMod ||= import('./sinn-lesen.mjs').then((m) => m.sinnLesen({ L, sem, W, SR, melde, semStatus, an: () => !!E.sinn, liste: () => A.getraenke.filter(G.istSichtbar).map(sicht),
  katName: katNameVon, frist: semFrist, erneut: () => TUN['sinn-erneut'](), frischNachFehler: semFrischNachFehler, vektorDb: 'KuechenKern-vektoren-mixarium', frage: (t, x, j) => frageP(t, `<p class="ftext">${esc(x)}</p>`, j) })).catch((f) => { semMod = null; throw f; }));
const semBereit = (o) => semUi().then((u) => u.bereit(o));
function semVorbereiten() { semUi().then((u) => u.vorbereiten()).catch(() => melde(L('Die Sinn-Suche ließ sich nicht laden.', 'The meaning search could not be loaded.'))); }
const semBeimStart = () => semUi().then((u) => u.beimStart()).catch(() => {});
/* Nach einem Fehler oder Abbruch Modul 03 frisch laden: die alte Ladung bliebe sonst offen, und jeder neue Versuch wartete auf sie. */
/* Jede Suche endet mit einem Ergebnis oder einer Meldung (Klaus 26.12.2026, wie Mein Rezeptbuch 0.44.0). globalThis.__semSuchFrist: nur für Proben. */
const SEM_SUCHFRIST = 30000;
function semMitFrist(zusage) {   /* in Wachzeit: ein Standby löst sie nicht aus. Sie gilt nur für die Suche selbst (Frage einbetten, vergleichen), nie für das Lesen davor. */
  return mitWachfrist(zusage, Number(globalThis.__semSuchFrist) || SEM_SUCHFRIST, { fehler: () => Object.assign(new Error(L('Die Suche nach Bedeutung kam nicht zum Ende. Die Wortsuche läuft weiter.', 'The meaning search did not finish. Word search keeps working.')), { frist: true }) });
}
async function semFrischNachFehler() { sem.korpus = null; sem.sig = ''; try { await semFrisch('../sbkim/'); } catch (e) { console.warn('Sinn-Suche neu laden:', (e && e.message) || e); } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !sem.laden) return;
  const zurueck = Date.now(), l = sem.laden;
  setTimeout(() => { if (sem.laden === l && l.zuletzt() < zurueck) l.abbrechen('unterbrochen'); }, 4000);   /* nach der Rückkehr 4 s lang kein Fortschritt: es hängt */
});
function semPlanen() { clearTimeout(sem.uhr); if (!E.sinn) return; const f = Z.suche.trim().toLowerCase(); if (!f) { sem.ids = []; sem.weniger = []; sem.fuer = ''; return; }
  if (sichtbar().length && !sem.korpus?.length) { sem.ids = []; sem.weniger = []; sem.fuer = ''; semStatus(''); return; }   /* Worttreffer und kein Modell geladen: nichts laden, nichts melden */
  sem.uhr = setTimeout(() => semLauf(f), 350); }
async function semLauf(f) {
  const f0 = f;
  if (!E.sinn) return; if (sem.laeuft) { sem.uhr = setTimeout(() => semLauf(f), 300); return; }
  if (sichtbar().length && !sem.korpus?.length) return;   /* inzwischen Worttreffer, und das Modell ist nicht da: kein Download */
  sem.laeuft = true; const da = !!sem.korpus?.length;   /* ein leerer Index gilt nie als geladen (Klaus 26.12.2026) */
  denkt('#suche', da ? L('Modell sucht …', 'Model is searching …') : L('Modell lädt …', 'Model is loading …')); semStatus(da ? L('sucht nach Bedeutung …', 'searching by meaning …') : L('Sinn-Suche wird vorbereitet (beim ersten Mal lädt das Sprachmodell) …', 'Preparing meaning search (the language model loads the first time) …'));
  try {
    const c = await semBereit({ suche: true }); if (Z.suche.trim().toLowerCase() !== f) return;
    sem.nochmal = 0; sem.erneut = false;
    const st = await semMitFrist(sucheBedeutungStufen(window.SbkimMatch, f, c, { ohne: sichtbar().map((r) => r.uid) })); sem.ids = st.oben; sem.weniger = st.weniger; sem.kos = st.kos; sem.fuer = f; if (Z.suche.trim().toLowerCase() !== f) return;
    const nWort = sichtbar().length, dazu = semTreffer().length, rest = semWeniger().length;
    sem.status = (nWort ? fuelle(L('{0} nach Wort', '{0} by word'), nWort) + ' · ' + (dazu ? fuelle(L('{0} nach Bedeutung', '{0} by meaning'), dazu) : L('nach Bedeutung nichts dazu', 'nothing more by meaning'))
      : dazu ? fuelle(L('Nach Wort nichts gefunden · {0} nach Bedeutung', 'Nothing found by word · {0} by meaning'), dazu) : L('Auch nach Bedeutung nichts gefunden', 'Nothing found by meaning either'))
      + (rest ? ' · ' + fuelle(L('{0} weniger passend', '{0} less fitting'), rest) : '') + (sem.teil ? ' · ' + sem.teil : ''); sem.erneut = !!sem.teil;
    /* Mit Worttreffern wird NUR der Teil darunter neu gezeichnet: die Worttreffer bleiben dieselben Elemente an derselben Stelle, die Liste springt nicht. */
    const t = $('#sinn-teil'), o = $('#kartenort'); if (nWort && t) { wortUmsortieren(); t.innerHTML = sinnTeil(); } else if (o) o.innerHTML = kartenHtml();
  } catch (e) { console.warn('Sinn-Suche:', (e && e.message) || e); await semFrischNachFehler();
    if (e && e.art && sem.nochmal < 1 && Z.suche.trim().toLowerCase() === f0) { sem.nochmal++; setTimeout(() => semLauf(f0), 0); return; }   /* unterbrochen oder hängend: einmal von selbst neu (nach dem finally, das sem.laeuft freigibt) */
    semStatus(e && (e.lesen || e.frist) ? e.message : e && e.art ? L('Das Laden des Sprachmodells wurde unterbrochen.', 'Loading the language model was interrupted.') : L('Die Sinn-Suche ist gerade nicht verfügbar. Die Wortsuche läuft weiter.', 'Meaning search is not available right now. Word search keeps working.'), true); } finally { sem.laeuft = false; denkt('#suche', ''); }
}
function willkommen() {
  return `<div class="willkommen einladung"><img class="leer-bild" src="../icons/mixarium-leerkarte.jpg" alt="" loading="lazy"><h3>${L('Noch keine Getränke', 'No drinks yet')}</h3><div class="reihe"><button class="knopf" data-a="neu">${I('plus')}${L('Getränk', 'Drink')}</button><button class="knopf hell" data-a="beispiele">${I('box')}${L('Beispiele', 'Examples')}</button></div></div>`;
}
/* ── Erste Schritte (Klaus 07.12.2026, Schritt 3.3, wie Mein Rezeptbuch 0.25.0): oben eine Leiste „Wie möchtest du Getränke haben?“,
   wegklickbar, zurück über Einstellungen → Getränke holen. E.erste: leer = offen, solange es keine eigenen Getränke gibt · 'weg' · 'fertig' ·
   'zeigen' = zurückgeholt. Das Geschenk sind die 13 Getränke & Fingerfood mit Bildern (das Startpaket hat keine Bilder). */
const GESCHENK = 'getraenke-und-fingerfood-aus-dem-rezeptbuch';
const hatEigene = () => A.getraenke.some((r) => G.istSichtbar(r) && !r.beispiel);
const ersteZeigen = () => E.erste === 'zeigen' || (!E.erste && !hatEigene());
function ersteHtml() {
  if (!ersteZeigen() || Z.suche.trim()) return '';
  const b = A.getraenke.filter((r) => G.istSichtbar(r) && r.beispiel).length, g = katalog && (katalog.pakete || []).find((p) => p.id === GESCHENK), hatG = A.getraenke.some((r) => r.beispiel === GESCHENK || r.beispielWar === GESCHENK);
  const k = (a, i, t, u, mehr = '') => `<button class="erste-k" data-a="${a}" ${mehr}>${i}<span><strong>${t}</strong>${u ? `<small>${u}</small>` : ''}</span></button>`;
  return `<section class="erste" id="erste" aria-label="${L('Erste Schritte', 'First steps')}"><div class="erste-kopf"><h3>${L('Erste Schritte', 'First steps')}<small>${L('Wie möchtest du Getränke haben?', 'How would you like to get drinks?')}</small></h3><button class="erste-x" data-a="erste-weg" aria-label="${L('Ausblenden', 'Hide')}" title="${L('Ausblenden – zurückholen unter Einstellungen → Getränke holen', 'Hide – bring back under Settings → Get drinks')}">${I('x')}</button></div><div class="erste-reihe">`
    + (hatG ? '' : k('erste-paket', '🎁', L('Geschenk mit Bildern', 'Gift with pictures'), g ? fuelle(L('{0} Getränke & Fingerfood, {1} MB', '{0} drinks & finger food, {1} MB'), g.anzahl, (g.bytes / 1e6).toFixed(0)) : L('aus dem Netz', 'from the net'), `data-paket-id="${GESCHENK}"`))
    + (b ? k('erste-behalten', I('check'), L('Beispiele behalten', 'Keep the examples'), fuelle(L('{0} Getränke werden deine', '{0} drinks become yours'), b)) : '')
    + k('beispiele', I('box'), L('Mehr Getränke holen', 'Get more drinks'), L('Pakete zum Laden', 'Packages to load'))
    + k('einspielen', I('upload'), L('Sicherung einspielen', 'Restore a backup'), L('von einem anderen Gerät', 'from another device'))
    + (tresorMoeglich() ? k('erste-tresor', I('folder'), L('Aus dem Tresor holen', 'Restore from vault'), L('Tresor-Ordner wählen', 'Choose vault folder'), `title="${L('Tresor-Ordner wählen und die neueste Sicherung einspielen', 'Choose the vault folder and restore the newest backup')}"`) : '')
    + (b ? k('erste-leer', I('trash'), L('Leer anfangen', 'Start empty'), L('Beispiele löschen', 'Delete examples')) : k('neu', I('plus'), L('Selbst anfangen', 'Start yourself'), L('erstes Getränk', 'first drink')))
    + `</div></section>`;
}
function vStart(br) {
  const leer = !A.getraenke.some(G.istSichtbar), versteckt = A.getraenke.filter((r) => G.istSichtbar(r) && G.hatAlkohol(r)).length;
  return `<div class="innen-p"><h2 class="titel">${L('Was mixen wir heute?', 'What shall we mix today?')}</h2>${br ? '' : suchfeld(true)}${ersteHtml()}${leer ? willkommen() : `${leiste()}<div id="kartenort">${kartenHtml()}</div>${ohneAlk() && versteckt ? `<p class="hinweis">${I('check')}${(versteckt === 1 ? L('Ohne Alkohol ist an: 1 Getränk mit Alkohol ist ausgeblendet.', 'Alcohol-free is on: 1 drink with alcohol hidden.') : fuelle(L('Ohne Alkohol ist an: {0} Getränke mit Alkohol sind ausgeblendet.', 'Alcohol-free is on: {0} drinks with alcohol hidden.'), versteckt))}</p>` : ''}`}</div>`;
}

/* ── Getränk ── */
function einheitWahl() { if (Z.einheit) return Z.einheit; if (E.einheit !== 'auto') return E.einheit; return G.systemVonLocale(navigator.language) === 'us' ? 'oz' : 'orig'; }
function zutatenVon(r) {
  let z = G.portionenSkalieren(r.ings || [], r.servings, Z.port);
  const e = einheitWahl();
  if (e !== 'orig') z = z.map((i) => G.zutatUmstellen(i, e));
  return z;
}
const mengeText = (z) => [zahl(z.amt || ''), z.unit || ''].filter(Boolean).join(' ');
function zutatenListe(r) { return `<ul class="zutaten">${zutatenVon(r).map((z) => `<li><span class="menge">${esc(mengeText(z))}</span><span>${esc(z.name)}${z.note ? ` <small class="leise">${esc(z.note)}</small>` : ''}</span></li>`).join('') || `<li><span>${L('Noch keine Zutaten.', 'No ingredients yet.')}</span></li>`}</ul>`; }
function schritteListe(r) { return `<ol class="schritte">${(r.steps || []).map((s) => `<li><span>${esc(s.txt)}</span></li>`).join('') || `<li><span>${L('Noch keine Schritte.', 'No steps yet.')}</span></li>`}</ol>`; }
function fakten(r) { return `<div class="fakten">${r.glass ? `<span class="fakt">${I('glass')}${esc(glasText(r.glass))}</span>` : ''}${r.temp ? `<span class="fakt">${I(r.temp === 'warm' || r.temp === 'hot' ? 'coffee' : 'snow')}${esc(G.tempName(r.temp, sprache()))}</span>` : ''}${r.prepTime ? `<span class="fakt">${I('timer')}${Number(r.prepTime)} min</span>` : ''}${G.hatAlkohol(r) ? `<span class="fakt alk">${I('wine')}${L('mit Alkohol', 'with alcohol')}</span>` : `<span class="fakt ok">${I('noalc')}${L('ohne Alkohol', 'alcohol-free')}</span>`}${sterne(r)}</div>`; }
function portion(r) {   /* die Portionen stehen seit R34 kompakt in der Knopfzeile (aktionen); hier bleibt die Wahl der Einheit */
  const e = einheitWahl();
  return `<div class="einheiten" role="group" aria-label="${L('Einheit', 'Unit')}">${[['orig', L('wie notiert', 'as written')], ['ml', 'ml'], ['cl', 'cl'], ['oz', 'oz']].map(([k, n]) => `<button data-e="${k}" aria-pressed="${e === k}">${n}</button>`).join('')}</div>`;
}
function geraeteKacheln(liste, hell) { return liste.length ? `<div class="geraete ${hell ? 'hell' : ''}">${liste.map((g) => `<span class="gk">${G.geraetSvg(g)}<small>${esc(G.geraetName(g, sprache()))}</small></span>`).join('')}</div>` : ''; }
/* Klaus 23.11.: kurze Knöpfe, eine Zeile. „Teilen“ und „Bearbeiten“ stehen hinter dem Winkel. */
/* R34 (Klaus 25.11., wie im Rezeptbuch 0.17.4/0.17.6): Symbol-Knöpfe mit kleinem Untertext statt dicker Knöpfe, die Portionen kompakt daneben: „− 👥 +“, darunter „2 Portionen“. */
function aktionen(r, br) { return `<div class="rz-aktion"><button class="sym akz" data-go="mix">${I('shaker')}<small>${L('Mixen', 'Mix')}</small></button><button class="sym" data-a="einkauf-dazu" title="${L('Auf die Einkaufsliste', 'Add to shopping list')}">${I('cart')}<small>${L('Einkaufen', 'Shop')}</small></button><button class="sym" data-a="planen" aria-label="${L('In den Wochenplan', 'Into the week plan')}" title="${L('In den Wochenplan', 'Into the week plan')}">${I('plan')}<small>${L('Planen', 'Plan')}</small></button><button class="sym rechner" data-a="kosten" aria-label="Quanto costa?" title="Quanto costa?">${I('rechner')}</button><div class="portion kompakt" role="group" aria-label="${L('Portionen', 'Servings')}"><span class="stepper"><button data-a="minus" aria-label="${L('Weniger', 'Fewer')}">${I('minus')}</button><span class="pz" aria-hidden="true">${I('users')}</span><button data-a="plus" aria-label="${L('Mehr', 'More')}">${I('plus')}</button></span><small><b>${Z.port === 1 ? L('1 Portion', '1 serving') : fuelle(L('{0} Portionen', '{0} servings'), Z.port)}</b></small></div></div>${(() => { const t = kostenText(getr(r.uid), Z.port); return t ? `<p class="kosten-zeile" id="kosten-zeile">${esc(t)}</p>` : ''; })()}`; }
/* Bewertung am Getränk (wie in der alten App: r.rating.stars). Ein Tipp auf denselben Stern nimmt sie zurück. */
function sterne(r) { const n = (r.rating && Number(r.rating.stars)) || 0; return `<span class="sterne" role="group" aria-label="${L('Bewertung', 'Rating')}: ${n} ${L('von 5', 'of 5')}">${[1, 2, 3, 4, 5].map((i) => `<button class="stern ${i <= n ? 'an' : ''}" data-a="stern" data-n="${i}" aria-pressed="${i <= n}" aria-label="${i} ${i === 1 ? L('Stern', 'star') : L('Sterne', 'stars')}">${I('star')}</button>`).join('')}</span>`; }
/* Nährwerte je Portion (r.nutrition wie in der bisherigen App): eine eingeklappte Zeile, aufgeklappt die Werte. „geschätzt“, wenn sie von der KI kommen. */
function naehrHtml(r) {
  const z = naehrwertZeilen(r.nutrition, sprache()); if (!z.length) return '';
  return `<details class="naehr" data-naehr><summary>${I('flamme')}<span>${z[0].wert} kcal ${L('je Portion', 'per serving')}${r.nutrition.quelle === 'ki' ? ' · ' + L('geschätzt', 'estimated') : ''}</span></summary><ul>${z.slice(1).map((x) => `<li><span>${esc(x.name)}</span><b>${x.wert} ${esc(x.einheit)}</b></li>`).join('')}</ul></details>`;
}
function vGetraenk(br) {
  const roh = getr(Z.uid); if (!roh) { Z.view = 'start'; return vStart(br); }
  const r = zeig(roh);
  const ger = G.geraeteFuerGetraenk(r);
  const gerAbs = ger.length ? `<div class="abschnitt"><h3>${L('Gerätschaften', 'Equipment')}</h3>${geraeteKacheln(ger, true)}</div>` : '';
  const notiz = r.notes ? `<div class="abschnitt"><h3>${L('Notizen', 'Notes')}</h3><p class="notiz">${esc(r.notes)}</p></div>` : '';
  const quelle = r.source ? `<p class="quelle">${L('Quelle', 'Source')}: ${esc(r.source)}</p>` : '';
  const winkel = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const wk = (akt, i, t, kl = '') => `<button class="chip ${kl}" data-a="${akt}" aria-label="${esc(t)}" title="${esc(t)}">${I(i)}<span class="wk-t">${t}</span></button>`;   /* am Handy nur das Symbol (Klaus 23.11.: „kein Button-Kino“), am Monitor mit Wort */
  /* Kein Knopf auf dem Foto (Klaus 23.11., wie im Rezeptbuch): rechts in der Namenszeile ein weißer Winkel, der die Werkzeuge
     über dem Bild aufklappt, ohne neue Zeile und ohne etwas zu verschieben; „Zurück“ als Winkel links vom Namen. */
  const imOrd = findeOrdner(A.ordner, ordnerVonRezept(r, A.ordner)), ordHtml = imOrd ? ` <span class="im-ordner">${I('folder')}${esc(ordTitel(imOrd))}</span>` : '', eigHtml = roh.eigen && A.regal ? ` <span class="im-ordner" data-eigen>${L('Eigene Fassung, nur bei dir', 'My version, only here')}</span>` : '';
  /* Liegt eine Übersetzung in der Sprache der Oberfläche am Getränk, steht neben der Kategorie ein kleiner Umschalter aufs Original. */
  const fass = Object.keys(roh.translations || {}).filter((c) => SPRACH_CODES.includes(c) && uebersetzungPasst(roh, roh.translations[c])), jetzt = uebGezeigt(roh);
  const fChip = (c, an, txt, tipp) => `<button class="umsch" data-a="lese" data-s="${c}" aria-pressed="${an}" aria-label="${esc(tipp)}" title="${esc(tipp)}" lang="${c === 'orig' ? '' : c}">${txt}</button>`;
  const umsch = fass.length ? ` <span class="ueb-fass" role="group" aria-label="${esc(L('Fassungen', 'Versions'))}">${I('uebersetzen')}${fChip('orig', !jetzt, esc(SPRACH_CODES.includes(roh.sprache) ? roh.sprache.toUpperCase() : L('Original', 'Original')), L('Original zeigen', 'Show the original'))}${fass.map((c) => fChip(c, jetzt === c, c.toUpperCase(), fuelle(L('Fassung {0} zeigen', 'Show the {0} version'), sprName(c)))).join('')}</span>` : '';
  const werk = Z.bildWerk ? `<div class="rwerk">${wk('bearbeiten', 'pencil', L('Bearbeiten', 'Edit'))}${wk('ordner-zuordnen', 'folder', L('Ordner', 'Folder'))}${wk('bildblatt', 'image', L('Bild', 'Picture'))}${wk('teilen', 'share', L('Teilen', 'Share'))}${E.regal && rgZeigt(r) ? wk('rg-rezept', 'bibliothek', L('In die gemeinsame Bibliothek', 'Into the shared library')) : ''}${wk('gmenue', 'mehr', L('Mehr: Drucken, QR-Code, Übersetzen …', 'More: print, QR code, translate …'))}${wk('loeschen', 'trash', L('Getränk löschen', 'Delete drink'), 'rot')}</div>` : '';
  if (!br) return `<div class="held" data-a="held" role="button" tabindex="0" aria-label="${r.img ? L('Bild ansehen, anpassen oder ersetzen', 'View, adjust or replace picture') : L('Bild einfügen', 'Add picture')}">${bild(r)}${vollKnopf()}<div class="ueber">${werk}<div class="tzeile"><button class="wk-pf zur" data-a="zurueck" aria-label="${L('Zurück', 'Back')}">${winkel('M15 5l-7 7 7 7')}</button><h2>${esc(r.name)}</h2><button class="wk-pf" data-a="bildwerk" aria-expanded="${!!Z.bildWerk}" aria-label="${L('Werkzeuge für Getränk und Bild', 'Tools for drink and picture')}">${winkel(Z.bildWerk ? 'M5 9l7 7 7-7' : 'M5 15l7-7 7 7')}</button></div><p>${esc(katNameVon(r))}${ordHtml}${eigHtml}${umsch}</p></div></div><div class="innen-p">${fakten(r)}${aktionen(r)}${portion(r)}<div class="abschnitt"><h3>${L('Zutaten', 'Ingredients')}</h3>${zutatenListe(r)}${naehrHtml(r)}</div>${gerAbs}<div class="abschnitt"><h3>${L('Schritte', 'Steps')}</h3>${schritteListe(r)}</div>${notiz}${quelle}${vermerkHtml(r, sprache())}</div>`;
  const fk = Z.fokus;
  const liste = fk ? '' : `<div class="liste">${leiste()}${sichtbar().map((x) => `<button class="zeile" data-d="${esc(x.uid)}" ${x.uid === r.uid ? 'aria-current="true"' : ''}><span class="mini">${bild(x)}</span><span><strong>${esc(x.name)}</strong><small>${esc(katNameVon(x))}${x.prepTime ? ` · ${Number(x.prepTime)} min` : ''}</small></span></button>`).join('')}</div>`;
  return `<div class="md ${fk ? 'fokus' : ''}">${liste}<div class="detail"><div class="detail-kopf"><div class="held ganz" data-a="held" role="button" tabindex="0" title="${L('Bild ansehen, anpassen oder ersetzen', 'View, adjust or replace picture')}">${bild(r, 'ganz')}${vollKnopf()}${Z.bildVoll ? '' : blaetterPfeile()}</div><div class="seite"><p class="unter">${esc(katNameVon(r))}${ordHtml}${eigHtml}${umsch}</p><div class="tzeile mon"><h2>${esc(r.name)}</h2><button class="wk-pf mon" data-a="bildwerk" aria-expanded="${!!Z.bildWerk}" aria-label="${L('Werkzeuge für Getränk und Bild', 'Tools for drink and picture')}">${winkel(Z.bildWerk ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7')}</button></div>${Z.bildWerk ? `<div class="rwerk mon">${wk('bearbeiten', 'pencil', L('Bearbeiten', 'Edit'))}${wk('ordner-zuordnen', 'folder', L('Ordner', 'Folder'))}${wk('bildblatt', 'image', L('Bild', 'Picture'))}${wk('teilen', 'share', L('Teilen', 'Share'))}${E.regal && rgZeigt(r) ? wk('rg-rezept', 'bibliothek', L('In die gemeinsame Bibliothek', 'Into the shared library')) : ''}${wk('gmenue', 'mehr', L('Mehr: Drucken, QR-Code, Übersetzen …', 'More: print, QR code, translate …'))}${wk('loeschen', 'trash', L('Getränk löschen', 'Delete drink'), 'rot')}</div>` : ''}${fakten(r)}${aktionen(r, true)}</div></div><div class="detail-rumpf"><div><div class="abschnitt" style="margin-top:0"><h3>${L('Zutaten', 'Ingredients')}</h3>${portion(r)}<div style="margin-top:12px">${zutatenListe(r)}</div>${naehrHtml(r)}</div>${gerAbs}</div><div><div class="abschnitt" style="margin-top:0"><h3>${L('Schritte', 'Steps')}</h3>${schritteListe(r)}</div>${notiz}${quelle}${vermerkHtml(r, sprache())}</div></div></div></div>`;
}

/* ── Mix-Ansicht ── Welche Zutaten nennt der Schritt? Über den Namen (Wortanfang, mindestens 4 Buchstaben). */
const FUELLWORT = new Set(['eine', 'einem', 'einen', 'einer', 'eines', 'dazu', 'dazugeben', 'geben', 'glas', 'oben', 'unten', 'nach', 'sofort', 'alles', 'auch', 'noch', 'sich', 'wird', 'sein', 'über', 'fein', 'kalt', 'heiß', 'warm', 'gut', 'with', 'into', 'then', 'that', 'this', 'from', 'over', 'until', 'well', 'glass']);
function zutatenImSchritt(r, text) {
  const woerter = String(text).toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= 4 && !FUELLWORT.has(w));
  const staemme = woerter.map((w) => w.slice(0, 5));
  return zutatenVon(r).filter((z) => String(z.name).toLowerCase().split(/[^\p{L}]+/u).some((w) => w.length >= 4 && !FUELLWORT.has(w) && (staemme.some((st) => w.includes(st)) || woerter.some((sw) => sw.includes(w.slice(0, 5))))));
}
function vMix(br) {
  const r = zeig(getr(Z.uid)); if (!r) return '';
  const schritte = r.steps && r.steps.length ? r.steps : [{ txt: L('Für dieses Getränk sind noch keine Schritte notiert.', 'No steps written for this drink yet.') }];
  const st = Math.min(Z.step, schritte.length - 1), s = schritte[st], braucht = zutatenImSchritt(r, s.txt), ger = G.geraeteFuerSchritt(s.txt);
  const letzter = st === schritte.length - 1, gr = 'mittel', kz = !br && !Z.mixKopf;
  const zut = braucht.length ? braucht.map((z) => `<span><b>${esc(mengeText(z))}</b>${esc(z.name)}</span>`).join('') : '';
  const kopfz = `<div class="mixkopf"><div class="fort">${schritte.map((_, i) => `<i class="${i < st ? 'an' : i === st ? 'jetzt' : ''}"></i>`).join('')}</div><div class="oben">${kz ? '' : `<b>${esc(r.name)} · ${Z.port === 1 ? L('1 Portion', '1 serving') : fuelle(L('{0} Portionen', '{0} servings'), Z.port)}</b>`}${br ? '' : `<button data-a="mixkopf" aria-expanded="${!kz}" aria-label="${kz ? L('Kopfzeile aufklappen', 'Expand header') : L('Kopfzeile einklappen', 'Collapse header')}">${I(kz ? 'down' : 'up')}</button>`}<button data-a="mix-zu" aria-label="${L('Schließen', 'Close')}">${I('x')}</button></div></div>`;
  const b = `<div class="mixbild">${bild(r)}<span class="mixnr">${fuelle(L('Schritt {0} von {1}', 'Step {0} of {1}'), st + 1, schritte.length)}</span></div>`;
  const kn = `<div><div class="knoepfe"><button class="zurueckk" data-a="sz" ${st === 0 ? 'disabled style="opacity:.4"' : ''}>${I('left')}${L('Zurück', 'Back')}</button><button class="weiter" data-a="${letzter ? 'fertig' : 'sv'}">${letzter ? I('check') + L('Fertig', 'Done') : L('Weiter', 'Next') + I('right')}</button></div><p class="wach">${I('sun')}${Z.wach ? L('Bildschirm bleibt an', 'Screen stays on') : L('Tippen oder wischen zum Blättern', 'Tap or swipe to page')}${br ? ` · <span class="taste">←</span><span class="taste">→</span> ${L('blättern', 'page')} · <span class="taste">Esc</span> ${L('schließt', 'closes')}` : ''}</p></div>`;
  if (!br) return `<div class="mix ${Z.richt || 'vor'} gr-${gr} ${kz ? 'kopfzu' : ''}" role="dialog" aria-label="${esc(r.name)}">${kopfz}<div class="mitte">${b}<p class="satz">${esc(s.txt)}</p>${zut ? `<div class="braucht">${zut}</div>` : ''}${geraeteKacheln(ger)}</div>${kn}</div>`;
  return `<div class="mix ${Z.richt || 'vor'} gr-${gr}" role="dialog" aria-label="${esc(r.name)}">${kopfz}<div class="mitte"><div class="mixlinks">${b}<p class="satz">${esc(s.txt)}</p></div><div class="seitlich"><h3>${L('Für diesen Schritt', 'For this step')}</h3><ul>${braucht.length ? braucht.map((z) => `<li><b>${esc(mengeText(z))}</b>${esc(z.name)}</li>`).join('') : `<li class="leise">${L('Keine Zutat genannt', 'No ingredient named')}</li>`}</ul>${ger.length ? `<h3 style="margin-top:18px">${L('Dafür brauchst du', 'You need')}</h3>${geraeteKacheln(ger)}` : ''}</div></div>${kn}</div>`;
}

/* ── Einkaufsliste ── */
/* Warengruppen aus getraenke/warengruppen.mjs, zugeordnet vom Kern; jeder Laden merkt sich seine Reihenfolge der Gruppen. */
const gruppeVon = (name) => EK.warengruppe(name);
const gruppeName = (g) => g[sprache()] || g.en || g.de;
/* Läden als eigene Listen (Paket K, Klaus 21.12.2026, wie Mein Rezeptbuch 0.35): jeder Posten gehört einem Laden (Vorgabe: der erste), kann in eine
   andere Warengruppe und an eine eigene Stelle gezogen werden. Die Zuordnung führt der Kern (EK.aufteilen, EK.zeileVerschieben …) in A.einkaufLaeden
   (zuLaden, zuGruppe, reihen) und nennt Posten nur bei ihrer Kennung (String(p.id)). */
const ekZeilen = () => A.einkauf.map((p) => ({ schluessel: String(p.id), gruppe: gruppeVon(p.name), p }));
function ekAufraeumen() { if (A.einkaufLaeden) A.einkaufLaeden = zuordnungAufraeumen(A.einkaufLaeden, new Set((A.einkauf || []).map((p) => String(p.id)))); }
const mengeVon = (p) => (p.wert !== null ? zahl(G.zahlFormatieren(p.wert)) + (p.unit ? ' ' + p.unit : '') : [p.text, p.unit].filter(Boolean).join(' '));
/* Die Einkaufsliste (Läden als Spalten), Ziehen, Mitscrollen und die Laden-Fenster laden erst mit der Liste oder beim ersten Gruppen-Ziehen:
   neu/einkauf-ziehen.mjs und neu/einkauf.css (wie Mein Rezeptbuch; Lighthouse: auf dem Startweg liegt davon nichts). */
const ekNeuZahl = () => { const n = E.ekNeu; return n ? A.einkauf.filter((p) => n[p.id] && !p.ok).length : 0; };   /* von einem anderen Gerät dazugekommen, noch nicht gesehen */
const EKZ = { m: null, laedt: null };
const ekZiehen = () => (EKZ.laedt ||= import('./einkauf-ziehen.mjs').then((m) => m.stilLaden(FASSUNG).then(() => (EKZ.m = m.einkaufZiehen({ A: () => A, Z, TUN, EK, gruppen: G.GETRAENKE_WARENGRUPPEN, L, esc, I, fuelle, mikro, frag, gruppeVon, gruppeName, mengeVon, ekZeilen, zeichne, sichern, melde, frage, fZu, $, neuZahl: ekNeuZahl, neu: () => E.ekNeu || {}, abgleich: () => (E.abgleich ? ABG.ui?.lage() || {} : null), sprechenGeht: () => SR.moeglich(), sprache, hoertZu: diktatLaeuft, hoerenAus: diktatAus,
  hoeren: (feld, stand, ziel) => (async () => { if (!(await SR.mikro('diktat'))) { melde(L('Ohne Mikrofon-Erlaubnis geht es nicht.', 'It does not work without microphone permission.')); return; } const c = sprachCode(); diktat(feld, c, stand, { beiFehler: (satz) => melde(satz), ...SR.diktatWahl(c, ziel) }); })() })))));
function vEinkauf(br) {
  if (EKZ.m) return EKZ.m.html(br);
  ekZiehen().then(() => zeichne());
  return `<div class="innen-p"><h2 class="titel">${L('Einkaufsliste', 'Shopping list')}</h2></div>`;
}
function einkaufDazu(r, portionen, wofuer) {
  for (const z of G.portionenSkalieren(r.ings || [], r.servings, portionen)) {
    if (!String(z.name).trim()) continue;
    const m = G.mengeLesen(z.amt), wert = typeof m === 'number' ? m : null, name = String(z.name).trim(), unit = String(z.unit || '').trim();
    const da = wert !== null && A.einkauf.find((p) => !p.ok && p.wert !== null && p.name.toLowerCase() === name.toLowerCase() && p.unit === unit);
    if (da) { da.wert += wert; if (!da.fuer.includes(wofuer)) da.fuer.push(wofuer); } else A.einkauf.push({ id: Date.now() + Math.random(), name, unit, wert, text: wert === null ? String(z.amt || '') : '', fuer: [wofuer], ok: false });
  }
}

/* ── Getränkekarte (Anlässe) ── */
const ABSCHNITTE = [['Zum Ankommen', 'On arrival'], ['Zum Essen', 'With the meal'], ['Zum Nachtisch', 'With dessert'], ['Später', 'Later']];
function vKarte(br) {
  A.anlaesse = A.anlaesse || [];
  const an = A.anlaesse.find((x) => x.id === Z.anlass);
  if (!an) {
    return `<div class="innen-p"><h2 class="titel">${L('Getränkekarten', 'Drinks lists')}</h2><p class="unter">${L('Für einen Anlass zusammenstellen, was es wann zu trinken gibt.', 'Put together what to drink and when, for an occasion.')}</p><div class="reihe" style="margin-top:12px"><button class="knopf" data-a="anlass-neu">${I('plus')}${L('Neue Getränkekarte', 'New drinks list')}</button><button class="knopf hell" data-go="plan">${I('plan')}${L('Wochenplan', 'Week plan')}</button></div>${A.anlaesse.map((x) => `<button class="slot" data-anlass="${x.id}"><span class="mitte"><strong>${esc(x.titel)}</strong><small>${esc([x.datum, x.gaeste ? fuelle(L('{0} Gäste', '{0} guests'), x.gaeste) : ''].filter(Boolean).join(' · '))}</small></span><span class="anz">${x.posten.length}</span></button>`).join('')}</div>`;
  }
  const gaenge = ABSCHNITTE.map(([de, en], ai) => { const l = an.posten.filter((p) => p.abschnitt === ai); return l.length ? `<div class="gang"><h3>${L(de, en)}</h3>${l.map((p) => { const r = getr(p.uid); return r ? `<div class="slot"><button class="mini" data-d="${esc(r.uid)}" aria-label="${esc(r.name)}">${bild(r)}</button><span class="mitte"><strong>${esc(r.name)}</strong><small>${esc(katNameVon(r))}</small></span><span class="stepper klein"><button data-a="posten-minus" data-p="${p.id}" aria-label="${L('Weniger', 'Fewer')}">${I('minus')}</button><output>${p.anzahl}</output><button data-a="posten-plus" data-p="${p.id}" aria-label="${L('Mehr', 'More')}">${I('plus')}</button></span><button class="rund klein" data-a="posten-weg" data-p="${p.id}" aria-label="${L('Entfernen', 'Remove')}">${I('x')}</button></div>` : ''; }).join('')}</div>` : ''; }).join('');
  const links = `<button class="zurueckzeile" data-a="anlass-zu">${I('left')}${L('Alle Getränkekarten', 'All drinks lists')}</button><div class="anlass"><h2>${esc(an.titel)}</h2><p>${an.datum ? `<span>${I('plan')}${esc(an.datum)}</span>` : ''}${an.gaeste ? `<span>${I('users')}${fuelle(L('{0} Gäste', '{0} guests'), Number(an.gaeste))}</span>` : ''}</p></div>${gaenge || `<p class="leer">${L('Noch kein Getränk auf dieser Karte.', 'No drink on this list yet.')}</p>`}<div class="reihe" style="margin-top:16px"><button class="knopf" data-a="posten-neu">${I('plus')}${L('Getränk hinzufügen', 'Add drink')}</button><button class="knopf hell" data-a="anlass-einkauf">${I('cart')}${L('Alles auf die Einkaufsliste', 'All to the shopping list')}</button><button class="knopf hell" data-a="anlass-bearbeiten">${I('pencil')}${L('Bearbeiten', 'Edit')}</button><button class="knopf hell" data-a="anlass-weg">${I('trash')}${L('Löschen', 'Delete')}</button></div>`;
  if (!br) return `<div class="innen-p">${links}</div>`;
  const blatt = `<div class="menuekarte"><div class="kl">${L('Getränkekarte', 'Drinks list')}</div><h2>${esc(an.titel)}</h2><div class="dat">${esc(an.datum || '')}</div><hr>${ABSCHNITTE.map(([de, en], ai) => { const l = an.posten.filter((p) => p.abschnitt === ai && getr(p.uid)); return l.length ? `<h4>${L(de, en)}</h4>${l.map((p) => `<p>${esc(getr(p.uid).name)}</p>`).join('')}` : ''; }).join('')}</div>`;
  return `<div class="innen-p"><div class="menue-breit"><div>${links}</div><div><p class="unter" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center">${L('So sieht die Karte aus', 'This is how the list looks')}<button class="chip" data-a="drucken">${I('print')}${L('Drucken', 'Print')}</button></p>${blatt}</div></div></div>`;
}

/* ── Wochenplan (Kern: modell/plan.mjs; Vorbild Mein Rezeptbuch). Was es an welchem Tag zu trinken gibt. ── */
const WT = () => (sprache() === 'de' ? ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
/* Quanto costa? im Wochenplan (abwählbar im Rechner): je Getränk der Wert für seine Portionen, darunter die Woche. */
const planKostenWert = (r) => (r.kosten && r.kosten.plan === false ? null : kostenWert(r, Number(r.servings) || 1));
const planKosten = (r) => { const w = planKostenWert(r); return w ? `<small class="w-kosten">${esc((w.ungefaehr ? L('ca. ', 'approx. ') : '') + euro(w.summe))}</small>` : ''; };
function planKostenWoche(w) {
  let summe = 0, mit = 0, alle = 0, ung = false;
  for (const t of w.tage) for (const r of (A.plan[tagIso(t)] || []).map(getr).filter(Boolean)) { alle++; const k = planKostenWert(r); if (k) { mit++; summe += k.summe; if (k.ungefaehr || k.fehlen) ung = true; } }
  if (!mit) return '';
  return `<p class="w-kosten-woche" id="w-kosten-woche">${esc(fuelle(L('Kosten der Woche: {0} · für {1} von {2} Getränken berechnet', 'Cost of the week: {0} · calculated for {1} of {2} drinks'), (ung ? L('ca. ', 'approx. ') : '') + euro(summe), mit, alle))}</p>`;
}
function vPlan() {
  const w = woche(Z.planTag), heute = tagIso(new Date()), loc = sprache() === 'de' ? 'de-DE' : 'en-GB';
  const von = w.tage[0].toLocaleDateString(loc, { day: 'numeric', month: 'short' }), bis = w.tage[6].toLocaleDateString(loc, { day: 'numeric', month: 'short' });
  const anzahlW = w.tage.reduce((n, t) => n + (A.plan[tagIso(t)] || []).filter(getr).length, 0);
  return `<div class="innen-p"><button class="zurueckzeile" data-go="karte">${I('left')}${L('Getränkekarten', 'Drinks lists')}</button><h2 class="titel">${L('Wochenplan', 'Week plan')}</h2>
   <div class="w-kopf"><button class="rund" data-a="plan-woche" data-tage="-7" aria-label="${L('Vorige Woche', 'Previous week')}">${I('left')}</button><strong>${L('Woche', 'Week')} ${w.kw}<small>${esc(von)} – ${esc(bis)}</small></strong><button class="rund" data-a="plan-woche" data-tage="7" aria-label="${L('Nächste Woche', 'Next week')}">${I('right')}</button></div>
   <div class="w-tage">${w.tage.map((t, i) => { const tag = tagIso(t), rz = (A.plan[tag] || []).map(getr).filter(Boolean);
     return `<div class="w-tag ${tag === heute ? 'heute' : ''}" data-tag="${tag}"><div class="d"><small>${WT()[i]}</small><b>${t.getDate()}</b></div><div class="w-slots">${rz.map((r) => `<div class="w-slot"><button class="w-auf" data-d="${esc(r.uid)}"><span class="w-bild">${bild(r)}</span><span>${esc(sicht(r).name)}<small>${esc(katNameVon(r))}</small>${planKosten(r)}</span></button><button class="w-weg" data-a="plan-weg" data-tag="${tag}" data-uid="${esc(r.uid)}" aria-label="${L('Aus dem Plan nehmen', 'Remove from plan')}">${I('x')}</button></div>`).join('')}<button class="w-leer ${rz.length ? 'mehr' : ''}" data-a="plan-waehlen" data-tag="${tag}">${I('plus')}${rz.length ? L('noch eins', 'one more') : L('Getränk planen', 'Plan a drink')}</button></div></div>`; }).join('')}</div>
   ${planKostenWoche(w)}<div class="reihe" style="margin-top:14px"><button class="knopf" data-a="plan-einkauf" ${anzahlW ? '' : 'disabled'}>${I('cart')}${L('Einkaufsliste für die Woche', 'Shopping list for the week')}</button><button class="knopf hell" data-a="plan-heute">${L('Heute', 'Today')}</button></div></div>`;
}
function planWahl(tag, uidFest) {
  if (uidFest) { const tage = [...woche(new Date()).tage, ...woche(new Date(Date.now() + 7 * 864e5)).tage].filter((t) => tagIso(t) >= tagIso(new Date())), loc = sprache() === 'de' ? 'de-DE' : 'en-GB';
    Z.fenster = { titel: L('Wann?', 'When?'), html: `<div class="tagwahl">${tage.map((t) => `<button class="chip" data-a="plan-setzen" data-tag="${tagIso(t)}" data-uid="${esc(uidFest)}">${esc(t.toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'numeric' }))}</button>`).join('')}</div>` }; return; }
  const l = G.filterOhneAlkohol(A.getraenke, ohneAlk()).filter(G.istSichtbar);
  Z.fenster = { titel: L('Getränk planen', 'Plan a drink'), html: `<div class="wahl">${l.map((r) => `<button class="zeile" data-a="plan-setzen" data-tag="${tag}" data-uid="${esc(r.uid)}"><span class="mini">${bild(r)}</span><span><strong>${esc(sicht(r).name)}</strong><small>${esc(katNameVon(r))}</small></span></button>`).join('') || `<p class="leer">${L('Noch keine Getränke in der Sammlung.', 'No drinks in the collection yet.')}</p>`}</div>` };
}

/* ── Labor (zieht als Nächstes um) ── */
/* ── Mix-Labor (Logik: getraenke/labor.mjs, aus der alten App übernommen; Gestaltung: abgenommene Vorschau) ── */
/* Erklärung hinter einem „?“ genau an der Stelle, die sie erklärt (Klaus 23.11.; Baustein aus Mein Rezeptbuch). */
/* R13 (wie im Rezeptbuch 0.15.3): die Blase einer Erklärung steht ganz im Bild – fest zum Fenster, an den Rand geschoben, wandert beim Rollen mit. */
function fragLegen(d) {
  const p = d && d.querySelector('p'), s = d && d.querySelector('summary'); if (!p || !s || !d.open) return;
  const q = s.getBoundingClientRect(), w = Math.min(260, innerWidth - 16); p.style.position = 'fixed'; p.style.width = w + 'px'; p.style.maxWidth = 'none';
  p.style.left = Math.round(Math.max(8, Math.min(q.left + q.width / 2 - w / 2, innerWidth - w - 8))) + 'px';
  const h = p.offsetHeight, unten = q.bottom + 6; p.style.top = Math.round(unten + h > innerHeight - 8 && q.top - 6 - h > 8 ? q.top - 6 - h : unten) + 'px';
}
document.addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('frag')) { if (e.target.open) document.querySelectorAll('details.frag[open]').forEach((x) => { if (x !== e.target) x.open = false; }); fragLegen(e.target); } }, true);
addEventListener('scroll', () => document.querySelectorAll('details.frag[open]').forEach(fragLegen), true); addEventListener('resize', () => document.querySelectorAll('details.frag[open]').forEach(fragLegen));
const frag = (t) => `<details class="frag"><summary aria-label="${L('Erklärung', 'Explanation')}">?</summary><p>${esc(t)}</p></details>`;
const GESCHMACK_FARBE = { frisch: '#2fa57a', 'süß': '#d9628f', herb: '#7d7a3a', fruchtig: '#ec7f2e', cremig: '#c9a25e', intensiv: '#7c3aa8' };
const sterneHtml = (n) => `<span class="sterne" aria-label="${Math.round(n)} / 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= Math.round(n) ? 'an' : ''}">${I('star')}</i>`).join('')}</span>`;
const labStatusText = (st) => { const x = LAB.LAB_STATUS[st] || LAB.LAB_STATUS.experimentell; return L(x.de, x.en); };
const labSolo = () => !!(A.einstellungen && A.einstellungen.labSolo);
function vLabor() {
  const br = breit(), lb = Z.lab, kats = G.KATEGORIEN.filter((k) => !(k.alcohol && ohneAlk()));
  if (!kats.some((k) => k.id === lb.kat)) lb.kat = kats[0].id;
  const form = `<div class="laborform"><h3 title="${esc(L('Braucht Internet und deinen eigenen Anthropic-Schlüssel. Das Ergebnis landet erst im Labor; ins Buch kommt es, wenn es gut bewertet oder angenommen ist.', 'Needs internet and your own Anthropic key. The result goes to the lab first; it enters the book once it is rated well or accepted.'))}">${I('wand')}${L('Neues Getränk erfinden', 'Invent a new drink')}</h3>
   <p class="feldname">${L('Kategorie', 'Category')}</p><div class="kachelraster">${kats.map((k) => `<button class="kachel" style="--kc:${esc(k.col || '#5a7ab0')}" data-a="lab-kat" data-k="${k.id}" aria-pressed="${lb.kat === k.id}"><span class="kfeld">${I(KAT_SYM[k.id] || 'drinks')}</span><span>${esc(katText(k))}</span></button>`).join('')}</div>
   <p class="feldname">${L('Geschmack', 'Taste')}</p><div class="kachelraster drei">${LAB.GESCHMAECKER.map((g) => `<button class="kachel" style="--kc:${GESCHMACK_FARBE[g.id]}" data-a="lab-geschmack" data-g="${esc(g.id)}" aria-pressed="${lb.geschmack.includes(g.id)}"><span class="kfeld punkt"></span><span>${L(g.de, g.en)}</span></button>`).join('')}</div>
   <p class="feldname">${L('Das habe ich da (optional)', 'What I have (optional)')}</p><label class="suchfeld" style="width:100%;margin-top:6px">${I('drop')}<input id="labzutaten" value="${esc(lb.zutaten)}" placeholder="${L('z. B. Gurke, Basilikum, Tonic', 'e.g. cucumber, basil, tonic')}" autocomplete="off">${mikro('#labzutaten')}</label>
   <button class="knopf voll" data-a="lab-erfinden" style="margin-top:14px" ${lb.laeuft ? 'disabled' : ''}>${I('sparkle')}${lb.laeuft ? L('Die KI mixt …', 'The AI is mixing …') : L('Getränk erfinden', 'Invent drink')}</button>
   ${lb.fehler ? `<p class="hinweis rotschrift" role="alert">${I('info')}${esc(lb.fehler)}</p>` : ''}
   <div class="reihe" style="margin-top:10px;align-items:center"><label class="haken" title="${esc(L('Eine Bewertung genügt, um ein Getränk anzunehmen oder unter Beobachtung zu stellen. Sonst braucht es drei.', 'One rating is enough to accept a drink or put it under watch. Otherwise it takes three.'))}"><input type="checkbox" data-a="lab-solo" ${labSolo() ? 'checked' : ''}> ${L('Einzelpersonen-Modus', 'Single-person mode')}</label></div></div>`;
  const e = lb.entwurf;
  const vorschau = e ? `<div class="laborform entwurf"><h3>${I('lab')}${esc(e.titel)}<span class="status">${L('Vorschau', 'Preview')}</span></h3>${e.beschreibung ? `<p class="ftext">${esc(e.beschreibung)}</p>` : ''}
   <p class="klein">${[e.zubereitungszeit_min ? `${Number(e.zubereitungszeit_min)} min` : '', e.portionen ? fuelle(L('{0} Portionen', '{0} servings'), Number(e.portionen)) : '', e.glastyp ? glasText(e.glastyp) : '', e.alkohol ? L('mit Alkohol', 'with alcohol') : L('alkoholfrei', 'alcohol-free')].filter(Boolean).map(esc).join(' · ')}</p>
   <ul class="zutaten klein-l">${e.zutaten.map((z) => `<li><b>${esc(z.menge || '')}</b> ${esc(z.name)}</li>`).join('')}</ul><ol class="klein-l">${e.schritte.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
   <div class="reihe"><button class="knopf" data-a="lab-sichern">${I('check')}${L('Ins Labor übernehmen', 'Move into the lab')}</button><button class="knopf hell" data-a="lab-verwerfen">${I('x')}${L('Verwerfen', 'Discard')}</button></div></div>` : '';
  const pool = LAB.imLabor(A.getraenke), weg = LAB.entfernteAusLabor(A.getraenke);
  const dimMittel = (r, d) => { const l = r.labRatings || []; return l.length ? l.reduce((s2, x) => s2 + x[d], 0) / l.length : 0; };
  const karteLab = (r) => { const n = (r.labRatings || []).length, x = LAB.LAB_STATUS[r.labStatus] || LAB.LAB_STATUS.experimentell;
    return `<div class="laborkarte" data-lab="${esc(r.uid)}"><button class="mini" data-d="${esc(r.uid)}" aria-label="${esc(r.name)}">${bild(r)}</button><div class="mitte"><strong>${esc(r.name)}${r.labFavorite ? ` ${I('star')}` : ''}</strong><small>${esc(katNameVon(r))} · ${L('Fassung', 'Version')} ${(r.labRevision || 0) + 1}</small>
     <div class="wertung"><span class="status" style="--st:${x.farbe}">${labStatusText(r.labStatus)}</span><b>${n ? zahl(r.labScore.toFixed(1)) : '–'}</b><span class="klein">${fuelle(L('{0} von {1} Bewertungen', '{0} of {1} ratings'), n, LAB.mindestBewertungen(labSolo()))}</span></div>
     ${n ? `<div class="dims">${LAB.DIMENSIONEN.map((d) => `<span>${L(d.de, d.en)}</span>${sterneHtml(dimMittel(r, d.id))}`).join('')}</div>` : ''}
     ${r.labRevisionPending ? `<p class="klein">${I('wand')} ${L('Die KI überarbeitet gerade …', 'The AI is revising …')}</p>` : ''}
     ${r.labRevisionDraft ? `<div class="entwurfbox"><b>${L('Überarbeiteter Entwurf', 'Revised draft')}: ${esc(r.labRevisionDraft.titel)}</b><small>${esc(r.labRevisionDraft.zutaten.map((z) => [z.menge, z.name].filter(Boolean).join(' ')).join(', '))}</small><div class="laborknoepfe"><button class="chip" data-a="lab-rev-ja" data-u="${esc(r.uid)}">${I('check')}${L('Annehmen', 'Accept')}</button><button class="chip" data-a="lab-rev-nein" data-u="${esc(r.uid)}">${I('x')}${L('Ablehnen', 'Reject')}</button></div></div>` : ''}
     <div class="laborknoepfe"><button class="chip" data-a="lab-bewerten" data-u="${esc(r.uid)}">${I('star')}${L('Bewerten', 'Rate')}</button><button class="chip" data-a="lab-annehmen" data-u="${esc(r.uid)}">${I('check')}${L('Ins Buch', 'To the book')}</button><button class="chip" data-a="lab-ueberarbeiten" data-u="${esc(r.uid)}" ${r.labRevisionPending || r.labRevisionDraft ? 'disabled' : ''}>${I('wand')}${L('Überarbeiten', 'Revise')}</button><button class="chip" data-a="lab-favorit" data-u="${esc(r.uid)}" aria-pressed="${!!r.labFavorite}" title="${L('Vor dem Rauswurf schützen', 'Protect from removal')}">${I('star')}${r.labFavorite ? L('Geschützt', 'Protected') : L('Schützen', 'Protect')}</button><button class="chip" data-a="lab-entfernen" data-u="${esc(r.uid)}">${I('trash')}${L('Verwerfen', 'Discard')}</button></div>
     ${(r.labLog || []).length ? `<details class="protokoll"><summary>${L('Protokoll', 'Log')}</summary>${r.labLog.slice(-6).reverse().map((l) => `<p>${esc(new Date(l.ts).toLocaleDateString(sprache() === 'de' ? 'de-DE' : 'en-GB'))}: ${esc(l.detail)}</p>`).join('')}</details>` : ''}</div></div>`; };
  const poolHtml = `<div class="abschnitt" style="${br ? 'margin-top:0' : ''}"><h3 title="${esc(L('Ab 3,5 Punkten kommt ein Getränk ins Buch, unter 2,5 unter Beobachtung. Bleibt es schlecht, überarbeitet die KI es; fällt auch die neue Fassung durch, wird es verworfen, außer es ist geschützt. Gewichtung: Geschmack 40 %, Zubereitung 25 %, Originalität 20 %, Beschreibung 15 %.', 'From 3.5 points a drink enters the book, below 2.5 it goes under watch. If it stays poor, the AI revises it; if the new version fails too, it is discarded unless protected. Weights: taste 40 %, practicality 25 %, originality 20 %, description 15 %.'))}">${L('Im Labor', 'In the lab')} · ${pool.length}</h3>${pool.map(karteLab).join('') || `<p class="leer">${A.getraenke.some((r) => r.labLog) ? L('Alle Labor-Getränke sind angenommen oder verworfen. Angenommene stehen im Buch.', 'All lab drinks are accepted or discarded. Accepted ones are in the book.') : L('Noch nichts im Labor. Erfinde oben dein erstes Getränk.', 'Nothing in the lab yet. Invent your first drink above.')}</p>`}
   ${weg.length ? `<button class="chip" data-a="lab-entfernte" aria-expanded="${lb.entfernteAuf}" style="margin-top:10px">${I(lb.entfernteAuf ? 'down' : 'right')}${fuelle(L('Entfernte Getränke ({0})', 'Removed drinks ({0})'), weg.length)}</button>${lb.entfernteAuf ? weg.map((r) => { const s2 = (r.labLog || []).filter((l) => l.type === 'status').slice(-1)[0]; return `<div class="laborkarte entfernt"><div class="mitte"><strong>${esc(r.name)}</strong><small>${esc(katNameVon(r))}${s2 ? ' · ' + esc(s2.detail) : ''}</small><div class="laborknoepfe"><button class="chip" data-a="lab-zurueck" data-u="${esc(r.uid)}">${I('back')}${L('Wiederherstellen', 'Restore')}</button></div></div></div>`; }).join('') : ''}` : ''}</div>`;
  const kopfz = `<h2 class="titel">${L('Mix-Labor', 'Mix lab')}${frag(L('Hier erfindet die KI neue Getränke. Du bewertest sie; gut bewertete kommen ins Buch, schwache überarbeitet die KI.', 'Here the AI invents new drinks. You rate them; good ones go into the book, weak ones are revised by the AI.'))}</h2>`;
  if (!br) return `<div class="innen-p">${kopfz}${form}${vorschau}${poolHtml}</div>`;
  return `<div class="innen-p">${kopfz}<div class="labor-breit"><div>${form}${vorschau}</div><div>${poolHtml}</div></div></div>`;
}
/* Ein Aufruf an Claude (Anthropic), wie in der alten App direkt aus dem Browser mit dem eigenen Schlüssel. Kein SDK:
   die PWA hat keinen Bauschritt und soll offline starten. Prüft stop_reason (Ablehnung, abgeschnitten) über LAB.antwortLesen. */
async function kiRezept(auftrag, text, bild = '') {   /* bild: data:-Adresse (schon über bildFuersNetz verkleinert und gereinigt) oder leer */
  const k = await S.hol('anthropic'); if (!k) { const f = new Error('kein-schluessel'); f.keinSchluessel = true; throw f; }
  const warte = W.start(text || L('Die KI arbeitet …', 'The AI is working …'));
  try {
  let ant;
  try { ant = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': k, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: LAB.LAB_MODELL, max_tokens: LAB.LAB_MAX_TOKENS, messages: [{ role: 'user', content: bild ? [{ type: 'image', source: { type: 'base64', media_type: (bild.match(/^data:([^;]+)/) || [])[1] || 'image/jpeg', data: bild.split(',')[1] } }, { type: 'text', text: auftrag }] : auftrag }] }) }); }
  catch (e) { throw new Error(L('Keine Verbindung. Das Labor braucht Internet.', 'No connection. The lab needs internet.')); }
  if (!ant.ok) { const j = await ant.json().catch(() => ({})); throw new Error(ant.status === 401 ? L('Der Anthropic-Schlüssel wurde abgelehnt. Bitte in den Einstellungen prüfen.', 'The Anthropic key was rejected. Please check it in the settings.') : ant.status === 429 ? L('Anthropic meldet: zu viele Anfragen oder kein Guthaben.', 'Anthropic reports: too many requests or no credit.') : ((j.error && j.error.message) || 'HTTP ' + ant.status)); }
  return LAB.antwortLesen(await ant.json());
  } finally { warte.ende(); }
}
const labKatName = (id) => { const c = G.KATEGORIEN.find((k) => k.id === id); return c ? c.de : id; };
async function labErfinden() {
  const lb = Z.lab; lb.zutaten = ($('#labzutaten') && $('#labzutaten').value) || lb.zutaten; lb.fehler = ''; lb.laeuft = true; zeichne();
  try { lb.entwurf = await kiRezept(LAB.auftragErfinden({ kategorie: labKatName(lb.kat), geschmack: lb.geschmack, zutaten: lb.zutaten, ohneAlkohol: ohneAlk() || ['mock', 'afckt'].includes(lb.kat) /* Schalter an, oder eine Kategorie, die alkoholfrei IST */, sprache: sprache() }), L('Neues Getränk wird erfunden …', 'Inventing a new drink …')); }
  catch (e) { if (e.keinSchluessel) { lb.laeuft = false; return schluesselFenster('anthropic', 'labor'); } lb.fehler = e.message; }
  finally { lb.laeuft = false; zeichne(); }
}
async function labUeberarbeiten(r, { hinweis = '', mitBild = false } = {}) {
  r.labRevisionPending = true; sichern(); zeichne();
  try {
    let bild = '';
    if (mitBild && r.img) { bild = await bildFuersNetz(r.img, 1024, 0.86); if (!bild) throw new Error(L('Das Bild ließ sich nicht lesen; es geht kein Original hinaus.', 'The picture could not be read; no original is sent.')); }
    LAB.ueberarbeitungBereit(r, await kiRezept(LAB.auftragUeberarbeiten(r, { kategorie: labKatName(r.cat), hinweis, mitBild: !!bild, sprache: sprache() }), bild ? L('Die KI sieht sich das Bild an …', 'The AI looks at the picture …') : L('Getränk wird überarbeitet …', 'Revising the drink …'), bild)); melde(L('Entwurf bereit', 'Draft ready')); }
  catch (e) { LAB.ueberarbeitungFehlgeschlagen(r, e.keinSchluessel ? 'kein Schlüssel' : e.message); melde(e.keinSchluessel ? L('Für die Überarbeitung fehlt der Anthropic-Schlüssel.', 'The Anthropic key is missing for the revision.') : L('Überarbeitung fehlgeschlagen: ', 'Revision failed: ') + e.message); }
  sichern(); zeichne();
}
/* Klaus 26.11.: „nochmal die KI über das Bild schauen lassen mit einer Aussage von mir“ – Texteingabe mit Mikrofon, das Bild auf Wunsch dabei. */
function labUeberarbeitenFenster(r) {
  Z.fenster = { titel: L('Überarbeiten', 'Revise') + ': ' + r.name, labUid: r.uid, html: `<form id="labrev" class="felder">
   <label>${L('Was soll die KI ändern oder nachprüfen?', 'What should the AI change or check?')}${mikro('#labrev [name=h]')}<textarea class="feld" name="h" rows="3" placeholder="${L('z. B. Das Getränk ist nicht grün, prüf das bitte nach.', 'e.g. The drink is not green, please check.')}"></textarea></label>
   ${r.img ? `<label class="haken"><input type="checkbox" name="bild" checked> ${L('Bild mitschicken: die KI gleicht Name und Zutaten mit dem Bild ab', 'Send the picture: the AI checks name and ingredients against it')}</label><p class="klein">${L('Das Bild geht verkleinert und ohne Metadaten an Anthropic.', 'The picture goes to Anthropic reduced and without metadata.')}</p>` : ''}
   <div class="reihe ende"><button type="button" class="knopf hell" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button><button class="knopf" type="submit">${I('wand')}${L('Überarbeiten', 'Revise')}</button></div></form>` };
}
function labBewertenFenster(r) {
  Z.fenster = { titel: L('Bewerten', 'Rate') + ': ' + r.name, labUid: r.uid, html: `<form id="labrate" class="felder">${LAB.DIMENSIONEN.map((d) => `<label class="regler">${L(d.de, d.en)} <output id="lro-${d.id}">3</output><input type="range" name="${d.id}" min="1" max="5" step="1" value="3" data-lro="${d.id}"></label>`).join('')}
   <label>${L('Was würdest du ändern? (optional, hilft der Überarbeitung)', 'What would you change? (optional, helps the revision)')}${mikro('#labrate [name=fb]')}<textarea class="feld" name="fb" rows="2"></textarea></label>
   <div class="reihe ende"><button type="button" class="knopf hell" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button><button class="knopf" type="submit">${I('check')}${L('Bewertung speichern', 'Save rating')}</button></div></form>` };
}
/* Ein Fenster für alle drei Schlüssel (Anthropic, OpenAI, Mistral). danach: 'labor' | 'bild' | 'scan' – was nach dem Speichern weitergeht. */
const SCHL_FORM = { anthropic: 'akform', openai: 'skform', mistral: 'mkform', pollinations: 'pkform' };
function schluesselFenster(a = 'openai', danach = '') {
  const B = ANBIETER[a] || ANBIETER.openai, tP = fuelle(L('Prüfen: schickt eine kleinste Anfrage an {0} und sagt, ob der Schlüssel funktioniert', 'Check: sends a minimal request to {0} and tells whether the key works'), B.name);
  Z.fenster = { titel: B.name, danach, kopfHtml: `<h2 class="mit-frag">${I('schluessel')}<span>${esc(B.name)}</span>${frag(schlErklaerung(a, sprache()))}</h2>`,
    html: `<form id="${SCHL_FORM[a]}" class="felder schlform" data-anbieter="${a}" autocomplete="off"><input class="feld" name="k" type="password" autocomplete="off" placeholder="${SK[a] ? L('gespeichert · ein neuer ersetzt ihn', 'saved · a new one replaces it') : esc(B.beginn) + '…'}" aria-label="${esc(B.name)}-${L('Schlüssel', 'key')}"><p class="schl-stand" id="schl-stand" role="status"></p><div class="reihe"><button class="knopf gross" type="submit">${I('check')}${L('Speichern', 'Save')}</button><a class="knopf hell" id="schl-holen" href="${esc(schluesselAdresse(a))}" target="_blank" rel="noopener noreferrer" title="${esc(fuelle(L('Öffnet die Seite von {0}, auf der du einen Schlüssel erstellst', 'Opens the page of {0} where you create a key'), B.name))}">${I('link')}${L('Schlüssel holen', 'Get a key')}</a><button type="button" class="rund" data-a="schluessel-pruefen" data-anbieter="${a}" aria-label="${esc(tP)}" title="${esc(tP)}">${I('schild')}</button>${SK[a] ? `<button type="button" class="rund rotschrift" data-a="schluessel-weg" data-anbieter="${a}" aria-label="${L('Schlüssel löschen', 'Delete key')}" title="${L('Schlüssel löschen', 'Delete key')}">${I('trash')}</button>` : ''}</div></form>` };
  zeichne();
}

/* ── Bilder-Ordner (Vorbild Mein Rezeptbuch): der EINZIGE Ort, an dem ein Bild gelöscht wird; das Getränk bleibt. ── */
function vBilder() {
  const B = Z.bilder, mit = A.getraenke.filter((r) => G.istSichtbar(r) && r.img), ohne = A.getraenke.filter((r) => G.istSichtbar(r) && !r.img);
  const gez = mit.filter((r) => B.filter === 'alle' || (B.filter === 'beispiele' ? r.beispiel : !r.beispiel));
  for (const u of [...B.wahl]) if (!gez.some((r) => r.uid === u)) B.wahl.delete(u);
  return `<div class="innen-p"><button class="zurueckzeile" data-go="mehr">${I('left')}${L('Einstellungen', 'Settings')}</button><h2 class="titel">${L('Bilder', 'Pictures')}${frag(L('Tippe Bilder an, um sie auszuwählen. „Löschen“ entfernt nur das Bild; das Getränk mit seinem Text bleibt. Vorher wird der Stand im Tresor abgelegt.', 'Tap pictures to select them. “Delete” removes only the picture; the drink and its text stay. The current state is stored in the vault first.'))}</h2><p class="unter">${fuelle(L('{0} Bilder · {1} Getränke ohne Bild', '{0} pictures · {1} drinks without a picture'), mit.length, ohne.length)}</p>
   <div class="laeden">${[['alle', L('Alle', 'All')], ['eigene', L('Eigene', 'Own')], ['beispiele', L('Beispiele', 'Examples')]].map(([f, t]) => `<button class="chip" data-a="bilder-filter" data-f="${f}" aria-pressed="${B.filter === f}">${t}</button>`).join('')}<button class="chip" data-a="bilder-gross" aria-pressed="${B.gross}">${I('full')}${B.gross ? L('Groß', 'Large') : L('Klein', 'Small')}</button>${ZU.sammelKnopf()}</div>
   <div class="reihe" style="margin:10px 0"><button class="knopf rot" data-a="bilder-weg" ${B.wahl.size ? '' : 'disabled'}>${I('trash')}${fuelle(L('Löschen ({0})', 'Delete ({0})'), B.wahl.size)}</button><button class="knopf hell" data-a="bilder-alle-wahl" ${gez.length ? '' : 'disabled'}>${B.wahl.size === gez.length && gez.length ? L('Auswahl aufheben', 'Clear selection') : L('Alle auswählen', 'Select all')}</button><button class="knopf hell rotschrift" data-a="bilder-alle-weg" ${mit.length ? '' : 'disabled'}>${L('Alle Bilder löschen', 'Delete all pictures')}</button><button class="knopf hell" data-a="bilder-sparen" title="${esc(L('Rechnet große Bilder platzsparend neu (1600 px, WebP). Ein Bild wird nur ersetzt, wenn es dabei mindestens 10 % kleiner wird.', 'Re-saves large pictures to save space (1600 px, WebP). A picture is only replaced if it gets at least 10 % smaller.'))}">${L('Platz sparen', 'Save space')}</button><button class="knopf hell" data-a="doppel-buch">${I('search')}${L('Doppelte suchen', 'Find duplicates')}</button></div>
   <div class="bildgitter ${B.gross ? 'gross' : ''}">${gez.map((r) => `<button class="bildkachel" data-a="bild-wahl" data-uid="${esc(r.uid)}" aria-pressed="${B.wahl.has(r.uid)}"><img src="${esc(r.img)}" alt="" loading="lazy"><span class="hk">${B.wahl.has(r.uid) ? I('check') : ''}</span><span class="bn">${esc(r.name)}</span></button>`).join('') || `<p class="leer">${L('Keine Bilder in dieser Auswahl.', 'No pictures in this selection.')}</p>`}</div>
   ${ohne.length ? `<h3 class="eh">${L('Getränke ohne Bild', 'Drinks without a picture')}</h3><div class="eliste">${ohne.map((r) => `<button class="ezeile" data-a="bild-dazu" data-uid="${esc(r.uid)}">${I('camera')}<span><b>${esc(r.name)}</b><small>${L('Bild einfügen, KI-Bild oder Gratis-Foto', 'Add picture, AI picture or free photo')}</small></span>${I('right')}</button>`).join('')}</div>` : ''}</div>`;
}
async function bilderLoeschen(uids, grund) { await tresorAuto(grund); const w = new Set(uids); for (const r of A.getraenke) if (w.has(r.uid)) { r.img = ''; delete r.imgCrop; r.modified = Date.now(); } Z.bilder.wahl.clear(); sichern(); melde(fuelle(L('{0} Bilder gelöscht, die Getränke bleiben. Der vorige Stand liegt im Tresor.', '{0} pictures deleted, the drinks stay. The previous state is in the vault.'), w.size)); }

/* ── Einstellungen ── */
/* Klaus 23.11. abends: keine langen Scroll-Listen, einfache Links zu den Themen. Sieben Themen mit Farbfeld; ein Tipp klappt eines auf.
   Unter einer Zeile steht nur ihr Wert (kurz), keine Beschreibung; eine Erklärung steht hinter „?“ in der Kopfzeile des Themas. */
function vMehr() {
  const z = (i, t, w, attr = '') => `<button class="ezeile" ${attr}>${i}<span><b>${t}</b>${w ? `<small>${w}</small>` : ''}</span>${I('right')}</button>`;
  const bsp = A.getraenke.filter((r) => r.beispiel).length, alle = A.getraenke.filter(G.istSichtbar).length, bilder = A.getraenke.filter((r) => G.istSichtbar(r) && r.img).length;
  const themen = [
    ['aussehen', 'auge', WF.blau, L('Darstellung', 'Appearance'), '',
      z(I('lang'), L('Sprache', 'Language'), E.sprache ? SPRACHEN.find((x) => x[0] === E.sprache)[1] : L('wie das Gerät', 'same as device'), 'data-a="menue" data-m="sprache"') + z(I('drop'), L('Einheiten', 'Units'), { auto: L('automatisch', 'automatic'), orig: L('wie notiert', 'as written'), ml: 'ml', cl: 'cl', oz: 'oz' }[E.einheit], 'data-a="einheit"') + z(I('aa'), L('Schriftgröße', 'Text size'), E.schrift + ' %', 'data-a="menue" data-m="schrift"') + z('<span class="fleck farbknopf"></span>', L('Farbe, hell und dunkel', 'Colour, light and dark'), farbName(E.farbe) + ' · ' + { hell: L('hell', 'light'), dunkel: L('dunkel', 'dark') }[E.ton], 'data-a="menue" data-m="farbe"') + z(I('kontrast'), L('Hoher Kontrast', 'High contrast'), E.kontrast ? L('an', 'on') : L('aus', 'off'), `data-a="kontrast" aria-pressed="${!!E.kontrast}"`) + z(I('info'), L('Hinweis-Blasen', 'Tooltips'), E.hinweiseAus ? L('aus', 'off') : L('an', 'on'), `data-a="hinweise" aria-pressed="${!E.hinweiseAus}"`)],
    ['ordnung', 'folder', WF.gelb, L('Ordnung', 'Order'), '',
      z(I('box'), L('Kategorien', 'Categories'), String(kats().length), 'data-a="kategorien"') + z(I('folder'), ordMehr(), String(A.ordner.length), 'data-a="ordner"') + z(I('image'), L('Bilder', 'Pictures'), String(bilder), 'data-go="bilder"') + z(I('noalc'), L('Ohne Alkohol', 'Alcohol-free'), ohneAlk() ? L('an', 'on') : L('aus', 'off'), `data-a="alk" aria-pressed="${ohneAlk()}"`)],
    ['sichern', 'safe', WF.gruen, L('Sichern', 'Backup'), L('Die Getränke liegen nur in diesem Gerät. Eine Sicherung als Datei schützt sie und bringt sie auf ein anderes Gerät; beim Einspielen werden Doppelte erkannt. Der Tresor hält dazu mehrere Stände im Gerät und hilft, wenn etwas falsch gelöscht wurde. Mit einem Tresor-Ordner liegen alle Sicherungen an einem Ort, den alle Apps teilen: von Hand gespeicherte, einmal am Tag eine automatische (die letzten fünf bleiben), einzelne Getränke und die Getränkebücher der Bibliothek (von jedem Buch bleiben die fünf neuesten Sicherheitskopien). KI-Schlüssel kommen nie in eine Sicherung.', 'The drinks are stored on this device only. A backup file protects them and takes them to another device; duplicates are detected when restoring. The vault additionally keeps several states on the device and helps when something was deleted by mistake. With a vault folder all backups are in one place that all apps share: those saved by hand, one automatic backup a day (the last five stay), single drinks and the drink books of the library (the five newest safety copies of each book stay). AI keys never go into a backup.'),
      z(I('geraete'), L('Mit anderen Geräten abgleichen', 'Sync with other devices'), E.abgleich ? L('an', 'on') : L('aus', 'off'), 'data-a="abg-auf"') + z(I('download'), toBereit() ? L('Sicherung in den Tresor-Ordner', 'Backup to the vault folder') : L('Sicherung speichern', 'Save a backup'), `${alle}`, 'data-a="sichern"') + toZeilen(z) + (kannTeilen() ? z(I('share'), L('Sicherung teilen', 'Share backup'), L('Quick Share, Bluetooth, E-Mail …', 'Quick Share, Bluetooth, email …'), 'data-a="sicherung-teilen"') : '') + z(I('upload'), L('Sicherung einspielen', 'Restore a backup'), '', 'data-a="einspielen"') + z(I('qr'), L('Mehrere Getränke per QR-Code', 'Several drinks by QR code'), L('ohne Bilder, etwa 4 bis 8 je Code', 'without pictures, about 4 to 8 per code'), 'data-a="qr-paket"') + z(I('safe'), L('Tresor', 'Vault'), '', 'data-a="tresor"') + ZU.buchZeilen(z) + z(I('back'), L('Aus der bisherigen App übernehmen', 'Take over from the previous app'), '', 'data-a="uebernehmen"')],
    ['ki', 'sparkle', WF.violett, L('KI-Schlüssel', 'AI keys'), L('KI läuft nur mit deinem eigenen Schlüssel und nur, wenn du es auslöst. Anthropic (Claude) arbeitet im Labor und liest Fotos und Webseiten, OpenAI malt Bilder, Mistral liest Text (EU). Ein Schlüssel bleibt in diesem Gerät und kommt in keine Sicherung; die Kosten rechnet der Anbieter direkt mit dir ab.', 'AI runs only with your own key and only when you start it. Anthropic (Claude) works in the lab and reads photos and web pages, OpenAI draws pictures, Mistral reads text (EU). A key stays on this device and is in no backup; the provider bills you directly.'),
      `<div id="schl-liste">${Object.keys(ANBIETER).map((a) => z(I('schluessel'), ANBIETER[a].name, SK[a] ? L('gespeichert', 'saved') : L('noch keiner', 'none yet'), `data-a="schluessel" data-anbieter="${a}"`)).join('')}</div>` + z(I('uebersetzen'), L('Alle übersetzen', 'Translate all'), '', 'data-a="alle-ueb"')],
    ['beispiele', 'box', WF.petrol, L('Getränke holen', 'Get drinks'), '',
      z(I('box'), '🎁 ' + L('Getränke holen', 'Get drinks'), '', 'data-a="beispiele"') + z(I('frage'), L('Erste Schritte zeigen', 'Show first steps'), ersteZeigen() ? L('stehen auf dem Start', 'shown on the start screen') : '', 'data-a="erste-zeigen"') + (bsp ? z(I('trash'), L('Beispiele löschen', 'Delete examples'), String(bsp), 'data-a="beispiele-weg"') : '')],
    SR.thema((id, i, t, w, attr = '') => z(I(i), t, w ? esc(w) : '', `data-a="${id}" ${attr}`), WF.rosa),   /* Spracherkennung (Klaus 30.11.2026, wie Mein Rezeptbuch 0.21.0) */
    ['aufraeumen', 'trash', WF.koralle, L('Aufräumen', 'Clean up'), '', z(I('warn'), L('Sammlung leeren', 'Empty the collection'), L('mit Rückfrage', 'asks first'), 'data-a="leeren"')],
    ['ueber', 'info', WF.grau, L('Über', 'About'), '',
      z(I('book'), L('Handbuch', 'Manual'), '', 'data-a="handbuch"') + z(I('info'), 'Mein Mixarium', FASSUNG, 'data-a="ueber"') + `<a class="ezeile" href="../impressum.html">${I('book')}<span><b>${L('Impressum', 'Legal notice')}</b></span>${I('right')}</a>`],
  ];
  return `<div class="innen-p"><h2 class="titel">${L('Einstellungen', 'Settings')}</h2><div class="themen">${themen.map(([id, i, kc, titel, hilfe, zeilen, eigeneFrag]) => { const auf = Z.einstAuf.has(id);
    return `<div class="thema ${auf ? 'auf' : ''}" data-g="${id}" style="--kc:${kc}"><div class="gkopf-zeile"><button class="gkopf" data-a="einst-auf" data-g="${id}" aria-expanded="${auf}">${kfeld(i)}<span>${titel}</span>${I(auf ? 'up' : 'right')}</button>${auf && hilfe ? (eigeneFrag || frag)(hilfe) : ''}</div>${auf ? `<div class="eliste">${zeilen}</div>` : ''}</div>`; }).join('')}</div></div>`;
}

/* Bild im Vollbild: füllt den ganzen Schirm, das Bild ganz sichtbar (nicht beschnitten); Tipp, × oder Esc schließt. */
/* Blättern im Vollbild (Klaus 26.11.: „ein Vor und Zurück … so eine Art Dia-Show, aber ohne Show“; „auf dem Handy wäre ein Seitwisch ganz
   gut, weil zwei Pfeile da stören“; „in der jeweiligen Kategorie … wählt man alle, durch alle, wählt man nur Fisch, nur durch Fisch“): im
   Vollbild des Getränks und im Vollbild des Bildes geht es zum vorigen/nächsten Getränk der gewählten Kategorie (Suche und „Ohne Alkohol“
   gelten mit). Am breiten Schirm zwei Pfeile im Bildbereich und ←/→, am Handy Wischen nach links/rechts. An den Enden geht es nicht weiter. */
const blaetterListe = () => sichtbar();
function nachbar(d) { const l = blaetterListe(), i = l.findIndex((x) => x.uid === Z.uid); return i < 0 ? null : l[i + d] || null; }
const blaetternAn = () => Z.view === 'getraenk' && (Z.fokus || Z.bildVoll) && !Z.fenster && !Z.menue;
function blaettern(d) {
  const n = nachbar(d); if (!n) return false;
  Z.uid = n.uid; Z.port = Number(n.servings) || 1; Z.einheit = null; Z.bildWerk = false; Z.original = false; Z.lese = null; Z.blattRicht = d > 0 ? 'vor' : 'zur';
  zeichne(); return true;
}
const blaetterPfeile = () => { if (!blaetternAn() || !breit()) return ''; const v = nachbar(-1), n = nachbar(1), l = blaetterListe(), i = l.findIndex((x) => x.uid === Z.uid) + 1;
  return `<button class="blatt-pfeil links" data-a="blatt-zur" ${v ? `title="${esc(v.name)}"` : 'disabled'} aria-label="${L('Voriges Getränk', 'Previous drink')}">${I('left')}</button><button class="blatt-pfeil rechts" data-a="blatt-vor" ${n ? `title="${esc(n.name)}"` : 'disabled'} aria-label="${L('Nächstes Getränk', 'Next drink')}">${I('right')}</button>${i > 0 ? `<span class="blatt-stand">${i} / ${l.length}</span>` : ''}`; };
function bildVoll() { const r = Z.bildVoll && getr(Z.uid); if (!r) return ''; return `<div class="bildvoll" data-a="bildvoll-zu" role="dialog" aria-modal="true" aria-label="${esc(r.name)}">${r.img ? `<img src="${esc(r.img)}" alt="${esc(r.name)}">` : platzbild(r)}<span class="bvname">${esc(r.name)}</span><button class="bvwerk" data-a="bildvoll-werk" aria-label="${L('Bild bearbeiten', 'Edit picture')}" title="${L('Bild bearbeiten', 'Edit picture')}">${I('image')}<span>${L('Bild bearbeiten', 'Edit picture')}</span></button><button class="bvzu" data-a="bildvoll-zu" aria-label="${L('Schließen', 'Close')}">${I('x')}</button>${blaetterPfeile()}</div>`; }

/* Klaus 27.11.: Bild bearbeiten wie im Rezeptbuch – das Bild im Rahmen mit dem Finger oder der Maus verschieben, zoomen, fünf Lagen,
   Vorschau für Karte und Kopfbild, und die Werkzeuge (ersetzen, KI, Pollinations, entfernen) gleich am Bild. Vorher: erst ein Menü, dann
   ein Fenster mit zwei Schiebereglern. */
function bildMasse() { const v = (el) => { const b = el && el.getBoundingClientRect(); return b && b.width > 20 && b.height > 20 ? b.width / b.height : 0; }; return { karte: +(v($('.karte .foto')) || 4 / 3).toFixed(4), kopf: +(v($('.held')) || 4 / 3.1).toFixed(4) }; }
function bildAnpassen() {
  const z = Z.zs, r = z && getr(z.uid); if (!r || !r.img) return '';
  const m = Z.zsMass || { karte: 4 / 3, kopf: 4 / 3.1 }, bw = (a, i, t, kl = '') => `<button class="bv-k ${kl}" data-a="${a}" aria-label="${esc(t)}" title="${esc(t)}">${I(i)}<span>${esc(t)}</span></button>`;
  return `<div class="bildanpassen" role="dialog" aria-modal="true" aria-label="${L('Bild anpassen', 'Adjust picture')}" style="--vh:${m.kopf};--vk:${m.karte}">
   <div class="bv-kopf"><h2>${L('Bild anpassen', 'Adjust picture')}<small>${esc(sicht(r).name)}</small></h2><button class="bvzu" data-a="zs-zu" aria-label="${L('Schließen', 'Close')}">${I('x')}</button></div>
   <div class="bv-bildort"><div class="zs-rahmen" id="zs-rahmen"><img src="${esc(r.img)}" alt="" draggable="false" id="zs-bild"><span class="zs-maske karte" id="zs-mk" aria-hidden="true"><i>${L('Kachel', 'Tile')}</i></span><span class="zs-maske kopf" id="zs-mh" aria-hidden="true"><i>${L('Kopfbild', 'Header picture')}</i></span></div>
    <div class="bv-werk" role="toolbar" aria-label="${L('Bild', 'Picture')}">${bw('zs-datei', 'camera', L('Bild ersetzen', 'Replace picture'))}${bw('zs-blatt', 'zuschnitt', L('Gerade ziehen & verbessern', 'Straighten & enhance'))}${bw('zs-ki', 'sparkle', L('Bild von der KI erzeugen', 'Create picture with AI'))}${bw('zs-gratis', 'image', L('Foto über Pollinations', 'Photo via Pollinations'))}${bw('zs-weg', 'trash', L('Bild entfernen', 'Remove picture'), 'rot')}</div></div>
   <div class="bv-regler"><div class="laeden">${[[L('Mitte', 'Centre'), '50,50'], [L('Oben', 'Top'), '50,0'], [L('Unten', 'Bottom'), '50,100'], [L('Links', 'Left'), '0,50'], [L('Rechts', 'Right'), '100,50']].map(([t, l]) => `<button class="chip" data-a="zs-lage" data-l="${l}">${t}</button>`).join('')}</div>
    <label class="zs-regler">${L('Größe', 'Zoom')}<input type="range" id="zs-zoom" min="100" max="300" value="${Math.round(z.z * 100)}"><b id="zs-wert"></b></label>
    <div class="zs-vor"><div><span class="vk"><img src="${esc(r.img)}" alt=""></span>${L('Kachel', 'Tile')}</div><div><span class="vh"><img src="${esc(r.img)}" alt=""></span>${L('Kopfbild', 'Header picture')}</div></div>
    <div class="reihe"><button class="knopf" data-a="zs-ok">${I('check')}${L('Übernehmen', 'Apply')}</button><button class="knopf hell" data-a="zs-null">${L('Zurücksetzen', 'Reset')}</button><button class="knopf hell" data-a="zs-zu">${L('Abbrechen', 'Cancel')}</button></div></div>
   <input type="file" id="bbdatei" accept="image/*" hidden></div>`;
}
function zsOeffnen(uid) { const r = getr(uid); if (!r || !r.img) return false; const c = r.imgCrop || {}; Z.zsMass = bildMasse(); Z.zs = { uid, x: Number(c.x) >= 0 ? Number(c.x) : 50, y: Number(c.y) >= 0 ? Number(c.y) : 50, z: Math.min(3, Math.max(1, Number(c.scale) || 1)) }; return true; }
/* Klaus 27.11.: im Rahmen steht das GANZE Bild; abgedunkelt ist, was im Kopfbild nicht zu sehen ist, gestrichelt der Teil der Kachel. */
function zsMaske() {
  const z = Z.zs, i = $('#zs-bild'), m = Z.zsMass || { karte: 4 / 3, kopf: 4 / 3.1 }; if (!z || !i) return;
  if (!z.bild && i.naturalWidth) { z.bild = i.naturalWidth / i.naturalHeight; const o = i.closest('.bv-bildort'); if (o) o.style.setProperty('--bild', z.bild); }
  if (!z.bild) { i.addEventListener('load', zsZeigen, { once: true }); return; }
  const setz = (el, q) => { if (el) Object.assign(el.style, { left: q.l * 100 + '%', top: q.t * 100 + '%', width: q.w * 100 + '%', height: q.h * 100 + '%' }); };
  z.kopf = ausschnittRechteck(z.bild, m.kopf, z.x, z.y, z.z); setz($('#zs-mh'), z.kopf); setz($('#zs-mk'), ausschnittRechteck(z.bild, m.karte, z.x, z.y, z.z));
}
function zsZeigen() { const z = Z.zs; if (!z) return; zsMaske(); document.querySelectorAll('.zs-vor img').forEach((i) => { i.style.objectPosition = `${z.x}% ${z.y}%`; i.style.transformOrigin = `${z.x}% ${z.y}%`; i.style.transform = `scale(${z.z})`; }); const w = $('#zs-wert'); if (w) w.textContent = z.z.toLocaleString(sprache(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '×'; }
let zsZug = null;
document.addEventListener('pointerdown', (ev) => { const b = ev.target.closest && ev.target.closest('#zs-rahmen'); if (!b || !Z.zs) return; zsZug = { b, x: ev.clientX, y: ev.clientY, cx: Z.zs.x, cy: Z.zs.y }; try { b.setPointerCapture(ev.pointerId); } catch (e) { /* ohne */ } });
document.addEventListener('pointermove', (ev) => { if (!zsZug || !Z.zs) return; const r = zsZug.b.getBoundingClientRect(), z = Z.zs; const k = z.kopf || { w: 1 / z.z, h: 1 / z.z }, fw = 1 - k.w, fh = 1 - k.h;   /* das helle Feld folgt dem Finger */
  if (fw > 0.001) z.x = Math.min(100, Math.max(0, zsZug.cx + (ev.clientX - zsZug.x) / r.width / fw * 100)); if (fh > 0.001) z.y = Math.min(100, Math.max(0, zsZug.cy + (ev.clientY - zsZug.y) / r.height / fh * 100)); zsZeigen(); });
document.addEventListener('pointerup', () => { zsZug = null; }); document.addEventListener('pointercancel', () => { zsZug = null; });

/* ── Fenster (Dialoge) ── */
function fenster() {
  const f = Z.fenster; if (!f) return '';
  return `<div class="schleier"${f.fest ? '' : ' data-a="fenster-zu-aussen"'}><div class="fenster" role="dialog" aria-modal="true" aria-label="${esc(f.titel)}"><div class="fkopf">${f.kopfHtml || `<h2>${esc(f.titel)}</h2>`}${f.fest ? '' : `<button class="rund" data-a="fenster-zu" aria-label="${L('Schließen', 'Close')}">${I('x')}</button>`}</div>${f.html}</div></div>`;
}
const fZu = () => { diktatAus(); Z.fenster = null; zeichne(); };
/* Frage mit Antwort als Zusage (für Abläufe, die warten): Ja → true; schließt oder wechselt das Fenster, gilt das als Nein. */
let wartend = null, letztesFenster = null;
function frageP(titel, html, jaText) { return new Promise((fertig) => { const f = { titel, html: `${html}<div class="reihe ende"><button class="knopf hell" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button><button class="knopf" data-a="fenster-ja">${esc(jaText)}</button></div>`, ja: () => { wartend = null; Z.fenster = null; zeichne(); fertig(true); } }; wartend = { f, fertig }; Z.fenster = f; zeichne(); }); }
function frage(titel, text, jaText, ja, gefahr) { Z.fenster = { titel, html: `<p class="ftext">${text}</p><div class="reihe ende"><button class="knopf hell" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button><button class="knopf ${gefahr ? 'rot' : ''}" data-a="fenster-ja">${jaText}</button></div>`, ja }; zeichne(); }

function editor(r, vorlage = false) {
  const LEER = { name: '', cat: katOffen() || 'mock', folder: ordWahl(), glass: 'highball', temp: 'kalt', servings: 1, prepTime: 5, ings: [], steps: [], notes: '', img: '' };
  const neu = !r || vorlage; r = r ? (vorlage ? { ...LEER, ...r } : r) : LEER;   // vorlage: neues Getränk, vorausgefüllt (Text-Import)
  const katListe = K.alleKategorien(A.getraenke, A.kategorien).filter((c) => c.art !== 'ohne');
  const opt = (l, wert, name) => l.map((x) => `<option value="${esc(x.id)}" ${x.id === wert ? 'selected' : ''}>${esc(name(x))}</option>`).join('');
  const glasBekannt = !r.glass || G.istBekanntesGlas(r.glass);
  Z.fenster = { titel: neu ? L('Neues Getränk', 'New drink') : L('Getränk bearbeiten', 'Edit drink'), uid: r.uid || null, img: r.img || '', html: `<form id="ed" class="felder" autocomplete="off">${r.hinweis ? `<p class="hinweis">${I('info')}${esc(r.hinweis)}</p>` : ''}
   <label>${L('Name', 'Name')}<input class="feld" name="name" required value="${esc(r.name)}"></label>
   <div class="zweier"><label>${L('Kategorie', 'Category')}<select class="feld" name="cat">${opt(katListe, r.cat, katText)}<option value="" ${!r.cat ? 'selected' : ''}>${L('ohne Kategorie', 'no category')}</option></select></label>
   <label>${L('Glas', 'Glass')}<select class="feld" name="glass">${glasBekannt ? '' : `<option value="${esc(r.glass)}" selected>${esc(r.glass)}</option>`}${opt(G.GLAESER, r.glass, (g) => g[sprache()] || g.de)}</select></label></div>
   ${A.ordner.length ? `<label>${L('Ordner', 'Folder')}<select class="feld" name="folder"><option value="">${L('kein Ordner', 'no folder')}</option>${A.ordner.map((o) => `<option value="${esc(o.id)}" ${String(o.id) === ordnerVonRezept(r, A.ordner) ? 'selected' : ''}>${esc(ordTitel(o))}</option>`).join('')}</select></label>` : ''}
   <div class="dreier"><label>${L('Temperatur', 'Temperature')}<select class="feld" name="temp"><option value="">–</option>${opt(G.TEMPERATUREN, r.temp, (t) => t[sprache()] || t.de)}</select></label>
   <label>${L('Portionen', 'Servings')}<input class="feld" name="servings" type="number" min="1" max="99" value="${Number(r.servings) || 1}"></label>
   <label>${L('Minuten', 'Minutes')}<input class="feld" name="prepTime" type="number" min="0" max="9999" value="${r.prepTime == null ? '' : Number(r.prepTime)}"></label></div>
   <label class="haken"><input type="checkbox" name="alcohol" ${r.alcohol ? 'checked' : ''}> ${L('enthält Alkohol', 'contains alcohol')}</label>
   <label>${L('Zutaten, eine je Zeile (z. B. „2 cl Limettensaft“)', 'Ingredients, one per line (e.g. “2 cl lime juice”)')}${mikro('#ed [name=ings]')}<textarea class="feld" name="ings" rows="6">${esc((r.ings || []).map((z) => [z.amt, z.unit, z.name].filter(Boolean).join(' ')).join('\n'))}</textarea></label>
   <label>${L('Schritte, einer je Zeile', 'Steps, one per line')}${mikro('#ed [name=steps]')}<textarea class="feld" name="steps" rows="6">${esc((r.steps || []).map((s) => s.txt).join('\n'))}</textarea></label>
   <label>${L('Notizen', 'Notes')}${mikro('#ed [name=notes]')}<textarea class="feld" name="notes" rows="2">${esc(r.notes || '')}</textarea></label>
   <div class="bildwahl"><span class="mini" id="edbild">${r.img ? `<img class="foto" src="${esc(r.img)}" alt="">` : platzbild(r)}</span><label class="knopf hell">${I('image')}${L('Foto wählen', 'Choose photo')}<input type="file" id="edfoto" accept="image/*" hidden></label></div>
   <div class="reihe ende">${neu ? '' : `<button type="button" class="knopf hell rotschrift" data-a="ed-loeschen">${I('trash')}${L('Löschen', 'Delete')}</button>`}<button type="button" class="knopf hell" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button><button class="knopf" type="submit">${I('check')}${L('Speichern', 'Save')}</button></div></form>` };
  zeichne(); if (r.uid && !neu) { Z.fenster.von = structuredClone(getr(r.uid)); Z.fenster.anfang = Object.fromEntries(new FormData($('#ed'))); }   /* wovon die Bearbeitung ausgeht: der Abgleich kann das Getränk inzwischen ändern */
}
const zweiSatz = (name) => fuelle(L('„{0}“ wurde auf zwei Geräten geändert. Beide Fassungen stehen im Buch.', '“{0}” was changed on two devices. Both versions are in the book.'), name);
async function editorSpeichern(form, wahl = '') {
  const d = new FormData(form), f = Z.fenster, name = String(d.get('name') || '').trim();
  if (!name) return;
  const zeilen = (k) => String(d.get(k) || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const fo = d.has('folder') ? String(d.get('folder') || '') : null;   /* das Feld gibt es nur, wenn es Ordner gibt */
  const felder = { name, cat: String(d.get('cat') || ''), ...(fo !== null && (fo === '' || findeOrdner(A.ordner, fo)) ? { folder: fo } : {}), glass: String(d.get('glass') || ''), temp: String(d.get('temp') || '') || undefined, servings: Math.max(1, Number(d.get('servings')) || 1), prepTime: d.get('prepTime') === '' ? null : Math.max(0, Number(d.get('prepTime')) || 0), alcohol: d.get('alcohol') === 'on', ings: zeilen('ings').map((t, i) => ({ id: i, ck: false, note: '', ...G.zutatAusText(t) })), steps: zeilen('steps').map((t, i) => ({ id: i, txt: t })), notes: String(d.get('notes') || '').trim(), img: f.img || '', modified: Date.now() };
  let r = f.uid && getr(f.uid), zwei = '', textFremd = false, gem = null;
  if (r && f.von && JSON.stringify(r) !== JSON.stringify(f.von)) {   /* inzwischen anderswo geändert (Abgleich): was hier niemand angefasst hat, gilt so, wie es jetzt im Buch steht */
    const beruehrt = (k) => (k === 'img' ? (f.img || '') !== (f.von.img || '') : String(d.get(k) ?? '') !== String(f.anfang?.[k] ?? '')), TEXT = ['name', 'ings', 'steps'], jetzt = f.ueb ? { ...r, ...kernSicht(r, f.ueb) } : r, war = f.ueb ? { ...f.von, ...kernSicht(f.von, f.ueb) } : f.von, wie = (x, k) => JSON.stringify(k === 'ings' ? (x.ings || []).map((z) => [z.amt, z.unit, z.name].filter(Boolean).join(' ')) : k === 'steps' ? (x.steps || []).map((s) => s.txt) : x[k] ?? null);
    if ([...TEXT, 'servings'].some((k) => beruehrt(k) && wie(war, k) !== wie(jetzt, k) && wie(felder, k) !== wie(jetzt, k))) { zwei = r.name; A.getraenke = [...A.getraenke, { ...structuredClone(r), uid: G.neueUid(A.knoten), id: A.getraenke.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1, name: `${r.name} (${L('andere Fassung', 'other version')})`, modified: Date.now() }]; }
    textFremd = !TEXT.some(beruehrt); for (const k of Object.keys(felder)) if (k !== 'modified' && !beruehrt(k)) felder[k] = TEXT.includes(k) ? jetzt[k] : r[k];
  }
  if (!r && wahl !== 'eigen') {   /* R6: ein neues Getränk, das es ähnlich schon gibt – Hinweis im Formular, kein Zwischenfenster */
    const roh = G.getraenkNormalisieren({ ...felder, uid: '__neu' });
    if (wahl && f.doppel && getr(f.doppel.alt)) { const ziel = getr(f.doppel.alt), zus = { ...wendeAn(ziel, { ...roh, uid: ziel.uid, translations: undefined }, wahl), modified: Date.now() }; delete zus.beispiel; if (f.quelle && wahl !== 'bild') zus.source = f.quelle;
      A.getraenke = A.getraenke.map((x) => (x.uid === ziel.uid ? zus : x)); sichern(); Z.fenster = null; Z.uid = ziel.uid; Z.view = 'getraenk'; Z.port = Number(zus.servings) || 1; melde(fuelle(L('In „{0}“ übernommen', 'Merged into “{0}”'), ziel.name)); return zeichne(); }
    const hash = await fingerabdruecke([...A.getraenke, roh]).catch(() => new Map()), p = findeDoppel([...A.getraenke, roh], [roh], { hash })[0];
    if (Z.fenster !== f) return;
    if (p) { f.doppel = p; const alt = $('#ed-doppel'); if (alt) alt.remove(); form.querySelector('.reihe.ende').insertAdjacentHTML('beforebegin', formDoppelBand(f, felder.img)); $('#ed-doppel').scrollIntoView({ block: 'center' }); return; }
  }
  if (r) {
    /* verglichen wird der Text, wie er im Formular stand und wie er jetzt dasteht (nicht das zerlegte Ergebnis: „1/2 Stück“ bleibt „1/2 Stück“) */
    const basis = f.ueb ? { ...r, ...kernSicht(r, f.ueb) } : r, zl = (t) => String(t || '').trim();
    const textNeu = !textFremd && JSON.stringify([name, zeilen('ings'), zeilen('steps')]) !== JSON.stringify([zl(basis.name), (basis.ings || []).map((z) => zl([z.amt, z.unit, z.name].filter(Boolean).join(' '))).filter(Boolean), (basis.steps || []).map((s) => zl(s.txt)).filter(Boolean)]);
    const { name: _n, ings: _i, steps: _s, modified: _m, ...sonst } = felder; if (f.ueb && f.anfang) for (const k of Object.keys(sonst)) if (k === 'img' ? (f.img || '') === (f.von?.img || '') : String(d.get(k) ?? '') === String(f.anfang[k] ?? '')) delete sonst[k];   /* nur Angefasstes: bis die Frage beantwortet ist, kann anderswo etwas dazukommen */
    if (f.ueb) {   /* eine Übersetzung bearbeitet: Kategorie, Glas, Bild … gelten sofort; der Text wird erst nach der Frage gesetzt */
      if (!textNeu) { getraenkSetzen({ ...r, ...sonst }); Z.fenster = null; melde(zwei ? zweiSatz(zwei) : L('Gespeichert', 'Saved')); return zeichne(); }
      return fassungFrage(r, { name: felder.name, ings: felder.ings, steps: felder.steps }, f.ueb, sonst);
    }
    const vorher = { ...r }; gem = gemVorher(r);
    Object.assign(r, felder);
    if (textNeu && r.translations && Object.keys(r.translations).length) { delete r.translations; sichern(); setTimeout(() => nachUebersetzen([r.uid], Object.keys(vorher.translations).filter((c) => SPRACH_CODES.includes(c)), true), 3600); }
  }
  else { r = G.getraenkNormalisieren({ ...felder, id: A.getraenke.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1, created: Date.now(), uid: G.neueUid(A.knoten) }); A.getraenke.unshift(r); const neuUid = r.uid; setTimeout(() => nachUebersetzen([neuUid]), 3600); }   /* R23: ein neues Getränk bekommt die Sprachen der Sammlung */
  if (f.quelle && !f.uid) r.source = f.quelle;
  if (f.db && !f.uid) Object.assign(r, f.db);   /* aus „Entdecken“: die Nummer bei TheCocktailDB, damit derselbe Drink nicht zweimal kommt */
  if (f.kiEntfernt && f.kiEntfernt.length) vermerken(r, f.kiEntfernt, 'scan');   /* was vor der KI herausgenommen wurde, steht am Getränk */
  /* Klaus 28.11. (wie Mein Rezeptbuch): nach einem Foto-Scan ist das Bild meist das abfotografierte Blatt – gleich ein KI-Bild anbieten.
     Ohne OpenAI-Schlüssel öffnet bildErzeugen erst das Schlüsselfenster und macht danach mit dem Bild weiter („bild“). */
  const kiAngebot = !f.uid && f.ausScan;
  sichern(); Z.fenster = null; Z.uid = r.uid; Z.view = 'getraenk'; Z.port = Number(r.servings) || 1;
  if (kiAngebot) melde(SK.openai ? L('Gespeichert. Ein schöneres Bild von der KI?', 'Saved. A nicer picture from AI?') : L('Gespeichert. Für ein KI-Bild fehlt noch der OpenAI-Schlüssel.', 'Saved. An AI picture still needs the OpenAI key.'), SK.openai ? L('KI-Bild erzeugen', 'Create AI picture') : L('Schlüssel eintragen', 'Enter key'), () => { bildErzeugen(false); });
  else melde(zwei ? zweiSatz(zwei) : L('Gespeichert', 'Saved'));
  zeichne(); geteiltesGeaendert(gem);
}
/* ── R6 Doppelungen (Klaus 25.11., wie im Rezeptbuch 0.18): erkannt im Kern (modell/doppel.mjs) an Name, Zutaten und Bild; „mit Alkohol“
   und „alkoholfrei“ sind nie ein Doppel. Hier entsteht nur der Bild-Fingerabdruck (9×8 Graustufen), einmal je Bild und Sitzung.
   Nach dem Einlesen (Datei „Hinzufügen“, Beispielpaket, Stapel-Scan): ein Fenster mit den Paaren; je Paar Meins · Bild vom neuen ·
   Text vom neuen · Ganz das neue · Beide behalten. Kategorie, Ordner, Bewertung und Kennung bleiben die eigenen. ── */
const fpVorrat = new Map();
async function bildFingerabdruck(src) {
  if (!src) return ''; if (fpVorrat.has(src)) return fpVorrat.get(src);
  let h = '';
  try {
    const bm = await createImageBitmap(await (await fetch(src)).blob(), { resizeWidth: 9, resizeHeight: 8, resizeQuality: 'medium' });
    const c = document.createElement('canvas'); c.width = 9; c.height = 8; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0, 9, 8); if (bm.close) bm.close();
    const px = g.getImageData(0, 0, 9, 8).data, grau = []; for (let i = 0; i < px.length; i += 4) grau.push(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
    h = dHash(grau);
  } catch (e) { h = ''; }   /* ein Bild, das sich nicht lesen lässt, wird nur an seiner Adresse verglichen */
  fpVorrat.set(src, h); return h;
}
async function fingerabdruecke(rs) { const m = new Map(); for (const r of rs) if (r && r.name && r.img) m.set(r.uid, await bildFingerabdruck(r.img)); return m; }
const dpGrund = (p) => [p.name === 1 ? L('Name gleich', 'Same name') : p.name >= 0.5 ? L('Name ähnlich', 'Similar name') : '', p.zutaten ? fuelle(L('Zutaten zu {0} % gleich', 'Ingredients {0} % the same'), Math.round(p.zutaten * 100)) : '', p.bild ? L('gleiches Bild', 'same picture') : '', p.mengen ? fuelle(L('Mengen zu {0} % gleich', 'Amounts {0} % the same'), Math.round(p.mengen * 100)) : '', p.uebersetzt ? fuelle(L('verglichen über die Übersetzung ({0})', 'compared via the translation ({0})'), p.uebersetzt.toUpperCase()) : ''].filter(Boolean).join(' · ');
const dpSeite = (r, titel) => `<figure class="dp-seite"><span class="dp-bild">${r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy">` : platzbild(r)}</span><figcaption><small>${esc(titel)}</small><b>${esc(r.name)}</b><small>${fuelle(L('{0} Zutaten', '{0} ingredients'), (r.ings || []).length)} · ${fuelle(L('{0} Schritte', '{0} steps'), (r.steps || []).length)}</small></figcaption></figure>`;
const dpStufe = (p) => `<span class="dp-stufe ${p.stufe}">${p.stufe === 'sicher' ? L('sicher doppelt', 'surely a duplicate') : L('vielleicht doppelt', 'maybe a duplicate')}</span>`;
function dpWahl(p, w) {
  const neu = getr(p.neu), opt = [['meins', L('Meins behalten', 'Keep mine')], ...(neu && neu.img ? [['bild', L('Bild vom neuen', 'Picture from the new one')]] : []), ['text', L('Text vom neuen', 'Text from the new one')], ['ganz', L('Ganz das neue', 'All of the new one')], ['beide', L('Beide behalten', 'Keep both')]];
  return opt.map(([k, t]) => `<button type="button" class="chip" data-a="dp-wahl" data-neu="${esc(p.neu)}" data-w="${k}" aria-pressed="${w === k}">${esc(t)}</button>`).join('');
}
/* vorher: der Stand vor dem Einlesen ({ getraenke }); neu ist, was danach dazugekommen ist. */
async function doppelNach(vorher) {
  const alt = new Set(vorher.getraenke.map((r) => r.uid)), neuIds = A.getraenke.filter((r) => !alt.has(r.uid)).map((r) => r.uid); if (!neuIds.length) return;
  setTimeout(() => nachUebersetzen(neuIds.filter((u) => getr(u))), 7200);   /* R23: nach der Meldung mit „Rückgängig“; was ein Doppel war und wegfiel, wird übergangen */
  const hash = await W.mit(L('Doppelte Getränke werden gesucht …', 'Looking for duplicate drinks …'), () => fingerabdruecke(A.getraenke)).catch(() => new Map());
  const paare = findeDoppel(A.getraenke, neuIds.filter((u) => getr(u)), { hash }); if (!paare.length) return;
  doppelFenster(paare);
}
/* Klaus 26.11.: das ganze Buch auf einmal prüfen („Doppelte suchen“), auch eine deutsche und eine englische Fassung desselben Getränks. */
async function doppelImBuch() {
  const hash = await W.mit(L('Doppelte Getränke werden gesucht …', 'Looking for duplicate drinks …'), () => fingerabdruecke(A.getraenke)).catch(() => new Map());
  const paare = findeDoppelImBuch(A.getraenke, { hash }); if (!paare.length) { melde(L('Keine Doppel gefunden', 'No duplicates found')); return; }
  doppelFenster(paare, true);
}
function doppelFenster(paare, imBuch = false) {
  const wahl = new Map(paare.map((p) => [p.neu, p.stufe === 'sicher' ? 'meins' : 'beide']));
  const [li, re] = imBuch ? [L('Früher im Buch', 'Earlier in the book'), L('Später im Buch', 'Later in the book')] : [L('Meins', 'Mine'), L('Neu', 'New')];
  Z.fenster = { titel: fuelle(L('Mögliche Doppel ({0})', 'Possible duplicates ({0})'), paare.length), dopp: { paare, wahl }, html: `<p class="ftext">${imBuch ? L('Je Paar wählst du, was bleibt: „Meins behalten“ behält das linke und löscht das rechte. „Später“ behält beide.', 'For each pair choose what stays: “Keep mine” keeps the left one and deletes the right one. “Later” keeps both.') : L('Links steht dein Getränk, rechts das neue. Wähle je Paar, was bleibt. „Später“ behält beide.', 'Your drink is on the left, the new one on the right. Choose what stays for each pair. “Later” keeps both.')}</p>
   <div class="dp-liste" id="doppel-liste">${paare.map((p) => `<div class="dp" data-neu="${esc(p.neu)}"><div class="dp-kopf">${dpStufe(p)}<small>${esc(dpGrund(p))}</small></div><div class="dp-paar">${dpSeite(getr(p.alt), li)}${dpSeite(getr(p.neu), re)}</div><div class="dp-wahl" role="group" aria-label="${L('Was bleibt', 'What stays')}">${dpWahl(p, wahl.get(p.neu))}</div></div>`).join('')}</div>
   <div class="reihe ende"><button class="knopf hell" data-a="fenster-zu">${L('Später', 'Later')}</button><button class="knopf" data-a="dp-fertig">${I('check')}${L('Übernehmen', 'Apply')}</button></div>` };
  zeichne();
}
function doppelAnwenden() {
  const dp = Z.fenster && Z.fenster.dopp; if (!dp) return; const vorher = A.getraenke, planVorher = A.plan; let n = 0;
  for (const p of dp.paare) {
    const w = dp.wahl.get(p.neu), alt = getr(p.alt), neu = getr(p.neu); if (!alt || !neu || w === 'beide') continue;
    const zus = w === 'meins' ? alt : { ...wendeAn(alt, neu, w), modified: Date.now() }; if (w !== 'meins') delete zus.beispiel;
    A.getraenke = A.getraenke.filter((r) => r.uid !== neu.uid).map((r) => (r.uid === alt.uid ? zus : r)); n++;
    for (const tag of Object.keys(A.plan || {})) if (A.plan[tag].includes(neu.uid)) A.plan = planen(entplanen(A.plan, tag, neu.uid), tag, alt.uid);   /* der Wochenplan zeigt danach auf das bleibende Getränk */
  }
  Z.fenster = null; if (!n) return;
  sichern();
  melde(n === 1 ? L('1 Doppel zusammengeführt', '1 duplicate merged') : fuelle(L('{0} Doppel zusammengeführt', '{0} duplicates merged'), n), L('Rückgängig', 'Undo'), () => { A.getraenke = vorher; A.plan = planVorher; sichern(); zeichne(true); });
}
function formDoppelBand(f, img) {
  const p = f.doppel, alt = p && getr(p.alt); if (!alt) return '';
  return `<div class="dp-band" id="ed-doppel" role="status">${dpSeite(alt, L('Gibt es schon', 'Already there'))}<div class="dp-kopf">${dpStufe(p)}<small>${esc(dpGrund(p))}</small></div><div class="dp-wahl" role="group" aria-label="${L('Was tun', 'What to do')}">${[...(img ? [['bild', L('Nur das Bild übernehmen', 'Take only the picture')]] : []), ['text', L('Nur den Text übernehmen', 'Take only the text')], ['ganz', L('Ganz übernehmen', 'Take all of it')], ['eigen', L('Als eigenes Getränk speichern', 'Save as a drink of its own')]].map(([k, t]) => `<button type="button" class="chip" data-a="ed-doppel" data-w="${k}">${esc(t)}</button>`).join('')}</div></div>`;
}
/* ── Blatt hinter „+“ (wie im Rezeptbuch): jeder Weg zu einem neuen Getränk an einem Ort ──
   Klaus 23.11. abends: Bilder und Symbole sprechen, kein Erklärtext. Das Plus zeigt acht Kacheln mit je einem Wort (Farbfelder in
   Wasserfarben); ein Tipp führt in den Weg. Dort bleiben die Wege als schmale Symbolreihe in der Kopfzeile stehen, darunter nur,
   was der Weg braucht. Was ein Knopf tut, sagt sein Hinweis (Tooltip). */
const WF = { gelb: '#d39a2e', koralle: '#e0695a', blau: '#4b86d6', petrol: '#2f9d9a', violett: '#8a6bd0', gruen: '#48a878', rosa: '#c964a2', grau: '#6f7f9a' };
const kfeld = (i) => `<span class="kfeld">${I(i)}</span>`;
const NEU_TABS = [['selbst', 'pencil', ['Schreiben', 'Write'], WF.gelb], ['scan', 'camera', ['Foto', 'Photo'], WF.koralle], ['web', 'welt', ['Web', 'Web'], WF.blau], ['text', 'datei', ['Text', 'Text'], WF.petrol],
  ['entdecken', 'search', ['Entdecken', 'Discover'], WF.rosa], ['labor', 'lab', ['Labor', 'Lab'], WF.violett], ['datei', 'folder', ['Datei', 'File'], WF.grau], ['pakete', 'box', ['Beispiele', 'Examples'], WF.gruen]];
const NEU_DIREKT = { selbst: 'data-a="neu-form"', labor: 'data-a="neu-labor"', datei: 'data-a="einspielen"', pakete: 'data-a="beispiele"' };
const neuKnopf = ([t, i, n, kc], gewaehlt) => `<button style="--kc:${kc}" ${NEU_DIREKT[t] || `data-a="neu-tab" data-t="${t}"`} ${gewaehlt == null ? '' : `role="tab" aria-selected="${gewaehlt}" aria-label="${L(n[0], n[1])}" title="${L(n[0], n[1])}"`}>${gewaehlt == null ? kfeld(i) : I(i)}${gewaehlt === false ? '' : `<span>${L(n[0], n[1])}</span>`}</button>`;
function neuBlatt(tab = '') {
  const inhalt = { scan: scanInhalt, web: webInhalt, entdecken: entdeckenInhalt,
    text: () => `<label class="felder mitmik">${mikro('#imptext')}<textarea class="feld" id="imptext" rows="7" placeholder="${L('Rezepttext einfügen', 'Paste the recipe text')}" aria-label="${L('Rezepttext', 'Recipe text')}"></textarea></label><button class="knopf gross" data-a="text-aufteilen" title="${L('Teilt den Text ohne KI in Name, Zutaten und Schritte; die erste Zeile ist der Name', 'Splits the text into name, ingredients and steps without AI; the first line is the name')}">${I('check')}${L('Aufteilen', 'Split')}</button>` };
  if (!inhalt[tab]) Z.fenster = { titel: L('Neues Getränk', 'New drink'), neuTab: '', html: `<div class="imp-tabs" role="group" aria-label="${L('Wege zu einem neuen Getränk', 'Ways to a new drink')}">${NEU_TABS.map((x) => neuKnopf(x)).join('')}</div>` };
  else Z.fenster = { titel: L(...NEU_TABS.find((x) => x[0] === tab)[2]), neuTab: tab, kopfHtml: `<div class="imp-reihe" role="tablist" aria-label="${L('Wege zu einem neuen Getränk', 'Ways to a new drink')}">${NEU_TABS.map((x) => neuKnopf(x, x[0] === tab)).join('')}</div>`, html: `<div class="imp-p" data-weg="${tab}">${inhalt[tab]()}</div>` };
  zeichne();
}
/* ── Bekannte Drinks entdecken (getraenke/entdecken.mjs, TheCocktailDB). Netz nur auf Knopfdruck: hinaus geht der Suchtext, sonst nichts.
   Eine Zeile zum Suchen; die Treffer als Bilder. Ein Tipp holt das Getränk ins Formular (prüfen, dann speichern); „schon da“ trägt einen Haken. ── */
function entdeckenInhalt() {
  /* Klaus 26.11.2026 (am alten Mixarium gezeigt): stöbern statt nur suchen – Gruppen nach dem, was die Datenbank anbietet,
     „Neue Vorschläge“ als großer Knopf, sechs Karten in voller Breite. Der Name bleibt als Suche daneben. Ein Tipp auf das
     Blatt „Entdecken“ holt die ersten sechs Vorschläge von selbst (das Öffnen ist der Knopfdruck; hinaus geht nur die Gruppe). */
  const e = Z.entd || (Z.entd = { frage: '', treffer: null, gruppe: 'alle' });
  if (!e.treffer && !e.versucht) { e.versucht = true; setTimeout(() => entdeckenHolen('vorschlag'), 0); }
  const gruppen = `<div class="entd-gruppen" role="group" aria-label="${L('Was möchtest du entdecken?', 'What would you like to discover?')}">${DB.GRUPPEN.map((g) => `<button class="chip" data-a="entd-gruppe" data-g="${g.id}" aria-pressed="${e.gruppe === g.id}">${esc(L(g.de, g.en))}</button>`).join('')}</div>`;
  const neuKn = `<button class="knopf voll entd-neu" data-a="entd-zufall">${I('sparkle')} ${L('Neue Vorschläge', 'New suggestions')}</button>`;
  const feld = `<form id="entdform" class="webzeile">${I('search')}<input id="entd-frage" name="q" value="${esc(e.frage)}" placeholder="${L('Name suchen: Margarita, Mojito …', 'Search a name: Margarita, Mojito …')}" aria-label="${L('Name eines bekannten Drinks', 'Name of a well-known drink')}" autocomplete="off" enterkeyhint="search"><button type="button" class="feldknopf akz" data-a="entd-suchen" aria-label="${L('Suchen', 'Search')}" title="${esc(DB.wasGehtHinaus(sprache()))}">${I('right')}</button></form>`;
  const kopf = gruppen + neuKn + feld;
  if (!e.treffer) return kopf;
  const liste = ohneAlk() ? e.treffer.filter((d) => DB.sicherOhneAlkohol(d) || (!DB.istVoll(d) && !!e.alkfrei && e.alkfrei.has(DB.dbNummer(d)))) : e.treffer;   /* „Ohne Alkohol“ gilt auch hier, und zwar beim Zeigen: ein Umschalten wirkt sofort auf die schon geholten Treffer */
  if (!liste.length) return kopf + `<p class="scan-was" id="entd-leer">${L('Nichts gefunden', 'Nothing found')}</p>`;
  return kopf + `<div class="entd-gitter" id="entd-treffer">${liste.map((d) => { const k = DB.kurz(d, { sprache: sprache(), kategorien: scanKats() }), da = !!DB.schonDa(A.getraenke, d);
    return `<button class="entd-k" data-a="entd-nimm" data-id="${esc(k.id)}" ${da ? `data-da title="${L('Schon in deiner Sammlung', 'Already in your collection')}"` : ''}><img src="${esc(k.bild)}" alt="" loading="lazy" referrerpolicy="no-referrer"><span>${esc(k.name)}</span>${da ? `<i>${I('check')}</i>` : ''}</button>`; }).join('')}</div>`;
}
/* art: 'suche' (Name) · 'vorschlag' (sechs aus der gewählten Gruppe, bei „Alle“ sechs zufällige). */
async function entdeckenHolen(art) {
  const e = Z.entd; if (!e) return; const f = $('#entd-frage'); if (f) e.frage = f.value.trim();
  if (art === 'suche' && !e.frage) return melde(L('Bitte einen Namen eintragen.', 'Please enter a name.'));
  const o = { sprache: sprache() }, nr = (e.nr = (e.nr || 0) + 1);   /* zwei schnelle Tipps: nur die zuletzt angeforderte Antwort zählt */
  try { const t = await W.mit(L('thecocktaildb.com wird gefragt …', 'Asking thecocktaildb.com …'), async () => {
      if (art === 'suche') return DB.suche(e.frage, o);
      /* Bei „Ohne Alkohol“ tragen die gekürzten Treffer keine Angabe: einmal die Liste der alkoholfreien holen und nur
         daraus wählen, damit trotzdem sechs dastehen. */
      if (ohneAlk() && !e.alkfrei) e.alkfrei = await DB.alkfreiNummern(o);
      if (e.gruppe === 'alle') return ohneAlk() ? DB.nachGruppe('alkfrei', o) : DB.zufall(o);
      return DB.nachGruppe(e.gruppe, { ...o, nur: ohneAlk() ? e.alkfrei : null });
    });
    if (nr !== e.nr) return; e.treffer = t; } catch (x) { if (nr !== e.nr) return; melde(x.message); }
  /* Wer schon tippt, während die Vorschläge laden, verliert beim Neuzeichnen weder den Text noch den Cursor. */
  const vorher = $('#entd-frage'), tippt = !!vorher && document.activeElement === vorher, pos = vorher ? vorher.selectionStart : null; if (vorher) e.frage = vorher.value;
  if (Z.fenster && Z.fenster.neuTab === 'entdecken') neuBlatt('entdecken');
  const nachher = $('#entd-frage'); if (tippt && nachher) { nachher.focus(); if (pos != null) try { nachher.setSelectionRange(pos, pos); } catch (x) { /* nicht jedes Feld kann das */ } }
}
async function entdeckenNimm(id) {
  const e = Z.entd; if (!e) return; let d = (e.treffer || []).find((x) => String(DB.dbNummer(x)) === String(id)); if (!d) return;
  const da = DB.schonDa(A.getraenke, d); if (da) { Z.fenster = null; return oeffne(da.uid); }
  try {
    const g = await W.mit(L('Getränk wird geholt …', 'Getting the drink …'), async () => { if (!DB.istVoll(d)) d = await DB.nachschlagen(d, { sprache: sprache() }); let bild = ''; const b = await DB.holeBild(d, { alsBlob: true }); if (b) { try { bild = await bildAusDatei(b); } catch (x) { bild = ''; } } return DB.getraenkAusDb(d, { sprache: sprache(), kategorien: scanKats(), bild }); });
    editor({ ...g, hinweis: L('Von thecocktaildb.com. Bitte prüfen.', 'From thecocktaildb.com. Please check.') + (g.img ? '' : ' ' + L('Das Bild ließ sich nicht übernehmen.', 'The picture could not be taken over.')) }, true); Z.fenster.quelle = g.source; Z.fenster.db = { dbId: g.dbId, dbSource: g.dbSource };
  } catch (x) { melde(x.message); }
}
/* ── Foto-Scan (Kern: import/scan.mjs, ki/reinigung.mjs, pruefung/datei.mjs). Im Knopf steht, wohin und wie viel hinausgeht. ── */
const scanKats = () => K.alleKategorien(A.getraenke, A.kategorien).filter((c) => c.art !== 'ohne').map((c) => ({ id: c.id, name: katText(c) }));
/* Klaus 23.11.: markieren und entscheiden, raus oder rein – kein Lesetext. Die Fundstellen stehen rot hinterlegt; gefragt wird einmal. */
const befehlFrage = (stellen) => frageP(L('Befehl an eine KI im Text', 'Instruction to an AI in the text'), `<ul class="ki-liste rot" data-ki-halt>${stellen.slice(0, 3).map((x) => `<li><mark>${esc(String(x.text || x.satz || '').slice(0, 160))}</mark></li>`).join('')}</ul>`, L('Trotzdem senden', 'Send anyway'));
function scanInhalt() {
  const sc = Z.scan, an = E.scan.anbieter, st = E.scan.stufe, n = sc ? sc.dateien.length : 0, rund = (a, i, t) => `<button class="rund" data-a="${a}" aria-label="${esc(t)}" title="${esc(t)}">${I(i)}</button>`;
  const tip = { anthropic: L('Claude (Anthropic) liest das Foto direkt', 'Claude (Anthropic) reads the photo directly'), mistral: L('Mistral OCR (EU) liest den Text, Claude sortiert ihn; braucht zusätzlich einen Mistral-Schlüssel', 'Mistral OCR (EU) reads the text, Claude sorts it; also needs a Mistral key'),
    schnell: L('Günstig; reicht für gut lesbare Vorlagen', 'Low cost; enough for clear originals'), standard: L('Genauer bei Handschrift und schwierigen Fotos; kostet mehr', 'More accurate with handwriting and difficult photos; costs more'), profi: L('Am genauesten und am teuersten', 'Most accurate and most expensive') };
  /* Wer liest und wie gründlich: eingeklappt hinter einer Zeile, die die Wahl nennt. Was eine Wahl bedeutet, sagt ihr Hinweis. */
  const wahl = `<details class="mehr" id="scan-mehr" ${Z.scanMehr ? 'open' : ''}><summary>${I('sparkle')}<span>${an === 'mistral' ? 'Mistral + Claude' : 'Claude'} · ${esc(L(STUFEN[st].name[0], STUFEN[st].name[1]))}</span></summary>
   <div class="scan-wahl">${[['anthropic', 'Claude'], ['mistral', 'Mistral (EU)']].map(([a, t]) => `<button class="chip" data-a="scan-anbieter" data-w="${a}" aria-pressed="${an === a}" title="${esc(tip[a])}">${esc(t)}</button>`).join('')}</div>
   <div class="scan-wahl">${Object.entries(STUFEN).map(([k, x]) => `<button class="chip" data-a="scan-stufe" data-w="${k}" aria-pressed="${st === k}" title="${esc(tip[k] || '')}">${esc(L(x.name[0], x.name[1]))}</button>`).join('')}</div></details>`;
  if (!n) return `<div class="zwei-gross"><button class="knopf hell gross" style="--kc:${WF.koralle}" data-a="scan-kamera">${kfeld('camera')}${L('Kamera', 'Camera')}</button><button class="knopf hell gross" style="--kc:${WF.violett}" data-a="scan-datei" title="${L('Fotos oder PDFs wählen; mehrere werden nacheinander gelesen', 'Choose photos or PDFs; several are read one after another')}">${kfeld('folder')}${L('Datei', 'File')}</button><button class="knopf hell gross" style="--kc:${WF.gelb}" data-a="scan-glas" title="${L('Ein fertiges Getränk fotografieren; Claude schlägt ein Rezept dazu vor', 'Take a picture of a finished drink; Claude suggests a recipe for it')}">${kfeld('drinks')}${L('Vom Glas', 'From the glass')}</button></div>${wahl}`;
  const weg = rund('scan-neu', 'x', n === 1 ? L('Andere Datei', 'Other file') : L('Andere Dateien', 'Other files'));
  if (n === 1) { const v = sc.v, d = sc.dateien[0];
    if (fundeZumEntscheiden(v.liste).length && !sc.entschieden) return `<div class="scan-fund" data-ki-halt><div class="fund-bilder ${sc.gross ? 'gross' : ''}" data-a="fund-gross" role="button" tabindex="0" aria-label="${L('Fundstellen größer oder kleiner zeigen', 'Show the marked passages larger or smaller')}">${v.marken.map((m) => `<img src="${esc(m.bild)}" alt="${esc(fundName(v.liste, sprache()))}, ${L('Seite', 'page')} ${m.seite}">`).join('')}<span class="fund-name">${I('schild')}${esc(fundName(v.liste, sprache()))}</span></div>
      <div class="reihe"><button class="knopf gross" data-a="scan-raus" title="${L('Die markierten Stellen gehen nicht mit an die KI; die Datei bleibt, wie sie ist', 'The marked passages are not sent to the AI; the file stays as it is')}">${I('check')}${L('Entfernen', 'Remove')}</button><button class="knopf hell gross" data-a="scan-rein" title="${L('Die Seiten gehen so an die KI, wie sie sind', 'The pages go to the AI as they are')}">${L('Drin lassen', 'Keep')}</button>${weg}</div></div>`;
    return `<div class="scan-vor" title="${esc(d.name || '')}">${v.bilder.slice(0, 6).map((b) => `<img src="${esc(b)}" alt="">`).join('')}${v.bilder.length > 6 ? `<span>+${v.bilder.length - 6}</span>` : ''}</div>
     <div class="reihe"><button class="knopf gross" data-a="scan-senden" title="${esc(wasGehtHinaus(v, sc.glas ? 'anthropic' : an, sprache()))}">${I(sc.glas ? 'drinks' : 'scan')}<span>${sc.glas ? L('Rezept vorschlagen', 'Suggest a recipe') : L('Getränk lesen', 'Read drink')}</span><small id="scan-was">${esc(wohinKurz(v, sc.glas ? 'anthropic' : an, sprache()))}</small></button>${rund('scan-pruefen', 'schild', L('Datei gründlich prüfen (im Gerät, auch Text im Bild)', 'Check the file thoroughly (on this device, including text in the picture)'))}${weg}</div>${wahl}`; }
  const lang = L('Je Foto geht die verkleinerte Fassung ohne Aufnahmedaten hinaus, je PDF die gereinigten Seitenbilder (höchstens 10 Seiten). Versteckter Text geht nicht mit. Jede gelesene Datei wird gleich eingetragen; vorher kommt der jetzige Stand in den Tresor.', 'Per photo the reduced version without capture data is sent, per PDF the cleaned page images (10 pages at most). Hidden text is not sent. Each file that was read is added right away; before that the current state goes into the vault.');
  return `<p class="scan-liste" title="${esc(sc.dateien.map((d) => d.name).join(', '))}">${sc.dateien.slice(0, 4).map((d) => esc(d.name)).join(' · ')}${n > 4 ? ' …' : ''}</p>
   <div class="reihe"><button class="knopf gross" data-a="scan-senden" title="${esc(lang)}">${I('scan')}<span>${fuelle(L('{0} Dateien lesen', 'Read {0} files'), n)}</span><small id="scan-was">${an === 'mistral' ? L('Mistral, dann Anthropic', 'Mistral, then Anthropic') : 'Anthropic'}</small></button>${weg}</div>${wahl}`;
}
async function scanGewaehlt(dateien) {
  dateien = dateien.filter((d) => istPdf(d) || istBild(d)); if (!dateien.length) return melde(L('Bitte Fotos oder PDFs wählen.', 'Please choose photos or PDFs.'));
  Z.scan = { dateien, v: null, entschieden: '', gross: false, glas: !!Z.glasWahl && dateien.length === 1 && istBild(dateien[0]) }; Z.glasWahl = false;   /* „Vom Glas“: ein Foto eines fertigen Getränks */
  if (dateien.length === 1) { try { Z.scan.v = await W.mit(L('Datei wird vorbereitet …', 'Preparing the file …'), (w) => vorbereiten(dateien[0], { sprache: sprache(), fortschritt: (i, n) => { w.anteil(n ? (i - 1) / n : null); w.text(fuelle(L('Seite {0} von {1} wird gezeichnet …', 'Drawing page {0} of {1} …'), i, n)); } })); } catch (f) { Z.scan = null; melde(f.message); } }
  neuBlatt('scan');
}
/* Aus dem gelesenen Rezept wird ein Getränk: Alkohol aus den Zutaten erkannt, Kategorie aus der Antwort oder nach dem Alkohol. */
function getraenkAusRezept(r) {
  const alk = G.alkoholBefund({ ings: r.ings }).alkohol;
  return { name: r.name, servings: r.servings || 1, prepTime: r.prepTime || null, ings: r.ings.map((z) => ({ amt: z.amt, unit: z.unit, name: z.note ? `${z.name} (${z.note})` : z.name })), steps: r.steps, alcohol: alk, cat: r.cat || (alk ? 'ckt' : (katOffen() || 'mock')), img: r.img || '', notes: (r.flavors || []).join(', ') };
}
const getraenkAusScan = (roh, bild) => getraenkAusRezept(rezeptAusScan(roh, { kategorien: scanKats(), bild, sprache: sprache() }));
/* ── Web-Import (Kern: import/web.mjs). Direkt von der Seite, ohne Dienst dazwischen; im Browser hilft sonst Kopieren und Einfügen. ── */
function webInhalt() {
  const w = Z.web || (Z.web = { adresse: '', text: '', stand: '', seitentext: '' });
  const einfuegen = w.stand === 'gesperrt' || w.stand === 'einfuegen', tE = L('Seitentext einfügen statt Adresse', 'Paste page text instead of an address'), tH = L('Getränk von dieser Adresse holen (ohne KI, direkt von der Seite)', 'Get the drink from this address (without AI, straight from the page)');
  const feld = `<form id="webform" class="webzeile">${I('welt')}<input id="web-adresse" name="u" inputmode="url" value="${esc(w.adresse)}" placeholder="https://…" aria-label="${L('Adresse der Seite', 'Address of the page')}" autocomplete="off" autocapitalize="off" enterkeyhint="go">${einfuegen ? '' : `<button type="button" class="feldknopf" data-a="web-einfuegen" aria-label="${tE}" title="${tE}">${I('datei')}</button>`}<button type="button" class="feldknopf akz" data-a="web-holen" aria-label="${L('Getränk holen', 'Get drink')}" title="${tH}">${I('right')}</button></form>`;
  if (w.stand === 'ohneDaten') { const k = fuerKi(w.seitentext, sprache());
    return feld + `<p class="scan-was" id="web-ohne">${L('Keine Rezeptdaten auf der Seite', 'No recipe data on the page')}</p>
     <div class="reihe"><button class="knopf gross" data-a="web-mit-ki" title="${esc(k.satz)}">${I('sparkle')}<span>${L('Mit Claude lesen', 'Read with Claude')}</span><small id="web-was">Anthropic · ${fuelle(L('{0} Zeichen', '{0} characters'), k.text.length)}</small></button><button class="knopf hell gross" data-a="web-ohne-ki" title="${L('Erkennt die Überschriften „Zutaten“ und „Zubereitung“', 'Recognises the headings “Ingredients” and “Method”')}">${L('Ohne KI', 'Without AI')}</button></div>`; }
  return feld
    + (w.stand === 'gesperrt' ? `<p class="scan-was" id="web-gesperrt"><span>${L('Die Seite lässt sich nicht direkt lesen: öffnen, alles kopieren, hier einfügen', 'The page cannot be read directly: open it, copy everything, paste here')}</span><a class="rund" href="${esc(w.adresse)}" target="_blank" rel="noopener noreferrer" aria-label="${L('Seite öffnen', 'Open page')}" title="${L('Seite öffnen', 'Open page')}">${I('link')}</a></p>` : '')
    + (einfuegen ? `<textarea class="feld" id="web-text" rows="4" placeholder="${L('Seitentext einfügen', 'Paste the page text')}" aria-label="${L('Eingefügter Seitentext', 'Pasted page text')}">${esc(w.text)}</textarea><button class="knopf gross" data-a="web-eingefuegt">${I('check')}${L('Lesen', 'Read')}</button>` : '');
}
function webLesen() { const w = Z.web; if (!w) return; const a = $('#web-adresse'), t = $('#web-text'); if (a) w.adresse = a.value; if (t) w.text = t.value; }
async function webHolen() {
  const w = Z.web; if (!w) return; webLesen(); const a = webAdresse(w.adresse);
  if (!a) return melde(L('Bitte eine Web-Adresse eintragen.', 'Please enter a web address.'));
  w.adresse = a; w.stand = '';
  try { webAuswerten(await W.mit(L('Seite wird gelesen …', 'Reading the page …'), () => holeSeite(a, { sprache: sprache() }))); }
  catch (f) { if (f.gesperrt) { w.stand = 'gesperrt'; neuBlatt('web'); const t = $('#web-text'); if (t) t.focus(); } else melde(f.message); }
}
function webAuswerten(roh) {
  const w = Z.web, e = ausEingefuegtem(roh, webAdresse(w.adresse), { kategorien: scanKats() });
  if (e.rezept) return webInsFormular(e.rezept, L('Aus den Rezeptdaten der Seite gelesen. Bitte prüfen.', 'Read from the recipe data of the page. Please check.'));
  if (!e.text) return melde(L('Bitte zuerst etwas einfügen.', 'Please paste something first.'));
  w.seitentext = e.text; w.stand = 'ohneDaten'; neuBlatt('web');
}
async function webInsFormular(r, hinweis) {
  let img = '';
  if (r.bildAdresse) { const b = await W.mit(L('Bild der Seite wird geholt …', 'Getting the picture of the page …'), () => holeBild(r.bildAdresse)); if (b) { try { img = await bildAusDatei(b); } catch (e) { img = ''; } } }
  const quelle = r.source || webAdresse((Z.web && Z.web.adresse) || '') || '';
  Z.web = null; editor({ ...getraenkAusRezept({ ...r, img }), hinweis: hinweis + (r.bildAdresse && !img ? ' ' + L('Das Bild ließ sich nicht übernehmen.', 'The picture could not be taken over.') : '') }, true); Z.fenster.quelle = quelle;
}
async function webMitKi() {
  const w = Z.web; if (!w || !w.seitentext) return;
  await schlLaden(); if (!SK.anthropic) return schluesselFenster('anthropic', 'web');
  const stellen = await kiAnweisungen(fuerKi(w.seitentext, sprache()).text);
  if (stellen.length && !(await befehlFrage(stellen))) return neuBlatt('web');
  Z.fenster = null; zeichne();
  try { const kats = scanKats(), roh = await W.mit(L('Claude liest die Seite …', 'Claude is reading the page …'), () => mitKi(w.seitentext, { schluessel: SK.anthropic, stufe: E.scan.stufe, kategorien: kats, sprache: sprache() }));
    await webInsFormular({ ...rezeptAusScan(roh, { kategorien: kats, sprache: sprache() }), source: webAdresse(w.adresse) || '' }, L('Von Claude gelesen. Bitte prüfen.', 'Read by Claude. Please check.')); }
  catch (f) { melde(f.message); neuBlatt('web'); }
}
async function scanSenden() {
  const sc = Z.scan; if (!sc || !sc.dateien.length) return;
  await schlLaden();
  if (!SK.anthropic) return schluesselFenster('anthropic', 'scan');
  if (E.scan.anbieter === 'mistral' && !SK.mistral && !sc.glas) return schluesselFenster('mistral', 'scan');   /* „Vom Glas“ geht immer nur an Claude */
  const opt = { anbieter: E.scan.anbieter, stufe: E.scan.stufe, schluessel: SK, kategorien: scanKats(), sprache: sprache() }, n = sc.dateien.length;
  Z.fenster = null; zeichne();
  if (n === 1) {
    try {
      const roh = await W.mit(sc.glas ? L('Claude sieht sich das Getränk an …', 'Claude is looking at the drink …') : L('Getränk wird gelesen …', 'Reading the drink …'), (w) => erkennen(sc.v, { ...opt, vomTeller: !!sc.glas, fortschritt: (t) => w.text(t), beiAnweisung: befehlFrage })), g = getraenkAusScan(roh, sc.v.store);
      Z.scan = null; editor({ ...g, hinweis: sc.glas ? L('Ein Vorschlag. Bitte prüfen.', 'A suggestion. Please check.') : L('Gelesen. Bitte prüfen.', 'Read. Please check.') }, true); Z.fenster.kiEntfernt = sc.v.liste.filter((e) => e.grund === 'meta' || sc.v.zugedeckt); Z.fenster.ausScan = true;
    } catch (f) { if (!f.abgebrochen) melde(f.message); neuBlatt('scan'); }
    return;
  }
  /* Stapel: versteckter Text geht nie mit (ohne Rückfrage, am Getränk vermerkt); ein Befehl an eine KI im gelesenen Text → die Datei wird nicht gesendet. */
  await tresorAuto(L('vor dem Foto-Scan', 'before the photo scan'));
  const fehler = [], vorStapel = { getraenke: [...A.getraenke] }; let ok = 0, entfernt = 0;
  await W.mit(L('Dateien werden gelesen …', 'Reading the files …'), async (w) => {
    for (let i = 0; i < n; i++) { const d = sc.dateien[i]; w.anteil(i / n); w.text(fuelle(L('Datei {0} von {1}: {2}', 'File {0} of {1}: {2}'), i + 1, n, d.name));
      try {
        const v = await vorbereiten(d, { sprache: sprache() });
        const g = getraenkAusScan(await erkennen(v, { ...opt, beiAnweisung: async () => false }), v.store), r = G.getraenkNormalisieren({ ...g, ings: g.ings.map((z, x) => ({ id: x, ck: false, note: '', ...z })), steps: g.steps.map((s, x) => ({ id: x, txt: s.txt })), id: A.getraenke.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1, created: Date.now(), modified: Date.now(), uid: G.neueUid(A.knoten) });
        if (v.liste.length) vermerken(r, v.liste, 'scan'); entfernt += fundeZumEntscheiden(v.liste).length;
        A.getraenke.unshift(r); ok++;
      } catch (f) { fehler.push([d.name, f.abgebrochen ? L('Befehl an eine KI im Text. Nicht gesendet.', 'Instruction to an AI in the text. Not sent.') : f.message]); if (f.schluesselAbgelehnt || f.keinSchluessel) break; }
    }
  });
  sichern(); Z.scan = null; Z.view = 'start'; Z.kat = 'all'; Z.suche = '';
  if (fehler.length) Z.fenster = { titel: L('Nicht gelesen', 'Not read'), html: `<ul class="ki-liste" id="scan-fehler">${fehler.map(([name, grund]) => `<li><b>${esc(name)}</b><br>${esc(grund)}</li>`).join('')}</ul>` };
  melde(fuelle(L('{0} von {1} gelesen', '{0} of {1} read'), ok, n) + (entfernt ? ' · ' + fuelle(L('{0} versteckt entfernt', '{0} hidden removed'), entfernt) : ''));
  if (!fehler.length) doppelNach(vorStapel);
}
/* ── Beispiele ── Welche Pakete es gibt, sagt die Ausgabe (Küchen-Kern: ausgaben/<name>/ausgabe.json + KATALOG.json). */
const AUSGABE = 'mixarium-voll'; // die Web-Fassung; die Store-Fassung wird beim Bauen der App mit `mixarium-store` erzeugt
let ausgabeZusage = null;
const ausgabeLaden = () => ausgabeZusage || (ausgabeZusage = fetch(`../ausgaben/${AUSGABE}/ausgabe.json`).then((r) => r.json()).catch((e) => { ausgabeZusage = null; throw e; }));
/* Der Katalog (Klaus 07.12.2026, Schritt 3.3): in der APK und unter Windows zuerst von der öffentlichen Adresse, damit neue Pakete ohne neue
   App ankommen; ohne Netz der im Paket. Im Browser ist beides dasselbe. */
let katalog = null;
const katalogBasen = (a) => { const w = a.teilen && a.teilen.webAdresse; let fern = ''; try { fern = imPaket() && w ? new URL('../beispiele/', w).href : ''; } catch (e) { fern = ''; } return [...new Set([fern, '../beispiele/'].filter(Boolean))]; };
async function katalogHolen(a) {
  for (const b of katalogBasen(a)) { try { const r = await fetch(b + 'KATALOG.json', { cache: 'no-cache' }); if (r.ok) { const k = await r.json(); if (k && Array.isArray(k.pakete)) return { ...k, basis: b }; } } catch (e) { /* die nächste Quelle */ } }
  throw new Error('kein Katalog');
}
async function paketeLaden() {
  const a = await ausgabeLaden(); const k = katalog || (katalog = await katalogHolen(a));
  return (k.pakete || []).filter((p) => (a.beispiele.includes(p.id) || (p.fuer && p.fuer.includes(a.name))) && (!p.fuer || p.fuer.includes(a.name)) && (a.alkoholErlaubt || !p.alkohol) && p.art === 'rezepte');
}
const paketAdresse = (p) => ((katalog && katalog.basis) || '../beispiele/') + p.datei;
async function beispieleFenster() {
  Z.fenster = { titel: L('Beispiele laden', 'Load examples'), html: `<p class="ftext">${L('Pakete werden gesucht …', 'Looking for packages …')}</p>` }; zeichne();
  let ps = [];
  try { ps = await W.mit(L('Pakete werden gesucht …', 'Looking for packages …'), paketeLaden); } catch (e) { Z.fenster.html = `<p class="ftext">${L('Die Paketliste ließ sich nicht laden. Bist du online?', 'The package list could not be loaded. Are you online?')}</p>`; return zeichne(); }
  Z.pakete = ps;
  const zeigbar = ps.filter((p) => !(p.alkohol && ohneAlk())), versteckt = ps.length - zeigbar.length;
  Z.fenster.html = `${zeigbar.map((p) => `<button class="slot" data-paket="${esc(p.id)}" title="${L('Wird erst beim Antippen geladen; in den Einstellungen wieder löschbar', 'Loads only when tapped; can be deleted again in the settings')}"><span class="mitte"><strong>${esc(p.titel)}</strong><small>${(p.bytes / 1048576).toFixed(1).replace('.', sprache() === 'de' ? ',' : '.')} MB${p.alkohol ? ' · ' + L('mit Alkohol', 'with alcohol') : ' · ' + L('ohne Alkohol', 'alcohol-free')}</small></span>${I('download')}</button>`).join('') || `<p class="leer">${L('Zurzeit gibt es kein Paket für diese Einstellung.', 'There is no package for this setting at the moment.')}</p>`}${versteckt ? `<p class="hinweis">${I('noalc')}${fuelle(L('„Ohne Alkohol“ ist an: {0} Paket mit Alkohol wird nicht angeboten.', '“Alcohol-free” is on: {0} package with alcohol is not offered.'), versteckt)}</p>` : ''}`;
  zeichne();
}
async function paketEinspielen(id) {
  const p = (Z.pakete || []).find((x) => x.id === id); if (!p) return;
  Z.fenster.html = `<p class="ftext">${L('Paket wird geladen …', 'Loading package …')}</p>`; zeichne();
  try {
    const roh = await W.mit(fuelle(L('„{0}“ wird geladen …', 'Loading “{0}” …'), p.titel), async (w) => { const ant = await fetch(paketAdresse(p)); if (!ant.ok) throw new Error(String(ant.status)); const b = await bytesMitAnteil(ant, (a) => w.anteil(a));
      if (p.sha256 && [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join('') !== p.sha256) throw Object.assign(new Error('Prüfsumme'), { kaputt: true });   /* ein Paket von der öffentlichen Adresse wird geprüft wie eins im Paket */
      return new TextDecoder().decode(b); });
    const vorPaket = { getraenke: A.getraenke }, e = G.beispielPaketEinspielen(A, roh, p.id, { knoten: A.knoten });
    A = { ...A, ...e.sammlung }; sichern(); Z.fenster = null; Z.view = 'start'; Z.kat = 'all';
    melde(e.neu.length ? fuelle(L('+{0} Getränke', '+{0} drinks'), e.neu.length) : L('Schon in deiner Sammlung', 'Already in your collection'));
    if (e.neu.length) doppelNach(vorPaket);
  } catch (err) { Z.fenster = Z.fenster || { titel: L('Beispiele laden', 'Load examples'), html: '' }; Z.fenster.html = `<p class="ftext">${err && err.kaputt ? L('Das Paket ist beschädigt und wurde nicht eingelesen.', 'The package is damaged and was not imported.') : L('Das Paket ließ sich nicht laden.', 'The package could not be loaded.')}</p>`; zeichne(); }
}
function beispieleWeg() {
  const p = G.beispielePruefen(A);
  if (!p.unveraendert.length && !p.veraendert.length) return melde(L('Es sind keine Beispiele in deiner Sammlung.', 'There are no examples in your collection.'));
  const text = fuelle(L('{0} Beispiele werden gelöscht.', '{0} examples will be deleted.'), p.unveraendert.length) + (p.veraendert.length ? ' ' + fuelle(L('{0} hast du verändert ({1}). Sie bleiben stehen und gehören jetzt dir.', 'You changed {0} ({1}). They stay and are yours now.'), p.veraendert.length, p.veraendert.map((r) => esc(r.name)).join(', ')) : '');
  frage(L('Alle Beispiele löschen', 'Delete all examples'), text, L('Löschen', 'Delete'), async () => { await tresorAuto(L('vor „Beispiele löschen“', 'before deleting examples')); const e = G.beispieleLoeschen(A, {}); A = { ...A, ...e.sammlung }; sichern(); Z.fenster = null; Z.view = 'start'; Z.uid = null; melde(fuelle(L('−{0} Beispiele', '−{0} examples'), e.entfernt.length)); }, true);
}

/* ── Bild-Blatt (wie im Rezeptbuch): ganzes Bild, Ausschnitt, ersetzen, KI-Bild, Gratis-Foto. Gelöscht wird ein Bild hier nicht. */
/* Klaus 27.11.: eine Kategorie aus der Leiste heraus umbenennen oder ALLE ihre Getränke auf einmal in eine andere (auch eine neue)
   Kategorie legen – statt jedes Getränk einzeln umzustellen. Ein Ordner bleibt dabei, wo er ist. */
function katBearbeiten(id) {
  const alle = K.alleKategorien(A.getraenke, A.kategorien), c = alle.find((k) => k.id === id); if (!c) return;
  const n = A.getraenke.filter((r) => istInhalt(r) && katVonRezept(r) === id).length, name = katText(c), ziele = alle.filter((k) => k.art !== 'ohne' && k.id !== id);
  const ziel = (k) => `<button class="ezeile" data-a="kat-alle-ziel" data-kid="${esc(id)}" data-ziel="${esc(k ? k.id : '')}">${k ? `<span class="kat-zeichen">${katSticker(k)}</span>` : I('frage')}<span><b>${esc(k ? katText(k) : L('ohne Kategorie', 'no category'))}</b></span>${I('right')}</button>`;
  Z.fenster = { titel: name, html: `${c.art === 'ohne' ? '' : `<h3 class="eh">${L('Umbenennen', 'Rename')}</h3><form id="katumform" class="webzeile" data-kid="${esc(id)}">${I('pencil')}<input name="n" value="${esc(name)}" aria-label="${L('Neuer Name', 'New name')}" autocomplete="off" enterkeyhint="done"><button class="feldknopf akz" aria-label="${L('Speichern', 'Save')}" title="${L('Speichern', 'Save')}">${I('check')}</button></form>`}
   ${n ? `<h3 class="eh">${esc(fuelle(L('Alle {0} Getränke verschieben nach …', 'Move all {0} drinks to …'), n))}</h3><div class="eliste" id="kat-alle-ziele">${ziele.map(ziel).join('')}${c.art === 'ohne' ? '' : ziel(null)}</div>
   <form id="katalleform" class="webzeile" data-kid="${esc(id)}" style="margin-top:10px">${I('plus')}<input name="n" placeholder="${L('Neue Kategorie anlegen und alle dorthin', 'Create a new category and move all there')}" aria-label="${L('Neue Kategorie', 'New category')}" autocomplete="off" enterkeyhint="done"><button class="feldknopf akz" aria-label="${L('Anlegen und verschieben', 'Create and move')}" title="${L('Anlegen und verschieben', 'Create and move')}">${I('check')}</button></form>` : ''}` };
  zeichne();
}
function katAlleVerschieben(id, ziel) {
  const vorher = A.getraenke.map((r) => ({ uid: r.uid, cat: r.cat })); let n = 0;
  for (const r of A.getraenke) if (istInhalt(r) && katVonRezept(r) === id) { r.cat = ziel; r.modified = Date.now(); n++; }
  if (Z.kat === id) Z.kat = ziel || KAT_OHNE;   /* die Leiste folgt den Getränken */
  sichern(); Z.fenster = null; zeichne();
  melde(fuelle(L('{0} Getränke zugeordnet', '{0} drinks assigned'), n), L('Rückgängig', 'Undo'), () => { const m = new Map(vorher.map((x) => [x.uid, x.cat])); for (const r of A.getraenke) if (m.has(r.uid)) r.cat = m.get(r.uid); sichern(); zeichne(); });
}
function bildBlatt() {
  const r = getr(Z.uid); if (!r) return;
  const z = (akt, i, t, w) => `<button class="ezeile" data-a="${akt}">${I(i)}<span><b>${t}</b><small>${w}</small></span>${I('right')}</button>`;
  Z.fenster = { titel: sicht(r).name, html: `${r.img ? `<button class="bb-bild" data-a="bildvoll" aria-label="${L('Ganzes Bild im Vollbild', 'Whole picture full screen')}"><img src="${esc(r.img)}" alt=""></button>` : `<p class="ftext">${L('Dieses Getränk hat noch kein Bild.', 'This drink has no picture yet.')}</p>`}
   <div class="eliste">${r.img ? z('bildvoll', 'full', L('Ganzes Bild', 'Whole picture'), L('im Vollbild ansehen', 'view full screen')) + z('ausschnitt', 'crop', L('Ausschnitt anpassen', 'Adjust section'), L('verschieben, was auf Karte und Kopfbild zu sehen ist', 'move what shows on card and header')) : ''}${z('bild-datei', 'camera', r.img ? L('Bild ersetzen', 'Replace picture') : L('Bild einfügen', 'Add picture'), L('Foto aufnehmen oder Datei wählen', 'Take a photo or choose a file'))}${z('ki-bild', 'sparkle', L('Bild von der KI erzeugen', 'Create picture with AI'), 'OpenAI, ' + L(KOSTEN.de, KOSTEN.en))}${z('gratis-bild', 'image', L('Foto über Pollinations', 'Photo via Pollinations'), SK.pollinations ? L('mit deinem Pollinations-Schlüssel', 'with your Pollinations key') : L('braucht einen eigenen Pollinations-Schlüssel', 'needs your own Pollinations key'))}</div>
   <input type="file" id="bbdatei" accept="image/*" hidden>` };
  zeichne();
}
function ausschnittFenster() {
  const r = getr(Z.uid), c = r.imgCrop || {}, x = Number(c.x) >= 0 ? Number(c.x) : 50, y = Number(c.y) >= 0 ? Number(c.y) : 50;
  Z.fenster = { titel: L('Ausschnitt anpassen', 'Adjust section'), html: `<div class="as-vor"><img id="asbild" src="${esc(r.img)}" alt="" style="object-position:${x}% ${y}%"></div><div class="felder"><label>${L('nach links / rechts', 'left / right')}<input type="range" id="asx" min="0" max="100" value="${x}"></label><label>${L('nach oben / unten', 'up / down')}<input type="range" id="asy" min="0" max="100" value="${y}"></label></div><div class="reihe ende"><button class="knopf hell" data-a="bildblatt">${L('Zurück', 'Back')}</button><button class="knopf" data-a="ausschnitt-ok">${I('check')}${L('Übernehmen', 'Apply')}</button></div>` };
  zeichne();
}
/* Klaus 28.11. (wie Mein Rezeptbuch 0.20.0): vier Ecken auf das Blatt, Perspektive gerade ziehen, Helligkeit, Kontrast, Farbe, Schärfe –
   ohne Modell. Fenster und Rechnung kommen aus dem Kern (oberflaeche/blatt-fenster.mjs); es hat einen eigenen Ort, den zeichne() nicht anfasst. */
const blattTexte = () => ({ titel: L('Gerade ziehen & verbessern', 'Straighten & enhance'), schliessen: L('Schließen', 'Close'), ecken: L('Ecken', 'Corners'), ergebnis: L('Ergebnis', 'Result'),
  ecke: L('Ecke', 'Corner'), automatisch: L('Ecken finden', 'Find corners'), ganz: L('Ganzes Bild', 'Whole picture'), drehen: L('Drehen', 'Rotate'),
  hell: L('Helligkeit', 'Brightness'), kontrast: L('Kontrast', 'Contrast'), farbe: L('Farbe', 'Colour'), schaerfe: L('Schärfe', 'Sharpness'), zuruecksetzen: L('Zurücksetzen', 'Reset'),
  uebernehmen: L('Übernehmen', 'Apply'), abbrechen: L('Abbrechen', 'Cancel'), gefunden: L('Blatt gefunden – die Ecken bitte kurz prüfen.', 'Page found – please check the corners.'),
  nichtGefunden: L('Kein Blatt sicher erkannt – die Ecken selbst auf die Blattecken ziehen.', 'No page detected for sure – drag the corners onto the page yourself.'), hand: L('Ecken von Hand gesetzt.', 'Corners set by hand.') });
function blattOeffnen(uid) {
  const r = getr(uid); if (!r || !r.img) return;
  let ort = document.getElementById('bt-ort'); if (!ort) { ort = document.createElement('div'); ort.id = 'bt-ort'; document.body.appendChild(ort); }
  blattFenster({ ort, adresse: r.img, ic: I, t: blattTexte(), zu: () => {}, fertig: (neu) => { const alt = { img: r.img, imgCrop: r.imgCrop }; bildSetzen(neu, uid); zeichne();
    melde(L('Bild gerade gezogen und verbessert', 'Picture straightened and enhanced'), L('Rückgängig', 'Undo'), () => { Object.assign(r, alt); sichern(); zeichne(); }); } });
}
function bildSetzen(img, uid = Z.uid) { const r = getr(uid); if (!r) return; const gem = gemVorher(r); r.img = img; r.imgCrop = { x: 50, y: 50, scale: 1 }; r.modified = Date.now(); sichern(); geteiltesGeaendert(gem); }
/* Klaus 26.11.: „Der Ladebalken hat nichts angezeigt … kreisende Punkte wären besser … eine simulierte Prozentzahl, die am Ende auf 100
   springt.“ Eine kleine Pille oben in der Mitte, außerhalb der Seite (sie bleibt stehen, wenn man woanders hingeht): drei kreisende
   Punkte, der Text und eine Prozentzahl, die sich der erwarteten Dauer entsprechend 95 % nähert und mit dem fertigen Bild auf 100 % springt.
   Die Zahl ist geschätzt, nicht gemessen – die Bild-Dienste melden keinen Fortschritt. */
const bildArbeit = (() => {
  let el = null, uhr = null, start = 0, tau = 8, text = '';
  const bau = () => { if (el && el.isConnected) return; el = document.createElement('div'); el.id = 'bild-arbeit'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); el.innerHTML = '<span class="ba-punkte" aria-hidden="true"><i></i><i></i><i></i></span><span class="ba-text"></span><b class="ba-zahl"></b>'; document.body.appendChild(el); };
  const zeig = (p) => { if (!el) return; el.querySelector('.ba-text').textContent = text; el.querySelector('.ba-zahl').textContent = p + ' %'; };
  const tick = () => { const t = (Date.now() - start) / 1000; zeig(Math.min(95, Math.round(95 * (1 - Math.exp(-t / tau))))); };
  return {
    start(t, sekunden = 20) { bau(); text = t; start = Date.now(); tau = Math.max(2, sekunden / 2.3); el.classList.remove('fertig'); el.classList.add('an'); clearInterval(uhr); tick(); uhr = setInterval(tick, 400); },
    text(t) { text = t; tick(); },
    fertig() { if (!el) return; clearInterval(uhr); zeig(100); el.classList.add('fertig'); setTimeout(() => { if (el && el.classList.contains('fertig')) el.classList.remove('an'); }, 900); },
    weg() { clearInterval(uhr); if (el) el.classList.remove('an', 'fertig'); },
  };
})();
async function bildErzeugen(gratis) {
  const r = getr(Z.uid); if (!r) return;
  let schluessel = '';
  if (!gratis) { schluessel = await S.hol('openai'); if (!schluessel) return schluesselFenster('openai', 'bild'); }
  else { schluessel = await S.hol('pollinations').catch(() => ''); SK.pollinations = schluessel; if (!schluessel) return schluesselFenster('pollinations', 'gratis'); }   /* Pollinations verlangt seit Ende 2026 einen eigenen Schlüssel (R1, Kern 0.27) */
  const frei = await ZU.bildFreigabe(sicht(r), gratis); if (!frei) return;   /* steht im Auftrag ein Befehl an eine KI, entscheidet erst der Mensch (neu/zusatz.mjs) */
  Z.fenster = null; zeichne();
  try {
    bildArbeit.start(gratis ? L('Foto entsteht', 'Photo in progress') : L('KI-Bild entsteht', 'AI picture in progress'), gratis ? 10 : 22);
    const img = await W.mit(gratis ? L('Gratis-Foto wird erzeugt …', 'Creating free photo …') : L('KI-Bild wird erzeugt (etwa 20 s) …', 'Creating AI picture (about 20 s) …'), async (w) => {
      const roh = gratis ? await gratisBild(frei, { art: 'getraenk', schluessel }) : await kiBild(schluessel, frei, { art: 'getraenk' });   // Getränke-Auftrag aus dem Kern (0.11)
      w.text(L('Bild wird gespeichert …', 'Saving the picture …')); return bildAusDatei(await (await fetch(roh)).blob()); });
    bildArbeit.fertig(); bildSetzen(img, r.uid); melde(L('Das neue Bild ist da.', 'The new picture is there.'));
  } catch (f) { const t = L('Das hat nicht geklappt: ', 'That did not work: ') + (f && f.message ? f.message : L('unbekannter Fehler', 'unknown error')); bildArbeit.weg(); if (gratis && f && f.schluessel) melde(t, L('Schlüssel', 'key'), () => schluesselFenster('pollinations', 'gratis')); else melde(t); }
}
/* ── Tresor (Küchen-Kern): bis zu 5 automatische und 10 benannte Stände im Gerät. Schützt vor Versehen; gegen das Leeren
   des Browsers schützt nur die Sicherung als Datei. Automatisch wird vor jedem Eingriff abgelegt, der viel ändert. */
const sicherungObjekt = () => JSON.parse(sicherungText());
async function tresorAuto(grund) { try { if (A.getraenke.some(G.istSichtbar)) await tr.ablegen(sicherungObjekt(), 'auto', grund); } catch (e) { /* der Tresor darf nie etwas aufhalten */ } }
async function tresorFenster() {
  const l = await tr.liste(), zeit = (ts) => new Date(ts).toLocaleString(sprache() === 'de' ? 'de-DE' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  Z.fenster = { titel: L('Tresor', 'Vault'), html: `<form id="trform" class="reihe" autocomplete="off"><input class="feld" name="name" style="flex:1;min-width:0" placeholder="${L('Name, z. B. vor dem Aufräumen', 'Name, e.g. before tidying')}"><button class="knopf" type="submit">${I('safe')}${L('Jetzt ablegen', 'Store now')}</button>${frag(L('Stände deiner Sammlung in diesem Gerät: bis zu 5 automatische (vor großen Änderungen) und 10 benannte. Gegen das Leeren des Browsers hilft nur die Sicherung als Datei.', 'States of your collection on this device: up to 5 automatic (before big changes) and 10 named. Only a backup file protects against clearing the browser.'))}</form>${l.map((x) => `<div class="slot"><span class="mitte"><strong>${esc(x.name)}</strong><small>${zeit(x.ts)} · ${x.anzahl === 1 ? L('1 Getränk', '1 drink') : fuelle(L('{0} Getränke', '{0} drinks'), x.anzahl)} · ${x.art === 'auto' ? L('automatisch', 'automatic') : L('benannt', 'named')}</small></span><button class="chip" data-a="tresor-holen" data-id="${esc(x.id)}">${L('Zurückholen', 'Restore')}</button><button class="rund klein" data-a="tresor-weg" data-id="${esc(x.id)}" aria-label="${L('Löschen', 'Delete')}">${I('trash')}</button></div>`).join('') || `<p class="leer">${L('Noch nichts im Tresor.', 'Nothing in the vault yet.')}</p>`}` };
  zeichne();
}
async function tresorHolen(id) {
  const s = await tr.hol(id); if (!s) return melde(L('Dieser Stand ist nicht mehr da.', 'This state is gone.'));
  frage(L('Stand zurückholen', 'Restore state'), fuelle(L('Deine jetzige Sammlung wird durch diesen Stand ersetzt ({0} Getränke). Der jetzige Stand wird vorher automatisch im Tresor abgelegt.', 'Your current collection is replaced by this state ({0} drinks). The current state is stored in the vault first.'), (s.recipes || []).length), L('Zurückholen', 'Restore'), async () => {
    await tresorAuto(L('vor dem Zurückholen', 'before restoring'));
    ersetzeSammlung(s); melde(L('Stand zurückgeholt.', 'State restored.')); zeichne(true);
  });
}
/* Ersetzen (Datei und „Zurückholen“ im Tresor, ein Weg): Getränke, Ordner, Karten und Anlässe kommen aus der Sicherung,
   Einkauf, Kategorien, Läden und Plan, wenn sie welche trägt (Einkauf: E1, Klaus 25.11., wie im Rezeptbuch). Einstellungen, Knoten und Schlüssel bleiben. Den Tresor legt der Aufrufer an. */
function ersetzeSammlung(s, buch = false) {
  const liste = E.abgleich ? { einkauf: A.einkauf, einkaufLaeden: A.einkaufLaeden } : null; if (ABG.siegel.buch !== undefined) ABG.siegel.buch = buch ? '' : 'ersetzt';   /* Abgleich: ein anderes Buch ist keine Löschung; beim Ersetzen fragt die App, bevor das andere Gerät es übernimmt. Die gemeinsame Einkaufsliste gehört zu keinem Buch. */
  const marke = buch ? (/^[0-9a-f]{16}$/.test(s.regal?.id) ? { id: s.regal.id, s: String(s.regal.s || '') } : null) : A.regal ? { ...A.regal, s: '' } : null;   /* gemeinsames Buch: die Marke steht im Buch; bei „Ersetzen“ gilt nicht als weggenommen, was die Datei nicht hat */
  A = { ...sammlungAus(s, A), ...liste }; if (marke) A.regal = marke; else delete A.regal; if (buch) ABG.ui?.geoeffnet();
  sichern(); Z.fenster = null; Z.view = 'start'; Z.uid = null; Z.kat = 'all';
}
/* Die Sammlung, die „Ersetzen“ aus einer Sicherung `s` macht – ohne sie anzuwenden (Paket J: ein Buch aus einer Datei, das offene bleibt). */
function sammlungAus(s, A) {
  const g = G.sicherungLesen(s, { knoten: A.knoten });
  const ein = !!s.einzeln;   /* ein einzelnes Getränk aus dem Tresor-Ordner: Karten, Anlässe und Kategorien bleiben, sonst löschte die Einzeldatei sie */
  A = { ...G.leereSammlung(A), getraenke: g.getraenke, ordner: g.ordner, karten: ein ? A.karten : g.karten, einkauf: Array.isArray(s.einkauf) ? s.einkauf : A.einkauf, anlaesse: Array.isArray(s.anlaesse) ? s.anlaesse : ein ? A.anlaesse : [], kategorien: A.kategorien, einstellungen: A.einstellungen, knoten: A.knoten };
  if (ein) { const f = G.katZustandZuKern({ ...(s.kategorienZustand || {}), neu: g.kategorien }), k = A.kategorien; A.kategorien = { ...k, eigene: [...k.eigene, ...f.eigene.filter((c) => !k.eigene.some((x) => x.id === c.id))], namen: { ...f.namen, ...k.namen } }; }
  else A.kategorien = G.katZustandZuKern({ ...(s.kategorienZustand || A.kategorien), neu: g.kategorien }); if (s.einkaufLaeden) A.einkaufLaeden = s.einkaufLaeden; if (s.plan && typeof s.plan === 'object') A.plan = s.plan;
  return A;
}

/* ── Sicherung ── Format wie die alte App (version 10), damit beide Richtungen gehen. */
function sicherungText(S = A) { return JSON.stringify({ version: G.SICHERUNG_VERSION, exported: new Date().toISOString(), app: 'Mein Mixarium ' + FASSUNG, knoten: S.knoten || undefined, recipes: S.getraenke, folders: S.ordner, menu: S.karten || [], kategorien: G.katListeFuerSicherung(S.kategorien), kategorienZustand: S.kategorien, einkauf: S.einkauf, einkaufLaeden: S.einkaufLaeden, plan: S.plan, anlaesse: S.anlaesse || [], regal: S.regal || undefined }); }   // kategorienZustand/einkaufLaeden: neu, die bisherige App übergeht sie
/* Eine Datei hinausgeben (Klaus 07.12.2026, wie Mein Rezeptbuch 0.24.0). Im Browser ein Download wie bisher; in der APK Androids
   Speichern-Dialog (Plugin AppDatei). „gespeichert“ steht nur da, wenn eine Datei liegt – vorher meldete die APK es auch ohne Datei. */
async function dateiGeben(name, inhalt, typ, gut) {
  const r = await dateiSpeichern(name, inhalt, typ);
  if (r.art === 'heruntergeladen') melde(gut);
  else if (r.art === 'gespeichert') melde(fuelle(L('Gespeichert: {0}', 'Saved: {0}'), r.ort));
  else if (r.art === 'abgebrochen') melde(L('Nicht gespeichert', 'Not saved'));
  else melde(fuelle(L('Speichern ging nicht: {0}', 'Saving failed: {0}'), r.text));
  return r;
}
async function dateiTeilenGeben(name, inhalt, typ, gut) {
  const r = await dateiTeilen(name, inhalt, typ, name);
  if (r.art === 'nicht-moeglich') { melde(L('Teilen geht hier nicht, die Datei wird gespeichert.', 'Sharing is not possible here; the file is saved instead.')); return dateiGeben(name, inhalt, typ, gut); }
  if (r.art === 'fehler') melde(fuelle(L('Teilen ging nicht: {0}', 'Sharing failed: {0}'), r.text));
  return r;
}
const kannTeilen = () => !!dateiBruecke() || !!navigator.canShare;
function sicherungName() { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `mein-mixarium-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}h${p(d.getMinutes())}.json`; }
function sichernDatei() { return dateiGeben(sicherungName(), sicherungText(), 'application/json', L('Sicherung gespeichert (Ordner „Downloads“).', 'Backup saved (Downloads folder).')); }
/* ── Tresor-Ordner (Klaus 07.12.2026, wie Mein Rezeptbuch 0.27.0): alles in ./tresor-ordner.mjs, erst bei Bedarf geladen (Lighthouse:
   im Startweg kostete er am Handy einen Punkt). Hier steht nur, was die Oberfläche ohne den Baustein wissen muss. ── */
const tresorMoeglich = () => { try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) || location.protocol === 'app:' || typeof window.showDirectoryPicker === 'function'; } catch (e) { return false; } };
let TT = null, ttLaedt = null;
const tresorTeilLaden = () => (ttLaedt = ttLaedt || import('./tresor-ordner.mjs').then((m) => (TT = m.tresorTeil({ bibAngebot: () => bibUi().then((u) => u.angebot()), L, I, esc, fuelle, melde, zeichne, einstSichern, frageP, W, G, kats, katVonRezept, ordWahl, sicht, katNameVon, ordnerVonRezept, sicherungText, dateiGewaehlt, FASSUNG, AUSGABE, sprache, get A() { return A; }, get E() { return E; }, get Z() { return Z; } }))).catch((f) => { ttLaedt = null; throw f; }));
const toBereit = () => !!(TT && TT.istBereit());
/* ── Bibliothek (Klaus 08.12.2026, wie Mein Rezeptbuch 0.30.0): die Getränkebücher als JSON im Tresor-Ordner, <Tresor>/Mein Mixarium/Bibliothek/
   <Buch>.json, aufklappbar in der Navi. Fenster und Ziehen in ./bibliothek.mjs, Dateiarbeit im Kern (oberflaeche/tresorordner.mjs). Beides lädt
   erst, wenn die Bibliothek aufgeklappt wird oder ein Buch offen ist (E.buch): der Start bleibt, wie er war. E.buch = { name, kopie, pruef },
   E.bibFolge die gezogene Reihenfolge (beides im Speicher DIESER App). ── */
const BIB = { ui: null, laedt: null, uhr: 0 };
function bibUi() {
  return (BIB.laedt = BIB.laedt || tresorTeilLaden().then((tt) => tt.bereit()).then(() => import('./bibliothek.mjs')).then((m) => {
    BIB.ui = m.bibliothek({ L, esc, ic: I, s: Z, mik: mikro, E: () => E, t: () => TT.t(), m: () => TT.m(), tresor: () => TT.bereit(), bereit: toBereit, stand: () => TT.stand(), klar: (w) => TT.klar(w), waehlen: () => TT.waehlen(), satz: () => TT.satz(),
      navNeu: () => zeichne(), fenster: (kopf, html) => { Z.flAuf = false; Z.fenster = { titel: L('Bibliothek', 'Library'), kopfHtml: kopf, html }; zeichne(); }   /* Leiste zu: sonst zeichnet der erste Tipp ins Fenster alles neu, und der getippte Name wäre weg */, fensterZu: () => { Z.fenster = null; zeichne(); }, melde, sichern: () => einstSichern(), W,
      groesse: (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'), regal: () => RG.ui, ohneMarke: () => { delete A.regal; }, text: (eigen) => sicherungText(eigen ? { ...A, regal: null } : A), leerText: bibLeerText,
      lies: (text) => G.sicherungLesen(JSON.parse(text), { knoten: A.knoten }), ersetzeBuch: (text) => { ersetzeSammlung(JSON.parse(text), true); zeichne(true); }, vorWechsel: () => ABG.ui?.vorWechsel(), umbenannt: (alt, neu) => ABG.ui?.umbenannt(alt, neu), eigenesBuch: () => { delete A.regal; if (ABG.siegel.buch !== undefined) { ABG.siegel.buch = ''; ABG.ui?.geoeffnet(); } },
      dazu: (text) => W.mit(L('Datei wird eingelesen …', 'Reading the file …'), () => einspielenDatei(text)).then(() => zeichne(true)), tresorAuto: () => tresorAuto(L('vor dem Öffnen eines Buchs', 'before opening a book')), anzahl: () => A.getraenke.filter(G.istSichtbar).length });
    Object.assign(TUN, BIB.ui.A); return BIB.ui;
  })).catch((f) => { BIB.laedt = null; throw f; });
}
/* Ein leeres Buch im Format dieser App (sicherungText ohne Getränke, Karten, Einkauf und Anlässe; die Kategorien bleiben). */
function bibLeerText() { return JSON.stringify({ version: G.SICHERUNG_VERSION, exported: new Date().toISOString(), app: 'Mein Mixarium ' + FASSUNG, knoten: A.knoten || undefined, recipes: [], folders: [], menu: [], kategorien: G.katListeFuerSicherung(A.kategorien), kategorienZustand: A.kategorien, einkauf: [], einkaufLaeden: A.einkaufLaeden, plan: null, anlaesse: [] }); }
/* Gebündelt: nach der letzten Änderung 10 s Ruhe, dann im Leerlauf. Beim Verlassen der App sofort (visibilitychange/pagehide in start()). */
function bibPlanen() { clearTimeout(BIB.uhr); BIB.uhr = setTimeout(() => (window.requestIdleCallback || ((f) => setTimeout(f, 50)))(() => bibUi().then((u) => u.speichern()).catch(() => {}), { timeout: 10000 }), 10000); }
/** Der Eintrag „Drucken“ in der Navi (Paket G, Klaus 08.12.2026: „Ein Klick drucken im Menü … direkt auf der ersten Seite“), aufgebaut wie
    „Bibliothek“. Getränk und Buch gehen über ihre vorhandenen Aktionen; Einkaufsliste und Getränkekarte über die Druckwege des Kerns
    (druckListe, druckMenuekarte) – die Karte druckte bisher nur über print() der Seite, und das ist in der APK stumm. ort: 'rail' | 'fl'. */
function druckNavi(ort) {
  const auf = !!Z.druckAuf, t = L('Drucken', 'Print'), kopf = `<button class="dr-kopf" data-a="druck-auf" aria-expanded="${auf}" ${ort === 'rail' && E.navZu ? `aria-label="${t}" title="${t}"` : ''}>${I('print')}<span>${t}</span>${I('up', 'dr-pf')}</button>`;
  if (!auf) return `<div class="druck druck-${ort}">${kopf}</div>`;
  const z = (a, i, text, mehr = '') => `<button class="dr-k" data-a="${a}" ${mehr}>${I(i)}<span>${esc(text)}</span></button>`;
  const r = (Z.view === 'getraenk' || Z.view === 'mix') && Z.uid ? getr(Z.uid) : null;
  const karten = (A.anlaesse || []).filter((x) => x.posten.some((p) => getr(p.uid))).sort((a, b) => (b.id === Z.anlass) - (a.id === Z.anlass));
  return `<div class="druck druck-${ort} auf" id="druck-${ort}">${kopf}<div class="dr-inhalt">`
    + (r ? z('gm-drucken', 'drinks', L('Dieses Getränk', 'This drink'), 'data-druck="getraenk"') : '')
    + z('buch', 'book', L('Getränkebuch als PDF', 'Drinks book as a PDF'), 'data-art="pdf" data-druck="buch"')
    + z('ek-drucken', 'cart', L('Einkaufsliste', 'Shopping list'), 'data-druck="einkauf"')
    + karten.map((x) => z('karte-drucken', 'plan', fuelle(L('Getränkekarte · {0}', 'Drinks list · {0}'), x.titel), `data-k="${x.id}" data-druck="karte"`)).join('')
    + `</div></div>`;
}
/** Der Eintrag „Bibliothek“ in der Navi, aufgeklappt mit den Büchern. ort: 'rail' (Seitenleiste) | 'fl' (fliegende Leiste). */
function bibNavi(ort) {
  const auf = !!Z.bibAuf, kopf = `<button class="bib-kopf" data-a="bib-auf" aria-expanded="${auf}" ${ort === 'rail' && E.navZu ? `aria-label="${L('Bibliothek', 'Library')}" title="${L('Bibliothek', 'Library')}"` : ''}>${I('bibliothek')}<span>${L('Bibliothek', 'Library')}</span>${I('up', 'bib-pf')}</button>`;
  if (!auf) return `<div class="bib bib-${ort}">${kopf}</div>`;
  if (!BIB.ui) bibUi().then(() => zeichne()).catch(() => {});
  return `<div class="bib bib-${ort} auf" id="bib-${ort}">${kopf}<div class="bib-inhalt">${BIB.ui ? BIB.ui.html() : '<p class="bib-satz">…</p>'}</div></div>`;
}
/* Die Zeilen in Einstellungen → Sichern. Bis der Baustein geladen ist, steht eine Zeile „…“ da; danach wird neu gezeichnet. */
function toZeilen(z) {
  if (TT) return TT.zeilen(z);
  tresorTeilLaden().then((t) => t.bereit()).then(() => { if (Z.view === 'mehr') zeichne(); }).catch(() => {});
  return `<div class="ezeile to-zeile" id="to-stand">${I('folder')}<span><b>${L('Tresor-Ordner', 'Vault folder')}</b><small>…</small></span></div>`;
}
/* Automatische Sicherung: nur wenn ein Ordner gewählt ist – sonst wird der Baustein gar nicht erst geladen. */
function tresorAutoPlanen(ms) { if (E.tresorOrdner) { tresorTeilLaden().then((t) => t.autoPlanen(ms)).catch(() => {}); setTimeout(() => (window.requestIdleCallback || ((f) => setTimeout(f, 50)))(() => bonsPruefen(), { timeout: 10000 }), (ms || 8000) + 500); } }
/* Quanto costa? (Klaus 07.12.2026): „1 neuer Bon“ – liegt in <Tresor>/Bons/ ein PDF oder .txt, das die App noch nicht gemeldet hat.
   Geprüft im Leerlauf nach dem Start und beim Zurückkommen in die App (höchstens alle 30 s), nur mit gewähltem Tresor-Ordner. */
let bonsZuletzt = 0;
async function bonsPruefen() {
  if (!E.tresorOrdner || Date.now() - bonsZuletzt < 30000) return; bonsZuletzt = Date.now();
  try { const t = await tresorTeilLaden().then((x) => x.bereit()); if (!t.kann || !t.bons || !toBereit()) return; const l = await t.bonListe(), alt = new Set(E.bonsGesehen || []), neu = l.filter((b) => !alt.has(b.name));
    E.bonsGesehen = l.map((b) => b.name).slice(0, 300); if (neu.length || alt.size !== E.bonsGesehen.length) einstSichern();
    if (neu.length) melde(neu.length === 1 ? L('1 neuer Bon', '1 new receipt') : fuelle(L('{0} neue Bons', '{0} new receipts'), neu.length), L('Ansehen', 'View'), () => kostenUi().then((k) => k.bonsFenster()).catch(() => {}));
  } catch (e) { /* nächstes Mal */ }
}
/* Klaus 24.11.: nach dem Wählen einer Datei die Wahl „Hinzufügen“ (wie bisher, vorne) oder „Ersetzen“. Beispielpakete fragen nicht.
   Paket J (Klaus 21.12.2026, wie Mein Rezeptbuch 0.36.0/0.37.0): eine Komplett-Sicherung kommt herein (Dateiwahl, „Öffnen mit“, Tresor-Liste) und ein
   Tresor-Ordner ist gewählt → zuerst „In die Bibliothek übernehmen“ (ein eigenes Buch, das offene bleibt, wie es ist) oder „Zu <Buch> dazunehmen“.
   „Ersetzen“ steht nur als kleiner Textlink darunter und führt in eine Rückfrage. Einzelne Getränke (`einzeln`), eine Datei ohne Getränke, Geräte
   ohne Tresor-Ordner und „Aus dem Tresor holen“ in den Ersten Schritten (`alt`) gehen den bisherigen Weg. Nirgends steht ein Dateiname mit „.json“. */
let dateiWahl = null, einEingang = null;
const ohneJson = (n) => String(n || '').replace(/\.json$/i, '');
async function dateiGewaehlt(datei, herkunft = '', alt = false) {
  let text, roh, n;
  try { text = await datei.text(); roh = JSON.parse(text); n = G.sicherungLesen(roh, { knoten: A.knoten }).getraenke.filter(G.istSichtbar).length; } catch (err) { return melde(L('Diese Datei ist keine Sicherung, die ich lesen kann.', 'This file is not a backup I can read.')); }
  if (!alt && !roh.einzeln && n && tresorMoeglich()) {   /* der Ordner-Baustein lädt erst hier, nie auf dem Startweg */
    let ja = false; try { const t = await tresorTeilLaden().then((x) => x.bereit()), st = await t.stand(); ja = !!(t.kann && st && st.gewaehlt); } catch (f) { ja = false; }
    if (ja) return einleseFenster({ text, roh, n }, herkunft || datei.name || '');
  }
  dateiWahl = { text, roh, n };
  Z.fenster = { titel: L('Datei einspielen', 'Restore a file'), html: `${herkunft ? `<p class="ftext" id="datei-name">${esc(ohneJson(herkunft))}</p>` : ''}<p class="ftext" id="datei-inhalt">${n === 1 ? L('1 Getränk in der Datei', '1 drink in the file') : fuelle(L('{0} Getränke in der Datei', '{0} drinks in the file'), n)}</p><div class="reihe"><button class="knopf" data-a="datei-dazu">${L('Hinzufügen', 'Add')}</button><button class="knopf hell" data-a="datei-ersetzen">${L('Ersetzen', 'Replace')}</button><button class="knopf hell" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>` };
}
async function dateiErsetzen() {
  const w = dateiWahl; dateiWahl = null; Z.fenster = null; if (!w) return;
  if (!w.n) return melde(L('Keine Getränke in der Datei, nichts ersetzt', 'No drinks in the file, nothing replaced'));
  await tresorAuto(L('vor dem Ersetzen', 'before replacing')); const vorher = A, siegel = ABG.siegel.buch;
  ersetzeSammlung(w.roh);
  melde(fuelle(L('Ersetzt: {0} Getränke', 'Replaced: {0} drinks'), A.getraenke.filter(G.istSichtbar).length), L('Rückgängig', 'Undo'), () => { A = vorher; if (siegel !== undefined && ABG.siegel.buch === 'ersetzt') ABG.siegel.buch = siegel; sichern(); zeichne(true); });
}
async function einleseFenster(w, datei) {
  let buecher = []; try { if (toBereit()) buecher = await TT.t().bibliothekListe(); } catch (f) { buecher = []; }
  const M = TT.m(), wunsch = M.buchNameAusDatei(datei || '', L('Buch', 'Book')), name = M.freierBuchName(wunsch, buecher), n = w.n, offen = E.buch?.name || '';
  einEingang = { ...w, name };
  const nT = n === 1 ? L('1 Getränk', '1 drink') : fuelle(L('{0} Getränke', '{0} drinks'), n);
  /* Kopf in EINER Zeile, ohne Dateinamen (Klaus 21.12.2026: nirgends „.json“, nur der Buchname; keine zusätzlichen Zeilen) */
  Z.flAuf = false;
  Z.fenster = { titel: L('Bibliothek', 'Library'), kopfHtml: `<h2 class="mit-frag bib-fkopf" id="ein-titel">${I('bibliothek')}<span><span class="bib-vor">${L('Bibliothek', 'Library')} · </span>${esc(fuelle(L('„{0}“ einlesen – {1}', 'Read in “{0}” – {1}'), wunsch, nT))}</span></h2>`,
    html: `${name !== wunsch ? `<p class="ftext" id="ein-da">${esc(fuelle(L('„{0}“ gibt es schon in der Bibliothek. Das neue Buch heißt „{1}“, nichts wird überschrieben.', '“{0}” already exists in the library. The new book is called “{1}”, nothing is overwritten.'), wunsch, name))}</p>` : ''}
   <div class="ein-wahl">
    <button class="knopf gross" data-a="ein-bib" id="ein-bib">${I('bibliothek')}<span>${L('In die Bibliothek übernehmen', 'Add to the library')}</span><small id="ein-bib-hin">${esc(offen ? fuelle(L('Wird ein eigenes Buch „{0}“. „{1}“ bleibt, wie es ist.', 'Becomes a book of its own, “{0}”. “{1}” stays as it is.'), name, offen) : fuelle(L('Wird ein eigenes Buch „{0}“. Deine Getränke bleiben, wie sie sind.', 'Becomes a book of its own, “{0}”. Your drinks stay as they are.'), name))}</small></button>
    <button class="knopf hell gross" data-a="ein-dazu" id="ein-dazu">${I('plus')}<span>${esc(offen ? fuelle(L('Zu „{0}“ dazunehmen', 'Add to “{0}”'), offen) : L('Zu meinen Getränken dazunehmen', 'Add to my drinks'))}</span><small id="ein-dazu-hin">${esc(n === 1 ? L('Das Getränk kommt zu deinen dazu.', 'The drink is added to yours.') : fuelle(L('Die {0} Getränke kommen zu deinen dazu.', 'The {0} drinks are added to yours.'), n))}</small></button>
    <button class="knopf hell" data-a="fenster-zu" id="ein-ab">${L('Abbrechen', 'Cancel')}</button>
   </div>
   <p class="ein-ersetzen"><button type="button" class="textlink" data-a="ein-ersetzen" id="ein-ersetzen">${L('Stattdessen ersetzen …', 'Replace instead …')}</button></p>` };
  zeichne();
}
async function einBib() {
  const w = einEingang; einEingang = null; Z.fenster = null; if (!w) return;
  if (!(await TT.klar(false))) return;
  const text = sicherungText(sammlungAus(w.roh, { ...G.leereSammlung(A), kategorien: A.kategorien, einstellungen: A.einstellungen, knoten: A.knoten }));
  let name = w.name, r;
  try {
    for (let i = 0; i < 3; i++) { r = await W.mit(L('Buch wird angelegt …', 'Creating the book …'), () => TT.t().buchNeu(name, text)); if (r.art !== 'da') break; name = TT.m().freierBuchName(name, await TT.t().bibliothekListe()); }
  } catch (f) { melde(fuelle(L('Das Buch ließ sich nicht anlegen: {0}', 'The book could not be created: {0}'), String(f?.message || f))); return; }
  if (r?.art === 'da') { melde(fuelle(L('„{0}“ gibt es schon', '“{0}” already exists'), r.name)); return; }
  Z.bibAuf = true; if (E.navZu && breit()) { E.navZu = false; einstSichern(); }
  bibUi().then((u) => u.neu()).catch(() => {});
  melde(fuelle(L('„{0}“ liegt jetzt in der Bibliothek · {1} Getränke', '“{0}” is now in the library · {1} drinks'), r.name, w.n), L('Öffnen', 'Open'), () => bibUi().then((u) => u.A['bib-buch']({ dataset: { buch: r.name } })).catch(() => {}));
}
async function einErsetzen() {
  const w = einEingang; if (!w) return;
  const jetzt = A.getraenke.filter(G.istSichtbar).length, offen = E.buch?.name || '';
  const ja = await frageP(L('Wirklich ersetzen?', 'Really replace?'), `<p class="ftext" id="ein-rueckfrage">${esc(fuelle(offen ? L('Die {0} Getränke in „{2}“ werden durch die {1} aus der Datei ersetzt. Vorher kommt ein Stand in den Tresor der App; „Rückgängig“ holt ihn zurück.', 'The {0} drinks in “{2}” are replaced by the {1} from the file. A state goes into the app vault first; “Undo” brings it back.') : L('Die {0} Getränke, die jetzt da sind, werden durch die {1} aus der Datei ersetzt. Vorher kommt ein Stand in den Tresor der App; „Rückgängig“ holt ihn zurück.', 'The {0} drinks here now are replaced by the {1} from the file. A state goes into the app vault first; “Undo” brings it back.'), jetzt, w.n, offen))}</p>`, L('Ersetzen', 'Replace'));
  einEingang = null; if (!ja) return;
  dateiWahl = w; await dateiErsetzen(); zeichne(true);
}
async function einspielenDatei(text) {
  try {
    await tresorAuto(L('vor dem Einspielen', 'before restoring a file'));
    const vorher = A, e = G.sicherungEinspielen(A, text, { knoten: A.knoten });
    A = { ...A, ...e.sammlung }; inForm();
    let roh = null; try { roh = JSON.parse(text); } catch (f) { /* gelesen hat sie schon sicherungEinspielen */ }
    if (roh && roh.kategorienZustand) { const f = G.katZustandZuKern(roh.kategorienZustand), k = A.kategorien; A.kategorien = { ...k, eigene: [...k.eigene, ...f.eigene.filter((c) => !k.eigene.some((x) => x.id === c.id))], namen: { ...f.namen, ...k.namen } }; }   // die eigenen Namen gewinnen
    sichern(); Z.view = 'start'; Z.kat = 'all';
    const ohne = (e.ohneKategorie || []).length;
    /* Vier ganze Sätze statt eines zusammengesetzten: {0} neu, {1} schon da, {2} ohne Kategorie (das nennt der englische Satz nicht). */
    const schon = (e.uebersprungen || []).length;
    melde(fuelle(ohne ? (schon ? L('{0} Getränke hinzugefügt, {1} waren schon da, {2} ohne Kategorie.', '{0} drinks added, {1} already there.') : L('{0} Getränke hinzugefügt, {2} ohne Kategorie.', '{0} drinks added.'))
      : (schon ? L('{0} Getränke hinzugefügt, {1} waren schon da.', '{0} drinks added, {1} already there.') : L('{0} Getränke hinzugefügt.', '{0} drinks added.')), e.neu.length, schon, ohne),
      e.neu.length ? L('Rückgängig', 'Undo') : '', () => { A = vorher; sichern(); zeichne(true); });
    doppelNach(vorher);
  } catch (err) { melde(L('Diese Datei ist keine Sicherung, die ich lesen kann.', 'This file is not a backup I can read.')); }
}
async function ausAlterApp(still) {
  const alt = G.ausAlterApp(await alteAppLesen());
  if (!alt.getraenke.length) { if (!still) melde(L('In der bisherigen App auf diesem Gerät liegen keine Getränke.', 'The previous app on this device holds no drinks.')); return 0; }
  const e = G.zusammenfuehren(A, alt.getraenke, { ordner: alt.ordner, knoten: A.knoten || alt.knoten });
  A = { ...A, ...e.sammlung };
  if (!A.knoten && alt.knoten) A.knoten = alt.knoten;
  if (!(A.karten || []).length) A.karten = alt.karten;
  if (still) { A.kategorien = alt.kategorien; A.einstellungen = { ...A.einstellungen, ...alt.einstellungen }; }
  sichern();
  if (!still || e.neu.length) melde(e.neu.length ? fuelle(L('{0} Getränke aus der bisherigen App übernommen. Dort bleibt alles, wie es ist.', '{0} drinks taken over from the previous app. Nothing changed there.'), e.neu.length) : L('Alles aus der bisherigen App ist schon hier.', 'Everything from the previous app is already here.'));
  return e.neu.length;
}

/* ── Zeichnen ── */
/* Farbe, Ton und Schriftgröße setzt der Kern als CSS-Variablen auf das App-Element. `--pa` ist die reine Palettenfarbe
   (für eigene Mischungen dieser Ausgabe). */
function kernStil() { const el = $('.mx'); farbeSetzen(el, E.farbe, E.ton, { kontrast: !!E.kontrast }); el.style.setProperty('--pa', (FARBEN[E.farbe] || FARBEN.blau).akz); el.dataset.palette = FARBEN[E.farbe] ? E.farbe : 'blau';   /* für Knopf-Farben je Thema (Kontrast, Klaus 30.11.2026) */ E.schrift = schriftSetzen(el, E.schrift); }
/* Kacheln dicht packen (Klaus 23.11.: „die kleineren sollen so aufrücken, dass keine Zwischenräume leer bleiben“):
   natürliche Breite messen, dann der Reihe nach immer die breiteste Kachel nehmen, die in die aktuelle Reihe noch passt
   (erste Passung, absteigend). Die Reihenfolge wird nur über `order` gesetzt; danach füllen die Kacheln ihre Reihe. */
function kachelnPacken() {
  for (const r of document.querySelectorAll('.kachelraster:not(.drei)')) {
    const k = [...r.children]; if (k.length < 3) continue;
    r.classList.add('messen'); const breite = r.clientWidth, luecke = 7, w = k.map((x) => x.getBoundingClientRect().width); r.classList.remove('messen');
    const offen = k.map((x, i) => i).sort((a, b) => w[b] - w[a]); let ord = 0;
    while (offen.length) { let frei = breite; for (let j = 0; j < offen.length;) { const i = offen[j], brauch = w[i] + (frei < breite ? luecke : 0); if (brauch <= frei + 0.5) { k[i].style.order = String(ord++); frei -= brauch; offen.splice(j, 1); } else j++; } }
  }
}
function zeichne(frisch) {
  if (RG.fuerAlle && (Z.uid !== RG.fuerAlle || !['getraenk', 'mix'].includes(Z.view))) RG.fuerAlle = null;   /* „für alle“ gilt nur, solange das Getränk offen ist; danach wird wieder gefragt */
  if (!A) return;   /* der Installieren-Knopf meldet sich womöglich, bevor die Sammlung geladen ist (Lighthouse 26.11.: Fehler in der Konsole) */
  if (letztesFenster && Z.fenster !== letztesFenster) { const f = letztesFenster; letztesFenster = null; f.zu?.(); } if (Z.fenster) letztesFenster = Z.fenster;   /* ein Fenster mit `zu` erfährt, dass es zu ist (Abgleich: Verbinden abbrechen) */
  if (wartend && Z.fenster !== wartend.f) { const w = wartend; wartend = null; w.fertig(false); }
  /* Ein Fenster mit `zu` (der Rechner „Quanto costa?“) erfährt, dass es nicht mehr dasteht – gleich auf welchem Weg (Fertig, ×, Tipp daneben, Esc, Zurück, ein anderes Fenster). */
  if (zeichne.fenster && zeichne.fenster !== Z.fenster && zeichne.fenster.zu) { const f = zeichne.fenster; zeichne.fenster = null; f.zu(); }
  zeichne.fenster = Z.fenster;
  inForm();
  if (uebLauf && !(Z.fenster && Z.fenster.uebLauf === uebLauf)) { uebLauf.stopp = true; uebLauf.ab.abort(); }   /* Fenster zu = abbrechen */
  if (ordWahl() && !ordListe().some((o) => o.id === ordWahl() && o.anzahl > 0)) Z.kat = 'all';   /* der gewählte Ordner ist leer oder weg */
  const br = breit(), v = Z.view, mix = v === 'mix';
  const basis = mix ? 'getraenk' : v;
  const h = basis === 'start' ? vStart(br) : basis === 'getraenk' ? vGetraenk(br) : basis === 'einkauf' ? vEinkauf(br) : basis === 'karte' ? vKarte(br) : basis === 'labor' ? vLabor() : basis === 'bilder' ? vBilder() : basis === 'plan' ? vPlan() : vMehr();
  const ohneKopf = !br && basis === 'getraenk', fokus = Z.fokus && basis === 'getraenk';
  const alt = $('.haupt'), roll = alt && zeichne.letzte === basis + '|' + Z.uid + '|' + Z.anlass ? alt.scrollTop : 0;
  const such = document.activeElement && document.activeElement.id === 'suche' ? document.activeElement.selectionStart : null;
  $('#app').innerHTML = `<div class="mx ${br ? 'breit' : 'handy'} fl-${E.fl.seite} ${frisch ? 'frisch' : ''} ${dunkel() ? 'dunkel' : ''} ${E.navZu ? 'navzu' : ''} ${fokus ? 'fokus' : ''} nav-${navSeite()}">${ohneKopf ? '<div></div>' : kopf(br)}${br && !fokus ? navLinks() : ''}<main class="haupt" id="haupt">${h}</main>${br && !fokus && NSm ? NSm.menueHtml() : ''}${br || mix || fokus ? '' : flLeiste()}${mix ? vMix(br) : ''}${menue()}${fenster()}${bildVoll()}${bildAnpassen()}${Z.toast ? (Z.toastKnopf ? `<div class="mxtoast mit" role="status">${I('check')}<span>${esc(Z.toast)}</span><button data-a="toast-tun">${esc(Z.toastKnopf)}</button></div>` : `<div class="mxtoast" role="status">${I('check')}${esc(Z.toast)}</div>`) : ''}</div>`;
  kernStil(); navBreiteSetzen(navBreite());
  if (br && !fokus) { if (NSm) NSm.nachZeichnen(); else if (navSeite() === 'u' && (Z.bibAuf || Z.druckAuf)) nsLaden().then((m) => m.nachZeichnen()); else if (!nsLaden.vor) { nsLaden.vor = true; (window.requestIdleCallback || ((f) => setTimeout(f, 50)))(() => nsLaden(), { timeout: 3000 }); } }
  zeichne.letzte = basis + '|' + Z.uid + '|' + Z.anlass;
  if (roll) $('.haupt').scrollTop = roll;
  if (such !== null) { const s = $('#suche'); if (s) { s.focus(); s.setSelectionRange(such, such); } }
  document.documentElement.lang = sprache();
  document.body.style.background = getComputedStyle($('.mx')).backgroundColor;
  if ($('.kachelraster')) kachelnPacken();
  if (Z.zs) zsZeigen();
  vollAbgleich(fokus || !!Z.bildVoll);
}
/* Klaus 27.11.: echtes Vollbild (auch in der APK, dort über das Plugin der Hülle), solange „nur das Getränk“ an ist oder das Bild groß
   dasteht; die Leisten des Systems kommen beim Zurückschalten wieder. */
let vollZuletzt = false;
function vollAbgleich(soll) { if (soll === vollZuletzt) return; vollZuletzt = soll; vollbildSetzen(soll); }
function setze(f, frisch) {
  const go = () => { f(); zeichne(frisch); };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go); else go();
}
function geh(v) { history.pushState({ v }, ''); setze(() => { Z.view = v; Z.flAuf = false; Z.menue = null; if (v === 'mix') { Z.step = 0; Z.richt = 'vor'; wachAn(); } if (v !== 'karte') Z.anlass = null; }, true); }
function zurueck() { if (Z.fenster && Z.fenster.fest) return; if (Z.zs) { Z.zs = null; return zeichne(); } if (Z.fokus && Z.view === 'getraenk' && !Z.bildVoll && !Z.fenster) { Z.fokus = false; return zeichne(); } if (Z.bildVoll) { Z.bildVoll = false; if (Z.nachBild) { Z.nachBild = false; Z.bildWerk = false; return bildBlatt(); } return zeichne(); } if (Z.fenster) return fZu(); if (Z.menue) { Z.menue = null; return zeichne(); } if (Z.view === 'mix') return mixZu(); if (Z.view === 'karte' && Z.anlass) return setze(() => { Z.anlass = null; }, true); if (Z.view !== 'start') return setze(() => { Z.view = Z.view === 'getraenk' ? 'start' : 'start'; Z.fokus = false; }, true); }
function oeffne(uid) { const r = getr(uid); if (!r) return; history.pushState({ v: 'getraenk' }, ''); setze(() => { Z.uid = uid; Z.view = 'getraenk'; Z.port = Number(r.servings) || 1; Z.einheit = null; Z.flAuf = false; Z.bildWerk = false; Z.original = false; Z.lese = null; }, true); }

/* Bildschirm wach halten, solange die Mix-Ansicht offen ist (wo das Gerät es erlaubt). */
let wachSperre = null;
async function wachAn() { try { if (navigator.wakeLock) { wachSperre = await navigator.wakeLock.request('screen'); Z.wach = true; if (Z.view === 'mix') zeichne(); } } catch (e) { Z.wach = false; } }
function wachAus() { try { if (wachSperre) wachSperre.release(); } catch (e) { /* schon frei */ } wachSperre = null; Z.wach = false; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Z.view === 'mix') wachAn(); });
function mixZu() { wachAus(); setze(() => { Z.view = 'getraenk'; Z.step = 0; }, true); }
function schritt(d) { const r = getr(Z.uid), n = Math.max(1, (r.steps || []).length); const neu = Math.min(n - 1, Math.max(0, Z.step + d)); if (neu === Z.step) return; Z.richt = d > 0 ? 'vor' : 'zur'; Z.step = neu; zeichne(); }

/* ── Kategorien verwalten (Vorbild: Mein Rezeptbuch, neu/app.mjs) ── */
const EMOJI = '🥤 🍹 🍸 🍋 ☕ 🍶 🫙 🥨 🍢 🍷 🍺 🥂 🧃 🥛 🍵 🫖 🧉 🍾 🥃 🍓 🍒 🍑 🍍 🥭 🍌 🍇 🍉 🍊 🍎 🥥 🥝 🫐 🌿 🍃 🌸 🧊 🔥 ❄️ ⭐ ❤️ 🎄 🎂 🎉 🌞 🌙 👶 🍣 🍕 🍰 🍮 🍪 🧁 🍫 🍦 🍯'.split(' ');
function katFenster() {
  const alle = K.alleKategorien(A.getraenke, A.kategorien), aus = (A.kategorien.ausgeblendet || []).filter((id) => !alle.some((c) => c.id === id)).map((id) => G.KATEGORIEN.find((c) => c.id === id)).filter(Boolean);
  const zeile = (c) => { const n = katZahl(A.getraenke, c.id), eig = (A.kategorien.namen[c.id] && A.kategorien.namen[c.id].name) || '', ohne = c.art === 'ohne';
    return `<div class="kat-zeile" data-kid="${esc(c.id)}"><span class="griff" aria-hidden="true" title="${L('Zum Verschieben lange drücken oder ziehen', 'Long-press or drag to move')}">${I('griff')}</span><button class="kat-zeichen" data-a="kat-emoji" data-kid="${esc(c.id)}" aria-label="${L('Bild oder Zeichen ändern', 'Change picture or symbol')}">${katSticker(c)}</button>${ohne ? `<span class="kat-fest">${esc(katText(c))}</span>` : `<input class="feld kat-name" data-kid="${esc(c.id)}" value="${esc(c.art === 'eigen' && !eig ? c.de : eig)}" placeholder="${esc(c[sprache()] || c.de || c.id)}" aria-label="${L('Name der Kategorie', 'Category name')} ${esc(katText(c))}" autocomplete="off">`}<small>${n}</small>${ohne ? '<span class="platz"></span>' : `<button class="rund klein" data-a="kat-weg" data-kid="${esc(c.id)}" aria-label="${L('Kategorie löschen', 'Delete category')} ${esc(katText(c))}">${I('trash')}</button>`}</div>`; };
  Z.fenster = { titel: L('Kategorien', 'Categories'), html: `<p class="ftext klein">${L('Umbenennen, ordnen, löschen', 'Rename, reorder, delete')}${frag(L('Namen und Zeichen kannst du frei ändern; ein leeres Namensfeld heißt Vorgabe. Ein eigener Name gilt in allen Sprachen. Zum Ordnen eine Zeile am Griff lange drücken oder mit der Maus ziehen. Eine Kategorie mit Getränken fragt beim Löschen, wohin die Getränke sollen.', 'You can change names and symbols freely; an empty name means the default. Your own name applies in all languages. To reorder, long-press a row at its handle or drag it with the mouse. A category with drinks asks where its drinks should go when you delete it.'))}</p>
   <div class="kat-liste" id="kat-liste">${alle.map(zeile).join('')}</div><div class="reihe" style="margin-top:12px"><button class="knopf" data-a="kat-neu">${I('plus')}${L('Neue Kategorie', 'New category')}</button></div>
   ${aus.length ? `<h3 class="eh">${L('Ausgeblendet', 'Hidden')}</h3><div class="eliste">${aus.map((c) => `<button class="ezeile" data-a="kat-zurueck" data-kid="${esc(c.id)}">${I('plus')}<span><b>${esc(katText(c))}</b><small>${L('wieder zeigen', 'show again')}</small></span></button>`).join('')}</div>` : ''}`, kat: true };
}
function katWegFenster(id) {
  const c = K.alleKategorien(A.getraenke, A.kategorien).find((x) => x.id === id), n = katZahl(A.getraenke, id);
  const ziele = K.alleKategorien(A.getraenke, A.kategorien).filter((x) => x.art !== 'ohne' && x.id !== id);
  Z.fenster = { titel: fuelle(L('Wohin mit {0} Getränken?', 'Where should {0} drinks go?'), n), html: `<p class="ftext">${fuelle(L('„{0}“ wird gelöscht. Die Getränke bleiben und bekommen die Kategorie, die du hier wählst.', '“{0}” will be deleted. The drinks stay and get the category you pick here.'), esc(katText(c)))}</p><div class="eliste">${ziele.map((x) => `<button class="ezeile" data-a="kat-weg-ziel" data-kid="${esc(id)}" data-ziel="${esc(x.id)}"><span class="kat-zeichen klein">${katSticker(x)}</span><span><b>${esc(katText(x))}</b><small></small></span></button>`).join('')}<button class="ezeile" data-a="kat-weg-ziel" data-kid="${esc(id)}" data-ziel="">${I('frage')}<span><b>${L('ohne Kategorie', 'no category')}</b><small>${L('sie erscheinen unter „Ohne Kategorie“', 'they appear under “No category”')}</small></span></button></div><div class="reihe ende"><button class="knopf hell" data-a="kategorien">${L('Abbrechen', 'Cancel')}</button></div>` };
}
function katLoeschenMit(id, ziel) {
  const c = K.alleKategorien(A.getraenke, A.kategorien).find((x) => x.id === id), name = c ? katText(c) : id;
  const l = K.loeschen(A.getraenke, A.kategorien, id, ziel); A.getraenke = l.rezepte; A.kategorien = l.kat; if (Z.kat === id) Z.kat = 'all'; sichern(); katFenster();
  melde(l.verschoben ? fuelle(L('„{0}“ gelöscht, {1} Getränke umgehängt.', '“{0}” deleted, {1} drinks moved.'), name, l.verschoben) : fuelle(L('„{0}“ gelöscht.', '“{0}” deleted.'), name));
}

/* ── Menü am Getränk (Vorbild: Mein Rezeptbuch): hinter dem Winkel → „Mehr“. Eine Liste, je Zeile ein Zeichen und ein Wort.
   KI-Zeilen sagen in der Zeile selbst, was an wen hinausgeht; gesendet wird erst beim Tipp. Die Einheiten stehen schon am Getränk. ── */
const kiWas = (art, r) => wasKurz(art, r, sprache());   /* nur das Was, aus dem Kern – stimmt in jeder Sprache */
const kiZeile = (a, i, t, art, r) => `<button class="ezeile" data-a="${a}" title="${esc(helferHinaus(art, r, sprache()))}">${I(i)}<span><b>${t}</b><small>Anthropic · ${esc(kiWas(art, r))}</small></span><i class="ki-marke">KI</i></button>`;
function getraenkMenue() {
  const r = getr(Z.uid); if (!r) return; const z = (a, i, t) => `<button class="ezeile" data-a="${a}">${I(i)}<span><b>${t}</b></span>${I('right')}</button>`;
  Z.fenster = { titel: zeig(r).name, html: `<div class="eliste menue" id="gmenue">${z('gm-drucken', 'print', L('Drucken', 'Print'))}${z('gm-qr', 'qr', L('Teilen per QR-Code', 'Share by QR code'))}${rgZeigt(r) ? z('rg-rezept', 'bibliothek', L('In die gemeinsame Bibliothek', 'Into the shared library')) : ''}${kiZeile('gm-uebersetzen', 'uebersetzen', L('Übersetzen', 'Translate'), 'uebersetzung', r)}${kiZeile('gm-recht', 'abc', L('Rechtschreibung prüfen', 'Check spelling'), 'rechtschreibung', r)}${kiZeile('gm-naehr', 'flamme', L('Nährwerte schätzen', 'Estimate nutrition'), 'naehrwerte', r)}</div>` };
}
const getraenkSetzen = (neu) => { const gem = gemVorher(getr(neu.uid)); A.getraenke = A.getraenke.map((x) => (x.uid === neu.uid ? { ...neu, modified: Date.now() } : x)); sichern(); geteiltesGeaendert(gem); };
/* Druckblatt (Kern: ausgabe/druck.mjs). Gedruckt wird, was am Bildschirm steht: Portionen und Einheiten wie gewählt, Übersetzung oder Original.
   Glas, Temperatur und „mit/ohne Alkohol“ stehen als Schilder in der Kopfzeile (der Kern hat dafür nur das Feld `flavors`). */
function druckGetraenk(roh) {
  const r = zeig(roh), schilder = [r.glass ? glasText(r.glass) : '', r.temp ? G.tempName(r.temp, sprache()) : '', G.hatAlkohol(r) ? L('mit Alkohol', 'with alcohol') : L('ohne Alkohol', 'alcohol-free')].filter(Boolean);
  return druckRezept({ ...r, translations: undefined, servings: Z.port, ings: zutatenVon(r).map((x) => ({ ...x, amt: zahl(x.amt || '') })), flavors: schilder }, { portionen: Z.port, sprache: sprache(), kategorieName: katNameVon(roh), fuss: 'Mein Mixarium', kosten: roh.kosten && roh.kosten.druck === false ? '' : kostenText(roh, Z.port) });
}
/* Teilen per QR-Code (Kern: teilen/qr.mjs): der Link im Format der bisherigen App, ohne Bild. Wer ihn öffnet, bekommt das Empfangsfenster.
   Klaus 07.12.2026: aus der APK stand https://localhost/… im Code – das andere Handy öffnete sich selbst. Im Paket gilt die öffentliche Adresse der Ausgabe. */
async function qrFenster() {
  const r = getr(Z.uid); if (!r) return; const v = zeig(r);
  let aus = null; try { aus = await ausgabeLaden(); } catch (e) { aus = null; }
  const basis = teilBasis(aus && aus.teilen && aus.teilen.webAdresse, { paket: PRO });
  if (!basis) return melde(L('Für diese Ausgabe ist keine öffentliche Adresse eingetragen', 'No public address is set for this edition'));
  let link = ''; try { link = await teilLink(v, basis); } catch (e) { link = ''; }
  if (!link || !passtInQr(link, 'L')) return melde(L('Zu lang für einen QR-Code', 'Too long for a QR code'));
  Z.teil = link; Z.teilTitel = v.name;
  Z.fenster = { titel: v.name, kopfHtml: `<h2 class="mit-frag">${I('qr')}<span>${esc(v.name)}</span></h2>`,
    html: `<div class="qr-bild" id="qr-bild" title="${L('Mit der Kamera eines anderen Geräts scannen: das Getränk öffnet sich dort im Mixarium. Ohne Bild.', 'Scan with the camera of another device: the drink opens there in the Mixarium. Without picture.')}">${qrSvg(link, { stufe: 'L', groesse: 300, titel: v.name })}</div><div class="reihe" style="margin-top:12px">${kannTextTeilen() ? `<button class="knopf gross" data-a="qr-teilen">${I('share')}${L('Link teilen', 'Share link')}</button>` : ''}<button class="knopf hell gross" data-a="qr-kopieren">${I('kopieren')}${L('Link kopieren', 'Copy link')}</button></div>` };
  zeichne();
}
/* Mehrere Getränke in einem QR-Code (Klaus 07.12.2026, „#paket=“, wie Mein Rezeptbuch 0.26.0, Kern 0.41.0). Ohne Bilder, wie beim einzelnen
   Getränk. Ein Code fasst höchstens 2953 Bytes (Version 40, Stufe L); was nicht passt, wird nicht gekürzt: das Fenster sagt es und zeigt keinen Code. */
const PQ = { wahl: new Set(), lauf: 0, stand: null, basis: '', liste: [], text: '' };
/* Das Fenster wird aus PQ gezeichnet (Getter), nicht einmal festgeschrieben: zeichnet die App zwischendurch neu (eine Meldung genügt),
   bleiben Haken, Stand und Knopf, wie sie waren. */
function pqHtml() {
  const p = PQ.stand;
  return `<p class="ftext">${L('Ohne Bilder. Ein Code fasst je nach Länge etwa 4 bis 8 Getränke; mehr geht als Sicherung.', 'Without pictures. Depending on length, one code holds about 4 to 8 drinks; for more, use a backup.')}</p>
<div class="eliste pq-liste" id="pq-liste">${PQ.liste.map((r) => `<label class="ezeile pq-zeile"><input type="checkbox" class="pq-wahl" value="${esc(r.uid)}"${PQ.wahl.has(r.uid) ? ' checked' : ''}><span><b>${esc(sicht(r).name)}</b><small>${esc(katNameVon(r))}</small></span></label>`).join('') || `<p class="leer">${L('Noch keine Getränke in der Sammlung.', 'No drinks in the collection yet.')}</p>`}</div>
<p class="ftext pq-stand" id="pq-stand" role="status" data-passt="${p ? (p.passt ? 'ja' : 'nein') : ''}">${esc(PQ.text)}</p>
<div class="reihe ende"><button class="knopf gross" data-a="pq-zeigen" id="pq-zeigen"${p && p.passt ? '' : ' disabled'}>${I('qr')}${L('QR-Code zeigen', 'Show QR code')}</button></div>`;
}
async function paketQrFenster() {
  let aus = null; try { aus = await ausgabeLaden(); } catch (e) { aus = null; }
  PQ.basis = teilBasis(aus && aus.teilen && aus.teilen.webAdresse, { paket: PRO });
  if (!PQ.basis) return melde(L('Für diese Ausgabe ist keine öffentliche Adresse eingetragen', 'No public address is set for this edition'));
  const gl = G.filterOhneAlkohol(A.getraenke, ohneAlk()).filter(G.istSichtbar), reihe = kats().flatMap(({ c }) => gl.filter((r) => katVonRezept(r) === c.id));
  PQ.liste = [...reihe, ...gl.filter((r) => !reihe.includes(r))];   /* in der Reihenfolge der Kategorien-Leiste */
  PQ.wahl = new Set(Z.kat !== 'all' && !ordWahl() ? PQ.liste.filter((r) => katVonRezept(r) === Z.kat).map((r) => r.uid) : []); PQ.stand = null; PQ.text = '';   /* vorgewählt: die gezeigte Kategorie */
  Z.fenster = { titel: L('Mehrere Getränke per QR-Code', 'Several drinks by QR code'), kopfHtml: `<h2 class="mit-frag">${I('qr')}<span>${L('Mehrere Getränke per QR-Code', 'Several drinks by QR code')}</span></h2>`, get html() { return pqHtml(); } };
  zeichne(); await pqPruefen();
}
async function pqPruefen() {
  const lauf = ++PQ.lauf, rz = PQ.liste.filter((r) => PQ.wahl.has(r.uid)).map(zeig);   /* in der Reihenfolge der Liste, die man sieht */
  let p = null;
  if (rz.length) { p = { passt: false, bytes: 0, max: 0, link: '' }; if (rz.length <= PAKET_MAX_REZEPTE) { try { p = await paketPruefen(rz, PQ.basis, { stufe: 'L' }); } catch (e) { /* bleibt „passt nicht“ */ } } }
  if (lauf !== PQ.lauf) return;
  PQ.stand = p;
  PQ.text = !p ? L('Bitte Getränke ankreuzen.', 'Please tick some drinks.') : p.passt ? fuelle(L('{0} Getränke · {1} % eines QR-Codes', '{0} drinks · {1} % of a QR code'), rz.length, Math.max(1, Math.round(p.bytes / p.max * 100)))
    : fuelle(L('{0} Getränke passen nicht in einen QR-Code ({1} % zu viel). Bitte weniger ankreuzen oder als Sicherung teilen.', '{0} drinks do not fit into a QR code ({1} % too much). Please tick fewer or share a backup.'), rz.length, p.max ? Math.max(1, Math.round((p.bytes - p.max) / p.max * 100)) : 100);
  const ort = document.getElementById('pq-stand'), k = document.getElementById('pq-zeigen');   /* an Ort und Stelle: die Liste behält ihre Rollposition */
  if (ort) { ort.textContent = PQ.text; ort.dataset.passt = p ? (p.passt ? 'ja' : 'nein') : ''; } if (k) k.disabled = !(p && p.passt);
}
async function pqZeigen() {
  await pqPruefen(); const p = PQ.stand;
  if (!p || !p.passt) return melde(L('Das passt nicht in einen QR-Code', 'This does not fit into a QR code'));
  const n = PQ.wahl.size; Z.teil = p.link; Z.teilTitel = fuelle(L('{0} Getränke', '{0} drinks'), n);
  Z.fenster = { titel: Z.teilTitel, kopfHtml: `<h2 class="mit-frag">${I('qr')}<span>${esc(Z.teilTitel)}</span></h2>`,
    html: `<div class="qr-bild" id="qr-bild" data-paket="${n}" title="${L('Mit der Kamera eines anderen Geräts scannen: die Getränke öffnen sich dort im Mixarium. Ohne Bilder.', 'Scan with the camera of another device: the drinks open there in the Mixarium. Without pictures.')}">${qrSvg(p.link, { stufe: 'L', groesse: 300, titel: Z.teilTitel })}</div><div class="reihe" style="margin-top:12px">${kannTextTeilen() ? `<button class="knopf gross" data-a="qr-teilen">${I('share')}${L('Link teilen', 'Share link')}</button>` : ''}<button class="knopf hell gross" data-a="qr-kopieren">${I('kopieren')}${L('Link kopieren', 'Copy link')}</button></div>` };
  zeichne();
}
/* Geteiltes Getränk empfangen (Klaus 07.12.2026): ein festes Fenster (ein Tipp daneben schließt nicht), „Ins Buch übernehmen“ / „Erst ansehen“ /
   „Nein, danke“. Ein leeres Gerät beginnt NUR mit dem geteilten Getränk; „Nein, danke“ gibt dort den gewöhnlichen Start. */
let empfang = null;
const empfangGesehen = new Set();
const empfKat = (r) => scanKats().some((c) => c.id === r.cat) ? r.cat : '';
async function empfangen(adresse, { leer = false, keineApp = false } = {}) {
  if (istPaketLink(adresse)) return empfangenPaket(adresse, { leer, keineApp });
  const schluessel = String(adresse).replace(/^.*?(#share=|[?&]share=)/, ''); if (empfangGesehen.has(schluessel)) return; empfangGesehen.add(schluessel);
  let r = null; try { r = await ausTeilLink(adresse); } catch (e) { r = null; }
  if (!r || !r.name) { if (leer) await empfangLeerStart(); return melde(L('Der geteilte Link ließ sich nicht lesen', 'The shared link could not be read')); }
  empfang = { r, leer };
  const nZ = (r.ings || []).length, nS = (r.steps || []).length;
  const appKnopf = await empfangAppKnopf(adresse, '#share=', keineApp);
  Z.fenster = { titel: L('Getränk empfangen', 'Drink received'), fest: true, kopfHtml: `<h2>${L('Getränk empfangen', 'Drink received')}</h2>`,
    html: `<div id="empfang"><p class="ftext empf-name"><b>${esc(r.name)}</b></p><p class="ftext empf-umfang">${fuelle(L('{0} Zutaten · {1} Schritte', '{0} ingredients · {1} steps'), nZ, nS)}</p>
${keineApp ? `<p class="hinweis" id="empf-keine-app">${I('info')}${L('Die App ist auf diesem Gerät nicht installiert. Du kannst das Getränk hier im Browser übernehmen.', 'The app is not installed on this device. You can add the drink here in the browser.')}</p>` : ''}
${appKnopf}<div class="reihe ende"><button class="knopf hell" data-a="empf-nein">${L('Nein, danke', 'No, thanks')}</button><button class="knopf hell" data-a="empf-ansehen">${L('Erst ansehen', 'Look first')}</button><button class="knopf" data-a="empf-ja">${L('Ins Buch übernehmen', 'Add to my book')}</button></div></div>` };
  zeichne();
}
async function empfangAppKnopf(adresse, marke, keineApp) {
  if (PRO || !/Android/i.test(navigator.userAgent) || keineApp) return '';
  let aus = null; try { aus = await ausgabeLaden(); } catch (e) { aus = null; }
  const ad = String(adresse), i = /^https?:/.test(ad) ? ad.indexOf(marke) : -1, rueck = i < 0 ? '' : ad.slice(0, i).replace(/[?#].*$/, '') + '?keine-app' + ad.slice(i);   /* aus der Adresse, nicht aus location: die ist schon aufgeräumt */
  const h = aus && aus.teilen && aus.teilen.schema && i >= 0 ? appLink(ad, aus.teilen.schema, rueck) : '';
  return h ? `<div class="reihe"><a class="knopf hell" id="empf-app" href="${esc(h)}">${L('In meiner App öffnen', 'Open in my app')}</a></div>` : '';
}
/* Ein ganzes Paket kommt an: dasselbe feste Fenster, eine Liste der Namen, „Alle ins Buch übernehmen“. „Erst ansehen“ gibt es nur beim einzelnen Getränk. */
async function empfangenPaket(adresse, { leer = false, keineApp = false } = {}) {
  const schluessel = String(adresse).replace(/^.*?(#paket=|[?&]paket=)/, ''); if (empfangGesehen.has(schluessel)) return; empfangGesehen.add(schluessel);
  let pk = null; try { pk = await ausPaketLink(adresse); } catch (e) { pk = null; }
  if (!pk) { if (leer) await empfangLeerStart(); return melde(L('Der geteilte Link ließ sich nicht lesen', 'The shared link could not be read')); }
  empfang = { rs: pk.rezepte, leer };
  const appKnopf = await empfangAppKnopf(adresse, '#paket=', keineApp), titel = fuelle(L('{0} Getränke empfangen', '{0} drinks received'), pk.rezepte.length);
  Z.fenster = { titel, fest: true, kopfHtml: `<h2>${esc(titel)}</h2>`,
    html: `<div id="empfang" data-paket="${pk.rezepte.length}"><ul class="empf-liste">${pk.rezepte.map((r) => `<li>${esc(r.name)}</li>`).join('')}</ul>
${keineApp ? `<p class="hinweis" id="empf-keine-app">${I('info')}${L('Die App ist auf diesem Gerät nicht installiert. Du kannst die Getränke hier im Browser übernehmen.', 'The app is not installed on this device. You can add the drinks here in the browser.')}</p>` : ''}
${appKnopf}<div class="reihe ende"><button class="knopf hell" data-a="empf-nein">${L('Nein, danke', 'No, thanks')}</button><button class="knopf" data-a="empf-ja">${L('Alle ins Buch übernehmen', 'Add all to my book')}</button></div></div>` };
  zeichne();
}
async function appStartLink() {
  try { const app = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App; if (!PRO || !app || !app.getLaunchUrl) return ''; const u = await app.getLaunchUrl(); return u && u.url && teilLinkIn(u.url) ? u.url : ''; } catch (e) { return ''; }
}
function appLinksHoeren() {
  try { const app = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App; if (PRO && app && app.addListener) app.addListener('appUrlOpen', (d) => { if (d && d.url && teilLinkIn(d.url)) empfangen(d.url); }); } catch (e) { /* ohne Plugin kein Weg in die App */ }
}
async function empfangLeerStart() { await startGetraenke(); sichern(); zeichne(true); bilderNachladenPlanen(); }
function empfangUebernehmen() {
  const e = empfang; empfang = null; Z.fenster = null; if (!e) return zeichne();
  const id0 = A.getraenke.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1, jetzt = Date.now();
  const neu = (e.rs || [e.r]).map((x, i) => G.getraenkNormalisieren({ ...getraenkAusRezept({ ...x, cat: empfKat(x) }), id: id0 + i, created: jetzt, uid: G.neueUid(A.knoten) }));
  A.getraenke.unshift(...neu); sichern(); zeichne(true);
  melde(neu.length === 1 ? fuelle(L('„{0}“ ist im Buch', '“{0}” is in your book'), neu[0].name) : fuelle(L('{0} Getränke sind im Buch', '{0} drinks are in your book'), neu.length));
}
function empfangAnsehen() {
  const e = empfang; if (!e || !e.r) return zeichne(); empfang = null; Z.fenster = null; if (!e) return zeichne();
  editor({ ...getraenkAusRezept({ ...e.r, cat: empfKat(e.r) }), hinweis: L('Geteiltes Getränk. Bitte prüfen und speichern.', 'Shared drink. Please check and save.') }, true); zeichne();
}
/* Nährwerte und Rechtschreibung: je ein Aufruf an Claude (Kern: ki/helfer.mjs). Die KI schlägt vor, übernommen wird, was angehakt ist. */
async function kiAmGetraenk(art) {
  const r = getr(Z.uid); if (!r) return;
  await schlLaden(); if (!SK.anthropic) return schluesselFenster('anthropic', 'gmenue');
  Z.fenster = null; zeichne();
  const opt = { schluessel: SK.anthropic, stufe: E.scan.stufe, sprache: sprache() };
  try {
    if (art === 'naehrwerte') { const w = await W.mit(L('Nährwerte werden geschätzt …', 'Estimating nutrition …'), () => naehrwerte(r, opt)); getraenkSetzen(naehrwerteAnRezept(getr(r.uid) || r, w)); return melde(L('Nährwerte geschätzt', 'Nutrition estimated')); }
    const e = await W.mit(L('Rechtschreibung wird geprüft …', 'Checking spelling …'), () => rechtschreibung(r, opt)), n = e.aenderungen.length;
    if (!n) return melde(L('Keine Fehler gefunden', 'No mistakes found'));
    Z.fenster = { titel: L('Rechtschreibung', 'Spelling'), recht: e, uid: r.uid, kopfHtml: `<h2 class="mit-frag">${I('abc')}<span>${n === 1 ? L('1 Vorschlag', '1 suggestion') : fuelle(L('{0} Vorschläge', '{0} suggestions'), n)}</span></h2>`,
      html: `<form id="rechtform"><ul class="recht-liste">${e.aenderungen.map((x, i) => `<li><label><input type="checkbox" name="n" value="${i}" checked><span><s>${esc(x.alt)}</s> <b>${esc(x.neu)}</b></span></label></li>`).join('')}</ul><div class="reihe"><button class="knopf gross" type="submit">${I('check')}${L('Übernehmen', 'Apply')}</button></div></form>` };
    zeichne();
  } catch (f) { melde(f.message); }
}
/* Übersetzen, einzeln: Ziel ist eine der acht Sprachen; das Ergebnis liegt in translations[ziel]. Die Ansicht zeigt die Fassung der Oberflächensprache. */
/* R15 (wie im Rezeptbuch 0.16.1, Klaus 25.11.): kostenlos im Gerät, wo der Browser einen Übersetzer mitbringt (Chromes Translator-API; am
   Android-Chrome fehlt sie bisher, dann steht dieser Weg nicht da). Claude bleibt der zweite Weg (beste Qualität, eigener Schlüssel). */
const geraetUebersetzer = () => typeof self !== 'undefined' && 'Translator' in self && typeof (self.Translator && self.Translator.create) === 'function';
const quelleVon = (r) => (SPRACH_CODES.includes(r.sprache) ? r.sprache : rateSprache(r));
const geraetKann = new Map();
async function geraetMoeglich(r) {
  if (!geraetUebersetzer()) return false;
  const q = quelleVon(r) || 'en';
  if (!geraetKann.has(q)) geraetKann.set(q, Promise.race([new Promise((ja) => { const ziele = SPRACH_CODES.filter((z) => z !== q); let offen = ziele.length; const eins = (v) => { if (v && v !== 'unavailable') ja(true); else if (--offen === 0) ja(false); };
    for (const z of ziele) { try { self.Translator.availability({ sourceLanguage: q, targetLanguage: z }).then(eins, () => eins('')); } catch (e) { eins(''); } } }), new Promise((w) => setTimeout(() => w(false), 1500))]));
  return geraetKann.get(q);
}
async function imGeraetUebersetzen(r, quelle, ziel, w) {
  const v = await self.Translator.availability({ sourceLanguage: quelle, targetLanguage: ziel });
  if (v === 'unavailable') throw new Error(fuelle(L('Der Übersetzer im Gerät kann {0} → {1} nicht. Bitte Claude wählen.', 'The translator on the device cannot do {0} → {1}. Please choose Claude.'), sprName(quelle), sprName(ziel)));
  if (v !== 'available' && w) w.text(L('Sprachpaket wird geladen …', 'Downloading the language pack …'));
  const tr = await self.Translator.create({ sourceLanguage: quelle, targetLanguage: ziel, monitor(m) { if (w) m.addEventListener('downloadprogress', (e) => { w.anteil(e.loaded); w.text(fuelle(L('Sprachpaket wird geladen: {0} %', 'Downloading the language pack: {0} %'), Math.round((e.loaded || 0) * 100))); }); } });
  try { return await uebersetzeMit(r, ziel, (x) => tr.translate(x), { sprache: sprache() }); } finally { try { if (tr.destroy) tr.destroy(); } catch (e) { /* schon frei */ } }
}
async function uebersetzFenster() {
  const r = getr(Z.uid); if (!r) return; const was = helferHinaus('uebersetzung', r, sprache()), folge = [...SPRACHEN].sort((a, b) => (b[0] === sprache()) - (a[0] === sprache()));
  const geraet = await geraetMoeglich(r), weg = geraet && Z.uebWeg !== 'claude' ? 'geraet' : 'claude';
  const wk = (w, t, u) => `<button class="chip" role="radio" aria-checked="${weg === w}" aria-pressed="${weg === w}" data-a="ueb-weg" data-w="${w}">${esc(t)}<small>&nbsp;${esc(u)}</small></button>`;
  Z.fenster = { titel: L('Übersetzen', 'Translate'), kopfHtml: `<h2 class="mit-frag">${I('uebersetzen')}<span>${L('Übersetzen', 'Translate')}</span>${weg === 'claude' ? '<i class="ki-marke">KI</i>' : ''}</h2>`,
    html: `${geraet ? `<div class="tagwahl ueb-wege" id="ueb-weg" role="radiogroup" aria-label="${L('Weg', 'Way')}">${wk('geraet', L('Im Gerät', 'On the device'), L('kostenlos', 'free'))}${wk('claude', 'Claude', L('beste Qualität', 'best quality'))}</div>` : ''}<div class="tagwahl" id="ueb-wahl" data-weg="${weg}" role="group" aria-label="${L('Zielsprache', 'Target language')}">${folge.map(([k, n]) => { const da = uebersetzungPasst(r, (r.translations || {})[k]); return `<button class="chip" data-a="gm-ueb-los" data-ziel="${k}" ${da ? 'data-da' : ''} title="${esc(da ? L('Schon übersetzt; ein Tipp übersetzt neu.', 'Already translated; a tap translates again.') + ' ' + was : was)}">${esc(n)}${da ? I('check') : ''}</button>`; }).join('')}</div>` };
}
async function uebersetzeEins(ziel) {
  const r = getr(Z.uid); if (!r) return;
  const wahl = document.querySelector('#ueb-wahl'), imGeraet = geraetUebersetzer() && wahl && wahl.dataset.weg === 'geraet';
  if (imGeraet) {
    const quelle = quelleVon(r); if (!quelle || quelle === ziel) return melde(L('Das ist schon die Sprache des Getränks.', 'That is already the language of the drink.'));
    Z.fenster = null; zeichne();
    try { const t = await W.mit(fuelle(L('Wird im Gerät übersetzt: {0} …', 'Translating on the device: {0} …'), sprName(ziel)), (w) => imGeraetUebersetzen(r, quelle, ziel, w));
      const da = getr(r.uid) || r; getraenkSetzen(uebersetzungAnRezept(SPRACH_CODES.includes(da.sprache) ? da : { ...da, sprache: quelle }, ziel, t, sprache())); Z.original = false; Z.lese = { uid: r.uid, s: ziel }; melde(fuelle(L('Im Gerät übersetzt: {0}', 'Translated on the device: {0}'), sprName(ziel))); }
    catch (f) { melde((f && f.message) || L('Die Übersetzung im Gerät ist fehlgeschlagen.', 'Translating on the device failed.')); }
    return;
  }
  await schlLaden(); if (!SK.anthropic) return schluesselFenster('anthropic', 'gmenue');
  Z.fenster = null; zeichne();
  try { const t = await W.mit(fuelle(L('Wird übersetzt: {0} …', 'Translating: {0} …'), sprName(ziel)), () => uebersetze(r, ziel, { schluessel: SK.anthropic, stufe: E.scan.stufe, sprache: sprache() }));
    getraenkSetzen(uebersetzungAnRezept(getr(r.uid) || r, ziel, t, sprache())); Z.original = false; Z.lese = { uid: r.uid, s: ziel }; melde(fuelle(L('Übersetzt: {0}', 'Translated: {0}'), sprName(ziel))); }
  catch (f) { melde(f.message); }
}
/* R30 (Klaus 25.11.): ändert sich der Text eines übersetzten Getränks, fällt die alte Fassung weg (sie stimmt nicht mehr) und wird neu übersetzt:
   im Gerät gratis und still, wo das Sprachpaket schon da ist; sonst eine Meldung mit „Übersetzen“ (Claude erst auf diesen Tipp). Dasselbe
   gilt nach dem Einlesen neuer Getränke (R23): sie bekommen die Sprachen, in denen die Sammlung schon Übersetzungen hat. */
const sammlungsZiele = () => { const m = new Set(); for (const r of A.getraenke) if (G.istSichtbar(r)) for (const c of Object.keys(r.translations || {})) if (SPRACH_CODES.includes(c) && uebersetzungPasst(r, r.translations[c])) m.add(c); return [...m]; };
async function nachUebersetzen(uids, ziele = sammlungsZiele(), geaendert = false) {
  if (!uids || !uids.length || !ziele.length) return;
  let imGeraet = 0; const rest = new Map();
  for (const ziel of ziele) for (const uid of uids) {
    const r = getr(uid); if (!r || !G.istSichtbar(r) || uebersetzungPasst(r, (r.translations || {})[ziel])) continue;
    const q = quelleVon(r); if (!q || q === ziel) continue;
    let geschafft = false;
    if (geraetUebersetzer()) try {
      const v = await Promise.race([self.Translator.availability({ sourceLanguage: q, targetLanguage: ziel }), new Promise((w) => setTimeout(() => w(''), 1500))]);
      if (v === 'available') { const t = await imGeraetUebersetzen(r, q, ziel, null), da = getr(uid); if (da) { getraenkSetzen(uebersetzungAnRezept(SPRACH_CODES.includes(da.sprache) ? da : { ...da, sprache: q }, ziel, t, sprache())); imGeraet++; geschafft = true; } }
    } catch (e) { /* bleibt für Claude */ }
    if (!geschafft) rest.set(ziel, (rest.get(ziel) || 0) + 1);
  }
  if (imGeraet) zeichne();
  const [ziel, n] = [...rest][0] || [];
  if (n) melde(geaendert ? fuelle(L('Geändert: die Fassung {0} ist neu zu übersetzen', 'Changed: the {0} version needs translating again'), sprName(ziel)) : fuelle(L('{0} neue Getränke noch nicht auf {1}', '{0} new drinks not yet in {1}'), n, sprName(ziel)) + (imGeraet ? ' · ' + fuelle(L('{0} im Gerät übersetzt', '{0} translated on the device'), imGeraet) : ''), L('Übersetzen', 'Translate'), () => { if (geaendert && Z.uid === uids[0]) { uebersetzFenster().then(zeichne); } else { alleUebFenster(ziel); zeichne(); } });
  else if (imGeraet) melde(geaendert ? L('Geändert und im Gerät neu übersetzt', 'Changed and translated again on the device') : fuelle(L('{0} neue Übersetzungen im Gerät angelegt', '{0} new translations made on the device'), imGeraet));
}
/* R14 (wie im Rezeptbuch 0.16.1): bearbeitet wird, was dasteht. Wer eine Übersetzung bearbeitet, wird einmal gefragt: als Hauptfassung
   (der Text wird das Getränk, das bisherige Original bleibt als Übersetzung) oder nur als Übersetzung. */
function fassungFrage(r, neu, ziel, sonst) {
  Z.fenster = { titel: L('Als Hauptfassung übernehmen?', 'Use as the main version?'), fassung: { uid: r.uid, neu, ziel, sonst },
    html: `<p class="ftext">${esc(fuelle(L('Du hast die Übersetzung ({0}) bearbeitet. Als Hauptfassung wird sie der Text des Getränks; das bisherige Original bleibt als Übersetzung erhalten.', 'You edited the translation ({0}). As the main version it becomes the text of the drink; the previous original stays as a translation.'), sprName(ziel)))}</p>
     <div class="reihe" id="fassung-wahl"><button class="knopf" data-a="fassung-haupt">${L('Ja, als Hauptfassung', 'Yes, as the main version')}</button><button class="knopf hell" data-a="fassung-ueb">${L('Nein, nur die Übersetzung', 'No, only the translation')}</button><button class="knopf hell" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button></div>` };
  zeichne();
}
function fassungAnwenden(art) {
  const f = Z.fenster && Z.fenster.fassung, alt = f && getr(f.uid); if (!alt) return;
  try {
    let neu;
    if (art === 'ueb') neu = alsUebersetzung(alt, f.ziel, f.neu, sprache());
    else {
      const q = f.quelle || [alt.sprache, rateSprache(alt)].find((c) => SPRACH_CODES.includes(c) && c !== f.ziel);
      if (!q) { Z.fenster.titel = L('Sprache des Originals', 'Language of the original'); Z.fenster.html = `<p class="ftext">${esc(L('In welcher Sprache ist das bisherige Original geschrieben?', 'In which language is the previous original written?'))}</p><div class="tagwahl" id="quelle-wahl">${SPRACHEN.filter(([c]) => c !== f.ziel).map(([c, n]) => `<button class="chip" data-a="quelle-wahl" data-s="${c}" lang="${c}">${esc(n)}</button>`).join('')}</div>`; return zeichne(); }
      neu = alsHauptfassung(alt, f.ziel, f.neu, q, sprache()); Z.original = false; Z.lese = null;
    }
    getraenkSetzen({ ...alt, ...neu, ...(f.sonst || {}) });
    Z.fenster = null; Z.uid = alt.uid; Z.view = 'getraenk'; melde(L('Gespeichert', 'Saved'));
  } catch (x) { melde(x.message); }
}
/* ── Alle übersetzen (Einstellungen → KI): EIN Fenster. Ziel wählen; es nennt, wie viele Getränke diese Übersetzung noch nicht haben, und die
   geschätzten Kosten (Kern: kostenSchaetzung). Der Ladebalken zeigt den Stand. Schon Übersetzte werden übersprungen, ein Fehlschlag hält den
   Rest nicht auf; „Abbrechen“ oder das Schließen des Fensters hört sofort auf (auch der laufende Aufruf). „Ohne Alkohol“ gilt auch hier. ── */
const uebOffen = (ziel) => G.filterOhneAlkohol(A.getraenke, ohneAlk()).filter((r) => G.istSichtbar(r) && !uebersetzungPasst(r, (r.translations || {})[ziel]));
const UEB_KOPF = () => `<h2 class="mit-frag">${I('uebersetzen')}<span>${L('Alle übersetzen', 'Translate all')}</span><i class="ki-marke">KI</i></h2>`;
let uebLauf = null;
function alleUebFenster(ziel) {
  ziel = Z.uebZiel = SPRACHEN.some((x) => x[0] === ziel) ? ziel : (Z.uebZiel || (SPRACHEN.some((x) => x[0] === sprache()) ? sprache() : 'en'));
  const offen = uebOffen(ziel), n = offen.length, k = kostenSchaetzung(offen, [ziel], E.scan.stufe, sprache()), ort = sprache() === 'de' ? 'de-DE' : 'en-GB';
  const preis = k.usd == null ? '' : ' · ' + (k.usd < 0.01 ? L('unter 0,01 $', 'under $0.01') : fuelle(L('rund {0} $', 'around ${0}'), k.usd.toLocaleString(ort, { minimumFractionDigits: 2, maximumFractionDigits: 2 })));
  Z.fenster = { titel: L('Alle übersetzen', 'Translate all'), alleUeb: true, kopfHtml: UEB_KOPF(),
    html: `<div class="tagwahl" id="alle-ziel" role="group" aria-label="${L('Zielsprache', 'Target language')}">${SPRACHEN.map(([c, name]) => `<button class="chip" data-a="alle-ueb-ziel" data-ziel="${c}" aria-pressed="${c === ziel}">${esc(name)}</button>`).join('')}</div>`
      + (n ? `<p class="scan-was" id="alle-kosten" title="${esc(k.text)}">${fuelle(L('etwa {0} Token', 'about {0} tokens'), (Math.ceil(k.token / 100) * 100).toLocaleString(ort))}${preis}</p><div class="reihe"><button class="knopf gross" data-a="alle-ueb-los" title="${esc(helferHinaus('uebersetzung', offen[0], sprache()))}">${I('uebersetzen')}<span>${n === 1 ? L('1 Getränk übersetzen', 'Translate 1 drink') : fuelle(L('{0} Getränke übersetzen', 'Translate {0} drinks'), n)}</span><small id="alle-was">Anthropic · ${esc(kiWas('uebersetzung', offen[0]))}</small></button></div>`
        : `<p class="scan-was" id="alle-fertig">${I('check')}${L('Schon alles übersetzt', 'Everything is translated')}</p>`) };
}
async function alleUebersetzen() {
  const ziel = Z.uebZiel, offen = uebOffen(ziel), n = offen.length; if (!n || uebLauf) return;
  await schlLaden(); if (!SK.anthropic) return schluesselFenster('anthropic', 'alle-ueb');
  const lauf = uebLauf = { stopp: false, ab: new AbortController() }; let ok = 0, fehler = 0, grund = '';
  /* Das Fenster bleibt offen, solange übersetzt wird; in der freien Zeile steht am Handy der Ladebalken des Kerns. */
  Z.fenster = { titel: L('Alle übersetzen', 'Translate all'), uebLauf: lauf, kopfHtml: UEB_KOPF(), html: `<div class="ueb-lauf" id="ueb-lauf"></div><div class="reihe ende"><button class="knopf hell" data-a="alle-ueb-stopp">${I('x')}${L('Abbrechen', 'Cancel')}</button></div>` };
  zeichne();
  try { await W.mit(L('Getränke werden übersetzt …', 'Translating the drinks …'), async (w) => {
    for (let i = 0; i < n && !lauf.stopp; i++) { const r = getr(offen[i].uid); if (!r) continue;
      w.anteil(i / n); w.text(fuelle(L('{0} von {1}: {2}', '{0} of {1}: {2}'), i + 1, n, r.name));
      try { const t = await uebersetze(r, ziel, { schluessel: SK.anthropic, stufe: E.scan.stufe, sprache: sprache(), hol: (u, o) => fetch(u, { ...o, signal: lauf.ab.signal }) }); const jetzt = getr(r.uid); if (lauf.stopp || !jetzt) break; getraenkSetzen(uebersetzungAnRezept(jetzt, ziel, t, sprache())); ok++; }
      catch (f) { if (lauf.stopp) break; fehler++; grund = f.message; if (f.schluesselAbgelehnt || f.keinSchluessel || f.status === 402 || f.status === 429) break; }   /* ohne Schlüssel oder Guthaben scheitert auch der Rest */
    }
  }); } finally { uebLauf = null; }   /* was auch geschieht: der nächste Lauf darf beginnen */
  if (Z.fenster && Z.fenster.uebLauf === lauf) Z.fenster = null;
  melde(!ok && fehler ? grund : fuelle(L('+{0} übersetzt', '+{0} translated'), ok) + (fehler ? ' · ' + (fehler === 1 ? L('1 Fehler', '1 failed') : fuelle(L('{0} Fehler', '{0} failed'), fehler)) : '') + (lauf.stopp ? ' · ' + L('abgebrochen', 'cancelled') : ''));
}

/* ── Ordner verwalten (Vorbild: Mein Rezeptbuch). Dieselben Zeilen wie bei den Kategorien: Griff, Zeichen, Name, Zahl, Löschen.
   Die Zahl öffnet den Ordner auf der Startseite. Gelöscht wird nur der Ordner: die Getränke bleiben mit ihrer Kategorie. ── */
const ORD_ERKL = () => L('Ordner sind eigene Sammlungen neben den Kategorien, zum Beispiel „Sommerfest“ oder „Für Gäste“. Ein Getränk liegt in höchstens einem Ordner und behält seine Kategorie. Wird ein Ordner gelöscht, bleiben die Getränke.', 'Folders are your own collections next to the categories, e.g. “Summer party” or “For guests”. A drink is in one folder at most and keeps its category. If a folder is deleted, the drinks stay.');
function ordnerFenster() {
  const zeile = (o) => `<div class="kat-zeile ord-zeile" data-oid="${esc(o.id)}"><span class="griff" aria-hidden="true" title="${L('Zum Verschieben lange drücken oder ziehen', 'Long-press or drag to move')}">${I('griff')}</span><span class="kat-zeichen">${o.bild ? `<img class="sticker" src="${esc(o.bild)}" alt="" loading="lazy">` : o.ico ? `<span class="kemoji" aria-hidden="true">${esc(o.ico)}</span>` : I('folder')}</span><input class="feld ord-name" data-oid="${esc(o.id)}" value="${esc(ordnerName(o))}" placeholder="${L('Name des Ordners', 'Folder name')}" aria-label="${L('Name des Ordners', 'Folder name')}" autocomplete="off"><button class="chip ord-auf" data-kat="ordner:${esc(o.id)}" data-geh="1" ${o.anzahl ? '' : 'disabled'} aria-label="${esc(fuelle(L('{0} Getränke in „{1}“ ansehen', 'View {0} drinks in “{1}”'), o.anzahl, ordTitel(o)))}">${o.anzahl}</button><button class="rund klein" data-a="ordner-weg" data-oid="${esc(o.id)}" aria-label="${esc(fuelle(L('Ordner „{0}“ löschen', 'Delete folder “{0}”'), ordTitel(o)))}">${I('trash')}</button></div>`;
  Z.fenster = { titel: ordMehr(), ord: true, kopfHtml: `<h2 class="mit-frag">${I('folder')}<span>${ordMehr()}</span>${frag(ORD_ERKL() + ' ' + L('Zum Ordnen eine Zeile am Griff lange drücken oder mit der Maus ziehen. Ein Getränk legst du über seine Werkzeuge (Winkel am Namen) in einen Ordner.', 'To reorder, long-press a row at the handle or drag it with the mouse. Put a drink into a folder via its tools (the chevron at the name).'))}</h2>`,
    html: `<div class="kat-liste" id="ord-liste">${ordListe().map(zeile).join('') || `<p class="leer" id="ord-leer">${L('Noch kein Ordner.', 'No folder yet.')}</p>`}</div><div class="reihe" style="margin-top:12px"><button class="knopf" data-a="ordner-neu">${I('plus')}${L('Neuer Ordner', 'New folder')}</button></div>` };
}
function ordnerWahlFenster(uid) {
  const r = getr(uid); if (!r) return; const jetzt = ordnerVonRezept(r, A.ordner);
  const zeilen = A.ordner.map((o) => `<button class="ezeile" data-a="ordner-setzen" data-oid="${esc(o.id)}" data-uid="${esc(uid)}" aria-pressed="${String(o.id) === jetzt}">${o.ico ? `<i class="ezeichen" aria-hidden="true">${esc(o.ico)}</i>` : I('folder')}<span><b>${esc(ordTitel(o))}</b></span>${String(o.id) === jetzt ? I('check') : ''}</button>`).join('')
    + (jetzt ? `<button class="ezeile" data-a="ordner-setzen" data-oid="" data-uid="${esc(uid)}">${I('x')}<span><b>${L('aus dem Ordner nehmen', 'take out of the folder')}</b></span></button>` : '');
  Z.fenster = { titel: L('In einen Ordner legen', 'Put into a folder'), kopfHtml: `<h2 class="mit-frag">${I('folder')}<span>${L('In einen Ordner legen', 'Put into a folder')}</span>${frag(ORD_ERKL())}</h2>`,
    html: `${zeilen ? `<div class="eliste" id="ord-wahl">${zeilen}</div>` : ''}<form id="ordneuform" class="webzeile" data-uid="${esc(uid)}" style="margin-top:10px">${I('plus')}<input name="n" placeholder="${L('Neuen Ordner anlegen', 'Create new folder')}" aria-label="${L('Neuer Ordner', 'New folder')}" autocomplete="off" enterkeyhint="done"><button class="feldknopf akz" aria-label="${L('Anlegen und hineinlegen', 'Create and put in')}" title="${L('Anlegen und hineinlegen', 'Create and put in')}">${I('check')}</button></form>` };
}
function ordnerSetzen(uid, oid) {
  const o = findeOrdner(A.ordner, oid); A.getraenke = legeIn(A.getraenke, A.ordner, uid, oid); sichern(); Z.fenster = null;
  melde(o ? fuelle(L('Im Ordner „{0}“', 'In the folder “{0}”'), ordTitel(o)) : L('Aus dem Ordner genommen', 'Taken out of the folder'));
}

/* ── Bedienung ── */
/** „Aktualisieren“ oben, gemeinsames Buch offen: Eigenes geht hinaus, Neues kommt herein; was es war, steht kurz da, bevor eine neue Fassung der App geholt wird. */
const rgAktuell = () => rgUi().then((u) => u.aktualisieren(true)).catch(() => false);
const TUN = {
  kategorien() { katFenster(); },
  ordner() { ordnerFenster(); },
  'ordner-neu'() { const a = ordAnlegen(A.ordner, ''); A.ordner = a.ordner; sichern(); ordnerFenster(); zeichne(); const f = document.querySelector(`.ord-name[data-oid="${a.id}"]`); if (f) f.focus(); return false; },
  /* Rückgängig stellt genau diesen Ordner und seine Zuordnungen wieder her (kein alter Stand: was inzwischen dazukam, bleibt). */
  'ordner-weg'(b) { const id = b.dataset.oid, o = findeOrdner(A.ordner, id); if (!o) return; const stelle = A.ordner.indexOf(o), l = ordLoeschen(A.getraenke, A.ordner, id), drin = new Set(A.getraenke.filter((x, i) => x !== l.rezepte[i]).map((x) => x.uid));
    A.getraenke = l.rezepte; A.ordner = l.ordner; sichern(); ordnerFenster();
    melde(l.betroffen === 1 ? L('1 Getränk bleibt', '1 drink stays') : l.betroffen ? fuelle(L('{0} Getränke bleiben', '{0} drinks stay'), l.betroffen) : L('Ordner gelöscht', 'Folder deleted'), L('Rückgängig', 'Undo'), () => {
      if (!findeOrdner(A.ordner, id)) A.ordner = [...A.ordner.slice(0, stelle), o, ...A.ordner.slice(stelle)];
      A.getraenke = A.getraenke.map((x) => (drin.has(x.uid) && !x.folder ? { ...x, folder: String(id) } : x)); sichern(); if (Z.fenster && Z.fenster.ord) ordnerFenster(); });
    return false; },
  'ordner-zuordnen'() { ordnerWahlFenster(Z.uid); },
  'ordner-setzen'(b) { ordnerSetzen(b.dataset.uid, b.dataset.oid); return false; },
  gmenue() { getraenkMenue(); },
  'gm-drucken'() { const r = getr(Z.uid); if (!r) return false; Z.fenster = null; zeichne();
    /* Quanto costa?: im Druck zeigen (abwählbar im Rechner) – dafür erst den Kern holen, falls das Getränk Kosten trägt */
    (r.kosten && (r.kosten.verlauf || []).length && r.kosten.druck !== false ? kostenKern().catch(() => {}) : Promise.resolve()).then(() => drucke(druckGetraenk(r), { sprache: sprache() })).catch((f) => melde(f.message)); return false; },
  kosten() { const uid = Z.uid; kostenUi().then((k) => k.oeffnen(uid)).catch(() => melde(L('Der Rechner lädt gerade nicht.', 'The calculator does not load right now.'))); return false; },
  'gm-qr'() { qrFenster(); return false; },
  'qr-kopieren'() { (navigator.clipboard ? navigator.clipboard.writeText(Z.teil || '') : Promise.reject(new Error('ohne Zwischenablage'))).then(() => melde(L('Link kopiert', 'Link copied')), () => melde(L('Kopieren ging nicht', 'Copying failed'))); return false; },
  'qr-teilen'() { teilen(Z.teilTitel || '', Z.teil || ''); return false; },
  'qr-paket'() { paketQrFenster(); return false; },
  'pq-zeigen'() { pqZeigen(); return false; },
  'gm-uebersetzen'() { uebersetzFenster().then(zeichne); return false; },
  'gm-ueb-los'(b) { uebersetzeEins(b.dataset.ziel); return false; },
  'gm-recht'() { kiAmGetraenk('rechtschreibung'); return false; },
  'gm-naehr'() { kiAmGetraenk('naehrwerte'); return false; },
  original() { Z.original = !Z.original; },
  'blatt-vor'() { blaettern(1); return false; }, 'blatt-zur'() { blaettern(-1); return false; },
  lese(b) { const c = b.dataset.s; if (c === 'orig') Z.original = true; else { Z.original = false; Z.lese = { uid: Z.uid, s: c }; } },
  'ueb-weg'(b) { Z.uebWeg = b.dataset.w; uebersetzFenster().then(zeichne); return false; },
  'fassung-haupt'() { fassungAnwenden('haupt'); return false; },
  'fassung-ueb'() { fassungAnwenden('ueb'); return false; },
  'quelle-wahl'(b) { const f = Z.fenster && Z.fenster.fassung; if (f) { f.quelle = b.dataset.s; fassungAnwenden('haupt'); } return false; },
  'alle-ueb'() { alleUebFenster(); },
  'alle-ueb-ziel'(b) { alleUebFenster(b.dataset.ziel); },
  'alle-ueb-los'() { alleUebersetzen(); return false; },
  'alle-ueb-stopp'() { Z.fenster = null; },   /* zeichne() bemerkt das geschlossene Fenster und bricht den Lauf ab */
  'toast-tun'() { const t = toastTun; toastTun = null; Z.toast = ''; Z.toastKnopf = ''; clearTimeout(melde.uhr); if (t) t(); },
  'einst-auf'(b) { const g = b.dataset.g; if (Z.einstAuf.has(g)) Z.einstAuf.delete(g); else Z.einstAuf.add(g); },
  kontrast() { E.kontrast = !E.kontrast; einstSichern(); },   /* gesetzt wird er beim Zeichnen (kernStil); gilt hell und dunkel */
  hinweise() { E.hinweiseAus = !E.hinweiseAus; einstSichern(); melde(E.hinweiseAus ? L('Hinweis-Blasen aus', 'Tooltips off') : L('Hinweis-Blasen an', 'Tooltips on')); },
  'lab-kat'(b) { Z.lab.zutaten = ($('#labzutaten') && $('#labzutaten').value) || Z.lab.zutaten; Z.lab.kat = b.dataset.k; },
  'lab-geschmack'(b) { Z.lab.zutaten = ($('#labzutaten') && $('#labzutaten').value) || Z.lab.zutaten; const g = Z.lab.geschmack, x = b.dataset.g; Z.lab.geschmack = g.includes(x) ? g.filter((y) => y !== x) : [...g, x]; },
  'lab-erfinden'() { labErfinden(); return false; },
  'lab-verwerfen'() { Z.lab.entwurf = null; },
  'lab-sichern'() { const e = Z.lab.entwurf; if (!e) return; const d = LAB.getraenkAusEntwurf(e, { cat: Z.lab.kat });
    const r = G.getraenkNormalisieren({ ...d, id: A.getraenke.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1, uid: G.neueUid(A.knoten) }); Object.assign(r, { labStatus: d.labStatus, labRatings: [], labScore: 0, labGen: true, labRevision: 0, labLog: d.labLog, notes: d.notes });
    A.getraenke.unshift(r); Z.lab.entwurf = null; sichern(); melde(L('Im Labor', 'In the lab')); },
  'lab-bewerten'(b) { const r = getr(b.dataset.u); if (r) labBewertenFenster(r); },
  'lab-annehmen'(b) { const r = getr(b.dataset.u); if (!r) return; LAB.annehmen(r); sichern(); melde(L('Im Buch', 'In the book')); },
  'lab-favorit'(b) { const r = getr(b.dataset.u); if (!r) return; const an = LAB.favorit(r); sichern(); melde(an ? L('Geschützt', 'Protected') : L('Schutz aus', 'Protection off')); },
  'lab-entfernen'(b) { const r = getr(b.dataset.u); if (!r) return; if (r.labFavorite) { melde(L('Erst den Schutz aufheben', 'Remove protection first')); return; }
    frage(L('Aus dem Labor verwerfen', 'Discard from the lab'), fuelle(L('„{0}“ wird verworfen. Es bleibt unter „Entfernte Getränke“ und lässt sich wiederherstellen.', '“{0}” will be discarded. It stays under “Removed drinks” and can be restored.'), esc(r.name)), L('Verwerfen', 'Discard'), () => { LAB.entfernen(r); sichern(); fZu(); }, true); return false; },
  'lab-zurueck'(b) { const r = getr(b.dataset.u); if (!r) return; LAB.wiederherstellen(r); sichern(); melde(L('Zurück im Labor', 'Back in the lab')); },
  'lab-entfernte'() { Z.lab.entfernteAuf = !Z.lab.entfernteAuf; },
  'lab-ueberarbeiten'(b) { const r = getr(b.dataset.u); if (r) labUeberarbeitenFenster(r); },
  'lab-rev-ja'(b) { const r = getr(b.dataset.u); if (!r) return; LAB.ueberarbeitungAnnehmen(r); sichern(); melde(L('Neue Fassung aktiv', 'New version active')); },
  'lab-rev-nein'(b) { const r = getr(b.dataset.u); if (!r) return; LAB.ueberarbeitungAblehnen(r); sichern(); melde(L('Original bleibt', 'Original kept')); },
  'lab-solo'() { A.einstellungen.labSolo = !labSolo(); sichern(); melde(labSolo() ? L('Eine Bewertung genügt', 'One rating is enough') : L('Drei Bewertungen', 'Three ratings')); },
  anthropic() { schluesselFenster('anthropic'); return false; },
  'schluessel-pruefen'(b) { const a = b.dataset.anbieter, wert = ($('.schlform [name=k]') && $('.schlform [name=k]').value.trim()) || SK[a];
    W.mit(L('Schlüssel wird geprüft …', 'Checking the key …'), () => pruefeSchluessel(a, wert, { sprache: sprache() })).then((p) => { const st = $('#schl-stand'); if (st) { st.textContent = p.text; st.dataset.ok = String(p.ok); } }); return false; },
  'neu-tab'(b) { diktatAus(); neuBlatt(b.dataset.t); return false; },
  'neu-form'() { editor(null); return false; },
  'neu-labor'() { Z.fenster = null; geh('labor'); return false; },
  'entd-suchen'() { entdeckenHolen('suche'); return false; }, 'entd-zufall'() { entdeckenHolen('vorschlag'); return false; }, 'entd-nimm'(b) { entdeckenNimm(b.dataset.id); return false; },
  'entd-gruppe'(b) { if (Z.entd) { Z.entd.gruppe = b.dataset.g; entdeckenHolen('vorschlag'); } return false; },
  'web-einfuegen'() { const w = Z.web; if (!w) return false; webLesen(); w.stand = 'einfuegen'; neuBlatt('web'); const t = $('#web-text'); if (t) t.focus(); return false; },
  'scan-raus'() { if (Z.scan) { Z.scan.entschieden = 'raus'; neuBlatt('scan'); } return false; },
  'scan-rein'() { const sc = Z.scan; if (!sc) return false; W.mit(L('Datei wird vorbereitet …', 'Preparing the file …'), () => vorbereiten(sc.dateien[0], { sprache: sprache(), zudecken: false })).then((v) => { sc.v = v; sc.entschieden = 'rein'; }, (f) => melde(f.message)).then(() => neuBlatt('scan')); return false; },
  'fund-gross'() { if (Z.scan) { Z.scan.gross = !Z.scan.gross; neuBlatt('scan'); } return false; },
  'web-holen'() { webHolen(); return false; },
  'web-eingefuegt'() { webLesen(); if (Z.web) webAuswerten(Z.web.text); return false; },
  'web-ohne-ki'() { const w = Z.web, r = w && ohneKi(w.seitentext, webAdresse(w.adresse)); if (!r) { melde(L('Ohne KI ließ sich kein Getränk erkennen.', 'No drink could be recognised without AI.')); return false; } webInsFormular({ ...r, cat: '' }, r.sicher ? L('Ohne KI aufgeteilt. Bitte prüfen und speichern.', 'Split without AI. Please check and save.') : L('Ohne Überschriften aufgeteilt. Bitte genau prüfen.', 'Split without headings. Please check carefully.')); return false; },
  'web-mit-ki'() { webMitKi(); return false; },
  'scan-kamera'() { Z.glasWahl = false; $('#datei-kamera').click(); return false; }, 'scan-datei'() { Z.glasWahl = false; $('#datei-scan').click(); return false; },
  'scan-glas'() { Z.glasWahl = true; $('#datei-kamera').click(); return false; },
  'scan-anbieter'(b) { E.scan = { ...E.scan, anbieter: b.dataset.w }; Z.scanMehr = true; einstSichern(); neuBlatt('scan'); return false; },
  'scan-stufe'(b) { E.scan = { ...E.scan, stufe: b.dataset.w }; Z.scanMehr = true; einstSichern(); neuBlatt('scan'); return false; },
  'scan-neu'() { Z.scan = null; neuBlatt('scan'); return false; },
  'scan-senden'() { scanSenden(); return false; },
  'scan-pruefen'() { const d = Z.scan && Z.scan.dateien[0]; if (!d) return false;
    W.mit(L('Datei wird im Gerät geprüft …', 'Checking the file on this device …'), () => dateiPruefen(d.name, d)).then((p) => { Z.fenster = { titel: L('Prüfung', 'Check'), html: `${pruefHtml(p, sprache())}<div class="reihe ende"><button class="knopf hell" data-a="neu-tab" data-t="scan">${I('left')}${L('Zurück', 'Back')}</button></div>` }; zeichne(); }); return false; },
  'sinn-erneut'() { sem.erneut = false; sem.nochmal = 0; sem.laeuft = false; const f = Z.suche.trim().toLowerCase(); if (f) { semStatus(L('Sinn-Suche wird vorbereitet …', 'Preparing meaning search …')); semLauf(f); } else semVorbereiten(); return false; },
  sinn() { if (E.sinn) { E.sinn = false; sem.ids = []; sem.weniger = []; sem.fuer = ''; einstSichern(); melde(L('Sinn-Suche aus', 'Meaning search off')); return; }
    frage(L('Sinn-Suche einschalten?', 'Turn on meaning search?'), L('Sie findet Getränke auch nach Bedeutung, zum Beispiel „etwas Erfrischendes“ oder „für den Winter“. Dafür lädt die App einmalig ein Sprachmodell aus dem Netz (etwa 120 MB). Danach rechnet sie im Gerät; deine Getränke gehen nirgendwohin.', 'It also finds drinks by meaning, e.g. “something refreshing” or “for winter”. For this the app loads a language model from the internet once (about 120 MB). After that it works on the device; your drinks go nowhere.'), L('Einschalten', 'Turn on'), () => { E.sinn = true; sem.status = ''; einstSichern(); Z.fenster = null; zeichne(); if (Z.suche.trim()) semPlanen(); else semVorbereiten(); }); return false; },
  'plan-waehlen'(b) { planWahl(b.dataset.tag); }, planen() { planWahl(null, Z.uid); },
  'plan-setzen'(b) { A.plan = planen(A.plan, b.dataset.tag, b.dataset.uid); sichern(); Z.fenster = null; if (Z.view !== 'plan') melde(L('Im Wochenplan eingetragen.', 'Added to the week plan.')); },
  'plan-weg'(b) { A.plan = entplanen(A.plan, b.dataset.tag, b.dataset.uid); sichern(); },
  'plan-woche'(b) { const d = new Date(Z.planTag); d.setDate(d.getDate() + Number(b.dataset.tage)); Z.planTag = d; },
  'plan-heute'() { Z.planTag = new Date(); },
  'plan-einkauf'() { const w = woche(Z.planTag); let n = 0, da = 0;
    for (const t of w.tage) for (const uid of A.plan[tagIso(t)] || []) { const r = getr(uid); if (!r) continue; const v = sicht(r); if (A.einkauf.some((p) => !p.ok && p.fuer.includes(v.name))) { da++; continue; } einkaufDazu(v, Number(r.servings) || 1, v.name); n++; }
    sichern(); melde(n ? fuelle(L('{0} Getränke auf die Einkaufsliste gesetzt.', '{0} drinks added to the shopping list.'), n) : L('Alle Getränke der Woche stehen schon auf der Liste.', 'All drinks of the week are already on the list.')); },
  /* Text-Import ohne KI (Kern: import/text.mjs, kennt seit 0.15 auch oz, Barlöffel, Dash …). Das Ergebnis steht im Formular
     zum Prüfen; gespeichert wird erst dort. Nichts geht ins Netz. */
  'text-import'() { Z.flAuf = false; neuBlatt('text'); return false; },
  'text-aufteilen'() {
    const t = $('#imptext') && $('#imptext').value, r = rezeptAusText(t); if (!r) { melde(L('Bitte zuerst einen Text einfügen.', 'Please paste a text first.')); return false; }
    diktatAus();
    const ings = r.ings.map((z) => ({ amt: z.amt, unit: z.unit, name: z.note ? `${z.name} (${z.note})` : z.name }));
    const alk = G.alkoholBefund({ ings }).alkohol;
    editor({ name: r.name || '', servings: r.servings || 1, prepTime: r.prepTime || null, ings, steps: r.steps, alcohol: alk, cat: alk ? 'ckt' : (katOffen() || 'mock'),
      hinweis: r.sicher ? L('Aus dem Text übernommen. Bitte prüfen und speichern.', 'Taken from the text. Please check and save.') : L('Ohne Überschriften „Zutaten“/„Zubereitung“ geraten. Bitte genau prüfen.', 'Guessed without “Ingredients”/“Method” headings. Please check carefully.') }, true);
    return false; },
  'bilder-filter'(b) { Z.bilder.filter = b.dataset.f; }, 'bilder-gross'() { Z.bilder.gross = !Z.bilder.gross; },
  'bild-wahl'(b) { const w = Z.bilder.wahl, u = b.dataset.uid; if (w.has(u)) w.delete(u); else w.add(u); },
  'bilder-alle-wahl'() { const w = Z.bilder.wahl, alle = [...document.querySelectorAll('.bildkachel')].map((x) => x.dataset.uid); if (w.size === alle.length) w.clear(); else alle.forEach((u) => w.add(u)); },
  'bilder-weg'() { const u = [...Z.bilder.wahl]; if (!u.length) return false; frage(L('Bilder löschen', 'Delete pictures'), fuelle(L('{0} Bilder werden entfernt. Die Getränke mit ihrem Text bleiben.', '{0} pictures will be removed. The drinks and their text stay.'), u.length), L('Löschen', 'Delete'), () => { Z.fenster = null; bilderLoeschen(u, L('vor „Bilder löschen“', 'before deleting pictures')); }, true); return false; },
  'bilder-alle-weg'() { const u = A.getraenke.filter((r) => r.img).map((r) => r.uid); frage(L('Alle Bilder löschen', 'Delete all pictures'), fuelle(L('{0} Bilder werden entfernt. Die Getränke mit ihrem Text bleiben.', '{0} pictures will be removed. The drinks and their text stay.'), u.length), L('Alle Bilder löschen', 'Delete all pictures'), () => { Z.fenster = null; bilderLoeschen(u, L('vor „Alle Bilder löschen“', 'before deleting all pictures')); }, true); return false; },
  'bild-dazu'(b) { Z.uid = b.dataset.uid; Z.bildWerk = false; bildBlatt(); return false; },
  'kat-neu'() { const a = katAnlegen(A.kategorien, L('Neue Kategorie', 'New category')); A.kategorien = a.kat; sichern(); katFenster(); zeichne(); const f = document.querySelector(`.kat-name[data-kid="${a.id}"]`); if (f) { f.focus(); f.select(); } return false; },
  'kat-weg'(b) { const id = b.dataset.kid; if (katZahl(A.getraenke, id)) katWegFenster(id); else katLoeschenMit(id, null); },
  'kat-weg-ziel'(b) { katLoeschenMit(b.dataset.kid, b.dataset.ziel); return false; },
  'kat-zurueck'(b) { A.kategorien = { ...A.kategorien, ausgeblendet: A.kategorien.ausgeblendet.filter((x) => x !== b.dataset.kid) }; sichern(); katFenster(); },
  'kat-emoji'(b) { const id = b.dataset.kid, bilder = A.getraenke.filter((r) => G.istSichtbar(r) && r.img && katVonRezept(r) === id), gew = A.kategorien.namen[id] && A.kategorien.namen[id].bild, jetzt = (katBild(A.getraenke, A.kategorien, id) || {}).uid;
    Z.fenster = { titel: L('Bild oder Zeichen', 'Picture or symbol'), html: `${bilder.length ? `<h3 class="eh">${L('Foto als Sticker', 'Photo as sticker')}${frag(L('Ein kleines Foto aus dieser Kategorie, wie ein Sticker. Ohne Wahl steht das erste Getränk mit Bild.', 'A small photo from this category, like a sticker. Without a choice, the first drink with a picture is used.'))}</h3><div class="sticker-raster">${bilder.map((r) => `<button data-a="kat-bild-setzen" data-kid="${esc(id)}" data-uid="${esc(r.uid)}" aria-pressed="${r.uid === jetzt}" aria-label="${esc(r.name)}"><img src="${esc(r.img)}" alt="" loading="lazy"></button>`).join('')}</div>${gew ? `<div class="reihe"><button class="knopf hell" data-a="kat-bild-setzen" data-kid="${esc(id)}" data-uid="">${L('Vorgabe: erstes Bild', 'Default: first picture')}</button></div>` : ''}<h3 class="eh">${L('Zeichen, wenn es kein Bild gibt', 'Symbol if there is no picture')}</h3>` : `<p class="ftext">${L('In dieser Kategorie hat noch kein Getränk ein Bild. Bis dahin steht das Zeichen.', 'No drink in this category has a picture yet. Until then the symbol is shown.')}</p>`}<div class="emoji-raster">${EMOJI.map((x) => `<button data-a="kat-emoji-setzen" data-kid="${esc(id)}" data-em="${x}" aria-label="${x}">${x}</button>`).join('')}</div><div class="reihe ende"><button class="knopf hell" data-a="kat-emoji-setzen" data-kid="${esc(id)}" data-em="">${L('Vorgabe', 'Default')}</button><button class="knopf hell" data-a="kategorien">${L('Zurück', 'Back')}</button></div>` }; },
  'kat-bild-setzen'(b) { A.kategorien = bildWaehlen(A.kategorien, b.dataset.kid, b.dataset.uid || null); sichern(); katFenster(); },
  'kat-emoji-setzen'(b) { const id = b.dataset.kid, e = b.dataset.em, namen = { ...A.kategorien.namen }, v = { ...(namen[id] || {}) }; if (e) v.emoji = e; else delete v.emoji; if (Object.keys(v).length) namen[id] = v; else delete namen[id];
    A.kategorien = { ...A.kategorien, namen, eigene: A.kategorien.eigene.map((c) => (c.id === id && !e ? (({ emoji, ...rest }) => rest)(c) : c)) }; sichern(); katFenster(); },
  'ek-laden-neu'() { Z.fenster = { titel: L('Neuer Laden', 'New shop'), html: `<form id="ladenform" class="felder" autocomplete="off"><label>${L('Name', 'Name')}<input class="feld" name="n" required placeholder="${L('z. B. Getränkemarkt', 'e.g. drinks store')}"></label><div class="reihe ende"><button type="button" class="knopf hell" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button><button class="knopf" type="submit">${I('check')}${L('Anlegen', 'Create')}</button></div></form>` }; },
  alk() { A.einstellungen.ohneAlkohol = !ohneAlk(); const r = getr(Z.uid); if (ohneAlk() && r && G.hatAlkohol(r)) { Z.view = 'start'; Z.uid = null; } if (!ordWahl() && !kats().some((x) => x.c.id === Z.kat)) Z.kat = 'all'; sichern(); },
  kopf() { Z.kopfAuf = !Z.kopfAuf; Z.menue = null; },
  async installieren() { if (INST.kannFragen()) await INST.fragen(); else melde(istApple() ? L('Teilen → „Zum Home-Bildschirm“', 'Share → “Add to Home Screen”') : L('Browser-Menü ⋮ → „App installieren“', 'Browser menu ⋮ → “Install app”')); },
  'rg-rezept'() { rgUi().then((u) => u.rezept()).catch(() => melde(L('Das ließ sich gerade nicht laden.', 'That could not be loaded right now.'))); return false; },
  'rg-auf'() { rgUi().then((u) => u.auf()).catch(() => melde(L('Das ließ sich gerade nicht laden.', 'That could not be loaded right now.'))); return false; },
  async 'pro-update'() { if (E.regal && await rgAktuell()) return false; if (UPD.da()) { UPD.pruefen(true).then(() => { if (UPD.text()) UPD.laden(); }); return false; }
    melde(L('Neue Fassungen kommen als neue App-Datei – die Seite dazu öffnet sich.', 'New versions come as a new app file – opening the page.')); setTimeout(() => { location.href = 'https://github.com/lausiklauskn-png/Mein-Mixarium/releases/latest'; }, 1200); return false; },
  'pro-update-laden'() { UPD.laden(); return false; },
  async aktualisieren() { if (E.regal && await rgAktuell()) await new Promise((r) => setTimeout(r, 2600)); melde(L('Neueste Fassung wird geholt …', 'Fetching the latest version …')); const e = await aktualisieren({ cachePrefix: 'mixarium-neu-', probe: './sw.js' }); if (e === 'offline') melde(L('Ohne Netz – die App bleibt, wie sie ist', 'Offline – the app stays as it is')); else location.reload(); },
  navzu() { E.navZu = !E.navZu; einstSichern(); },
  'nav-seite'() { nsLaden().then((m) => m.menueAuf()); return false; },
  'nav-seite-setzen'(b) { nsLaden().then((m) => m.setzen(b.dataset.seite)); return false; },
  menue(b) { Z.menue = Z.menue === b.dataset.m ? null : b.dataset.m; Z.flAuf = false; },
  'fl-auf'() { if (Date.now() - flGezogen < 500) return; Z.flAuf = true; Z.flPos = false; },
  'fl-zu'() { Z.flAuf = false; Z.flPos = false; },
  'fl-pos'() { Z.flPos = true; Z.flAuf = true; },
  'fl-schieb'(b) { const rr = b.dataset.r, f = { ...E.fl }, k = (v) => Math.min(88, Math.max(12, v)), SCHRITT = 15;
    if (f.seite === 'u') { if (rr === 'links') f.oben = k(f.oben - SCHRITT); else if (rr === 'rechts') f.oben = k(f.oben + SCHRITT); else if (rr === 'hoch') { f.seite = f.oben < 50 ? 'l' : 'r'; f.oben = 75; } }
    else { if (rr === 'hoch') f.oben = k(f.oben - SCHRITT); else if (rr === 'runter') { if (f.oben >= 85) { f.oben = f.seite === 'l' ? 15 : 85; f.seite = 'u'; } else f.oben = k(f.oben + SCHRITT); } else if (rr === 'links') f.seite = 'l'; else if (rr === 'rechts') f.seite = 'r'; }
    E.fl = f; einstSichern(); },
  'zur-suche'() { Z.view = 'start'; Z.uid = null; zeichne(); const s = $('#suche'); if (s) s.focus(); return false; },
  oben() { Z.flAuf = false; setTimeout(() => $('.haupt').scrollTo({ top: 0, behavior: 'smooth' })); },
  zurueck() { Z.flAuf = false; history.back(); return false; },
  fokus() { Z.fokus = !Z.fokus; },
  vollbild() { const an = !(vollAn() || Z.fokus);
    /* Runde 4c (Klaus 22.12.2026): am Handy steht „nur das Getränk“ als eigener Schritt im Verlauf – die Zurück-Geste beendet zuerst das Vollbild und
       bleibt beim Getränk; der Knopf nimmt den Schritt wieder mit weg (das folgende popstate zählt nicht). Vorher verbrauchte die Geste den Schritt des
       Getränks, und das nächste Zurück verließ die App. */
    if (!breit() && !an && history.state && history.state.fokus) { Z.fokus = false; fokusZurueck = true; history.back(); return; }
    Z.fokus = an; if (an && !breit()) history.pushState({ ...(history.state || {}), fokus: true }, ''); },   /* zeichne() gleicht das Vollbild ab; ohne Vollbild steht das Getränk trotzdem allein da */
  bildwerk() { Z.bildWerk = !Z.bildWerk; },
  stern(b) { const r = getr(Z.uid), n = Number(b.dataset.n); if (!r) return; const alt = (r.rating && Number(r.rating.stars)) || 0; r.rating = { comment: '', imps: [], ...(r.rating || {}), stars: alt === n ? 0 : n }; r.modified = Date.now(); sichern(); },
  diktat(b) { (async () => { if (!diktatLaeuft() && !(await SR.mikro('diktat'))) { melde(L('Ohne Mikrofon-Erlaubnis geht es nicht.', 'It does not work without microphone permission.')); return; } const feld = $(b.dataset.ziel), code = sprachCode(); diktat(feld, code, (an) => { const k = document.querySelector(`.mikro[data-ziel="${b.dataset.ziel}"]`); if (k) { k.setAttribute('aria-pressed', String(an)); k.classList.toggle('an', an); } }, { beiFehler: (satz) => melde(satz), ...SR.diktatWahl(code, b.dataset.ziel) }); })(); return false; },   /* SR: Google oder Whisper auf dem Gerät (Einstellungen › Spracherkennung) */
  bildblatt() { Z.bildWerk = false; bildBlatt(); return false; },
  ausschnitt() { if (!zsOeffnen(Z.uid)) return ausschnittFenster(), false; Z.fenster = null; history.pushState({ v: 'bild' }, ''); },
  'zs-lage'(b) { const [x, y] = b.dataset.l.split(','); Z.zs.x = +x; Z.zs.y = +y; zsZeigen(); return false; },
  'zs-null'() { Object.assign(Z.zs, { x: 50, y: 50, z: 1 }); $('#zs-zoom').value = 100; zsZeigen(); return false; },
  'zs-ok'() { const z = Z.zs, r = z && getr(z.uid); if (!r) return false; r.imgCrop = { ...(r.imgCrop || {}), x: Math.round(z.x), y: Math.round(z.y), scale: Math.round(z.z * 100) / 100 }; r.modified = Date.now(); sichern(); history.back(); melde(L('Bild angepasst.', 'Picture adjusted.')); return false; },
  'zs-zu'() { history.back(); return false; },
  'zs-datei'() { $('#bbdatei').click(); return false; },
  'zs-blatt'() { const uid = Z.zs && Z.zs.uid; history.back(); blattOeffnen(uid); return false; },
  'zs-ki'() { history.back(); bildErzeugen(false); return false; },
  'zs-gratis'() { history.back(); bildErzeugen(true); return false; },
  'zs-weg'() { const r = getr(Z.zs.uid); if (!r) return false; const alt = { img: r.img, imgCrop: r.imgCrop }, gem = gemVorher(r); r.img = ''; delete r.imgCrop; r.modified = Date.now(); sichern(); history.back(); melde(L('Bild entfernt.', 'Picture removed.'), L('Rückgängig', 'Undo'), () => { Object.assign(r, alt); sichern(); zeichne(); }); geteiltesGeaendert(gem); return false; },
  'ausschnitt-ok'() { const r = getr(Z.uid); r.imgCrop = { ...(r.imgCrop || {}), x: Number($('#asx').value), y: Number($('#asy').value), scale: 1 }; sichern(); Z.fenster = null; melde(L('Ausschnitt gespeichert.', 'Section saved.')); return false; },
  'bild-datei'() { $('#bbdatei').click(); return false; },
  'kat-alle-ziel'(b) { katAlleVerschieben(b.dataset.kid, b.dataset.ziel); return false; },
  'ki-bild'() { bildErzeugen(false); return false; }, 'gratis-bild'() { bildErzeugen(true); return false; },
  schluessel(b) { schluesselFenster((b && b.dataset.anbieter) || 'openai'); return false; },
  'schluessel-weg'(b) { const a = b.dataset.anbieter; S.weg(a).then(() => { SK[a] = ''; Z.fenster = null; melde(L('Schlüssel gelöscht', 'Key deleted')); }); return false; },
  tresor() { tresorFenster(); return false; },
  'tresor-holen'(b) { tresorHolen(b.dataset.id); return false; },
  'tresor-weg'(b) { tr.loeschen(b.dataset.id).then(tresorFenster); return false; },
  loeschen() { Z.bildWerk = false; Z.fenster = { uid: Z.uid }; return TUN['ed-loeschen'](); },
  mixkopf() { Z.mixKopf = !Z.mixKopf; },
  'mix-zu'() { history.back(); return false; },
  sv() { schritt(1); return false; }, sz() { schritt(-1); return false; },
  fertig() { history.back(); setTimeout(() => melde(L('Fertig. Zum Wohl!', 'Done. Cheers!')), 60); return false; },
  plus() { Z.port = Math.min(99, Z.port + 1); }, minus() { Z.port = Math.max(1, Z.port - 1); },
  'schrift-100'() { E.schrift = 100; einstSichern(); },
  einheit() { const f = ['auto', 'orig', 'ml', 'cl', 'oz']; E.einheit = f[(f.indexOf(E.einheit) + 1) % f.length]; Z.einheit = null; einstSichern(); },
  neu() { Z.flAuf = false; neuBlatt(''); return false; },
  bearbeiten() { const roh = getr(Z.uid), ueb = uebGezeigt(roh); editor(ueb ? { ...roh, ...kernSicht(roh, ueb), uid: roh.uid } : roh); if (Z.fenster && ueb) Z.fenster.ueb = ueb; return false; },
  'ed-bildweg'() { Z.fenster.img = ''; $('#edbild').innerHTML = platzbild({ name: 'x' }); return false; },
  'ed-loeschen'() { const r = getr(Z.fenster.uid); frage(L('Getränk löschen', 'Delete drink'), fuelle(L('„{0}“ wird aus deiner Sammlung entfernt.', '“{0}” will be removed from your collection.'), esc(r.name)), L('Löschen', 'Delete'), () => { const vorher = { g: A.getraenke, p: A.plan, an: (A.anlaesse || []).map((a) => ({ ...a, posten: [...a.posten] })) }; A.getraenke = A.getraenke.filter((x) => x.uid !== r.uid); (A.anlaesse || []).forEach((a) => { a.posten = a.posten.filter((p) => p.uid !== r.uid); }); planWaisenWeg(); sichern(); Z.fenster = null; Z.view = 'start'; Z.uid = null; melde(L('Gelöscht.', 'Deleted.'), L('Rückgängig', 'Undo'), () => { A.getraenke = vorher.g; A.plan = vorher.p; A.anlaesse = vorher.an; sichern(); zeichne(true); }); }, true); return false; },
  'fenster-zu'() { Z.fenster = null; },
  'empf-ja'() { empfangUebernehmen(); return false; },
  'empf-ansehen'() { empfangAnsehen(); return false; },
  'empf-nein'() { const e = empfang; empfang = null; Z.fenster = null; zeichne(); if (e && e.leer) empfangLeerStart(); return false; },
  /* R4 (wie im Rezeptbuch 0.15.2): die Sicherung über das Teilen-Menü des Geräts schicken (Quick Share, Bluetooth, E-Mail); geht das nicht, als Datei. */
  async 'sicherung-teilen'() { await dateiTeilenGeben(sicherungName(), sicherungText(), 'application/json', L('Sicherung gespeichert (Ordner „Downloads“).', 'Backup saved (Downloads folder).')); },
  'dp-wahl'(b) { const dp = Z.fenster && Z.fenster.dopp; if (!dp) return false; dp.wahl.set(b.dataset.neu, b.dataset.w); b.parentElement.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); return false; },
  'dp-fertig'() { doppelAnwenden(); },
  'doppel-buch'() { doppelImBuch(); return false; },
  /* Klaus 26.11.: „Qualität hoch, aber runterrechnen, wenn es ohne Qualitätsverlust geht.“ */
  'bilder-sparen'() { (async () => { const liste = A.getraenke.filter((r) => /^data:image\//.test(r.img || '')); if (!liste.length) return; let vor = 0, nach = 0, n = 0; const neu = new Map();
    await W.mit(L('Bilder werden platzsparend gespeichert …', 'Saving pictures to save space …'), async (w) => { for (const [i, r] of liste.entries()) { w && w.anteil && w.anteil((i + 1) / liste.length); try { const img = r.img, x = await platzSparen(img); if (x && r.img === img) { vor += datenGroesse(r.img); nach += datenGroesse(x); neu.set(r.uid, [r.img, x]); n++; } } catch (e) { /* bleibt */ } } });
    if (!n) { melde(L('Die Bilder sind schon platzsparend gespeichert', 'The pictures are already saved compactly')); return; }
    const vorher = A.getraenke; A.getraenke = A.getraenke.map((r) => (neu.get(r.uid)?.[0] === r.img ? { ...r, img: neu.get(r.uid)[1] } : r)); sichern(); zeichne();   /* ein Bild, das inzwischen ein anderes ist, bleibt */
    melde(fuelle(L('{0} Bilder neu gespeichert · {1} MB gespart', '{0} pictures re-saved · {1} MB saved'), n, ((vor - nach) / 1048576).toFixed(1)), L('Rückgängig', 'Undo'), () => { A.getraenke = vorher; sichern(); zeichne(); }); })(); return false; },
  'ed-doppel'(b) { const f = $('#ed'); if (!f || !Z.fenster) return false; editorSpeichern(f, b.dataset.w); return false; }, 'fenster-ja'() { const f = Z.fenster; if (f && f.ja) f.ja(); return false; },
  'einkauf-dazu'() { const r = zeig(getr(Z.uid)); einkaufDazu(r, Z.port, r.name); sichern(); melde(L('Zutaten stehen auf der Einkaufsliste.', 'Ingredients are on the shopping list.')); return false; },
  'abg-auf'() { abgUi().then((u) => u.auf()).catch(() => melde(L('Das hat nicht geklappt. Bitte noch einmal.', 'That did not work. Please try again.'))); return false; }, 'abg-jetzt'() { ABG.ui?.jetzt(); return false; }, 'ek-neu-gesehen'() { delete E.ekNeu; einstSichern(); },
  'einkauf-erledigt'() { A.einkauf = A.einkauf.filter((p) => !p.ok); ekAufraeumen(); sichern(); },
  'einkauf-leeren'() { frage(L('Liste leeren', 'Clear list'), L('Alle Posten werden entfernt.', 'All items will be removed.'), L('Leeren', 'Clear'), () => { A.einkauf = []; ekAufraeumen(); sichern(); fZu(); }, true); return false; },
  'einkauf-teilen'() { ekZiehen().then((m) => { const je = m.offenJeLaden(), mehr = ladenListe(A.einkaufLaeden).length > 1;
    teilen(L('Einkaufsliste', 'Shopping list'), je.map(({ laden, gruppen }) => (mehr ? '== ' + laden + ' ==\n' : '') + gruppen.map(({ g, posten }) => gruppeName(g) + '\n' + posten.map((p) => '– ' + (mengeVon(p) ? mengeVon(p) + ' ' : '') + p.name).join('\n')).join('\n\n')).join('\n\n')); }); return false; },
  teilen() { const r = zeig(getr(Z.uid)); teilen(r.name, r.name + '\n\n' + zutatenVon(r).map((z) => '– ' + [mengeText(z), z.name].filter(Boolean).join(' ')).join('\n') + '\n\n' + (r.steps || []).map((s, i) => `${i + 1}. ${s.txt}`).join('\n')); return false; },
  bildvoll() { Z.fenster = null; Z.bildVoll = true; history.pushState({ v: 'bild' }, ''); },
  'bildvoll-zu'() { history.back(); return false; },
  /* Klaus 23.11.: ein Tipp aufs Bild öffnet das Vollbild, von dort ein Tipp das Bild-Blatt. Ohne Bild gleich das Bild-Blatt. */
  held() { const r = getr(Z.uid); if (r && r.img) return TUN.bildvoll(); Z.bildWerk = false; bildBlatt(); return false; },
  'bildvoll-werk'() { if (zsOeffnen(Z.uid)) { Z.bildVoll = false; return; } Z.nachBild = true; history.back(); return false; },   /* der Verlauf-Eintrag des Vollbilds bleibt: Zurück schließt die Bearbeitung */
  beispiele() { beispieleFenster(); return false; }, 'beispiele-weg'() { beispieleWeg(); return false; },
  async 'erste-paket'(b) { try { Z.pakete = await W.mit(L('Pakete werden gesucht …', 'Looking for packages …'), paketeLaden); } catch (e) { melde(L('Die Paketliste ließ sich nicht laden. Bist du online?', 'The package list could not be loaded. Are you online?')); return; } Z.fenster = { titel: L('Beispiele laden', 'Load examples'), html: '' }; await paketEinspielen(b.dataset.paketId); },
  'erste-behalten'() { const vorher = A.getraenke, n = A.getraenke.filter((r) => r.beispiel).length; A = { ...A, getraenke: A.getraenke.map((r) => { if (!r.beispiel) return r; const { beispiel, beispielPruef, ...rest } = r; return { ...rest, beispielWar: beispiel }; }) }; sichern(); melde(fuelle(L('{0} Beispiele gehören jetzt dir', '{0} examples are yours now'), n), L('Rückgängig', 'Undo'), () => { A = { ...A, getraenke: vorher }; sichern(); zeichne(); }); },
  'erste-leer'() { beispieleWeg(); const f = Z.fenster, alt = f && f.ja; if (alt) f.ja = async () => { E.erste = 'fertig'; einstSichern(); return alt(); }; return false; },
  'erste-weg'() { const vorher = E.erste; E.erste = 'weg'; einstSichern(); melde(L('Ausgeblendet · zurück unter Einstellungen', 'Hidden · bring back in Settings'), L('Rückgängig', 'Undo'), () => { E.erste = vorher; einstSichern(); zeichne(); }); },
  'erste-zeigen'() { E.erste = 'zeigen'; einstSichern(); Z.suche = ''; Z.kat = 'all'; geh('start'); return false; },
  async sichern() { if (E.tresorOrdner) { const t = await tresorTeilLaden(); if (await t.klar(false)) return t.sichern(); } sichernDatei(); return false; },
  async einspielen() { if (E.tresorOrdner) { const t = await tresorTeilLaden(); if (await t.klar(false)) return t.liste(); } $('#datei').click(); return false; },
  'einspielen-datei'() { Z.fenster = null; $('#datei').click(); },
  'to-waehlen'() { tresorTeilLaden().then((t) => t.waehlen()).then(() => { if (Z.view === 'mehr') zeichne(); }); return false; },
  async 'to-bestaetigen'() { const t = await tresorTeilLaden(); if (await t.klar(false)) { melde(L('Zugriff auf den Tresor-Ordner bestätigt', 'Access to the vault folder confirmed')); t.autoPlanen(1500); } },
  async 'to-getraenke'() { const t = await tresorTeilLaden(); if (await t.klar()) t.getraenke(); return false; },
  'to-getraenke-los'() { if (TT) TT.getraenkeLos(); return false; },
  'to-alle'() { if (TT) TT.alle(); },
  'to-keine'() { if (TT) TT.keine(); },
  'to-lesen'(b) { if (TT) TT.lesen(b.dataset.art, b.dataset.name); return false; },
  'erste-tresor'() { tresorTeilLaden().then((t) => t.wiederherstellen()); return false; },
  'datei-dazu'() { const w = dateiWahl; dateiWahl = null; Z.fenster = null; if (w) W.mit(L('Datei wird eingelesen …', 'Reading the file …'), () => einspielenDatei(w.text)).then(() => zeichne(true)); },
  'datei-ersetzen'() { dateiErsetzen().then(() => zeichne(true)); },
  'ein-bib'() { einBib(); },
  'ein-dazu'() { const w = einEingang; einEingang = null; Z.fenster = null; if (w) W.mit(L('Datei wird eingelesen …', 'Reading the file …'), () => einspielenDatei(w.text)).then(() => zeichne(true)); },
  'ein-ersetzen'() { einErsetzen(); return false; },
  'druck-auf'() { Z.druckAuf = !Z.druckAuf; if (Z.druckAuf && E.navZu && breit()) { E.navZu = false; einstSichern(); } },
  'ek-drucken'() { ekZiehen().then((m) => { const z = [], mehr = ladenListe(A.einkaufLaeden).length > 1; for (const { laden, gruppen } of m.offenJeLaden()) for (const { g, posten } of gruppen) for (const p of posten) z.push({ text: p.name, menge: mengeVon(p), gruppe: g ? gruppeName(g) : '', ...(mehr ? { abschnitt: laden } : {}) });   /* Paket K: je Laden unter seiner eigenen Überschrift */
    if (!z.length) { melde(L('Auf der Liste steht nichts Offenes', 'Nothing open on the list')); return; }
    drucke(druckListe(L('Einkaufsliste', 'Shopping list'), z, { sprache: sprache(), fuss: 'Mein Mixarium' }), { sprache: sprache() }).catch((f) => melde(f.message)); }); return false; },
  'karte-drucken'(b) { const an = (A.anlaesse || []).find((x) => String(x.id) === b.dataset.k); if (!an) return false;
    const gaenge = ABSCHNITTE.map(([de, en], ai) => ({ titel: L(de, en), gerichte: an.posten.filter((p) => p.abschnitt === ai && getr(p.uid)).map((p) => ({ name: zeig(getr(p.uid)).name })) })).filter((g) => g.gerichte.length);
    drucke(druckMenuekarte({ titel: an.titel, datum: an.datum || '', gaenge }, { sprache: sprache(), fuss: 'Mein Mixarium' }), { sprache: sprache() }).catch((f) => melde(f.message)); return false; },
  'bib-auf'() { Z.bibAuf = !Z.bibAuf; if (Z.bibAuf && E.navZu && breit()) { E.navZu = false; einstSichern(); } if (Z.bibAuf && BIB.ui) BIB.ui.neu(); },   /* aufklappen liest den Ordner neu */
  'to-liste'() { Z.fenster = null; tresorTeilLaden().then((t) => t.liste()).catch(() => {}); },
  uebernehmen() { ausAlterApp(false).then(() => zeichne(true)); return false; },
  leeren() { Z.fenster = { titel: L('Sammlung leeren', 'Empty the collection'), html: `<p class="ftext">${E.abgleich ? L('Das entfernt alle Getränke und Getränkekarten. Die gemeinsame Einkaufsliste und die Einstellungen bleiben. Speichere vorher eine Sicherung, dann kannst du alles wieder einspielen.', 'This removes all drinks and drinks lists. The shared shopping list and the settings stay. Save a backup first, then you can restore everything.') : L('Das entfernt alle Getränke, Getränkekarten und die Einkaufsliste aus dieser App. Einstellungen bleiben. Speichere vorher eine Sicherung, dann kannst du alles wieder einspielen.', 'This removes all drinks, drinks lists and the shopping list from this app. Settings stay. Save a backup first, then you can restore everything.')}</p><div class="reihe ende"><button class="knopf hell" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button><button class="knopf hell" data-a="sichern">${I('download')}${L('Erst sichern', 'Back up first')}</button><button class="knopf rot" data-a="fenster-ja">${L('Jetzt leeren', 'Empty now')}</button></div>`, async ja() { await tresorAuto(L('vor „Sammlung leeren“', 'before emptying')); const e = G.sammlungLeeren(A), liste = E.abgleich ? { einkauf: A.einkauf, einkaufLaeden: A.einkaufLaeden } : null; A = { ...e.sammlung, anlaesse: [], ...liste, ...(A.regal ? { regal: A.regal } : {}) }; sichern(); Z.fenster = null; Z.view = 'start'; Z.uid = null; Z.kat = 'all'; melde(fuelle(L('{0} Getränke entfernt. Die App ist leer.', '{0} drinks removed. The app is empty.'), e.entfernt.getraenke)); } }; },
  handbuch() { hbOeffnen(); return false; },   /* Handbuch (Klaus 22.12.2026): Einleitung, Themen in Stichpunkten, je Punkt Vorschaubild und „Zeigen“ – lädt erst hier */
  ueber() { Z.fenster = { titel: 'Mein Mixarium', html: `<p class="ftext">${fuelle(L('Fassung {0}. Das ist die neue Gestaltung zum Ansehen und Beurteilen. Deine Daten liegen nur auf diesem Gerät. Ohne dein Zutun geht nichts ins Netz: geladen wird nur, wenn du ein Beispielpaket antippst.', 'Version {0}. This is the new design to look at and judge. Your data stays on this device only. Nothing goes online without you: something loads only when you tap an example package.'), FASSUNG)}</p>` }; },
  'anlass-neu'() { anlassFenster(null); return false; }, 'anlass-bearbeiten'() { anlassFenster(A.anlaesse.find((x) => x.id === Z.anlass)); return false; },
  'anlass-zu'() { Z.anlass = null; },
  'anlass-weg'() { const an = A.anlaesse.find((x) => x.id === Z.anlass); frage(L('Getränkekarte löschen', 'Delete drinks list'), fuelle(L('„{0}“ wird entfernt. Die Getränke selbst bleiben.', '“{0}” will be removed. The drinks themselves stay.'), esc(an.titel)), L('Löschen', 'Delete'), () => { A.anlaesse = A.anlaesse.filter((x) => x.id !== an.id); Z.anlass = null; sichern(); fZu(); }, true); return false; },
  'anlass-einkauf'() { const an = A.anlaesse.find((x) => x.id === Z.anlass); let n = 0; for (const p of an.posten) { const r = getr(p.uid); if (r) { einkaufDazu(r, p.anzahl, an.titel); n++; } } sichern(); melde(n ? L('Alles steht auf der Einkaufsliste.', 'Everything is on the shopping list.') : L('Auf dieser Karte ist noch kein Getränk.', 'There is no drink on this list yet.')); return false; },
  'posten-neu'() { postenFenster(); return false; },
  'posten-plus'(b) { const p = postenVon(b); p.anzahl = Math.min(999, p.anzahl + 1); sichern(); }, 'posten-minus'(b) { const p = postenVon(b); p.anzahl = Math.max(1, p.anzahl - 1); sichern(); },
  'posten-weg'(b) { const an = A.anlaesse.find((x) => x.id === Z.anlass); an.posten = an.posten.filter((p) => String(p.id) !== b.dataset.p); sichern(); },
  drucken() { print(); return false; },
};
/* Zusätze (neu/zusatz.mjs): Prüfung des Bildauftrags, KI-Bilder für alle ohne Bild, KI-Richter der Suche, Tresor-Stände der bisherigen App. Sie hängen ihre Aktionen selbst in TUN.
   `sichtbare` ist, was zu sehen ist: nichts Ausgeblendetes („Ohne Alkohol“) geht an eine KI. */
/* leise: Hinweis ohne Neuzeichnen – melde() zeichnet die ganze Seite neu, und das Diktat hielte danach ein ersetztes Feld (gemessen 30.11.) */
function meldeLeise(t) { let o = $('.mxtoast'); if (!o) { o = document.createElement('div'); o.className = 'mxtoast'; o.setAttribute('role', 'status'); $('.mx').append(o); } o.textContent = t; clearTimeout(meldeLeise.uhr); meldeLeise.uhr = setTimeout(() => o.remove(), 2600); }
/* Drehende Punkte mit laufender Zeit an einem Feld, solange ein Modell lädt, erkennt oder sucht (Klaus 01.12.2026: „damit jeder sieht,
   das Modell arbeitet“). anker: Ziel eines Mikrofons ('#suche') oder ein Selektor. Ohne Neuzeichnen: der Takt hängt die Anzeige nach
   einem zeichne() von selbst wieder an (meldeLeise-Regel: das Diktat darf nicht in ein ersetztes Feld schreiben). */
const DENK = new Map(); let denkUhr = null;
function denkt(anker, text) {
  if (!anker) return;
  if (!text) DENK.delete(anker); else DENK.set(anker, { text, seit: (DENK.get(anker) || {}).seit || Date.now() });
  denkTakt(); if (DENK.size && !denkUhr) denkUhr = setInterval(denkTakt, 500); if (!DENK.size && denkUhr) { clearInterval(denkUhr); denkUhr = null; }
}
function denkTakt() {
  document.querySelectorAll('.denkt').forEach((el) => { if (!DENK.has(el.dataset.anker)) el.remove(); });
  for (const [anker, d] of DENK) {
    const m = document.querySelector(`.mikro[data-ziel="${anker}"]`), ort = m ? (m.closest('label') || m.parentElement) : document.querySelector(anker); if (!ort) continue;
    let el = [...document.querySelectorAll('.denkt')].find((x) => x.dataset.anker === anker);
    if (!el || el.previousElementSibling !== ort) { el?.remove(); el = document.createElement('div'); el.className = 'denkt'; el.dataset.anker = anker; el.setAttribute('role', 'status'); el.innerHTML = '<i class="punkte" aria-hidden="true"><b></b><b></b><b></b></i><span></span>'; ort.after(el); }
    el.lastChild.textContent = d.text + ' ' + Math.floor((Date.now() - d.seit) / 1000) + ' s';
  }
}
const SR = spracherkennung({ denkt, name: 'Mein Mixarium', leise: meldeLeise, spr: sprache, esc, ic: I, A: TUN, E: () => E, sichern: einstSichern, zeichne, melde, frageP, frag, W, art: 'bar' });   /* Einstellungen › Spracherkennung (Klaus 30.11.2026) */
const ZU = zusatz({ sprache, dateiGeben, esc, I, Z, TUN, SK, W, bildArbeit, tr, E: () => E, einstSichern, melde, sichern, zeichne, schluesselFenster, bildAusDatei, tresorAuto, bildAn: (uid, img) => bildSetzen(img, uid),
  sichtbare: () => G.filterOhneAlkohol(A.getraenke, ohneAlk()).filter(G.istSichtbar), sinnTreffer: semTreffer, sicht, katName: katNameVon,
  buchKats: () => K.alleKategorien(A.getraenke, A.kategorien).map((c) => ({ id: c.id, name: katText(c) })), ordner: () => A.ordner, ordTitel, warte: (f, fertig) => { wartend = { f, fertig }; } });
const postenVon = (b) => A.anlaesse.find((x) => x.id === Z.anlass).posten.find((p) => String(p.id) === b.dataset.p);
function anlassFenster(an) {
  Z.fenster = { titel: an ? L('Getränkekarte bearbeiten', 'Edit drinks list') : L('Neue Getränkekarte', 'New drinks list'), anlass: an ? an.id : null, html: `<form id="anform" class="felder" autocomplete="off"><label>${L('Anlass', 'Occasion')}<input class="feld" name="titel" required value="${esc(an ? an.titel : '')}" placeholder="${L('z. B. Sommerabend bei Oma', 'e.g. Summer evening at Grandma’s')}"></label><div class="zweier"><label>${L('Wann', 'When')}<input class="feld" name="datum" value="${esc(an ? an.datum || '' : '')}" placeholder="${L('z. B. Sa 29.11., 18 Uhr', 'e.g. Sat 29 Nov, 6 pm')}"></label><label>${L('Gäste', 'Guests')}<input class="feld" name="gaeste" type="number" min="0" max="999" value="${an && an.gaeste ? Number(an.gaeste) : ''}"></label></div><div class="reihe ende"><button type="button" class="knopf hell" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button><button class="knopf" type="submit">${I('check')}${L('Speichern', 'Save')}</button></div></form>` }; zeichne();
}
function postenFenster() {
  const l = G.filterOhneAlkohol(A.getraenke, ohneAlk()).filter(G.istSichtbar), an = A.anlaesse.find((x) => x.id === Z.anlass);
  Z.fenster = { titel: L('Getränk hinzufügen', 'Add drink'), html: `<div class="felder"><label>${L('Abschnitt', 'Section')}<select class="feld" id="pabschnitt">${ABSCHNITTE.map(([de, en], i) => `<option value="${i}">${L(de, en)}</option>`).join('')}</select></label></div><div class="wahl">${l.map((r) => `<button class="zeile" data-posten="${esc(r.uid)}"><span class="mini">${bild(r)}</span><span><strong>${esc(r.name)}</strong><small>${esc(katNameVon(r))}</small></span></button>`).join('') || `<p class="leer">${L('Noch keine Getränke in der Sammlung.', 'No drinks in the collection yet.')}</p>`}</div>`, gaeste: an.gaeste }; zeichne();
}
/* Text oder Link teilen (Paket H, Klaus 08.12.2026 mit APK 10.0.75: „Teilen wird nur in die Zwischenablage kopiert.“ – die WebView kennt
   navigator.share nicht). Kern teileText: APK über Androids Teilen-Menü (Plugin AppDatei), Browser über navigator.share. Landet es doch in der
   Zwischenablage, steht das da – mit dem Grund; geht auch das nicht, steht der Text zum Markieren im Fenster. */
async function teilen(titel, text) {
  const r = await teileText(text, titel);
  if (r.art === 'kopiert') melde(r.alt ? L('Diese Fassung der App kann noch nicht teilen – in die Zwischenablage kopiert. Bitte die App aktualisieren.', 'This version of the app cannot share yet – copied to the clipboard. Please update the app.') : L('Teilen geht hier nicht – in die Zwischenablage kopiert.', 'Sharing is not possible here – copied to the clipboard.'));
  else if (r.art === 'fehler') { Z.fenster = { titel, html: `<p class="ftext">${esc(fuelle(L('Teilen ging nicht: {0}', 'Sharing failed: {0}'), r.text))}</p><textarea class="feld" rows="12" readonly>${esc(text)}</textarea>` }; zeichne(); }
  return r;
}

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button,[data-a]');
  if (Z.menue && !(ev.target.closest('.sprachmenue,.farbmenue') || (b && b.dataset.a === 'menue'))) { Z.menue = null; zeichne(); if (!b) return; }
  if (Z.flAuf && !ev.target.closest('.fl-leiste')) { Z.flAuf = false; Z.flPos = false; zeichne(); if (!b) return; }
  if (Z.navSeiteMenue && !ev.target.closest('.nav-seite-menue, .nav-seite')) { Z.navSeiteMenue = false; zeichne(); if (!b) return; }
  if (!b) return;
  const d = b.dataset;
  if (d.a === 'fenster-zu-aussen') { if (ev.target === b) fZu(); return; }
  if (d.lang !== undefined) { E.sprache = d.lang || null; Z.menue = null; einstSichern(); document.documentElement.lang = sprache(); tabellenLaden().then(() => zeichne(true)); return; }
  if (d.farbe) { E.farbe = d.farbe; einstSichern(); return zeichne(); }
  if (b.closest('.fl-werk') && b.dataset.a !== 'fl-pos') Z.flAuf = false;   /* ein Werkzeug aus der Leiste gewählt: Leiste zu */
  if (d.ton) { E.ton = d.ton; einstSichern(); return zeichne(); }
  if (d.go) return geh(d.go);
  if (d.d) { if (Z.fenster) Z.fenster = null; return oeffne(d.d); }
  if (d.kat && !d.geh && d.kat === Z.kat && d.kat !== 'all' && !d.kat.startsWith('ordner:')) return katBearbeiten(d.kat);   /* Klaus 27.11.: zweiter Tipp auf die gewählte Kategorie */
  if (d.kat) { if (d.geh) { Z.fenster = null; Z.kat = d.kat; Z.uid = null; return geh('start'); } return setze(() => { Z.kat = d.kat; }, true); }
  if (d.e) return setze(() => { Z.einheit = d.e; });
  if (d.h) { const p = A.einkauf.find((x) => String(x.id) === d.h); p.ok = !p.ok; if (p.ok && E.ekNeu?.[d.h]) { delete E.ekNeu[d.h]; einstSichern(); } Z.pop = p.ok ? p.id : null; sichern(); zeichne(); Z.pop = null; return; }
  if (d.paket) return paketEinspielen(d.paket);
  if (d.anlass) { history.pushState({ v: 'karte' }, ''); return setze(() => { Z.anlass = Number(d.anlass); }, true); }
  if (d.posten) { const an = A.anlaesse.find((x) => x.id === Z.anlass), r = getr(d.posten); an.posten.push({ id: Date.now(), uid: r.uid, abschnitt: Number($('#pabschnitt').value) || 0, anzahl: Math.max(1, Number(an.gaeste) || Number(r.servings) || 1) }); sichern(); return fZu(); }
  const f = TUN[d.a]; if (!f) return;
  if (f(b) !== false) zeichne();
});
/* Seite der Leiste (Klaus 22.12.2026): links (Vorgabe), rechts oder unten; oben nicht. Ziehen und Menü stehen in neu/navi-seite.mjs und laden
   erst bei Bedarf (im Leerlauf am breiten Schirm, beim ersten Druck auf die Leiste, beim Tipp auf den Pfeile-Knopf). */
const navSeite = () => (['r', 'u'].includes(E.navSeite) ? E.navSeite : 'l');
let NSm = null, nsVersprochen = null, nsDruck = null;
function nsLaden() { return nsVersprochen || (nsVersprochen = import('./navi-seite.mjs').then((m) => (NSm = m.navSeiteMit({ E, Z, L, I, esc, einstSichern, zeichne, breit, $ })))); }
document.addEventListener('pointerdown', (ev) => { if (!breit() || ev.button > 0 || !(ev.target.closest && ev.target.closest('.mx .nav')) || ev.target.closest('.nav-breite, .bib-inhalt, .dr-inhalt')) return;
  const d = { ev, los: false }; nsDruck = d; if (NSm) NSm.druck(ev); else nsLaden().then((m) => { if (!d.los) m.druck(ev); }); });
const nsLos = () => { if (nsDruck) nsDruck.los = true; };
document.addEventListener('pointerup', nsLos, true); document.addEventListener('pointercancel', nsLos, true);
/* Breite der Seitenleiste (Paket G, Klaus 08.12.2026: „rechts und links ziehen, ziemlich weit, so weit wie man möchte“, wie in E-Mail und
   Private Brain; wie Mein Rezeptbuch). Griff am rechten Rand; Maus und Finger; gemerkt in E.navBreite. Grenzen: NAV_MIN bis die Hälfte des
   Fensters; wer unter NAV_ZU zieht, klappt die Leiste ein. Doppeltipp oder Doppelklick: zurück auf die Vorgabe. */
const NAV_VORGABE = 212, NAV_MIN = 150, NAV_ZU = 120;
const navMax = () => Math.max(NAV_MIN, Math.round(innerWidth / 2));
const navBreite = () => Math.min(navMax(), Math.max(NAV_MIN, Math.round(Number(E.navBreite) || NAV_VORGABE)));
const navBreiteSetzen = (w) => document.documentElement.style.setProperty('--nav-b', w + 'px');
let nb = null, nbTipp = 0;
document.addEventListener('pointerdown', (ev) => { const g = ev.target.closest && ev.target.closest('.nav-breite'); if (!g || !breit() || ev.button > 0) return; ev.preventDefault();   /* sonst beginnt der Browser sein eigenes Ziehen, und der Zug bricht mitten drin ab (gemessen: bei 300 statt 72 px) */
  try { g.setPointerCapture(ev.pointerId); } catch (e) { /* ohne Fang geht es über das Dokument */ } nb = { x: ev.clientX, w: $('.nav').getBoundingClientRect().width, id: ev.pointerId, jetzt: null }; document.body.classList.add('nav-breit-zieht'); }, true);
document.addEventListener('pointermove', (ev) => { if (!nb || ev.pointerId !== nb.id) return; const dx = (ev.clientX - nb.x) * (navSeite() === 'r' ? -1 : 1);   /* rechts liegt der Griff innen links */
  if (nb.jetzt == null && Math.abs(dx) < 3) return; nb.jetzt = Math.min(navMax(), Math.max(NAV_ZU - 30, Math.round(nb.w + dx))); navBreiteSetzen(Math.max(NAV_MIN, nb.jetzt)); const n = $('.nav'); if (n) n.classList.toggle('fast-zu', nb.jetzt < NAV_ZU); }, true);
const nbLos = (ev) => { if (!nb || ev.pointerId !== nb.id) return; const z = nb; nb = null; document.body.classList.remove('nav-breit-zieht'); const n = $('.nav'); if (n) n.classList.remove('fast-zu');
  if (z.jetzt == null) { if (Date.now() - nbTipp < 400) { nbTipp = 0; delete E.navBreite; einstSichern(); zeichne(); } else nbTipp = Date.now(); return; }
  nbTipp = 0;
  if (z.jetzt < NAV_ZU) E.navZu = true; else E.navBreite = Math.max(NAV_MIN, z.jetzt);
  einstSichern(); zeichne(); };
document.addEventListener('pointerup', nbLos, true); document.addEventListener('pointercancel', nbLos, true);
document.addEventListener('keydown', (ev) => { if (!(ev.target.closest && ev.target.closest('.nav-breite')) || !['ArrowLeft', 'ArrowRight', 'Home'].includes(ev.key)) return; ev.preventDefault();
  if (ev.key === 'Home') delete E.navBreite; else E.navBreite = Math.min(navMax(), Math.max(NAV_MIN, navBreite() + ((ev.key === 'ArrowRight') === (navSeite() !== 'r') ? 16 : -16)));
  einstSichern(); zeichne(); const g = $('.nav-breite'); if (g) g.focus(); });
document.addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (ev.target.id === 'ed') { editorSpeichern(ev.target).then(() => {}, (e) => melde(String(e && e.message || e))); return; }
  if (ev.target.id === 'webform') return webHolen();
  if (ev.target.id === 'entdform') return entdeckenHolen('suche');
  if (ev.target.id === 'rechtform') { const f = Z.fenster, r = f && getr(f.uid), wahl = new FormData(ev.target).getAll('n').map(Number); if (!r || !f.recht) return;
    getraenkSetzen(rechtschreibungAnwenden(r, f.recht.aenderungen.filter((_, i) => wahl.includes(i)))); Z.fenster = null; return melde(wahl.length === 1 ? L('1 übernommen', '1 applied') : fuelle(L('{0} übernommen', '{0} applied'), wahl.length)); }
  if (ev.target.id === 'katumform') { const n = String(new FormData(ev.target).get('n') || '').trim(), id = ev.target.dataset.kid; if (!n) return; const eig = A.kategorien.eigene.some((c) => c.id === id);
    A.kategorien = eig ? { ...katUmbenennen(A.kategorien, id, ''), eigene: A.kategorien.eigene.map((c) => (c.id === id ? { ...c, de: n } : c)) } : katUmbenennen(A.kategorien, id, n); sichern(); Z.fenster = null; zeichne(); return melde(L('Kategorie umbenannt', 'Category renamed')); }
  if (ev.target.id === 'katalleform') { const n = String(new FormData(ev.target).get('n') || '').trim(), id = ev.target.dataset.kid; if (!n) return; const a = katAnlegen(A.kategorien, n); A.kategorien = a.kat; return katAlleVerschieben(id, a.id); }
  if (ev.target.id === 'ordneuform') { const n = String(new FormData(ev.target).get('n') || '').trim(), uid = ev.target.dataset.uid; if (!n || !uid) return; const a = ordAnlegen(A.ordner, n); A.ordner = a.ordner; return ordnerSetzen(uid, a.id); }
  if (ev.target.classList.contains('schlform')) { const a = ev.target.dataset.anbieter, k = String(new FormData(ev.target).get('k') || '').trim(), danach = Z.fenster.danach; if (!k) return;
    S.setz(a, k).then(() => { SK[a] = k; Z.fenster = null; melde(formPasst(a, k) ? L('Schlüssel gespeichert', 'Key saved') : L('Gespeichert. Der Schlüssel sieht ungewohnt aus, bitte prüfen.', 'Saved. The key looks unusual, please check it.')); if (danach === 'labor') labErfinden(); else if (danach === 'bild') bildErzeugen(false); else if (danach === 'gratis') bildErzeugen(true); else if (danach === 'scan') neuBlatt('scan'); else if (danach === 'web') neuBlatt('web'); else if (danach === 'gmenue') { getraenkMenue(); zeichne(); } else if (danach === 'alle-ueb') { alleUebFenster(); zeichne(); } else if (ZU.danach.includes(danach)) { if (TUN[danach]() !== false) zeichne(); } }); return; }
  if (ev.target.id === 'labrev') { const d = new FormData(ev.target), r = getr(Z.fenster.labUid); if (!r) return; Z.fenster = null; zeichne(); labUeberarbeiten(r, { hinweis: String(d.get('h') || ''), mitBild: d.get('bild') === 'on' }); return; }
  if (ev.target.id === 'labrate') { const d = new FormData(ev.target), r = getr(Z.fenster.labUid); if (!r) return; const vor = r.labStatus;
    const f = LAB.bewerten(r, { taste: d.get('taste'), practicality: d.get('practicality'), originality: d.get('originality'), description: d.get('description') }, String(d.get('fb') || ''), { solo: labSolo() });
    Z.fenster = null; sichern();
    melde(r.labStatus === 'accepted' && vor !== 'accepted' ? L('Angenommen · im Buch', 'Accepted · in the book') : r.labStatus === 'warning' && vor !== 'warning' ? L('Unter Beobachtung', 'Under watch') : r.labStatus === 'removed' ? L('Verworfen', 'Discarded') : L('Bewertet · ', 'Rated · ') + zahl(r.labScore.toFixed(1)));
    if (f.ueberarbeiten) labUeberarbeiten(r); return zeichne(); }
  if (ev.target.id === 'trform') { tr.ablegen(sicherungObjekt(), 'benannt', String(new FormData(ev.target).get('name') || '').trim()).then(tresorFenster); return; }
  if (ev.target.id === 'anform') { const d = new FormData(ev.target), titel = String(d.get('titel') || '').trim(); if (!titel) return; A.anlaesse = A.anlaesse || []; let an = A.anlaesse.find((x) => x.id === Z.fenster.anlass); if (!an) { an = { id: Date.now(), posten: [] }; A.anlaesse.unshift(an); } Object.assign(an, { titel, datum: String(d.get('datum') || '').trim(), gaeste: Number(d.get('gaeste')) || 0 }); Z.anlass = an.id; Z.fenster = null; sichern(); zeichne(true); }
});
document.addEventListener('input', (ev) => {
  if (ev.target.dataset && ev.target.dataset.lro) { const o = $('#lro-' + ev.target.dataset.lro); if (o) o.textContent = ev.target.value; return; }
  if (ev.target.id === 'zs-zoom' && Z.zs) { Z.zs.z = Number(ev.target.value) / 100; zsZeigen(); return; }
  if (ev.target.id === 'asx' || ev.target.id === 'asy') { $('#asbild').style.objectPosition = `${$('#asx').value}% ${$('#asy').value}%`; return; }
  if (ev.target.id === 'schriftregler') { E.schrift = schriftSetzen($('.mx'), ev.target.value); $('#schriftzahl').textContent = E.schrift + ' %'; clearTimeout(einstSichern.uhr); einstSichern.uhr = setTimeout(einstSichern, 300); return; }
  if (ev.target.id === 'suche') { Z.suche = ev.target.value; semPlanen(); const o = $('#kartenort'); if (o) o.innerHTML = kartenHtml(); else if (Z.view !== 'start') { Z.view = 'start'; zeichne(); } const n = $('.kopf .name small'); if (n) { const z = sichtbar().length; n.textContent = z === 1 ? L('1 Getränk', '1 drink') : fuelle(L('{0} Getränke', '{0} drinks'), z); } } });
document.addEventListener('change', async (ev) => {
  if (ev.target.classList && ev.target.classList.contains('to-wahl')) { if (TT) TT.wahl(ev.target); return; }
  if (ev.target.classList && ev.target.classList.contains('pq-wahl')) { if (ev.target.checked) PQ.wahl.add(ev.target.value); else PQ.wahl.delete(ev.target.value); pqPruefen(); return; }
  if (ev.target.classList && ev.target.classList.contains('ord-name')) { A.ordner = ordUmbenennen(A.ordner, ev.target.dataset.oid, ev.target.value); sichern(); ordnerFenster(); return; }
  if (ev.target.classList && ev.target.classList.contains('kat-name')) { const f = ev.target, id = f.dataset.kid, eig = A.kategorien.eigene.some((c) => c.id === id);
    if (eig && f.value.trim()) A.kategorien = { ...katUmbenennen(A.kategorien, id, ''), eigene: A.kategorien.eigene.map((c) => (c.id === id ? { ...c, de: f.value.trim() } : c)) }; else if (!eig) A.kategorien = katUmbenennen(A.kategorien, id, f.value);
    sichern(); katFenster(); return; }
  if (ev.target.id === 'edfoto' && ev.target.files[0]) { try { Z.fenster.img = await W.mit(L('Foto wird aufbereitet …', 'Preparing the photo …'), () => bildAusDatei(ev.target.files[0])); $('#edbild').innerHTML = `<img class="foto" src="${Z.fenster.img}" alt="">`; } catch (e) { melde(L('Dieses Bild ließ sich nicht lesen.', 'This picture could not be read.')); } }
  if (ev.target.id === 'bbdatei' && ev.target.files[0]) { try { bildSetzen(await W.mit(L('Foto wird aufbereitet …', 'Preparing the photo …'), () => bildAusDatei(ev.target.files[0])), Z.zs ? Z.zs.uid : Z.uid); Z.fenster = null; if (Z.zs) zsOeffnen(Z.zs.uid); const uidB = Z.zs ? Z.zs.uid : Z.uid; melde(L('Bild gespeichert.', 'Picture saved.'), L('Gerade ziehen', 'Straighten'), () => { if (Z.zs) history.back(); blattOeffnen(uidB); }); } catch (e) { melde(L('Dieses Bild ließ sich nicht lesen.', 'This picture could not be read.')); } }
  if ((ev.target.id === 'datei-scan' || ev.target.id === 'datei-kamera') && ev.target.files.length) { const d = [...ev.target.files]; ev.target.value = ''; return scanGewaehlt(d); }
  if (ev.target.id === 'datei' && ev.target.files[0]) { await W.mit(L('Datei wird eingelesen …', 'Reading the file …'), () => dateiGewaehlt(ev.target.files[0], '', false)); ev.target.value = ''; zeichne(true); }
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') { if (Z.bildVoll) return history.back(); if (Z.fokus && !breit() && Z.view === 'getraenk' && !Z.fenster && !Z.menue) { TUN.vollbild(); return zeichne(); } if (Z.fenster || Z.menue) return zurueck(); if (Z.view === 'mix') return history.back(); if (Z.flAuf) { Z.flAuf = false; Z.flPos = false; return zeichne(); } if (Z.navSeiteMenue) { Z.navSeiteMenue = false; zeichne(); const k = $('.mx .nav .nav-seite'); if (k) k.focus(); return; } }
  if (Z.view === 'mix' && !Z.fenster) { if (ev.key === 'ArrowRight') schritt(1); if (ev.key === 'ArrowLeft') schritt(-1); }
  if (blaetternAn() && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) { if (ev.key === 'ArrowRight') blaettern(1); if (ev.key === 'ArrowLeft') blaettern(-1); }
});
let fokusZurueck = false;
addEventListener('popstate', () => { if (fokusZurueck) { fokusZurueck = false; return; } zurueck(); });
let wx = null; document.addEventListener('touchstart', (ev) => { wx = Z.view === 'mix' && ev.target.closest('.mix') && !ev.target.closest('button') ? ev.touches[0].clientX : null; }, { passive: true });
document.addEventListener('touchend', (ev) => { if (wx === null) return; const dx = ev.changedTouches[0].clientX - wx; wx = null; if (Math.abs(dx) > 50) schritt(dx < 0 ? 1 : -1); });
/* Wischen im Vollbild: deutlich waagerecht (mindestens 60 px, doppelt so weit wie senkrecht), nicht auf Knöpfen, Feldern oder waagerecht rollenden Leisten */
let bw = null;
document.addEventListener('touchstart', (ev) => { const t = ev.target; bw = blaetternAn() && !flAmRand(ev.touches[0].clientX, ev.touches[0].clientY) && !t.closest('button, input, textarea, select, .einheiten, .rz-aktion, .ueb-fass') ? { x: ev.touches[0].clientX, y: ev.touches[0].clientY } : null; }, { passive: true });
document.addEventListener('touchend', (ev) => { if (!bw) return; const dx = ev.changedTouches[0].clientX - bw.x, dy = ev.changedTouches[0].clientY - bw.y; bw = null; if (Math.abs(dx) >= 60 && Math.abs(dx) > 2 * Math.abs(dy)) blaettern(dx < 0 ? 1 : -1); });
let breitWar = null; addEventListener('resize', () => { if (breit() !== breitWar) { breitWar = breit(); zeichne(); } });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => zeichne());

/* Griff der fliegenden Leiste wie in der Familienakte (Klaus 22.12.2026, Runde 4b: „Der Button, die Navi-Leiste, die … größer wird, wenn man mit der Maus
   oder mit dem Finger drauf geht“; Vorbild app/fliegend.tsx: useVerschiebbar, useNahGross, useFangzone). Ein Tipp öffnet. Ziehen ab 6 px verschiebt den
   Griff sofort am Rand entlang (unten: waagrecht); gemerkt in E.fl.oben, weniger als 24 px vom Werksplatz losgelassen = angedockt. Ein Langdruck (450 ms,
   ohne Bewegung) setzt die Leiste wie bisher frei auf eine andere Seite. Ersetzt „ein Strich über den Griff öffnet“ (vor82): das war die falsch verstandene
   Frage, gemeint war dieses Vorbild. */
const FL_WERK = 64, flWerk = () => (E.fl.seite === 'u' ? 50 : FL_WERK), FL_SCHWELLE = 6, FL_ANDOCKEN = 24, FL_NAH = 40, FL_FANG = 44;
let flZug = null, flGezogen = 0;
const flGriff = () => $('.mx .fl-griff');
function flZugStart(ev, g, fang) { const el = g.closest('.fl-leiste'); g.dataset.fasst = 'ja';
  flZug = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, art: '?', el, g, fang, oben0: Number(E.fl.oben) || flWerk(), uhr: setTimeout(() => { if (flZug && flZug.art === '?') { flZug.art = 'frei'; el.classList.add('zieht'); } }, 450) };
  try { g.setPointerCapture(ev.pointerId); } catch (e) { /* geht auch ohne */ } }
document.addEventListener('pointerdown', (ev) => { const g = ev.target.closest && ev.target.closest('.fl-griff'); if (!g || (ev.pointerType === 'mouse' && ev.button !== 0)) return; flZugStart(ev, g, false); });
document.addEventListener('pointermove', (ev) => { if (!flZug || ev.pointerId !== flZug.id) return;
  if (flZug.art === '?') { if (Math.hypot(ev.clientX - flZug.x, ev.clientY - flZug.y) < FL_SCHWELLE) return; clearTimeout(flZug.uhr); flZug.art = 'rand'; }
  if (flZug.art === 'rand') { const u = E.fl.seite === 'u', d = u ? (ev.clientX - flZug.x) / innerWidth : (ev.clientY - flZug.y) / innerHeight;
    E.fl.oben = Math.round(Math.min(92, Math.max(8, flZug.oben0 + d * 100)) * 10) / 10; flZug.el.style[u ? 'left' : 'top'] = E.fl.oben + '%'; return; }
  const el = flZug.el; el.classList.add('zieht', 'frei'); el.classList.remove('links', 'unten'); const px = ev.clientX / innerWidth, py = ev.clientY / innerHeight; el.style.left = px * 100 + '%'; el.style.top = py * 100 + '%'; if (py > 0.86) { E.fl.seite = 'u'; E.fl.oben = Math.round(Math.min(92, Math.max(8, px * 100))); } else { E.fl.seite = px < 0.5 ? 'l' : 'r'; E.fl.oben = Math.round(Math.min(92, Math.max(8, py * 100))); }
});
const flLos = (ev) => { if (!flZug || (ev && ev.pointerId !== flZug.id)) return; const z = flZug; flZug = null; clearTimeout(z.uhr); delete z.g.dataset.fasst;
  if (z.art === '?') { if (z.fang && ev && ev.type === 'pointerup') { flGezogen = 0; Z.flAuf = true; Z.flPos = false; zeichne(); } return; }   /* Tipp: auf dem Griff macht das der Klick (fl-auf), in der Fangzone gibt es keinen Klick */
  if (z.art === 'rand') { const u = E.fl.seite === 'u', weg = Math.abs(E.fl.oben - flWerk()) / 100 * (u ? innerWidth : innerHeight); if (weg < FL_ANDOCKEN) E.fl.oben = flWerk(); }
  flGezogen = Date.now(); einstSichern(); zeichne(); };
document.addEventListener('pointerup', flLos); document.addEventListener('pointercancel', flLos);
/* Nah und gefasst (useNahGross): Maus oder Stift auf 40 px heran → data-nah, ein Finger fasst zu → data-fasst; das CSS macht den Griff ≈ 1,5× größer.
   Dasselbe für die eingeklappte Seitenleiste am breiten Schirm (die Symbole wachsen, die Spalte bleibt gleich breit). */
const flAbstand = (el, x, y) => { const r = el.getBoundingClientRect(); return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); };
document.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'touch') return;
  for (const el of [flGriff(), breit() && E.navZu ? $('.mx .nav.zu') : null]) if (el) { const jetzt = flAbstand(el, ev.clientX, ev.clientY) <= FL_NAH; if (jetzt !== (el.dataset.nah === 'ja')) { if (jetzt) el.dataset.nah = 'ja'; else delete el.dataset.nah; } } }, { passive: true });
document.addEventListener('pointerdown', (ev) => { const n = breit() && ev.target.closest && ev.target.closest('.mx .nav.zu'); if (n) n.dataset.fasst = 'ja'; }, { capture: true, passive: true });
const navLos = () => { const n = $('.mx .nav'); if (n) delete n.dataset.fasst; };
document.addEventListener('pointerup', navLos, true); document.addEventListener('pointercancel', navLos, true);
/* Fangzone (useFangzone): mindestens 44 × 44 px um den Griff (wächst mit der Schrift), aber nur, wo darunter nichts Bedienbares liegt – dort beginnt der Zug
   am Griff, der Finger scrollt die Seite nicht, ein Tipp ohne Bewegung öffnet. Liegt ein Knopf, Link oder Feld darunter, geht der Tipp an ihn. */
const FL_BEDIENBAR = 'button, a[href], input, textarea, select, summary, label, [role=button], [role=menuitem], [role=checkbox], [role=radio], [role=tab], [contenteditable=true], [tabindex]:not([tabindex="-1"])';
function flInFang(x, y) { if (breit() || Z.flAuf) return null; const g = flGriff(); if (!g || !g.getClientRects().length) return null;
  const r = g.getBoundingClientRect(), f = FL_FANG * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16, s = E.fl.seite;
  if (s === 'u') { const w = Math.max(r.width, f), h = Math.max(r.height, f), l = r.left + r.width / 2 - w / 2, o = Math.min(r.top, r.bottom - h); return x >= l && x <= l + w && y >= o && y <= r.bottom ? g : null; }
  const w = Math.max(r.width, f), h = Math.max(r.height, f), o = r.top + r.height / 2 - h / 2, l = s === 'l' ? r.left : Math.min(r.left, r.right - w), re = s === 'l' ? Math.max(r.right, r.left + w) : r.right;
  return x >= l && x <= re && y >= o && y <= o + h ? g : null; }
const flFrei = (t, g) => !!t && !g.contains(t) && !(t.closest && t.closest(FL_BEDIENBAR));
document.addEventListener('pointerdown', (ev) => { if (flZug || (ev.pointerType === 'mouse' && ev.button !== 0)) return; const g = flInFang(ev.clientX, ev.clientY); if (g && flFrei(ev.target, g)) flZugStart(ev, g, true); }, true);
document.addEventListener('touchstart', (ev) => { const t = ev.touches[0]; if (!t) return; const g = flInFang(t.clientX, t.clientY); if (g && flFrei(ev.target, g)) ev.preventDefault(); }, { capture: true, passive: false });
document.addEventListener('contextmenu', (ev) => { if (ev.target.closest && ev.target.closest('.fl-griff')) ev.preventDefault(); });
/* Wisch vom Rand herein öffnet (Klaus 22.12.2026, Handy und Tablet-Teilansicht; wie Mein Rezeptbuch): nur ein 16-px-Streifen an der Seite der Leiste,
   höchstens 120 px vom Griff entfernt, nicht auf dem Griff und nicht in seiner Fangzone (dort verschiebt Ziehen den Griff); geht der Finger eher quer (am
   Rand entlang), ist es Scrollen und gibt auf. Touch-Ereignisse, passiv: das Scrollen der Seite bleibt unberührt. */
let fr = null;
function flStreichAuf() { if (Z.flAuf || breit()) return; flGezogen = Date.now(); Z.flAuf = true; Z.flPos = false; zeichne(); }
const flAmRand = (x, y) => { if (breit() || Z.flAuf || Z.view === 'mix') return false; const g = $('.mx .fl-griff'); if (!g) return false; const r = g.getBoundingClientRect(), s = E.fl.seite;
  if (s === 'u') return y >= innerHeight - 16 && Math.abs(x - (r.left + r.width / 2)) <= r.width / 2 + 120;
  return (s === 'l' ? x <= 16 : x >= innerWidth - 16) && Math.abs(y - (r.top + r.height / 2)) <= r.height / 2 + 120; };
document.addEventListener('touchstart', (ev) => { const t = ev.touches[0]; fr = ev.touches.length === 1 && !(ev.target.closest && ev.target.closest('.fl-griff')) && !flInFang(t.clientX, t.clientY) && flAmRand(t.clientX, t.clientY) ? { x: t.clientX, y: t.clientY } : null; }, { passive: true, capture: true });
document.addEventListener('touchmove', (ev) => { if (!fr) return; const t = ev.touches[0], dx = t.clientX - fr.x, dy = t.clientY - fr.y, s = E.fl.seite;
  const hinein = s === 'u' ? -dy : s === 'l' ? dx : -dx, quer = Math.abs(s === 'u' ? dx : dy);
  if (hinein >= 24 && hinein > quer * 1.5) { fr = null; flStreichAuf(); } else if (quer > 24 && quer > hinein) fr = null; }, { passive: true, capture: true });
document.addEventListener('touchend', () => { fr = null; }, { passive: true, capture: true });

/* Kategorie oder Warengruppe verschieben: lange drücken (350 ms) oder mit der Maus ziehen. Übernommen aus Mein Rezeptbuch; die Reihenfolge gilt
   für den Laden, in dem die Gruppe steht. */
let gz = null;
const gzRahmenTop = () => { let t = 0; for (let e = gz.gr.parentElement; e && e !== document.body; e = e.parentElement) t += e.scrollTop || 0; return t + (document.scrollingElement || document.documentElement).scrollTop; };
const gzAn = () => { if (!gz || gz.weit) return; gz.weit = true; gz.gr.classList.add('zieht'); const lauf = () => { if (!gz || !gz.weit) return; if (EKZ.m && EKZ.m.randScroll(gz.x, gz.cy, gz.gr)) gzZiel(); gz.raf = requestAnimationFrame(lauf); }; gz.raf = requestAnimationFrame(lauf); };
function gzZiel() {
  gz.gr.style.transform = `translateY(${gz.cy - gz.y + gzRahmenTop() - gz.s0}px)`;
  const andere = [...(gz.art === 'ek' ? (gz.gr.closest('.ek-laden') || document).querySelectorAll('.gruppe-e') : document.querySelectorAll('.kat-zeile'))].filter((g) => g !== gz.gr); andere.forEach((g) => g.classList.remove('ziel-vor', 'ziel-nach')); let ziel = null, vor = true;
  for (const g of andere) { const r = g.getBoundingClientRect(); ziel = g; if (gz.cy < r.top + r.height / 2) { vor = true; break; } vor = false; }
  if (ziel) { ziel.classList.add(vor ? 'ziel-vor' : 'ziel-nach'); gz.ziel = { id: ziel.dataset.g || ziel.dataset.kid || ziel.dataset.oid, vor, nach: ziel.nextElementSibling === gz.gr ? ziel.nextElementSibling && ziel.nextElementSibling.nextElementSibling : ziel.nextElementSibling }; }
}
document.addEventListener('pointerdown', (ev) => { const h = ev.target.closest && ev.target.closest('.gruppe-e h3, .kat-zeile .griff'); if (!h) return; ekZiehen(); const gr = h.closest('.gruppe-e, .kat-zeile'); gz = { gr, art: gr.classList.contains('ord-zeile') ? 'ord' : gr.classList.contains('kat-zeile') ? 'kat' : 'ek', y: ev.clientY, cy: ev.clientY, x: ev.clientX, weit: false, ziel: null, uhr: setTimeout(gzAn, 350) }; gz.s0 = gzRahmenTop(); try { h.setPointerCapture(ev.pointerId); } catch (e) { /* geht auch ohne */ } });
document.addEventListener('pointermove', (ev) => { if (!gz) return; gz.cy = ev.clientY; gz.x = ev.clientX; if (!gz.weit && Math.abs(ev.clientY - gz.y) < 8) return; gzAn(); gzZiel(); });
const gzLos = () => { if (!gz) return; const g = gz; gz = null; clearTimeout(g.uhr); cancelAnimationFrame(g.raf); if (!g.weit) return;
  if (g.ziel) { const vorId = g.ziel.vor ? g.ziel.id : ((g.ziel.nach && (g.ziel.nach.dataset.g || g.ziel.nach.dataset.kid || g.ziel.nach.dataset.oid)) || null);
    if (g.art === 'ord') { A.ordner = ordUmsortieren(A.ordner, g.gr.dataset.oid, vorId); ordnerFenster(); } else
    if (g.art === 'kat') { A.kategorien = K.umsortieren(A.getraenke, A.kategorien, g.gr.dataset.kid, vorId); katFenster(); }
    else { const lae = A.einkaufLaeden, l = (g.gr.closest('.ek-laden') && g.gr.closest('.ek-laden').dataset.l) || ladenListe(lae)[0]; A.einkaufLaeden = { ...lae, laeden: { ...lae.laeden, [l]: EK.gruppeVerschieben(lae.laeden[l] || [], g.gr.dataset.g, vorId) } }; }
    sichern(); }
  zeichne(); };
document.addEventListener('pointerup', gzLos); document.addEventListener('pointercancel', gzLos);

/* ── Start ── */
/* Klaus 23.11.: „Man kann doch schon ein paar kleine Beispielrezepte mit reinnehmen. Man muss ja nicht erst fragen.“ Nur beim
   allerersten Start (leerer Speicher, nichts aus der bisherigen App), als Beispiele markiert und mit einem Tipp löschbar. Ohne Netz
   oder mit …/neu/?leer beginnt die App leer.
   Seit 07.12. ist das das Geschenk mit Bildern (die 13 Getränke & Fingerfood) statt des Startpakets ohne Bilder. Klaus: „Das Starten
   der App darf durch die großen Bilder nicht behindert werden. Die Bilder sollen dann Stück für Stück nach hinten geladen werden.“
   Deshalb kommt beim Start neu/start-getraenke.json (28 KB, gepackt 11 KB: dieselben Getränke mit 32-px-Vorschau und `bildNach`,
   erzeugt von tools/start-getraenke.py); das 2,2-MB-Paket bleibt im Katalog und liegt nie auf dem Startweg. Der Abruf beginnt erst
   NACH den Modulen: früher (aus index.html, wie im Rezeptbuch) stand er ihnen im Weg, Lighthouse am Handy maß LCP +180 ms – das
   LCP-Element ist hier die Überschrift, nicht eine Karte. Die Getränke tragen die Marke des Geschenks: „🎁 Geschenk mit Bildern“
   steht dann nicht mehr in der Leiste. */
async function startGetraenke() {
  try { const ant = await fetch('./start-getraenke.json'); if (!ant.ok) return;
    A = { ...A, ...G.beispielPaketEinspielen(A, await ant.text(), GESCHENK, { knoten: A.knoten }).sammlung }; } catch (e) { /* ohne Startgetränke beginnt die App leer */ }
}

/* Die scharfen Bilder der Startgetränke (neu/start-bilder/<uid>.webp, 1,6 MB, nicht im Offline-Vorrat) kommen im Leerlauf, eins nach
   dem anderen: nach dem ersten Tipp oder frühestens 5 s nach dem Start, und jedes erst, wenn der Browser nichts anderes zu tun hat.
   Getauscht wird an Ort und Stelle (ohne neu zu zeichnen: ein offenes Formular bleibt, wie es ist); die Kachel hat feste Maße, es
   springt nichts. Ohne Netz bleibt die Vorschau, beim nächsten Start geht es weiter. Ein Bild, das inzwischen ersetzt wurde (größer
   als eine Vorschau), wird nie überschrieben. Ein unverändertes Beispiel bleibt unverändert (sein Prüfwert wandert mit). */
const istVorschau = (r) => !!r?.bildNach && String(r.img || '').length < 8000;
const leerlauf = () => new Promise((ja) => (window.requestIdleCallback ? requestIdleCallback(() => ja(), { timeout: 3000 }) : setTimeout(ja, 200)));
async function bilderNachladen() {
  if (bilderNachladen.laeuft) return; bilderNachladen.laeuft = true; let neu = 0;
  try {
    for (const uid of A.getraenke.filter(istVorschau).map((r) => r.uid)) {
      await leerlauf();
      if (!istVorschau(A.getraenke.find((x) => x.uid === uid))) continue;
      let url; try { const a = await fetch('./' + A.getraenke.find((x) => x.uid === uid).bildNach, { priority: 'low' }); if (!a.ok) continue; const b = await a.blob(); url = await new Promise((ja, nein) => { const f = new FileReader(); f.onload = () => ja(f.result); f.onerror = nein; f.readAsDataURL(b); }); } catch (e) { break; }   /* ohne Netz: beim nächsten Start */
      const jetzt = A.getraenke.find((x) => x.uid === uid); if (!istVorschau(jetzt)) continue;
      const alt = jetzt.img, unveraendert = jetzt.beispiel && jetzt.beispielPruef === G.inhaltsPruefwert(jetzt);
      A = { ...A, getraenke: A.getraenke.map((x) => { if (x.uid !== uid) return x; const { bildNach, ...rest } = x; const n = { ...rest, img: url }; if (unveraendert) n.beispielPruef = G.inhaltsPruefwert(n); return n; }) }; neu++;
      document.querySelectorAll('img').forEach((im) => { if (im.getAttribute('src') === alt) { im.src = url; im.classList.remove('vorschau'); } });
      if (neu % 4 === 0) sichern();
    }
  } finally { bilderNachladen.laeuft = false; if (neu) sichern(); }
}
function bilderNachladenPlanen() {
  if (!A.getraenke.some(istVorschau)) return; let los = false; const start = () => { if (los) return; los = true; ['pointerdown', 'keydown'].forEach((e) => removeEventListener(e, start, true)); bilderNachladen(); };
  ['pointerdown', 'keydown'].forEach((e) => addEventListener(e, start, { capture: true, passive: true })); setTimeout(start, 5000);
}
async function start() {
  try {
    A = await lager.lies(); let e = await lager.hol('einst'); if (A) { Object.assign(ABG.siegel, A.abgSiegel || {}); delete A.abgSiegel; }
    if (!A) { const v = await vorabLesen(); if (v) { A = v.sammlung; e = e || v.einst; await lager.schreibe(A); if (e) await lager.setz('einst', e); } }   // Umzug aus der ersten Vorab-Fassung
    if (e) E = { ...E, ...e, fl: { ...E.fl, ...(e.fl || {}) } };
    if (E.ton !== 'hell' && E.ton !== 'dunkel') E.ton = matchMedia('(prefers-color-scheme: dark)').matches ? 'dunkel' : 'hell';   /* „wie das Gerät“ gibt es als Wahl nicht mehr (Klaus 23.11.): einmal das Gerät, danach Sonne oder Mond */
    if (!FARBEN[E.farbe]) E.farbe = 'blau';
    E.schrift = schriftWert(E.schrift); E.scan = { anbieter: 'anthropic', stufe: 'schnell', ...(E.scan || {}) };
    await schlLaden();
  } catch (e) { A = null; }
  SR.stand().then(() => { if (Z.view === 'mehr') zeichne(); }).catch(() => {});
  const weiter = weiterNachStart({ schluessel: WEITER_SCHLUESSEL });   /* die App ging bei der Mikrofon-Erlaubnis zu: dort weitermachen */
  if (weiter) { SR.weiter(weiter); if (weiter.wo === 'testfeld') { Z.view = 'mehr'; Z.einstAuf.add('spracherkennung'); } setTimeout(() => melde(L('Das Mikrofon ist erlaubt. Bitte noch einmal tippen.', 'The microphone is allowed. Please tap again.')), 600); }   /* welche Stufen liegen schon im Speicher */
  const erster = !A;
  if (!A) A = G.leereSammlung();
  A.einkauf = A.einkauf || []; A.anlaesse = A.anlaesse || []; A.einstellungen = A.einstellungen || { ohneAlkohol: false, sprache: null };
  if (!erster && (A.getraenke || []).length && planWaisenWeg()) sichern();   /* alte Waisen im Wochenplan: beim Start weg, gleich gespeichert */
  breitWar = breit();
  document.documentElement.lang = sprache(); await tabellenLaden();   /* vor dem ersten Zeichnen; für Deutsch und Englisch ist das nichts */
  hinweiseEinrichten(document, { aus: () => !!E.hinweiseAus });   // Hinweis-Blasen wie in der alten App (Kern 0.16), ausschaltbar
  const geteilt = new URLSearchParams(location.search);
  /* Link aus einem QR-Code (Format der bisherigen App), aus „Teilen“ (Text mit dem Link) oder als Start-Adresse der APK (Schema) */
  const teilAdresse = /^#(?:share|paket)=/.test(location.hash) ? location.href : (['url', 'text', 'title'].map((k) => teilLinkIn(geteilt.get(k))).find(Boolean) || await appStartLink());
  const geteilteAdresse = teilAdresse ? '' : (webAdresse(geteilt.get('url') || '') || webAdresse(geteilt.get('text') || ''));   /* über „Teilen“ an die installierte App geschickt */
  const regalLink = /^#buecher=/.test(location.hash) ? location.href : '';   /* Einladung in eine gemeinsame Bibliothek */
  let leerFuerTeil = false;
  if (location.search || location.hash) history.replaceState(history.state, '', location.pathname);
  zeichne(true);
  $('#start').remove();
  if (geteilteAdresse) { Z.web = { adresse: geteilteAdresse, text: '', stand: '', seitentext: '' }; neuBlatt('web'); }
  if (erster) { try { await ausAlterApp(true); } catch (e) { /* nichts Altes da */ } if (!A.getraenke.some(G.istSichtbar) && !geteilt.has('leer')) { if (teilAdresse) leerFuerTeil = true; else await startGetraenke(); } sichern(); zeichne(true); lager.dauerhaft(); }
  if (teilAdresse) await empfangen(teilAdresse, { leer: leerFuerTeil, keineApp: geteilt.has('keine-app') });
  bilderNachladenPlanen();
  if (E.abgleich) (window.requestIdleCallback || ((f) => setTimeout(f, 500)))(abgStarten, { timeout: 3000 });
  if (E.regal) (window.requestIdleCallback || ((f) => setTimeout(f, 500)))(() => rgUi().then((u) => u.aktualisieren(false, true)).catch(() => {}), { timeout: 5000 });
  if (regalLink) rgUi().then((u) => u.link(regalLink)).catch(() => {});
  if (E.sinn) setTimeout(() => (window.requestIdleCallback || ((f) => setTimeout(f, 50)))(() => semBeimStart(), { timeout: 10000 }), 2500);   /* Sinn-Suche an: im Leerlauf lesen */
  tresorAutoPlanen(8000);   /* Tresor-Ordner: höchstens einmal am Tag, im Leerlauf nach dem Start – nur wenn einer gewählt ist */
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && E.buch) bibUi().then((u) => u.speichern()).catch(() => {}); if (!E.tresorOrdner) return; if (document.visibilityState === 'hidden') tresorTeilLaden().then((t) => t.auto()).catch(() => {}); else setTimeout(bonsPruefen, 1500); });
  addEventListener('pagehide', () => { if (E.buch && BIB.ui) BIB.ui.speichern(); });   /* Bibliothek: das offene Buch beim Verlassen in seine Datei */
  if (E.buch) (window.requestIdleCallback || ((f) => setTimeout(f, 3000)))(() => bibUi().catch(() => {}), { timeout: 15000 });   /* ein Buch ist offen: Baustein im Leerlauf bereitlegen */   /* und beim Verlassen der App; zurück: neue Bons? */
  appLinksHoeren();
  /* Klaus 07.12.: eine Sicherung aus WhatsApp, Mail oder dem Dateimanager mit „Öffnen mit“ an die APK → dieselbe Frage wie „Datei einspielen“. */
  dateiEingangHoeren(async (e) => {
    /* Quanto costa? (Klaus 07.12.2026): ein Bon vom Scanner über „Teilen“/„Öffnen mit“ – PDF oder Text, keine Sicherung */
    const text = typeof e.text === 'string' ? e.text : '';
    if (e.bytes || (text && !/^\s*[{[]/.test(text) && (/\.txt$/i.test(e.name || '') || /^text\/plain/.test(e.typ || '')))) { kostenUi().then((k) => k.bonEingang(e)).catch(() => melde(L('Der Bon konnte nicht gelesen werden.', 'The receipt could not be read.'))); return; }
    await dateiGewaehlt({ text: async () => text, name: e.name || '' }); zeichne(true); });
  ZU.altTresor().catch(() => {});   /* Tresor-Stände der bisherigen App, einmal; dort wird nur gelesen */
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
  (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => ausgabeLaden().then((a) => katalogHolen(a)).then((k) => { katalog = katalog || k; if (Z.view === 'start') zeichne(); }).catch(() => {}));   /* für die Leiste „Erste Schritte“: die Größe des Geschenks */
}
start();
/* Für Proben: der Zustand ist von außen lesbar, nicht mehr. */
window.__mixarium = { sicherung: () => sicherungText(), get sammlung() { return A; }, get zustand() { return Z; }, get einstellungen() { return E; }, FASSUNG, zeichne: () => zeichne(),
  handbuch: { laden: () => hbLaden().then((m) => m.ZIELE), weg: (id) => hbLaden().then(() => hbWeg(id)).then((r) => (r ? { roh: r.roh, da: !!r.el } : { roh: 0, da: false })), zeige: (id) => hbLaden().then(() => hbZeige(id)),
    stelle: (id) => { if (!HBh) return null; for (const [i, [, , ps]] of HBh.themen.entries()) { const j = ps.findIndex((x) => x && x.bild === id); if (j >= 0) return i + '.' + j; } return null; },
    kennung: (s) => (HBh && HBk ? (HBk.punktVon(HBh, s) || {}).bild || null : null) } };
