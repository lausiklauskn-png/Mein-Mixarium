// Mein Mixarium · „Quanto costa?“ – Kostenrechner je Getränk (Klaus 01.12. und 07.12.2026, wie Mein Rezeptbuch 0.28.0, Kern 0.43.1).
// Wird erst beim ersten Tipp auf den Rechner (oder bei einem Bon) geladen – nichts davon liegt auf dem Startweg.
//  - Eigenes Fenster je Getränk: Zutaten mit Mengen für die eingestellten Portionen, je Zutat Packung („0,7 l“) und Preis wie auf dem Bon.
//    Es zählt nur der verbrauchte Anteil (Kern modell/kosten.mjs): 4 cl aus der 0,7-l-Flasche. Mehr Portionen → Mengen und Kosten mit.
//  - Einkauf per Sprache (das Diktat der App) oder getippt. Dazu Bons vom Scanner aus <Tresor>/Bons/ (PDF mit Textebene oder .txt)
//    oder über „Teilen“/„Öffnen mit“. Nie ein Foto, nie ein Bild an eine KI.
//  - Zuordnung Posten → Zutat: Kern-Regeln, dazu die Bar-Wörter dieser App (getraenke/kosten.mjs: Bacardi → Rum, Selters → Soda), die nur
//    VORSCHLÄGE machen. Sicher = vorgewählt; unsicher = ein Vorschlag zum Antippen, nie still.
//  - KI (Anthropic, eigener Schlüssel) nur auf Knopfdruck und nur mit Text; vorher prüft die Prüfliste den Text und hält einmal an.
//  - Fenster zu → Berechnung mit Datum in den Verlauf; am Getränk steht nur der Wert („Kosten 1,23 € · 1 Portion · 1,23 € pro Portion“).
//  - Ist ein Bon zugeordnet, wandert er nach <Tresor>/Bons/erledigt/.
//  - Klaus 08.12.2026 (wie Mein Rezeptbuch 0.29): „1 Dose“ = die ganze Packung (Füllmenge oder Abtropfgewicht als Packung); fehlt ein
//    Stückgewicht, steht „1 Stück ≈ ___ g“ an der Zutat; je Zutat „nicht mitrechnen“ (Minze aus dem Garten): 0 €, nicht „ohne Preis“.
// ⚠ Anders als im Rezeptbuch zeichnet eine Meldung hier die GANZE Seite neu (auch das offene Fenster). Das Fenster zeichnet sich deshalb
//   aus dem Zustand K (Getter `html`), und der getippte Einkauf wird vor jedem Neuzeichnen aus dem Feld gelesen (K.text).
//   Geschlossen wird über `zu` am Fenster: die App ruft es, sobald ein anderes (oder kein) Fenster dasteht – Tipp daneben, ×, Esc, Zurück.
import { leseEinkauf, rechne, preisSetzen, preisWeg, verlaufMerken, preiseJetzt, packungAus, preisZahl, bedarf, letzterPreis, schluessel, preisVerlauf, kostenWerte, ohneSetzen, stueckSetzen, istPackungswort } from '../kern/modell/kosten.mjs';
import { leseBon, istBon, einzelPreis, pdfText, kiAuftrag, kiAntwort } from '../kern/import/bon.mjs';
import { frageClaude, jsonAusAntwort } from '../kern/ki/claude.mjs';
import { kiAnweisungen } from '../kern/pruefung/datei.mjs';
import { pdfjsLaden } from '../kern/ki/reinigung.mjs';
import { skaliere } from '../kern/modell/mengen.mjs';
import { zuordnenBar as zuordnen } from '../getraenke/kosten.mjs';

/** h: { L, I, esc, fuelle, melde, sichern, zeichne, Z (Getter), getr(uid), getraenke(), istSichtbar, sicht, bild, mikro(sel), befehlFrage,
 *       schluesselFenster(a), SK, tresor() → Promise<Tresor-Ordner des Kerns>, euro(v), portionenText(n), oeffne(uid), sprache() } */
