// Mein Mixarium · Bar-Wörter für „Quanto costa?“ (Klaus 07.12.2026, wie Mein Rezeptbuch 0.28.0).
// Der Kern (modell/kosten.mjs) ordnet Einkauf und Bon den Zutaten zu: gleiches Wort oder Wortstamm = sicher, Sorte/Marke über VERWANDT
// = nur ein Vorschlag. Seine VERWANDT-Liste ist küchenlastig (Nudeln, Schinken …). Die Bar-Wörter stehen HIER, nicht im Kern
// (Auftrag 07.12.: den Rezeptbuch-Kern nicht für das Mixarium ändern) – und auch hier nur als VORSCHLAG: sicher wird nie etwas über
// diese Liste, das bleibt beim Kern. Ohne DOM, ohne Netz: in Node prüfbar (tests/getraenke/kosten.test.mjs).
import { zuordnen as kernZuordnen, falte } from '../kern/modell/kosten.mjs';

/** Je Gruppe: Wörter, die auf einem Bon oder im Einkauf dasselbe meinen können wie die Zutat im Getränk. Gefaltet verglichen. */
export const BAR_VERWANDT = [
  ['rum', 'weisser rum', 'brauner rum', 'havana', 'bacardi', 'captain morgan', 'pott', 'cachaca', 'cachaça'],
  ['gin', 'london dry', 'gordons', 'gordon s', 'bombay', 'tanqueray', 'hendricks', 'hendrick s', 'beefeater'],
  ['wodka', 'vodka', 'absolut', 'smirnoff', 'gorbatschow', 'puschkin'],
  ['tequila', 'mezcal', 'sierra', 'jose cuervo'],
  ['whisky', 'whiskey', 'bourbon', 'scotch', 'jim beam', 'jack daniels', 'jack daniel s'],
  ['limette', 'limetten', 'limettensaft', 'limes', 'lime', 'limejuice'],
  ['zitrone', 'zitronen', 'zitronensaft', 'lemon', 'zitrus'],
  ['orangensaft', 'o saft', 'osaft', 'orangen saft', 'hohes c', 'orangennektar'],
  ['minze', 'minzblaetter', 'pfefferminze', 'nana minze', 'nanaminze', 'mint'],
  ['zuckersirup', 'sirup', 'laeuterzucker', 'rohrzuckersirup', 'monin', 'simple syrup'],
  ['zucker', 'rohrzucker', 'brauner zucker', 'rohrohrzucker', 'puderzucker'],
  ['soda', 'sodawasser', 'mineralwasser', 'sprudel', 'selters', 'club soda', 'sprudelwasser'],
  ['tonic', 'tonic water', 'tonicwater', 'schweppes', 'fever tree', 'thomas henry'],
  ['ginger ale', 'ginger beer', 'gingerbeer', 'ingwerbier', 'ingwerlimonade'],
  ['cola', 'coca', 'pepsi', 'fritz kola'],
  ['eis', 'eiswuerfel', 'crushed ice', 'crushed eis', 'eis crushed'],
  ['sekt', 'prosecco', 'champagner', 'cremant', 'schaumwein', 'cava', 'frizzante'],
  ['wermut', 'vermouth', 'martini', 'noilly prat', 'cinzano'],
  ['orangenlikoer', 'triple sec', 'cointreau', 'curacao', 'grand marnier'],
  ['angostura', 'bitter', 'bitters'],
  ['grenadine', 'granatapfelsirup'],
  ['kokosmilch', 'kokoscreme', 'kokos', 'cream of coconut'],
  ['ananassaft', 'ananas', 'ananasnektar'],
  ['maracujasaft', 'maracuja', 'passionsfrucht', 'maracujanektar'],
  ['cranberrysaft', 'cranberry', 'cranberries', 'preiselbeere'],
  ['espresso', 'kaffee', 'mokka'],
  ['sahne', 'schlagsahne', 'rahm', 'cream'],
  ['milch', 'vollmilch', 'hafermilch', 'mandelmilch', 'sojamilch', 'barista'],
  ['tee', 'schwarztee', 'gruener tee', 'gruentee', 'kraeutertee', 'teebeutel'],
  ['wein', 'weisswein', 'rotwein', 'rose', 'roséwein'],
];
const GRUPPEN = BAR_VERWANDT.map((g) => g.map(falte));
const enthaelt = (text, w) => (' ' + text + ' ').includes(' ' + w + ' ');

/** Indizes der Zutaten, die über die Bar-Wörter zu einem Posten passen KÖNNEN (nie sicher), in der Reihenfolge der Zutaten. */
export function barVorschlaege(postenName, zutaten) {
  const p = falte(postenName); if (!p) return [];
  const aus = [];
  (zutaten || []).forEach((z, j) => {
    const zg = falte(z && z.name); if (!zg) return;
    if (GRUPPEN.some((g) => g.some((w) => enthaelt(p, w)) && g.some((w) => enthaelt(zg, w)))) aus.push(j);
  });
  return aus;
}

/**
 * Wie `zuordnen` aus dem Kern, ergänzt um Bar-Vorschläge: Was der Kern sicher zuordnet, bleibt unangetastet. Bei unsicheren Posten
 * kommen passende Bar-Zutaten als VORSCHLAG dazu (höchstens drei Vorschläge insgesamt, die des Kerns zuerst).
 */
export function zuordnenBar(posten, zutaten) {
  return kernZuordnen(posten, zutaten).map((a) => {
    if (a.sicher) return a;
    const mehr = barVorschlaege(a.posten && a.posten.name, zutaten).filter((j) => !a.vorschlaege.includes(j));
    return mehr.length ? { ...a, vorschlaege: [...a.vorschlaege, ...mehr].slice(0, 3) } : a;
  });
}
