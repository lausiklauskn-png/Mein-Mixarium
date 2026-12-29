// Mein Mixarium · Abgleich zwischen Geräten (Klaus 29.12.2026): übersetzt zwischen der Sammlung und dem Heft des Küchen-Kerns (kern/abgleich/). Rein, ohne Netz, ohne Oberfläche.
// Zwei Fächer wie im Rezeptbuch: `buch` (Getränke, Ordner, Kategorien, Wochenplan, dazu Getränkekarten) und `liste` (Einkaufsliste; auch allein teilbar).
// Anders als im Rezeptbuch stehen auf der Einkaufsliste hier fertige Posten mit Mengen, keine Gerichte:
//   e:<id> { n: Name, u: Einheit, t: Text, z: 1 = Menge ist eine Zahl, ok, 'f:<wofür>': 1, 'w:<Gerät>': was dieses Gerät dazugetan hat }
// Die Menge ist die Summe der Beiträge. So geht nichts verloren, wenn zwei Leute zugleich etwas zum selben Posten dazutun. Wer schon was beigetragen hat, steht am Posten (`von`).
import { liste as KL, buch as KB } from '../kern/abgleich/kueche.mjs';
import { fest, lebt, offenAus } from '../kern/abgleich/gleich.mjs';
import { formatSetzen } from '../kern/abgleich/briefkasten.mjs';

/** Eigenes Kennwort: ein Gerät mit dem Rezeptbuch kann sich nicht versehentlich mit einem Mixarium verbinden. Nie ändern. */
export const FORMAT = 'mixarium-abgleich-1'; formatSetzen(FORMAT);

const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), rund = (n) => Math.round(n * 1e4) / 1e4;
const kennung = (s) => (String(Number(s)) === s ? Number(s) : s);   /* Posten und Getränkekarten tragen Zahlen als Kennung */
const posten = (z) => (Array.isArray(z.einkaufPosten) ? z.einkaufPosten : []).filter((p) => p && p.id != null && p.name);
const alsKern = (lae) => ({ rezepte: [], einkauf: { posten: [], eigene: [], haken: {}, ...obj(lae) } });
const nurLaeden = (heft) => Object.fromEntries(Object.entries(heft).filter(([id]) => /^[lz]:/.test(id)));

/** Die Sammlung, wie sie der Kern sehen will, und zurück. */
export const alsZustand = (A) => ({ rezepte: A.getraenke || [], ordner: A.ordner || [], kategorien: obj(A.kategorien), plan: obj(A.plan), planPortionen: {}, notizen: [], karten: A.anlaesse || [], einkaufPosten: A.einkauf || [], einkaufLaeden: obj(A.einkaufLaeden) });
/** Ein Getränk, das sich ändert, bleibt dasselbe Objekt: wer es gerade in der Hand hat (Bild malen, Übersetzen), schreibt sonst in eine Fassung, die es nicht mehr gibt. */
const anOrt = (alt, neu) => { for (const k of Object.keys(alt)) if (!(k in neu)) delete alt[k]; return Object.assign(alt, neu); };
export function inSammlung(A, z) { const alt = new Map((A.getraenke || []).map((r) => [r.uid, r])), getraenke = z.rezepte === A.getraenke ? z.rezepte : z.rezepte.map((r) => { const a = alt.get(r.uid); return a && a !== r ? anOrt(a, r) : r; }); return { ...A, getraenke, ordner: z.ordner, kategorien: z.kategorien, plan: z.plan, anlaesse: z.karten, einkauf: z.einkaufPosten, einkaufLaeden: z.einkaufLaeden }; }