export function kostenRechner(h) {
  const { L, I, esc, fuelle, melde, sichern } = h;
  const $ = (id) => document.getElementById(id);
  const euro = (v) => h.euro(v);
  const Z = () => h.Z();
  let K = null;   // offenes Fenster: { uid, n, kosten, vorher, panel, text, verlaufAuf, f }

  const roh = () => (K ? h.getr(K.uid) : null);
  const faktor = () => { const r = roh(); return K.n / (Number(r && r.servings) || 1); };
  const zahlText = (v) => (v == null || !Number.isFinite(+v) ? '' : new Intl.NumberFormat(h.sprache(), { maximumFractionDigits: 2 }).format(+v));
  const einhText = (e) => ({ stk: L('Stück', 'pcs'), gramm: 'g', liter: 'l', kilo: 'kg', ltr: 'l' }[e] || e || '');
  const packText = (p) => (p && p.menge > 0 ? `${zahlText(p.menge)} ${einhText(p.einheit)}`.trim() : '');
  const datumText = (d) => { const x = new Date(d + 'T12:00:00'); return Number.isNaN(+x) ? String(d) : x.toLocaleDateString(h.sprache(), { day: 'numeric', month: 'short', year: 'numeric' }); };
  const prozentText = (p) => (p == null ? '' : (p > 0 ? '+' : p < 0 ? '−' : '±') + Math.abs(p) + ' %');
  const portion = (n) => h.portionenText(n);

  /* ---------- eine Zeile je Zutat ---------- */
  function betragText(z) {
    if (z.vorrat) return `<span class="ko-vorrat-t">${L('aus dem Vorrat', 'from the pantry')}</span>`;
    if (z.fehlt === 'preis') return '–';
    if (z.fehlt === 'packung') return `<span class="ko-frag">${L('Packung?', 'Pack size?')}</span>`;
    if (z.fehlt === 'menge') return `<span class="ko-frag">${L('Anteil schätzen', 'Estimate share')}</span>`;
    if (z.fehlt === 'umrechnung') return `<span class="ko-frag">${L('Gewicht je Stück?', 'Weight per piece?')}</span>`;
    if (z.fehlt === 'einheit') return `<span class="ko-frag">${L('Einheit unbekannt', 'Unknown unit')}</span>`;
    return (z.ungefaehr ? L('ca. ', 'approx. ') : '') + euro(z.betrag);
  }
  function zeileHtml(r, z, i, erg) {
    const p = preiseJetzt(K.kosten)[schluessel(z.name)], ohneMenge = bedarf(z).fehlt === 'menge', f = faktor(), menge = [skaliere(z.amt, f), z.unit].filter(Boolean).join(' ');
    const anderswo = p ? null : letzterPreis(h.getraenke().filter((x) => x.uid !== K.uid), z.name);   /* Vorschlag: der zuletzt bekannte Preis aus einem anderen Getränk */
    const letzt = anderswo && !ohneMenge ? `<button class="chip ko-letzt" data-a="ko-letzter" data-i="${i}">${esc(fuelle(L('zuletzt {0} für {1}', 'last {0} for {1}'), euro(anderswo.preis), packText(anderswo)))}</button>` : '';
    const preisWert = p ? (p.anteil != null ? zahlText(p.anteil * f) : zahlText(p.preis)) : '';
    return `<div class="ko-z" data-i="${i}"><span class="ko-name">${menge ? `<b>${esc(menge)}</b> ` : ''}${esc(z.name)}</span>`
      + (ohneMenge ? `<span class="ko-ohne">${L('ohne Menge', 'no amount')}</span>` : `<input class="feld ko-pack" data-i="${i}" value="${esc(packText(p))}" placeholder="0,7 l" aria-label="${esc(fuelle(L('Packung: {0}', 'Pack: {0}'), z.name))}" autocomplete="off">`)
      + `<input class="feld ko-preis" data-i="${i}" inputmode="decimal" value="${esc(preisWert)}" placeholder="${ohneMenge ? '0,10' : '1,99'}" aria-label="${esc(fuelle(ohneMenge ? L('Anteil in Euro: {0}', 'Share in euros: {0}') : L('Preis der Packung: {0}', 'Price of the pack: {0}'), z.name))}" autocomplete="off">`
      + `<span class="ko-betrag" id="ko-b-${i}">${betragText(erg.zeilen[i])}</span>${letzt}`
      + `<span class="ko-extra"><label class="ko-stk" id="ko-stk-${i}"${stueckNoetig(erg.zeilen[i], z) ? '' : ' hidden'}>${esc(stueckWort(z))} <input class="feld ko-stueck" data-i="${i}" inputmode="decimal" value="${esc(zahlText(eigenG(z)))}" placeholder="${esc(L('Gramm', 'grams'))}" aria-label="${esc(fuelle(L('Gewicht je Stück in Gramm: {0}', 'Weight per piece in grams: {0}'), z.name))}" autocomplete="off"> g</label>`
      + `<label class="ko-vorrat"><input type="checkbox" data-i="${i}"${vorratAn(z) ? ' checked' : ''}> ${L('nicht mitrechnen', 'do not count')}</label></span></div>`;
  }
  const eigenG = (z) => ((K.kosten.stueck || {})[schluessel(z.name)] ?? null);
  const vorratAn = (z) => (K.kosten.ohne || []).includes(schluessel(z.name));
  const stueckWort = (z) => (z.unit && !istPackungswort(z.unit) ? fuelle('1 {0} ≈', z.unit) : L('1 Stück ≈', '1 piece ≈'));
  /* Das Feld „1 Stück ≈ ___ g“ steht, wenn die Umrechnung fehlt oder schon ein eigenes Gewicht da ist. */
  const stueckNoetig = (zeile, z) => !zeile.vorrat && (zeile.fehlt === 'umrechnung' || eigenG(z) != null);
  function summeText(erg) {
    if (!(erg.summe > 0)) return L('Noch kein Preis eingetragen.', 'No price entered yet.');
    const ung = erg.ungefaehr ? L('ca. ', 'approx. ') : '';
    return fuelle(L('Kosten {0} · {1} · {2} pro Portion', 'Cost {0} · {1} · {2} per serving'), ung + euro(erg.summe), portion(erg.portionen), euro(erg.proPortion))
      + (erg.fehlen ? ' · ' + (erg.fehlen === 1 ? L('1 Zutat ohne Preis', '1 ingredient without price') : fuelle(L('{0} Zutaten ohne Preis', '{0} ingredients without price'), erg.fehlen)) : '')
      + (erg.vorrat ? ' · ' + (erg.vorrat === 1 ? L('1 aus dem Vorrat', '1 from the pantry') : fuelle(L('{0} aus dem Vorrat', '{0} from the pantry'), erg.vorrat)) : '');
  }

  /* ---------- Zuordnung (Einkauf oder Bon) ---------- */
  function panelHtml(r) {
    const P = K.panel; if (!P) return '';
    const opt = (k) => `<option value="">${L('— zu keiner Zutat —', '— to no ingredient —')}</option>` + r.ings.map((z, j) => `<option value="${j}"${P.wahl[k] === j ? ' selected' : ''}>${esc(z.name)}</option>`).join('');
    const zeilen = P.posten.map((p, k) => {
      if (p.nebenbei) return '';
      const a = P.zu[k] || { sicher: false, vorschlaege: [] }, vs = (a.sicher ? [] : a.vorschlaege).filter((j) => P.wahl[k] !== j), ki = P.ki ? P.ki[k] : null;
      const chips = [...vs.map((j) => `<button class="chip ko-vor" data-a="ko-vorschlag" data-p="${k}" data-z="${j}">${esc(fuelle(L('Vorschlag: {0}', 'Suggestion: {0}'), r.ings[j].name))}</button>`),
        ...(ki != null && ki !== P.wahl[k] && !vs.includes(ki) ? [`<button class="chip ko-vor ki" data-a="ko-vorschlag" data-p="${k}" data-z="${ki}">${esc(fuelle(L('KI: {0}', 'AI: {0}'), r.ings[ki].name))}</button>`] : [])].join('');
      const info = [packText(p), p.preis != null ? euro(einzelPreis(p)) + (p.anzahl > 1 ? ` (${zahlText(p.anzahl)} ×)` : '') : L('Preis fehlt', 'price missing')].filter(Boolean).join(' · ');
      return `<div class="ko-p${a.sicher || P.wahl[k] !== '' ? '' : ' pruefen'}${p.vonKi ? ' von-ki' : ''}" data-p="${k}"><span class="ko-pn">${esc(p.name)}<small>${esc(info)}${p.vonKi ? ' · ' + esc(L('von der KI gelesen', 'read by the AI')) : ''}</small></span>`
        + `<select class="feld ko-wahl" data-p="${k}" aria-label="${esc(fuelle(L('Zutat für {0}', 'Ingredient for {0}'), p.name))}">${opt(k)}</select>${chips ? `<span class="ko-chips">${chips}</span>` : ''}</div>`;
    }).join('');
    const neben = P.posten.filter((p) => p.nebenbei).map((p) => p.name), unsicher = P.posten.some((p, k) => !p.nebenbei && !(P.zu[k] || {}).sicher);
    return `<section class="ko-zu" id="ko-zu" aria-label="${esc(L('Zuordnen', 'Assign'))}"><h3>${P.quelle === 'bon' ? esc(fuelle(L('Bon „{0}“', 'Receipt “{0}”'), P.bonName)) : L('Einkauf zuordnen', 'Assign the shopping')}</h3>
      <p class="ftext">${L('Sicher Erkanntes ist vorgewählt. Bei „Vorschlag“ bitte selbst wählen – nichts wird still zugeordnet.', 'What is certain is preselected. For a “suggestion” please choose yourself – nothing is assigned silently.')}</p>${zeilen || `<p>${L('Keine Posten gelesen.', 'No items read.')}</p>`}
      ${neben.length ? `<p class="ko-neben">${esc(L('Gehört zu keiner Zutat:', 'Belongs to no ingredient:'))} ${esc(neben.join(', '))}</p>` : ''}
      ${P.unklar.length ? `<div class="ko-unklar"><b>${L('Nicht gelesen:', 'Not read:')}</b><ul>${P.unklar.map((z) => `<li><code>${esc(z)}</code></li>`).join('')}</ul></div>` : ''}
      ${P.summe != null ? `<p class="ftext">${esc(fuelle(L('Summe auf dem Bon: {0}', 'Total on the receipt: {0}'), euro(P.summe)))}</p>` : ''}
      <div class="reihe"><button class="knopf" data-a="ko-uebernehmen">${I('check')}${L('Preise übernehmen', 'Apply prices')}</button>${unsicher || P.unklar.length ? `<button class="knopf hell" data-a="ko-ki" title="${esc(L('Nur Text geht hinaus, mit deinem Anthropic-Schlüssel', 'Only text goes out, with your Anthropic key'))}">${I('sparkle')}${L('KI fragen (nur Text)', 'Ask the AI (text only)')}</button>` : ''}<button class="knopf hell" data-a="ko-verwerfen">${L('Verwerfen', 'Discard')}</button></div></section>`;
  }
  function verlaufHtml(r) {
    const v = (K.kosten.verlauf || []).slice().reverse(); if (!v.length) return '';
    const zeilen = v.slice(0, 8).map((e, i) => { const a = v[i + 1], pp = e.summe / e.portionen, vpp = a ? a.summe / a.portionen : null;
      return `<li><span>${esc(datumText(e.datum))}</span><b>${esc((e.ungefaehr ? L('ca. ', 'approx. ') : '') + fuelle(L('{0} pro Portion', '{0} per serving'), euro(pp)))}</b>${vpp ? `<small>${esc(prozentText(Math.round(((pp - vpp) / vpp) * 100)))}</small>` : ''}</li>`; }).join('');
    const preise = r.ings.map((z) => ({ z, l: preisVerlauf(K.kosten, z.name) })).filter((x) => x.l.length > 1)
      .map(({ z, l }) => { const a = l[l.length - 2], b = l[l.length - 1]; return `<li><span>${esc(z.name)}</span><b>${esc(`${euro(a.preis)} → ${euro(b.preis)}`)}</b>${b.prozent != null && (a.menge !== b.menge || a.einheit !== b.einheit) ? `<small>${esc(fuelle(L('je Menge {0}', 'per amount {0}'), prozentText(b.prozent)))}</small>` : ''}</li>`; }).join('');
    return `<details class="ko-verlauf" id="ko-verlauf"${K.verlaufAuf ? ' open' : ''}><summary>${L('Früher berechnet', 'Earlier calculations')}</summary><ul>${zeilen}</ul>${preise ? `<h4>${L('Preise je Einkauf', 'Prices per shopping')}</h4><ul>${preise}</ul>` : ''}</details>`;
  }
  /* Vor jedem Neuzeichnen: was im Feld steht, gehört zum Zustand (sonst nähme eine Meldung den getippten Einkauf mit). */
  function feldMerken() { const t = $('ko-einkauf'); if (t && K) K.text = t.value; const d = $('ko-verlauf'); if (d && K) K.verlaufAuf = d.open; }
  function html() {
    feldMerken();
    const r = roh(); if (!r) return '';
    const erg = rechne(r, K.kosten, K.n);
    return `<div class="ko" id="ko" data-uid="${esc(K.uid)}">
     <div class="ko-port portion kompakt" role="group" aria-label="${L('Portionen', 'Servings')}"><span class="stepper"><button data-a="ko-port" data-schritt="-1" aria-label="${L('Weniger', 'Fewer')}">${I('minus')}</button><span class="pz" aria-hidden="true">${I('users')}</span><button data-a="ko-port" data-schritt="1" aria-label="${L('Mehr', 'More')}">${I('plus')}</button></span><small><b id="ko-n">${esc(portion(K.n))}</b></small></div>
     <p class="ftext">${L('Packung und Preis eintragen, wie auf Bon oder Rechnung. Es zählt nur, was das Getränk davon verbraucht.', 'Enter pack size and price as on the receipt. Only what the drink uses counts.')}</p>
     ${r.ings.some((z) => istPackungswort(z.unit)) ? `<p class="ftext ko-hin" id="ko-hin-dose">${L('Dose, Glas, Flasche: als Packung die Füllmenge oder das Abtropfgewicht eintragen (steht auf dem Etikett). Gerechnet wird mit dem, was dasteht.', 'Can, jar, bottle: enter the net or drained weight as the pack (it is on the label). The app calculates with what is there.')}</p>` : ''}
     <div class="ko-tab" id="ko-tab">${r.ings.map((z, i) => zeileHtml(r, z, i, erg)).join('') || `<p>${L('Dieses Getränk hat keine Zutaten.', 'This drink has no ingredients.')}</p>`}</div>
     <p class="ko-summe" id="ko-summe" role="status">${esc(summeText(erg))}</p>
     <h3 class="ko-h">${L('Einkauf eingeben', 'Enter the shopping')}</h3>
     <div class="ko-ein"><textarea id="ko-einkauf" class="feld" rows="3" placeholder="${esc(L('Rum 0,7 Liter 13,99 €, Limetten 6 Stück 1,99 € …', 'Rum 0.7 litres 13.99 €, limes 6 pieces 1.99 € …'))}" aria-label="${esc(L('Einkauf: Posten, Packung und Preis', 'Shopping: item, pack and price'))}">${esc(K.text || '')}</textarea>${h.mikro('#ko-einkauf')}</div>
     <div class="reihe"><button class="knopf hell" data-a="ko-lesen">${I('check')}${L('Einkauf zuordnen', 'Assign the shopping')}</button><button class="knopf hell" data-a="ko-bons">${I('folder')}${L('Bon wählen', 'Choose a receipt')}</button></div>
     ${panelHtml(r)}${verlaufHtml(r)}
     <div class="ko-schalter"><label><input type="checkbox" id="ko-druck"${K.kosten.druck === false ? '' : ' checked'}> ${L('im Druck zeigen', 'show in print')}</label><label><input type="checkbox" id="ko-plan"${K.kosten.plan === false ? '' : ' checked'}> ${L('im Wochenplan zeigen', 'show in the week plan')}</label></div>
     <div class="reihe ende"><button class="knopf gross" data-a="fenster-zu">${I('check')}${L('Fertig', 'Done')}</button></div></div>`;
  }
  /* Das Fenster bleibt DASSELBE Objekt, solange der Rechner offen ist: die App ruft `zu` erst, wenn ein anderes Fenster dasteht. */
  function zeigen() {
    if (!K) return;
    const z = Z();
    if (!K.f || z.fenster !== K.f) {
      const r = roh();
      K.f = { titel: 'Quanto costa?', kosten: K.uid, kopfHtml: `<h2 class="mit-frag ko-kopf">${I('rechner')}<span>Quanto costa?<small>${esc(r ? h.sicht(r).name : '')}</small></span></h2>`, get html() { return K && K.f === this ? html() : ''; }, zu: schliessen };
      z.fenster = K.f;
    }
    h.zeichne();
  }
  /* nur die gerechneten Teile neu, damit der Finger im Feld bleibt */
  function nachrechnen() {
    const r = roh(), erg = rechne(r, K.kosten, K.n);
    erg.zeilen.forEach((z, i) => { const el = $('ko-b-' + i); if (el) el.innerHTML = betragText(z); const s = $('ko-stk-' + i); if (s) s.hidden = !stueckNoetig(z, r.ings[i]); });
    if ($('ko-summe')) $('ko-summe').textContent = summeText(erg);
  }
  function aenderung(ev) {
    const el = ev.target, r = roh(); if (!r) return;
    if (el.id === 'ko-druck' || el.id === 'ko-plan') { K.kosten = { ...K.kosten, [el.id === 'ko-druck' ? 'druck' : 'plan']: el.checked }; return; }
    if (el.classList.contains('ko-wahl')) { K.panel.wahl[+el.dataset.p] = el.value === '' ? '' : +el.value; zeigen(); return; }
    if (el.closest('.ko-vorrat')) { const z = r.ings[+el.dataset.i]; if (z) { K.kosten = ohneSetzen(K.kosten, z.name, el.checked); nachrechnen(); } return; }
    if (el.classList.contains('ko-stueck')) {
      const z = r.ings[+el.dataset.i], roh = el.value.trim(), g = roh ? preisZahl(roh) : null; if (!z) return;
      el.setAttribute('aria-invalid', String(!!roh && !(g > 0)));
      if (roh && !(g > 0)) { melde(L('Das Gewicht verstehe ich nicht. Beispiel: 200', 'I do not understand the weight. Example: 200')); return; }
      K.kosten = stueckSetzen(K.kosten, z.name, g); nachrechnen(); return;
    }
    const i = +el.dataset.i, z = r.ings[i]; if (!z || !(el.classList.contains('ko-pack') || el.classList.contains('ko-preis'))) return;
    const zeile = el.closest('.ko-z'), packEl = zeile.querySelector('.ko-pack'), preisEl = zeile.querySelector('.ko-preis');
    const preisRoh = preisEl.value.trim(), packRoh = packEl ? packEl.value.trim() : '';
    if (!preisRoh && !packRoh) { K.kosten = preisWeg(K.kosten, z.name); nachrechnen(); return; }
    const preis = preisRoh ? preisZahl(preisRoh) : null, pack = packRoh ? packungAus(packRoh) : null;
    preisEl.setAttribute('aria-invalid', String(!!preisRoh && preis == null)); if (packEl) packEl.setAttribute('aria-invalid', String(!!packRoh && !pack));
    if (preisRoh && preis == null) { melde(L('Den Preis verstehe ich nicht. Beispiel: 1,99', 'I do not understand the price. Example: 1.99')); return; }
    if (packRoh && !pack) { melde(L('Die Packung verstehe ich nicht. Beispiel: 0,7 l, 500 g, 6 Stück', 'I do not understand the pack. Example: 0.7 l, 500 g, 6 pcs')); return; }
    if (!packEl) K.kosten = preisSetzen(K.kosten, z.name, { anteil: preis / faktor(), quelle: 'hand' });
    else K.kosten = preisSetzen(K.kosten, z.name, { posten: z.name, menge: pack ? pack.menge : null, einheit: pack ? pack.einheit : null, preis, quelle: 'hand' });
    nachrechnen();
  }
  /* Ein Zuhörer für alle Felder des Fensters (das Fenster wird bei jedem Neuzeichnen ersetzt; der Zuhörer am Dokument bleibt).
     Der getippte Einkauf wird NICHT bei jeder Eingabe gemerkt, sondern einmal vor jedem Neuzeichnen (feldMerken): eine Stelle, die die Gegenprobe treffen kann. */
  document.addEventListener('change', (ev) => { if (K && ev.target && ev.target.closest && ev.target.closest('#ko')) aenderung(ev); });
  /* Fenster zu: Berechnung mit Datum in den Verlauf (wenn sich etwas geändert hat), am Getränk nur der Wert. */
  function schliessen() {
    if (!K) return; const r = roh(), k = K; K = null; if (!r) return;
    let kosten = k.kosten; const erg = rechne(r, kosten, k.n), jetzt = stand(kosten);
    if (erg.summe > 0 && (jetzt !== k.vorher || !(kosten.verlauf || []).length)) kosten = verlaufMerken(kosten, erg);
    if (!(erg.summe > 0) && !(kosten.verlauf || []).length && !Object.keys(kosten.preise || {}).length && !(kosten.ohne || []).length && !Object.keys(kosten.stueck || {}).length && kosten.druck !== false && kosten.plan !== false) { delete r.kosten; }
    else r.kosten = kosten;
    if (Z().uid === r.uid) Z().port = k.n;
    sichern(); setTimeout(() => h.zeichne(), 0);
  }

  /* ---------- Bons ---------- */
  async function bonText(b) {
    if (b.art === 'txt' || typeof b.text === 'string') return String(b.text || '');
    let P; try { P = await pdfjsLaden(); } catch (e) { throw new Error(L('Das PDF lässt sich gerade nicht lesen (pdf.js lädt nicht). Ohne Netz bitte als .txt scannen.', 'The PDF cannot be read right now (pdf.js does not load). Without internet please scan as .txt.')); }
    const t = await pdfText(b.bytes, P);
    if (!t.trim()) throw new Error(L('Dieses PDF hat keine Textebene. Bitte am Scanner „durchsuchbares PDF“ oder .txt wählen – ein Bild wird nicht gelesen.', 'This PDF has no text layer. Please choose “searchable PDF” or .txt on the scanner – an image is not read.'));
    return t;
  }
  function panelAus(posten, extra) {
    const r = roh(), echt = posten.filter((p) => !p.nebenbei), zu = zuordnen(echt, r.ings), zl = [];
    let e = 0; for (const p of posten) zl.push(p.nebenbei ? null : zu[e++]);
    K.panel = { posten, zu: zl, wahl: zl.map((a) => (a && a.sicher ? a.zutat : '')), unklar: [], ki: null, ...extra };
  }
  async function bonLaden(b, quelle) {
    const t = await bonText(b), bon = leseBon(t);
    if (!bon.posten.length) throw new Error(L('Auf diesem Bon habe ich keine Posten gefunden.', 'I found no items on this receipt.'));
    panelAus(bon.posten, { quelle: 'bon', bonName: b.name, bonQuelle: quelle, text: t, unklar: bon.unklar, summe: bon.summe });
  }
  async function tresorBons() {
    let t; try { t = await h.tresor(); } catch (e) { t = null; }
    const st = t && t.kann ? await t.stand() : null;
    if (!t || !t.kann || !st || !st.gewaehlt) return { t, liste: null, grund: L('Bons kommen aus dem Tresor-Ordner (Einstellungen → Sichern → Tresor-Ordner wählen), Unterordner „Bons“. Oder über „Teilen“ aus der App des Scanners.', 'Receipts come from the vault folder (Settings → Backup → choose vault folder), subfolder “Bons”. Or via “Share” from the scanner app.') };
    if (st.erlaubnis === 'fragen' && !(await t.bestaetigen())) return { t, liste: null, grund: L('Zugriff auf den Tresor-Ordner bitte bestätigen.', 'Please confirm access to the vault folder.') };
    if (!t.bons) return { t, liste: null, grund: L('Diese Fassung der App kann Bons noch nicht lesen. Bitte die App aktualisieren.', 'This version of the app cannot read receipts yet. Please update the app.') };
    return { t, liste: await t.bonListe() };
  }
  function bonListeHtml(liste, aktion) {
    return liste.length ? `<div class="wahl ko-bons">${liste.map((b) => `<button class="zeile" data-a="${aktion}" data-name="${esc(b.name)}"><span class="mini ko-sym">${I(b.art === 'pdf' ? 'datei' : 'karte')}</span><span><strong>${esc(b.name)}</strong><small>${esc(new Date(b.datum).toLocaleString(h.sprache(), { dateStyle: 'medium', timeStyle: 'short' }))}</small></span></button>`).join('')}</div>`
      : `<p class="leer">${L('Im Ordner „Tresor/Bons“ liegt gerade kein Bon (PDF oder .txt).', 'There is no receipt (PDF or .txt) in the folder “Tresor/Bons” right now.')}</p>`;
  }
  /* Bons zum Wählen, aus dem Rechner heraus (für dieses Getränk). Das neue Fenster schließt den Rechner (speichert den Stand). */
  let BON_UID = null;
  async function bonsImRechner() {
    const { liste, grund } = await tresorBons();
    if (!liste) { melde(grund); return; }
    const uid = K.uid; BON_UID = uid;
    Z().fenster = { titel: L('Bon wählen', 'Choose a receipt'), html: `<p class="ftext">${L('Aus „Tresor/Bons“, neueste zuerst. Nach dem Zuordnen wandert der Bon nach „Bons/erledigt“.', 'From “Tresor/Bons”, newest first. After assigning, the receipt moves to “Bons/erledigt”.')}</p>${bonListeHtml(liste, 'ko-bon-hier')}<div class="reihe ende"><button class="knopf hell" data-a="ko-zurueck" data-uid="${esc(uid)}">${L('Zurück', 'Back')}</button></div>` };
    h.zeichne();
  }
  /* Ein Bon kommt zuerst (Meldung „1 neuer Bon“, Teilen, Öffnen mit): für welches Getränk? Getränke mit den meisten sicheren Treffern zuerst. */
  let WARTEND = null;
  async function getraenkFuerBon(b, quelle) {
    let t; try { t = await bonText(b); } catch (f) { melde(f.message); return; }
    const bon = leseBon(t), echt = bon.posten.filter((p) => !p.nebenbei);
    if (!echt.length) { melde(L('Auf diesem Bon habe ich keine Posten gefunden.', 'I found no items on this receipt.')); return; }
    const alle = h.getraenke().filter(h.istSichtbar).map((r) => ({ r, n: zuordnen(echt, r.ings || []).filter((a) => a.sicher).length })).sort((a, b2) => b2.n - a.n || String(a.r.name).localeCompare(String(b2.r.name)));
    WARTEND = { b: { ...b, text: t }, quelle };
    Z().fenster = { titel: fuelle(L('Bon „{0}“ – für welches Getränk?', 'Receipt “{0}” – for which drink?'), b.name), html: `<p class="ftext">${esc(fuelle(L('{0} Posten gelesen. Getränke mit passenden Zutaten stehen oben.', '{0} items read. Drinks with matching ingredients are on top.'), echt.length))}</p>
      <div class="wahl ko-bon-wahl">${alle.map(({ r, n }) => `<button class="zeile" data-a="ko-bon-getraenk" data-uid="${esc(r.uid)}"><span class="mini">${h.bild(r)}</span><span><strong>${esc(h.sicht(r).name)}</strong>${n ? `<small>${esc(n === 1 ? L('1 Posten passt', '1 item matches') : fuelle(L('{0} Posten passen', '{0} items match'), n))}</small>` : ''}</span></button>`).join('') || `<p class="leer">${L('Noch keine Getränke in der Sammlung.', 'No drinks in the collection yet.')}</p>`}</div>` };
    h.zeichne();
  }
  async function bonErledigen(P) {
    if (P.quelle !== 'bon' || P.bonQuelle !== 'tresor') return;
    try { const t = await h.tresor(), r = await t.bonErledigt(P.bonName); melde(fuelle(L('Bon liegt jetzt in „Bons/erledigt“ ({0})', 'Receipt is now in “Bons/erledigt” ({0})'), r.name)); }
    catch (f) { melde(fuelle(L('Der Bon ließ sich nicht nach „erledigt“ legen: {0}', 'The receipt could not be moved to “erledigt”: {0}'), String((f && f.message) || f))); }
  }

  /* ---------- KI-Hilfe: nur auf Knopfdruck, nur Text, Halt bei Anweisungen ---------- */
  async function kiFragen() {
    const P = K.panel, r = roh(); if (!P || !r) return;
    if (!h.SK.anthropic) { melde(L('Für die KI-Hilfe braucht es einen Anthropic-Schlüssel. Ohne geht alles von Hand.', 'The AI help needs an Anthropic key. Without one everything works by hand.')); h.schluesselFenster('anthropic'); return; }
    const offen = P.posten.map((p, k) => ({ p, k })).filter(({ p, k }) => !p.nebenbei && !(P.zu[k] || {}).sicher);
    const auftrag = kiAuftrag(offen.map(({ p }) => p), r.ings.map((z) => z.name), P.unklar);
    const feld = $('ko-einkauf'), merk = { uid: K.uid, n: K.n, text: feld ? feld.value : K.text }, stellen = await kiAnweisungen(auftrag + '\n' + (P.text || ''));
    if (stellen.length) {   /* Halt: einmal fragen. Die Frage ersetzt das Fenster (der Rechner speichert); danach steht er mit derselben Zuordnung wieder da. */
      const ja = await h.befehlFrage(stellen); oeffnen(merk.uid, merk.n); K.panel = P; K.text = merk.text; zeigen();
      if (!ja) { melde(L('Nichts gesendet.', 'Nothing was sent.')); return; }
    }
    const hier = K; melde(L('Die KI liest mit …', 'The AI is reading …'));
    try {
      const j = jsonAusAntwort(await frageClaude(h.SK.anthropic, auftrag, { stufe: 'schnell', sprache: h.sprache(), maxTokens: 4000 }), h.sprache());
      const a = kiAntwort(j, offen.length, r.ings.length, P.unklar.length);
      if (K !== hier) return;   // Fenster inzwischen zu
      P.ki = {}; for (const x of a.zuordnung) if (x.zutat != null) P.ki[offen[x.posten].k] = x.zutat;
      for (const z of a.zeilen) { const p = { name: z.name, menge: z.menge, einheit: z.einheit, preis: z.preis, anzahl: 1, roh: P.unklar[z.zeile], vonKi: true }; P.posten.push(p); P.zu.push({ sicher: false, vorschlaege: zuordnen([p], r.ings)[0].vorschlaege }); P.wahl.push(''); }
      const gelesen = new Set(a.zeilen.map((z) => z.zeile)); P.unklar = P.unklar.filter((_, i) => !gelesen.has(i));
      zeigen(); melde(L('Die KI hat Vorschläge gemacht – bitte prüfen und wählen.', 'The AI made suggestions – please check and choose.'));
    } catch (f) { melde(String((f && f.message) || f)); }
  }

  /* ---------- Aktionen (geben false zurück: gezeichnet wird hier, nicht von der App) ---------- */
  const fehler = (f) => melde(String((f && f.message) || f));
  const A = {
    'ko-port'(e) { K.n = Math.min(99, Math.max(1, K.n + +e.dataset.schritt)); if (Z().uid === K.uid) Z().port = K.n; zeigen(); return false; },
    'ko-letzter'(e) { const r = roh(), z = r.ings[+e.dataset.i], l = letzterPreis(h.getraenke().filter((x) => x.uid !== K.uid), z.name); if (!l) return false; K.kosten = preisSetzen(K.kosten, z.name, { posten: l.posten, menge: l.menge, einheit: l.einheit, preis: l.preis, quelle: 'vorschlag' }); zeigen(); return false; },
    'ko-lesen'() {
      const feld = $('ko-einkauf'), t = ((feld && feld.value) || K.text || '').trim();
      if (!t) { melde(L('Erst sprechen oder tippen: Posten, Packung, Preis.', 'First speak or type: item, pack, price.')); return false; }
      const p = istBon(t) && !/€|euro|cent/i.test(t) ? leseBon(t).posten : leseEinkauf(t);
      const unklar = p.filter((x) => x.unklar).map((x) => x.roh), gut = p.filter((x) => !x.unklar || x.unklar === 'preis');
      panelAus(gut, { quelle: 'einkauf', unklar }); K.text = ''; if (feld) feld.value = ''; zeigen(); return false;
    },
    'ko-bons'() { bonsImRechner().catch(fehler); return false; },
    'ko-bon-hier'(e) { const uid = BON_UID; (async () => { const t = await h.tresor(), b = await t.bonLies(e.dataset.name); oeffnen(uid); await bonLaden(b, 'tresor'); zeigen(); })().catch(fehler); return false; },
    'ko-zurueck'(e) { oeffnen(e.dataset.uid); return false; },
    'ko-bon-getraenk'(e) { const w = WARTEND; WARTEND = null; if (!w) return false; const uid = e.dataset.uid; Z().fenster = null; h.oeffne(uid); oeffnen(uid); bonLaden(w.b, w.quelle).then(zeigen, fehler); return false; },
    'ko-bon-oeffnen'(e) { (async () => { const t = await h.tresor(), b = await t.bonLies(e.dataset.name); await getraenkFuerBon(b, 'tresor'); })().catch(fehler); return false; },
    'ko-vorschlag'(e) { K.panel.wahl[+e.dataset.p] = +e.dataset.z; zeigen(); return false; },
    'ko-verwerfen'() { K.panel = null; zeigen(); return false; },
    'ko-ki'() { kiFragen(); return false; },
    'ko-uebernehmen'() {
      const P = K.panel, r = roh(); if (!P || !r) return false; let n = 0, ohnePack = 0;
      P.posten.forEach((p, k) => { const j = P.wahl[k]; if (j === '' || j == null || p.nebenbei || p.preis == null) return; const z = r.ings[j];
        K.kosten = preisSetzen(K.kosten, z.name, { posten: p.name, menge: p.menge, einheit: p.einheit, preis: einzelPreis(p), quelle: P.quelle === 'bon' ? 'bon' : 'sprache' }); n++; if (!(p.menge > 0)) ohnePack++; });
      K.panel = null; zeigen();
      melde(n ? (n === 1 ? L('1 Preis übernommen', '1 price applied') : fuelle(L('{0} Preise übernommen', '{0} prices applied'), n)) + (ohnePack ? ' · ' + L('bei einigen fehlt die Packungsgröße – bitte eintragen', 'some lack the pack size – please enter it') : '') : L('Nichts zugeordnet.', 'Nothing assigned.'));
      if (n) bonErledigen(P);
      return false;
    },
  };
  /* Was die Rechnung ändert: Preise, „nicht mitrechnen“, eigene Stückgewichte. Ändert sich eins davon, kommt beim Schließen eine Berechnung in den Verlauf. */
  const stand = (kosten) => JSON.stringify([preiseJetzt(kosten), (kosten && kosten.ohne) || [], (kosten && kosten.stueck) || {}]);
  function oeffnen(uid, n) {
    const r = h.getr(uid); if (!r) return;
    BON_UID = uid;
    K = { uid, n: n || (Z().uid === uid ? Z().port : 0) || Number(r.servings) || 1, kosten: r.kosten ? JSON.parse(JSON.stringify(r.kosten)) : {}, vorher: stand(r.kosten), panel: null, text: '', verlaufAuf: false, f: null };
    zeigen();
  }
  return {
    A,
    /** Rechner für ein Getränk öffnen. */
    oeffnen,
    /** Bons im Tresor-Ordner (aus der Meldung „1 neuer Bon“): Bon wählen → Getränk wählen → Rechner mit dem Bon. */
    async bonsFenster() {
      const { liste, grund } = await tresorBons(); if (!liste) { melde(grund); return; }
      Z().fenster = { titel: L('Bons', 'Receipts'), html: `<p class="ftext">${L('Aus „Tresor/Bons“, neueste zuerst. Einen Bon antippen, dann das Getränk wählen.', 'From “Tresor/Bons”, newest first. Tap a receipt, then choose the drink.')}</p>${bonListeHtml(liste, 'ko-bon-oeffnen')}` };
      h.zeichne();
    },
    /** Ein Bon über „Teilen“/„Öffnen mit“ (APK): { name, bytes } (PDF) oder { name, text }. */
    bonEingang(e) { return getraenkFuerBon(e.bytes ? { name: e.name || 'Bon.pdf', art: 'pdf', bytes: e.bytes } : { name: e.name || 'Bon.txt', art: 'txt', text: e.text }, 'eingang'); },
    istOffen: () => !!K,
    kostenWerte,
  };
}
