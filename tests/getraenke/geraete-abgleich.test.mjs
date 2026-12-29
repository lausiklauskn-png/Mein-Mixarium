// Abgleich zwischen Geräten (Klaus 29.12.2026): gestellte Geräte mit der Datenform des Mixariums über den echten Briefkasten aus Datei-Post (tests/briefkasten/). Den Ablauf selbst prüft der
// Kern in Mein Rezeptbuch (test/kern-abgleich.test.js); hier geht es um den Übersetzer (getraenke/abgleich.mjs). Alles erfunden, kein echtes Gerät.
import test from 'node:test';
import assert from 'node:assert/strict';
import { briefkastenStarten } from '../briefkasten/server.mjs';
import { ARTEN, alsZustand, inSammlung, dazugekommen } from '../../getraenke/abgleich.mjs';
import { abgleich } from '../../kern/abgleich/abgleich.mjs';
import { fest } from '../../kern/abgleich/gleich.mjs';
import * as G from '../../getraenke/index.mjs';

const ZUGANG = '7K4M-P2QX-9TRB', kopie = (x) => (x == null ? x : structuredClone(x));
const bild = (n) => 'data:image/webp;base64,' + Buffer.from(Array.from({ length: 3000 }, (_, i) => (i * n + n) % 256)).toString('base64');
const D = (uid, name, ings, mehr = {}) => G.getraenkNormalisieren({ uid, id: 1, name, servings: 2, cat: 'limo', glass: 'highball', temp: 'kalt', alcohol: false, ings: ings.map(([amt, unit, n]) => ({ amt, unit, name: n })), steps: ['Mischen.'], created: '2026-12-01T10:00:00.000Z', modified: '2026-12-01T10:00:00.000Z', ...mehr });
const P = (id, name, wert, mehr = {}) => ({ id, name, unit: 'cl', wert, text: '', fuer: ['Limo'], ok: false, ...mehr });
let S; test.before(async () => { S = await briefkastenStarten({ herkunft: 'http://probe', zugang: ZUGANG, mehr: { BRIEFKASTEN_FAECHER: '200' } }); }); test.after(() => S.zu());
function geraet(name, A = {}) {
  const lager = new Map(), g = { name, buchName: '', siegel: {}, A: { ...G.leereSammlung(), anlaesse: [], plan: null, einkaufLaeden: { laeden: { Supermarkt: [] }, laden: 'Supermarkt' }, ...A } };
  g.app = { arten: ARTEN, lager: { hol: async (k) => kopie(lager.get(k)) ?? null, setz: async (k, w) => void lager.set(k, kopie(w)), weg: async (k) => void lager.delete(k) }, zustand: () => alsZustand(g.A), setze: (z) => { g.A = inSammlung(g.A, z); }, siegel: g.siegel, buchName: () => g.buchName, kopieName: (n, von) => `${n} (${von})`, schreibe: async (d) => { for (const [k, w] of Object.entries(kopie(d))) lager.set(k, w); }, gemeldet() {}, server: S.adresse, sperre: name + Math.random(), takt: 5 };
  g.x = abgleich(g.app); g.tun = (f) => { f(g.A); g.x.geaendert(); }; g.ab = async (e) => { await g.x.jetzt(e); await g.x.bilder(); }; g.liste = () => g.A.einkauf.map((p) => `${p.name} ${p.wert ?? p.text}${p.ok ? ' ✓' : ''}`).sort(); g.get = (uid) => g.A.getraenke.find((r) => r.uid === uid); return g;
}
const beide = async (...g) => { for (let i = 0; i < 2; i++) for (const x of g) await x.ab(); };
async function verbinden(a, b, nur) { let nr; const da = new Promise((r) => { nr = r; }); const p = a.x.einladen(nur, nr, async () => true), q = b.x.beitreten(await da, b.name, async () => true); await Promise.all([p, q]); }
async function paar(A, B) { const a = geraet('Tablet', A), b = geraet('Handy', B); await a.x.beginnen(ZUGANG, 'Tablet'); await verbinden(a, b); await beide(a, b); return [a, b]; }