export const liste = {
  art: 'liste', loeschbar: /^[el]:/,
  /** Entfernt, und ein anderer hatte ungesehen etwas zum selben Posten dazugetan: genau das bleibt auf der Liste, offen. Das Gekaufte ist weg. */
  beleben(id, d, neu) {
    const mehr = neu.map(([f, w, sah]) => [f, f.startsWith('w:') ? rund(w - sah) : 0]).filter(([, w]) => w > 0); if (!id.startsWith('e:') || !mehr.length) return null;
    const soll = { ok: null }, wofuer = new Set(neu.map(([f]) => f).filter((f) => f.startsWith('f:'))); for (const f of Object.keys(d)) if (f.startsWith('w:') || (wofuer.size && f.startsWith('f:') && !wofuer.has(f))) soll[f] = null; for (const [f, w] of mehr) soll[f] = w; return soll;
  },
  /** Beim ersten Verbinden: steht derselbe Posten drüben schon (dieselbe Sicherung auf beiden Geräten), ist er einer und nicht das Doppelte. Hier zählt nur, was darüber hinausgeht. */
  angleichen(z, fern, ich) {
    let anders = false; const einkaufPosten = posten(z).map((p) => { const d = fern[`e:${p.id}`]; if (!d || !lebt(d) || Object.keys(obj(p.von)).some((g) => g !== ich) || !Number.isFinite(p.wert)) return p;
      const von = Object.fromEntries(Object.entries(offenAus(d)).filter(([f, w]) => f.startsWith('w:') && Number.isFinite(w)).map(([f, w]) => [f.slice(2), w])), da = rund(Object.values(von).reduce((s, w) => s + w, 0)); if (!da) return p; anders = true; return { ...p, wert: Math.max(p.wert, da), von }; });
    return anders ? { ...z, einkaufPosten } : z;
  },
  zeit: (z, jetzt, heft, gast) => KL.zeit(z, jetzt, heft, gast),
  flach(z, heft, ich) {
    const aus = KL.flach(alsKern(z.einkaufLaeden), nurLaeden(heft), ich);
    for (const p of posten(z)) {
      const d = { n: String(p.name), u: p.unit || null, t: p.text || null, ok: p.ok ? 1 : null }; for (const f of Array.isArray(p.fuer) ? p.fuer : []) d['f:' + f] = 1;
      if (typeof p.wert === 'number' && Number.isFinite(p.wert)) { const andere = Object.entries(obj(p.von)).filter(([g, w]) => g !== ich && Number.isFinite(w)); d.z = 1; for (const [g, w] of andere) d['w:' + g] = w; const eigen = rund(p.wert - andere.reduce((s, [, w]) => s + w, 0)); if (eigen) d['w:' + ich] = eigen; }
      aus[`e:${p.id}`] = d;
    }
    return aus;
  },
  anwenden(z, heft) {
    const alt = new Map(posten(z).map((p, i) => [String(p.id), [p, i]])), neu = [];
    for (const [id, d] of Object.entries(heft)) { if (!id.startsWith('e:') || !lebt(d)) continue; const o = offenAus(d); if (!o.n) continue; const k = id.slice(2), da = alt.get(k)?.[0];
      const von = {}, fuer = []; for (const [f, w] of Object.entries(o)) { if (f.startsWith('w:') && Number.isFinite(w)) von[f.slice(2)] = w; else if (f.startsWith('f:') && w) fuer.push(f.slice(2)); }
      const vorn = (da?.fuer || []).filter((f) => fuer.includes(f)), wert = o.z ? Math.max(0, rund(Object.values(von).reduce((s, w) => s + w, 0))) : null;
      neu.push({ ...(da || {}), id: da ? da.id : kennung(k), name: String(o.n), unit: o.u || '', wert, text: o.t || '', fuer: [...vorn, ...fuer.filter((f) => !vorn.includes(f)).sort()], ok: !!o.ok, ...(o.z ? { von } : {}) }); }
    const platz = (p) => alt.get(String(p.id))?.[1] ?? 1e6; neu.sort((a, b) => platz(a) - platz(b) || (String(a.id) < String(b.id) ? -1 : 1));   /* hier bekannte Reihenfolge bleibt, Neues steht hinten */
    const k = alsKern(z.einkaufLaeden), l = KL.anwenden(k, nurLaeden(heft)), sicht = (p) => fest(p.map((x) => ({ i: String(x.id), n: x.name, u: x.unit || '', w: x.wert, t: x.text || '', f: x.fuer || [], o: !!x.ok, v: x.von || {} })));
    const gleichP = sicht(posten(z)) === sicht(neu), gleichL = l === k; if (gleichP && gleichL) return z;
    const { posten: _p, eigene: _e, haken: _h, ...laeden } = l.einkauf; return { ...z, einkaufPosten: gleichP ? z.einkaufPosten : neu, einkaufLaeden: gleichL ? z.einkaufLaeden : laeden };
  },
};

/** Getränkekarte: jedes Getränk darauf ist ein Feld für sich, so können zwei Geräte zugleich etwas daraufsetzen. */
const karteOhneLeere = (a) => Object.fromEntries(Object.entries(a).filter(([, w]) => w !== '' && w != null && w !== 0));
function karteAus(id, o, da) {
  const x = {}, l = []; for (const [f, w] of Object.entries(o)) if (f.startsWith('p:')) l.push({ id: kennung(f.slice(2)), ...w }); else x[f] = w;
  const platz = new Map((da?.posten || []).map((p, i) => [String(p.id), i])); l.sort((a, b) => (platz.get(String(a.id)) ?? 1e6) - (platz.get(String(b.id)) ?? 1e6) || (Number(a.id) || 0) - (Number(b.id) || 0)); return { titel: '', datum: '', gaeste: 0, ...x, id, posten: l };
}
/** Ein Getränk aus dem Heft: nur die Felder, die die App immer erwartet; alles andere bleibt, wie es kam. */
const alsGetraenk = (r) => ({ ...r, img: r.img || '', folder: r.folder ?? '', cat: r.cat || '', rating: r.rating || { stars: 0, comment: '', imps: [] }, flavors: Array.isArray(r.flavors) ? r.flavors : [], imgCrop: r.imgCrop || { x: 50, y: 50, scale: 1 }, prepTime: r.prepTime === undefined ? null : r.prepTime,
  ings: (r.ings || []).map((x, i) => ({ id: i, ck: false, note: '', ...x, amt: x.amt ?? '', unit: x.unit ?? '' })), steps: (r.steps || []).map((x, i) => ({ id: i, ...x })) });
