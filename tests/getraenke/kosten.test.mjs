// „Quanto costa?“ im Mixarium (Klaus 07.12.2026): die Rechnung kommt aus dem Kern (modell/kosten.mjs, Pin), hier geprüft an GETRÄNKEN
// – cl, Barlöffel, Spritzer, Stück – und die Bar-Wörter der App (getraenke/kosten.mjs), die nur Vorschläge machen, nie sicher zuordnen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rechne, preisSetzen, zuordnen, leseEinkauf, verlaufMerken, kostenWerte } from '../../kern/modell/kosten.mjs';
import { leseBon } from '../../kern/import/bon.mjs';
import { zuordnenBar, barVorschlaege, BAR_VERWANDT } from '../../getraenke/kosten.mjs';
import { zutatAusText } from '../../getraenke/index.mjs';

const mojito = { uid: 'm', name: 'Mojito', servings: 1, ings: ['5 cl weißer Rum', '2 cl Limettensaft', '2 Barlöffel Rohrzucker', '6 Blatt Minze', '10 cl Soda'].map(zutatAusText) };

test('Getränk: cl gegen die Flasche, nur der verbrauchte Anteil; Barlöffel geschätzt („ca.“); die Kosten folgen den Portionen', () => {
  let k = {};
  k = preisSetzen(k, 'weißer Rum', { menge: 0.7, einheit: 'l', preis: 14 });           // 5 cl von 70 cl → 1,00 €
  k = preisSetzen(k, 'Limettensaft', { menge: 200, einheit: 'ml', preis: 2 });          // 2 cl von 20 cl → 0,20 €
  k = preisSetzen(k, 'Rohrzucker', { menge: 500, einheit: 'g', preis: 1.5 });          // 2 Barlöffel ≈ 10 ml ≈ 10 g → 0,03 €, ungefähr
  const e = rechne(mojito, k, 1);
  assert.equal(e.zeilen[0].betrag, 1); assert.equal(Math.round(e.zeilen[1].betrag * 100) / 100, 0.2);
  assert.equal(e.zeilen[2].ungefaehr, true, 'Barlöffel ist geschätzt');
  assert.equal(e.fehlen, 2, 'Minze und Soda ohne Preis zählen nicht mit');
  assert.equal(e.summe, 1.23); assert.equal(e.ungefaehr, true);
  const vier = rechne(mojito, k, 4); assert.equal(vier.summe, 4.92); assert.equal(vier.proPortion, 1.23);
  const w = kostenWerte(verlaufMerken(k, e), 4); assert.equal(w.summe, 4.92, 'der Wert am Getränk folgt den Portionen');
});

test('Einkauf gesprochen: „Bacardi 0,7 Liter 13,99 €, Limetten 6 Stück 1,99 €“', () => {
  const p = leseEinkauf('Bacardi 0,7 Liter 13,99 €, Limetten 6 Stück 1,99 €');
  assert.deepEqual(p.map((x) => [x.menge, x.einheit, x.preis]), [[0.7, 'liter', 13.99], [6, 'stück', 1.99]]);
});

test('Bar-Wörter: Marke auf dem Bon wird nur VORSCHLAG, nie sicher; was der Kern sicher kann, bleibt', () => {
  const zut = [{ name: 'weißer Rum' }, { name: 'Limettensaft' }, { name: 'Minze' }, { name: 'Zuckersirup' }, { name: 'Soda' }, { name: 'Tonic Water' }];
  const p = [{ name: 'BACARDI CARTA BLANCA' }, { name: 'NANA MINZE' }, { name: 'SELTERS CLASSIC' }, { name: 'SCHWEPPES' }, { name: 'PFAND' }];
  const kern = zuordnen(p, zut), bar = zuordnenBar(p, zut);
  assert.equal(kern[0].vorschlaege.length, 0, 'der Kern kennt Bacardi nicht');
  assert.deepEqual([bar[0].sicher, bar[0].vorschlaege], [false, [0]], 'Bacardi → Vorschlag weißer Rum');
  assert.deepEqual([bar[2].sicher, bar[2].vorschlaege], [false, [4]], 'Selters → Vorschlag Soda');
  assert.deepEqual([bar[3].sicher, bar[3].vorschlaege], [false, [5]], 'Schweppes → Vorschlag Tonic');
  assert.deepEqual([bar[1].sicher, bar[1].zutat], [kern[1].sicher, kern[1].zutat], 'sicher bleibt, wie der Kern es sagt');
  assert.deepEqual(bar[4].vorschlaege, [], 'Pfand passt zu nichts');
  for (const a of bar) if (a.sicher) assert.ok(kern[a.index].sicher, 'über die Bar-Wörter wird nichts sicher');
  /* und die Verwandten-Liste des Kerns bleibt Vorschlag: „Rahm“ ist nicht still „Sahne“ */
  const rahm = zuordnenBar([{ name: 'RAHM 200ML' }], [{ name: 'Sahne' }])[0];
  assert.deepEqual([rahm.sicher, rahm.vorschlaege], [false, [0]], 'Rahm → nur Vorschlag Sahne');
});

test('Bar-Wörter: ganze Wörter, keine Teilwort-Treffer („Eis“ ist nicht „Reis“, „Gin“ nicht „Ginger“); jede Gruppe hat mindestens zwei Wörter', () => {
  assert.deepEqual(barVorschlaege('REIS 1KG', [{ name: 'Eiswürfel' }]), []);
  assert.deepEqual(barVorschlaege('CRUSHED ICE 2KG', [{ name: 'Eiswürfel' }]), [0], 'Crushed Ice → Vorschlag Eiswürfel');
  assert.deepEqual(barVorschlaege('GINGER 50G', [{ name: 'Gin' }]), [], 'Ginger ist nicht Gin');
  assert.deepEqual(barVorschlaege('EISWUERFEL 2KG', [{ name: 'Crushed Ice' }]), [0]);
  for (const g of BAR_VERWANDT) assert.ok(g.length >= 2, g.join(','));
});

test('Bon vom Scanner mit Getränke-Posten: Pfand gehört zu keiner Zutat, Schluss nach SUMME', () => {
  const b = leseBon('REWE\nBACARDI CARTA BLANCA 0,7L 13,99 A\nPFAND 0,25 A\nLIMETTEN 6ER 1,99 A\nSUMME EUR 16,23\nGEGEBEN BAR 20,00');
  assert.deepEqual(b.posten.filter((p) => !p.nebenbei).map((p) => p.name.toLowerCase()), ['bacardi carta blanca', 'limetten']);
  assert.ok(b.posten.some((p) => p.nebenbei), 'Pfand steht als nebenbei da');
  assert.equal(b.summe, 16.23);
});