test('Verbinden: Getränke mit allen Feldern, Bild, Ordner, Plan und Getränkekarten sind auf beiden gleich', async () => {
  const limo = D('g-1', 'Ingwer-Limonade', [['4', 'cl', 'Ingwersirup']], { img: bild(3), rating: { stars: 4, comment: 'gut', imps: [] }, folder: 'o1', notes: 'kalt stellen' });
  const [a, b] = await paar({ getraenke: [limo], ordner: [{ id: 'o1', name: 'Sommer' }], plan: { '2027-01-04': ['g-1'] }, anlaesse: [{ id: 17, titel: 'Fest', datum: '', gaeste: 8, posten: [{ id: 5, uid: 'g-1', abschnitt: 0, anzahl: 8 }] }] }, { getraenke: [D('g-2', 'Minztee', [['3', '', 'Minze']])] });
  assert.equal(b.A.getraenke.length, 2); const x = b.get('g-1'); for (const f of ['glass', 'temp', 'alcohol', 'img', 'folder', 'notes', 'cat', 'servings']) assert.deepEqual(x[f], limo[f], f); assert.equal(x.rating.stars, 4); assert.equal(x.ings[0].amt, '4'); assert.equal(x.steps[0].txt, 'Mischen.'); assert.deepEqual(G.getraenkNormalisieren(x), x, 'die App muss daran nichts richten');
  assert.deepEqual(b.A.anlaesse, a.A.anlaesse); assert.deepEqual(b.A.plan, a.A.plan); assert.deepEqual(b.A.ordner, a.A.ordner); assert.ok(!/Ingwer|Sommer|Fest/.test(S.bytes())); const n = S.log.filter((l) => l.startsWith('PUT')).length; await beide(a, b); assert.equal(S.log.filter((l) => l.startsWith('PUT')).length, n, 'Ruhe heißt Ruhe');
});
test('Einkaufsliste: beide tun zugleich etwas zum selben Posten dazu, die Mengen zählen zusammen', async () => {
  const [a, b] = await paar({ einkauf: [P(100.5, 'Ingwersirup', 4)] }); assert.deepEqual(b.liste(), ['Ingwersirup 4']); assert.equal(b.A.einkauf[0].id, 100.5);
  S.aus = true; a.tun((A) => { A.einkauf[0].wert += 3; A.einkauf[0].fuer.push('Fest'); }); await a.ab(); b.tun((A) => { A.einkauf[0].wert += 2; A.einkauf[0].fuer.push('Tee'); }); await b.ab(); S.aus = false; await beide(a, b); await beide(b, a);
  assert.deepEqual(a.liste(), ['Ingwersirup 9']); assert.deepEqual(b.liste(), ['Ingwersirup 9']); assert.deepEqual([...a.A.einkauf[0].fuer].sort(), ['Fest', 'Limo', 'Tee']);
  b.tun((A) => { A.einkauf[0].ok = true; }); await beide(b, a); assert.deepEqual(a.liste(), ['Ingwersirup 9 ✓']); a.tun((A) => { A.einkauf = []; }); await beide(a, b); assert.deepEqual(b.liste(), []);
});
test('Läden und Zuordnung gehen mit; neu und mehr wird erkannt', async () => {
  const [a, b] = await paar({ einkauf: [P(1.5, 'Gin', 5)] }); const vor = kopie(b.A.einkauf); a.tun((A) => { A.einkauf.push(P(2.5, 'Eiswürfel', null, { unit: '', text: '2 Beutel', fuer: [] })); A.einkauf[0].wert = 7; A.einkaufLaeden = { ...A.einkaufLaeden, laeden: { Supermarkt: [], Getränkemarkt: ['spirituosen'] }, zuLaden: { 2.5: 'Getränkemarkt' } }; }); await beide(a, b);
  assert.deepEqual(dazugekommen(vor, b.A.einkauf), { 1.5: 'mehr', 2.5: 'neu' }); assert.deepEqual(b.A.einkaufLaeden.laeden, { Supermarkt: [], Getränkemarkt: ['spirituosen'] }); assert.equal(b.A.einkaufLaeden.zuLaden['2.5'], 'Getränkemarkt'); assert.deepEqual(b.liste(), ['Eiswürfel 2 Beutel', 'Gin 7']); assert.ok(!('posten' in b.A.einkaufLaeden));
});
test('Nur die Liste: ohne die Getränke', async () => { const a = geraet('Tablet', { getraenke: [D('g-1', 'Geheim', [['1', 'cl', 'Gin']])], einkauf: [P(1.5, 'Gin', 5)] }), c = geraet('Zuhause'); await a.x.beginnen(ZUGANG, 'Tablet'); await verbinden(a, c, 'liste'); await beide(c, a); assert.deepEqual(c.liste(), ['Gin 5']); assert.equal(c.A.getraenke.length, 0); c.tun((A) => { A.einkauf.push(P(9.5, 'Limetten', 3, { unit: '' })); }); await beide(c, a); assert.deepEqual(a.liste(), ['Gin 5', 'Limetten 3']); });
test('Getränkekarte: beide setzen zugleich etwas darauf; gelöscht heißt gelöscht', async () => {
  const [a, b] = await paar({ getraenke: [D('g-1', 'Eins', [['1', 'cl', 'Gin']]), D('g-2', 'Zwei', [['1', 'cl', 'Rum']])], anlaesse: [{ id: 17, titel: 'Fest', datum: '', gaeste: 0, posten: [] }] }); a.tun((A) => { A.anlaesse[0].posten.push({ id: 5, uid: 'g-1', abschnitt: 0, anzahl: 2 }); }); b.tun((A) => { A.anlaesse[0].posten.push({ id: 6, uid: 'g-2', abschnitt: 1, anzahl: 3 }); }); await beide(a, b); await beide(b, a);
  assert.deepEqual(a.A.anlaesse[0].posten.map((p) => p.uid).sort(), ['g-1', 'g-2']); assert.deepEqual(b.A.anlaesse[0].posten.map((p) => p.uid).sort(), ['g-1', 'g-2']); b.tun((A) => { A.anlaesse[0].posten = A.anlaesse[0].posten.filter((p) => p.uid !== 'g-1'); }); await beide(b, a); assert.deepEqual(a.A.anlaesse[0].posten.map((p) => p.uid), ['g-2']); a.tun((A) => { A.anlaesse = []; A.getraenke = A.getraenke.slice(1); }); await beide(a, b); assert.deepEqual(b.A.anlaesse, []); assert.deepEqual(b.A.getraenke.map((r) => r.name), ['Zwei']);
});
test('Gleiche alte Nummer, anderes Getränk: Karte und Plan zeigen auf das eigene', async () => { const [a, b] = await paar({ getraenke: [D('alt-5', 'Mojito-Probe', [['4', 'cl', 'Rum']])] }, { getraenke: [D('alt-5', 'Kakao-Probe', [['2', 'EL', 'Kakao']])], plan: { '2027-01-04': ['alt-5'] }, anlaesse: [{ id: 3, titel: 'Tee', datum: '', gaeste: 0, posten: [{ id: 1, uid: 'alt-5', abschnitt: 0, anzahl: 1 }] }] }); for (const g of [a, b]) { assert.equal(g.A.getraenke.length, 2); assert.equal(g.get(g.A.plan['2027-01-04'][0]).name, 'Kakao-Probe'); assert.equal(g.get(g.A.anlaesse[0].posten[0].uid).name, 'Kakao-Probe'); } });
test('Ein Gerät mit dem Rezeptbuch kann sich nicht mit einem Mixarium verbinden', async () => { const B = await import('../../kern/abgleich/briefkasten.mjs'), a = geraet('Tablet'); await a.x.beginnen(ZUGANG, 'Tablet'); const eins = (await B.bund(new Uint8Array(32))).fach; B.formatSetzen('kueche-abgleich-1'); assert.notEqual((await B.bund(new Uint8Array(32))).fach, eins); B.formatSetzen('mixarium-abgleich-1'); });
test('Zufall: drei Geräte, Abbrüche, am Ende überall dasselbe und keine Menge verloren', async () => {
  let s = 11; const zuf = (n) => (s = (s * 48271) % 2147483647) % n; for (let lauf = 0; lauf < 3; lauf++) { S.sperre = null; const [a, b] = await paar({ einkauf: [P(1.5, 'Gin', 5)] }), c = geraet('Drittes'); await verbinden(a, c); const g = [a, b, c]; let soll = 5, nr = 2;
    for (let i = 0; i < 40; i++) { const x = g[zuf(3)], w = zuf(6); S.sperre = zuf(4) ? null : () => zuf(3) === 0; if (w < 2) { const p = x.A.einkauf.find((y) => y.id === 1.5), n = 1 + zuf(5); if (p) { x.tun(() => { p.wert += n; }); soll += n; } } else if (w === 2) x.tun((A) => { A.einkauf.push(P(lauf * 1000 + nr++ + 0.5, 'P' + nr, 1)); }); else if (w === 3) x.tun((A) => { A.getraenke = [...A.getraenke, D(`g-${lauf}-${nr++}`, 'Neu ' + nr, [['1', 'cl', 'Gin']])]; }); else if (w === 4) x.tun((A) => { const p = A.einkauf[zuf(A.einkauf.length)]; if (p) p.ok = !p.ok; }); if (zuf(2)) await x.ab(); }
    S.sperre = null; await beide(...g); await beide(...g); const bild_ = (x) => fest([[...x.A.einkauf].map(({ von, fuer, ...p }) => ({ ...p, id: String(p.id) })).sort((p, q) => (p.id < q.id ? -1 : 1)), x.A.getraenke.map((r) => [r.uid, r.name]).sort()]); assert.equal(bild_(a), bild_(b)); assert.equal(bild_(b), bild_(c)); assert.equal(a.A.einkauf.find((p) => p.id === 1.5).wert, soll); }
});