/* „Ohne Alkohol“ (alcohol: false) ist eine Angabe, kein leeres Feld: fehlt sie, rät die App aus den Zutaten. Der Kern lässt `false` weg, darum reist es als Wort. */
const her = new WeakMap();   /* nur für den Rückweg; die Abschrift jedes Mal neu, denn die App ändert Getränke an Ort und Stelle */
const mitWort = (r) => { if (r.alcohol !== false) return r; const x = { ...r, alcohol: 'nein' }; her.set(x, r); return x; };
const ohneWort = (r) => her.get(r) || (r.alcohol === 'nein' ? { ...r, alcohol: false } : r);
const fuerKern = (z) => (z.rezepte.some((r) => r.alcohol === false) ? { ...z, rezepte: z.rezepte.map(mitWort) } : z);
export const buch = {
  ...KB, loeschbar: /^(?:[raokn]|kn):/,
  /** Getränkekarte gelöscht, und ein anderer hatte ungesehen etwas daraufgesetzt: sie bleibt. */
  beleben: (id, _d, neu) => (id.startsWith('a:') && neu.some(([f]) => f.startsWith('p:')) ? {} : null),
  flach(z, heft, ich, mehr) { const aus = KB.flach(fuerKern(z), heft, ich, mehr); for (const a of Array.isArray(z.karten) ? z.karten : []) if (a && a.id != null) { const { id, posten: l, ...x } = a; aus[`a:${id}`] = { ...karteOhneLeere(x), ...Object.fromEntries((l || []).map(({ id: pid, ...p }) => [`p:${pid}`, p])) }; } return aus; },
  anwenden(z, heft, mehr) {
    const k = fuerKern(z), n = KB.anwenden(k, heft, { ...mehr, normal: alsGetraenk }), r = n.zustand === k ? { ...n, zustand: z } : { ...n, zustand: { ...n.zustand, rezepte: n.zustand.rezepte.map(ohneWort) }, weg: n.weg.map(ohneWort) }, alt = new Map((z.karten || []).map((a, i) => [String(a.id), i]));
    const karten = Object.entries(heft).filter(([id, d]) => id.startsWith('a:') && lebt(d)).map(([id, d]) => karteAus(kennung(id.slice(2)), offenAus(d), (z.karten || []).find((a) => String(a.id) === id.slice(2)))).filter((a) => a.titel).sort((a, b) => (alt.get(String(a.id)) ?? 1e6) - (alt.get(String(b.id)) ?? 1e6) || (String(a.id) < String(b.id) ? -1 : 1));
    const sicht = (l) => fest((l || []).map((a) => ({ ...karteOhneLeere(a), posten: a.posten || [] }))); if (sicht(karten) === sicht(z.karten)) return r;
    return { ...r, zustand: { ...r.zustand, karten } };
  },
  /** Bekommt ein eigenes Getränk eine neue Kennung (gleiche alte Nummer, anderes Getränk), ziehen die Getränkekarten mit. */
  angleichen(z, fern, ich) { const n = KB.angleichen(z, fern, ich); if (n === z || n.rezepte === z.rezepte) return n; const um = new Map(z.rezepte.map((r, i) => [r.uid, n.rezepte[i].uid]).filter(([a, b]) => a !== b)); return um.size ? { ...n, karten: (z.karten || []).map((a) => ({ ...a, posten: (a.posten || []).map((p) => (um.has(p.uid) ? { ...p, uid: um.get(p.uid) } : p)) })) } : n; },
};
export const ARTEN = { liste, buch };

/** Was durch ein anderes Gerät dazukam: { kennung: 'neu' | 'mehr' }. */
export function dazugekommen(vor, nach) { const alt = new Map((vor || []).map((p) => [String(p.id), p])), aus = {}; for (const p of nach || []) { const a = alt.get(String(p.id)); if (!a) aus[String(p.id)] = 'neu'; else if (typeof p.wert === 'number' && p.wert > (a.wert || 0) + 1e-3 /* gerundet wird auf vier Stellen */) aus[String(p.id)] = 'mehr'; } return aus; }