/* ---------- Unabhängige Prüfung 29.12.2026: jeder Fund als Probe ---------- */
test('Dieselbe Sicherung auf beiden, dann verbunden: die Mengen verdoppeln sich nicht', async () => {
  const l = [P(1.5, 'Limetten', 4), P(2.5, 'Gin', 10)], mehr = kopie(l); mehr[1].wert = 12; const [a, b] = await paar({ einkauf: kopie(l) }, { einkauf: mehr }); for (const g of [a, b]) assert.deepEqual(g.liste(), ['Gin 12', 'Limetten 4']); b.tun((A) => { A.einkauf.find((p) => p.name === 'Gin').wert += 1; }); await beide(b, a); for (const g of [a, b]) assert.deepEqual(g.liste(), ['Gin 13', 'Limetten 4']);
});
test('Erledigtes entfernt, zugleich hat zu Hause jemand etwas dazugetan: genau das bleibt auf der Liste', async () => {
  const [a, b] = await paar({ einkauf: [P(1.5, 'Limetten', 2)] }); b.tun((A) => { A.einkauf[0].wert += 1; }); await beide(b, a); assert.deepEqual(a.liste(), ['Limetten 3']); a.tun((A) => { A.einkauf[0].ok = true; }); await beide(a, b); a.tun((A) => { A.einkauf = []; }); b.tun((A) => { A.einkauf[0].wert += 3; A.einkauf[0].fuer.push('Mojito'); }); await a.ab(); await beide(b, a);
  for (const g of [a, b]) { assert.deepEqual(g.liste(), ['Limetten 3']); assert.deepEqual(g.A.einkauf[0].fuer, ['Mojito']); } a.tun((A) => { A.einkauf = []; }); await beide(a, b); for (const g of [a, b]) assert.deepEqual(g.liste(), []);
  const [c, d] = await paar({ einkauf: [P(1.5, 'Gin', 2)] }); c.tun((A) => { A.einkauf = []; }); await c.ab(); await beide(d, c); assert.deepEqual(d.liste(), [], 'ohne Dazugetanes bleibt Entferntes weg');
});
test('Getränkekarte gelöscht, zugleich setzt jemand etwas darauf: sie bleibt', async () => { const [a, b] = await paar({ getraenke: [D('g-1', 'Eins', [['1', 'cl', 'Gin']])], anlaesse: [{ id: 17, titel: 'Fest', datum: '', gaeste: 0, posten: [] }] }); a.tun((A) => { A.anlaesse = []; }); b.tun((A) => { A.anlaesse[0].posten.push({ id: 5, uid: 'g-1', abschnitt: 0, anzahl: 2 }); }); await a.ab(); await beide(b, a); for (const g of [a, b]) assert.equal(g.A.anlaesse[0]?.posten.length, 1); });
test('Ein Getränk „ohne Alkohol“, an Ort und Stelle geändert, geht hinaus; Drittel gelten nicht als „mehr“', async () => {
  const [a, b] = await paar({ getraenke: [D('g-1', 'Eins', [['1', 'cl', 'Saft']])] }), halt = b.get('g-1'); a.tun((A) => { A.getraenke[0].notes = 'kalt'; }); await beide(a, b); assert.equal(b.get('g-1').notes, 'kalt'); assert.equal(b.get('g-1'), halt, 'dasselbe Objekt'); a.tun((A) => { A.getraenke[0].notes = 'sehr kalt'; }); await beide(a, b); assert.equal(b.get('g-1').notes, 'sehr kalt');
  assert.deepEqual(dazugekommen([P(1.5, 'x', 2 / 3)], [P(1.5, 'x', 0.6667)]), {});
});
