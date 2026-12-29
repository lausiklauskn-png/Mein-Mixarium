// Mein Mixarium · Einkaufsliste: Läden als eigene Listen, Ziehen über Läden und Gruppen, Rand-Mitscrollen, Laden umbenennen und löschen
// (Paket K, Klaus 21.12.2026, wie Mein Rezeptbuch). Lädt erst mit der Einkaufsliste oder beim ersten Gruppen-Ziehen (app.mjs: ekZiehen) –
// auf dem Startweg liegt davon nichts. Die Zuordnung führt der Kern (kern/modell/laeden.mjs); die App reicht ihre Werkzeuge herein.
import { ladenListe } from '../kern/modell/einkauf.mjs';
import { ladenMit } from '../kern/modell/laeden.mjs';

/** Das CSS der Läden (neu/einkauf.css) hängt der Baustein selbst an; die App zeichnet die Liste erst, wenn es geladen ist. */
export function stilLaden(fassung = '') {
  const da = document.getElementById('ek-stil'); if (da) return da.dataset.fertig ? Promise.resolve() : new Promise((ok) => da.addEventListener('load', ok, { once: true }));
  const l = document.createElement('link'); l.id = 'ek-stil'; l.rel = 'stylesheet'; l.href = './einkauf.css' + (fassung ? '?v=' + fassung : '');
  return new Promise((ok) => { const fertig = () => { l.dataset.fertig = '1'; ok(); }; l.addEventListener('load', fertig, { once: true }); l.addEventListener('error', fertig, { once: true }); document.head.appendChild(l); });
}
/** app: { A(), Z, TUN, EK, gruppen, L, esc, I, fuelle, mikro, frag, gruppeVon, gruppeName, mengeVon, ekZeilen, zeichne, sichern, melde, frage, fZu, $,
 *        neuZahl(), neu() (von anderen Geräten dazugekommen: { id: 'neu' | 'mehr' }), abgleich() → { stand, schlecht } | null, sprechenGeht(), sprache(), hoeren(feld, stand, ziel), hoertZu(feld), hoerenAus() } */
export function einkaufZiehen(app) {
  const { L, Z, TUN, EK, esc, I, fuelle, mikro, frag, gruppeName, mengeVon, ekZeilen, zeichne, sichern, melde, frage, fZu, $ } = app;
  const LM = ladenMit({ gruppen: app.gruppen });
  /* Die offenen Posten je Laden in seiner Gruppenfolge (Druck und Teilen): [{ laden, gruppen: [{ g, posten }] }], nur was offen ist. */
  const ekOffenJeLaden = () => LM.aufteilen(app.A().einkaufLaeden, ekZeilen()).map(({ laden, gruppen }) => ({ laden, gruppen: gruppen.map((x) => ({ g: EK.GRUPPEN.find((y) => y.id === x.gid), posten: x.zeilen.map((z) => z.p).filter((p) => !p.ok) })).filter((x) => x.posten.length) })).filter((l) => l.gruppen.length);
  function html(br) {
    const ps = app.A().einkauf, offen = ps.filter((p) => !p.ok).length, lae = app.A().einkaufLaeden, abg = app.abgleich(), nz = app.neuZahl(), frisch = app.neu();
    const posten = (p, natur) => `<button class="posten ${Z.pop === p.id ? 'pop' : ''}${!p.ok && frisch[p.id] ? ' neu' : ''}" role="checkbox" aria-checked="${!!p.ok}" data-h="${p.id}" data-k="${esc(String(p.id))}" data-n="${esc(natur)}"><span class="kasten">${p.ok ? I('check') : ''}</span><span class="was">${esc(p.name)}<small>${!p.ok && frisch[p.id] ? `<em class="ek-neu">${frisch[p.id] === 'mehr' ? L('mehr als vorher', 'more than before') : L('neu dazugekommen', 'newly added')}</em>${p.fuer.length ? ' · ' : ''}` : ''}${p.fuer.length ? `${L('für', 'for')} ${esc(p.fuer.join(', '))}` : !p.ok && frisch[p.id] ? '' : L('selbst notiert', 'added by hand')}</small></span><span class="wieviel">${esc(mengeVon(p))}</span></button>`;
    const listen = LM.aufteilen(lae, ekZeilen()).map(({ laden, gruppen }, i) => {
      const n = gruppen.reduce((x, g) => x + g.zeilen.filter((z) => !z.p.ok).length, 0), id = 'ekfeld-' + i;
      return `<section class="ek-laden" data-l="${esc(laden)}"><div class="ek-laden-kopf"><h3>${I('markt')}<span>${esc(laden)}</span></h3><small>${n || ''}</small><button class="chip nur-symbol" data-a="ek-laden-menue" data-l="${esc(laden)}" aria-label="${esc(fuelle(L('Laden „{0}“ umbenennen oder löschen', 'Rename or delete shop “{0}”'), laden))}">${I('pencil')}</button></div>`
        + (gruppen.length ? gruppen.map(({ gid, zeilen }) => { const g = EK.GRUPPEN.find((x) => x.id === gid); return `<div class="gruppe-e" data-g="${gid}"><h3 title="${L('Lange drücken und ziehen, um die Reihenfolge zu ändern', 'Long-press and drag to reorder')}">${I('griff', 'griffz')}${I(g.symbol)}${esc(gruppeName(g))}</h3>${zeilen.map((z) => posten(z.p, z.natur)).join('')}</div>`; }).join('')
          : `<div class="ek-laden-leer">${L('Posten hierher ziehen oder unten notieren', 'Drag items here or add them below')}</div>`)
        + `<form class="ek-eigen suchfeld" data-form="ek-eigen" data-l="${esc(laden)}">${I('plus')}<input id="${id}" name="t" placeholder="${L('Noch etwas, z. B. Eiswürfel', 'Something else, e.g. ice cubes')}" aria-label="${esc(fuelle(L('Eigenen Posten notieren: {0}', 'Add an item of your own: {0}'), laden))}" autocomplete="off" enterkeyhint="done">${app.sprechenGeht() ? `<button type="button" class="mikro" data-a="ek-sprich" data-feld="#${id}" data-l="${esc(laden)}" aria-pressed="false" aria-label="${esc(fuelle(L('Für „{0}“ sprechen', 'Speak for “{0}”'), laden))}">${I('mic')}</button>` : ''}</form></section>`;
    }).join('');
    const laeden = `<div class="laeden" role="group" aria-label="${L('Laden', 'Shop')}"><button class="chip" data-a="ek-laden-neu">${I('plus')}${L('Laden', 'Shop')}</button>${app.sprechenGeht() ? `<button class="chip" data-a="ek-sprich" data-feld="#ekfeld-0" aria-pressed="false">${I('mic')}${L('Sprechen', 'Speak')}</button>` : ''}${abg ? `<button class="chip nur-symbol" data-a="abg-jetzt" aria-label="${L('Jetzt abgleichen', 'Sync now')}" title="${L('Jetzt abgleichen', 'Sync now')}">${I('abgleich')}</button>` : `<button class="chip" data-a="abg-auf">${I('geraete')}${L('Abgleichen', 'Sync')}</button>`}${frag(L('Jeder Laden ist eine eigene Liste. Einen Posten mit der Maus festhalten oder mit dem Finger lange drücken und in einen anderen Laden, eine andere Gruppe oder an eine andere Stelle ziehen. Eine Gruppe an der Überschrift ziehen: jeder Laden merkt sich seine Reihenfolge.', 'Each shop is a list of its own. Hold an item with the mouse, or long-press it with a finger, and drag it into another shop, another group or another place. Drag a group by its heading: each shop keeps its own order.'))}</div>`;
    const kopfz = `<h2 class="titel">${L('Einkaufsliste', 'Shopping list')}</h2><p class="unter">${ps.length ? fuelle(L('{0} von {1} offen', '{0} of {1} open'), offen, ps.length) : L('Noch leer. Im Getränk oder in einer Getränkekarte auf „Auf die Einkaufsliste“ tippen.', 'Empty. Tap “Add to shopping list” in a drink or a drinks list.')}${abg ? `<span id="ek-abg-stand" class="${abg.schlecht ? 'abg-fehler' : ''}">${esc(abg.stand || '')}</span>` : ''}</p>`
      + (nz ? `<button class="ek-neu-zeile" data-a="ek-neu-gesehen" aria-label="${L('Gesehen', 'Seen')}"><span>${esc(nz === 1 ? L('1 neu dazugekommen', '1 newly added') : fuelle(L('{0} neu dazugekommen', '{0} newly added'), nz))}</span>${I('x')}</button>` : '');
    const werk = ps.length ? `<div class="reihe ek-werk" style="margin-top:10px"><button class="knopf hell" data-a="einkauf-teilen">${I('share')}${L('Teilen', 'Share')}</button><button class="knopf hell" data-a="einkauf-erledigt">${I('check')}${L('Erledigtes entfernen', 'Remove done')}</button><button class="knopf hell" data-a="einkauf-leeren">${I('trash')}${L('Liste leeren', 'Clear list')}</button></div>` : '';
    return `<div class="innen-p">${kopfz}${werk}${laeden}<div class="ek-laeden ${br ? 'breit' : ''}" id="ek-liste">${listen}</div></div>`;
  }
  /* Einkaufsliste per Sprache (Klaus 29.12.2026, wie Mein Rezeptbuch): „Sprechen“ gilt für die ganze Liste, das Mikrofon an einem Laden für diesen Laden. Ein Satz, dann geschieht es gleich,
     mit „Rückgängig“. Was gesagt werden kann, steht im Kern (modell/einkauf-sprache.mjs). Wer während des Hörens ins Feld tippt, behält den Text dort. */
  TUN['ek-sprich'] = (b) => {
    const feld = $(b.dataset.feld); if (!feld) return false; if (app.hoertZu(feld)) { app.hoerenAus(); return false; }
    let fertig = false, uhr = 0; const schon = feld.value.trim(), schluss = () => { if (!fertig && schon && !feld.value) feld.value = schon; fertig = true; clearTimeout(uhr); feld.removeEventListener('input', nochmal); feld.removeEventListener('keydown', schluss); };
    const los = () => { if (fertig || app.hoertZu(feld)) return; const t = feld.value.trim(); if (!t) return; schluss(); feld.value = ''; void gesagt(schon ? [schon, t] : [t], b.dataset.l || null); }, nochmal = () => { clearTimeout(uhr); uhr = setTimeout(los, 700); };
    feld.value = ''; feld.addEventListener('input', nochmal); feld.addEventListener('keydown', schluss); setTimeout(() => { if (!fertig && !app.hoertZu(feld) && !feld.value) schluss(); }, 90000);
    app.hoeren(feld, (an) => { b.setAttribute('aria-pressed', String(an)); b.classList.toggle('an', an); if (!an) nochmal(); }, b.dataset.feld); return false;
  };
  async function gesagt(saetze, laden) {
    const { einkaufBefehl, zeileFinden } = await import('../kern/modell/einkauf-sprache.mjs'), S = app.A(), vorher = structuredClone({ l: S.einkauf, lae: S.einkaufLaeden }), kennung = (n) => ladenListe(app.A().einkaufLaeden).find((l) => l === n) || null;
    const legeAn = (n) => { const a = LM.ladenNeu(app.A().einkaufLaeden, n); if (a.neu) app.A().einkaufLaeden = a.lae; return a; }, inLaden = (k, l) => { if (l && LM.ladenVon(app.A().einkaufLaeden, k) !== l) app.A().einkaufLaeden = LM.zeilenInLaden(app.A().einkaufLaeden, [k], l); }, getan = [], nicht = [];
    for (const b of saetze.flatMap((t) => einkaufBefehl(t, { laeden: ladenListe(app.A().einkaufLaeden), laden, sprache: app.sprache() }))) {
      if (b.art === 'laden') { const a = legeAn(b.name); if (a.name) getan.push(fuelle(a.neu ? L('Laden „{0}“', 'Shop “{0}”') : L('Den Laden „{0}“ gibt es schon', 'The shop “{0}” already exists'), a.name)); continue; }
      const z = b.art === 'dazu' ? null : zeileFinden(ekZeilen().map((x) => ({ schluessel: x.schluessel, name: x.p.name, p: x.p })), b.text), p = z?.p;
      if (b.art === 'ab' || b.art === 'weg') { if (!p) { nicht.push(b.text); continue; } if (b.art === 'weg') app.A().einkauf = app.A().einkauf.filter((x) => x !== p); else p.ok = true; getan.push('✓ ' + p.name); continue; }
      const ziel = b.neu || b.neuerLaden ? legeAn(b.laden).name : b.laden && kennung(b.laden);
      if (p) { inLaden(String(p.id), ziel); getan.push(`${p.name} → ${ziel}`); continue; }
      const da = app.A().einkauf.find((x) => x.name.toLowerCase() === b.text.toLowerCase() && !x.ok && x.wert === null); let id = da?.id; if (!da) { id = Date.now() + Math.random(); app.A().einkauf.push({ id, name: b.text, unit: '', wert: null, text: '', fuer: [], ok: false }); }
      inLaden(String(id), ziel); getan.push('+ ' + b.text + (ziel && ladenListe(app.A().einkaufLaeden).length > 1 ? ` · ${ziel}` : ''));
    }
    if (getan.length) { sichern(); zeichne(); }
    const fehlt = nicht.length ? fuelle(L('„{0}“ steht nicht auf der Liste', '“{0}” is not on the list'), nicht[0]) : '';
    melde([getan.join(', '), fehlt].filter(Boolean).join(' · ') || L('Das habe ich nicht verstanden.', 'I did not understand that.'), getan.length ? L('Rückgängig', 'Undo') : '', () => { app.A().einkauf = vorher.l; app.A().einkaufLaeden = vorher.lae; sichern(); zeichne(); });
  }
  /* Laden umbenennen oder löschen; seine Posten gehen beim Löschen in den ersten Laden zurück – nach einer Rückfrage. */
  TUN['ek-laden-menue'] = (b) => { const l = b.dataset.l, n = ladenListe(app.A().einkaufLaeden).length;
    Z.fenster = { titel: l, html: `<form id="ladenumform" data-l="${esc(l)}" class="felder" autocomplete="off"><label>${L('Name', 'Name')}<input class="feld" name="n" required value="${esc(l)}"></label><div class="reihe ende">${n > 1 ? `<button type="button" class="knopf rot" data-a="ek-laden-weg" data-l="${esc(l)}">${I('trash')}${L('Laden löschen', 'Delete shop')}</button>` : ''}<button type="button" class="knopf hell" data-a="fenster-zu">${L('Abbrechen', 'Cancel')}</button><button class="knopf" type="submit">${I('check')}${L('Umbenennen', 'Rename')}</button></div></form>` }; };
  TUN['ek-laden-weg'] = (b) => { const l = b.dataset.l, z = ekZeilen().filter((x) => LM.ladenVon(app.A().einkaufLaeden, x.schluessel) === l).length, rest = ladenListe(app.A().einkaufLaeden).filter((x) => x !== l)[0];
    frage(esc(fuelle(L('Laden „{0}“ löschen?', 'Delete shop “{0}”?'), l)), esc(z ? fuelle(L('Seine {0} Posten gehen zurück in „{1}“.', 'Its {0} items go back to “{1}”.'), z, rest) : L('Er ist leer.', 'It is empty.')), L('Löschen', 'Delete'), () => {
      const vorher = app.A().einkaufLaeden, a = LM.ladenLoeschen(app.A().einkaufLaeden, l); if (a.art !== 'ok') return; app.A().einkaufLaeden = a.lae; sichern(); fZu(); melde(fuelle(L('Laden „{0}“ gelöscht', 'Shop “{0}” deleted'), l), L('Rückgängig', 'Undo'), () => { app.A().einkaufLaeden = vorher; sichern(); zeichne(); }); }, true); return false; };
  /* Notieren je Laden, „＋ Laden“ und Umbenennen: die Formulare stehen nur in der Einkaufsliste, also erst, wenn dieser Baustein geladen ist. */
  document.addEventListener('submit', (ev) => { if (!['ladenform', 'ladenumform'].includes(ev.target.id) && !(ev.target.dataset && ev.target.dataset.form === 'ek-eigen')) return; ev.preventDefault();
    if (ev.target.id === 'ladenform') { const a = LM.ladenNeu(app.A().einkaufLaeden, new FormData(ev.target).get('n')); if (!a.name) return; app.A().einkaufLaeden = a.lae; sichern(); Z.fenster = null;
      melde(a.neu ? fuelle(L('Laden „{0}“ angelegt – zieh Posten hinein', 'Shop “{0}” created – drag items into it'), a.name) : fuelle(L('Den Laden „{0}“ gibt es schon', 'The shop “{0}” already exists'), a.name)); return; }
    if (ev.target.id === 'ladenumform') { const alt = ev.target.dataset.l, n = String(new FormData(ev.target).get('n') || '').trim(); if (!n || n === alt) { fZu(); return; } const a = LM.ladenUmbenennen(app.A().einkaufLaeden, alt, n);
      if (a.art === 'da') { melde(fuelle(L('Den Laden „{0}“ gibt es schon', 'The shop “{0}” already exists'), n)); return; } if (a.art !== 'ok') return; app.A().einkaufLaeden = a.lae; sichern(); Z.fenster = null; melde(L('Laden umbenannt', 'Shop renamed')); return; }
    /* Jeder Laden hat sein eigenes Feld (Klaus: „was dort notiert wird, landet in genau diesem Laden“). */
    if (ev.target.dataset && ev.target.dataset.form === 'ek-eigen') { const t = String(new FormData(ev.target).get('t') || '').trim(), l = ev.target.dataset.l; if (!t) return; const p = { id: Date.now() + Math.random(), name: t, unit: '', wert: null, text: '', fuer: [], ok: false };
      app.A().einkauf.push(p); if (l && l !== ladenListe(app.A().einkaufLaeden)[0]) app.A().einkaufLaeden = LM.zeilenInLaden(app.A().einkaufLaeden, [String(p.id)], l);
      sichern(); zeichne(); const f = [...document.querySelectorAll('[data-form="ek-eigen"]')].find((x) => x.dataset.l === l); if (f) f.querySelector('input').focus(); return; }
  });
  /* Rand-Mitscrollen beim Ziehen (Paket K, Klaus 21.12.2026: „bei langer Liste kann man nichts nach oben setzen“; wie Mein Rezeptbuch): kommt der
     Zeiger an den oberen oder unteren Rand dessen, was scrollt (ein scrollender Kasten um das gezogene Stück, sonst die Seite), scrollt es mit – je
     näher am Rand, desto schneller. Waagrecht genauso für die Laden-Spalten. Gibt zurück, ob etwas gescrollt hat. */
  const RAND_ZONE = 64, RAND_MAX = 24;   /* Streifen 64 px; am Rand 24 px je Bild, darüber hinaus (über der Kopfleiste) bis doppelt so schnell */
  const obenVerdeckt = () => { let a = 0; for (const k of document.querySelectorAll('.kopf')) { const st = getComputedStyle(k).position, r = k.getBoundingClientRect(); if (/(sticky|fixed)/.test(st) && r.top <= 1 && r.bottom > 0 && r.height < innerHeight / 2 && r.width > innerWidth / 2) a = Math.max(a, r.bottom); } return a; };
  const scrollt = (el, achse) => { const st = getComputedStyle(el), o = achse === 'y' ? st.overflowY : st.overflowX; return /(auto|scroll)/.test(o) && (achse === 'y' ? el.scrollHeight > el.clientHeight + 1 : el.scrollWidth > el.clientWidth + 1); };
  function randScroll(x, y, von) {
    const zone = RAND_ZONE, tempo = (abstand) => Math.ceil(RAND_MAX * Math.min(2, (zone - abstand) / zone));
    let tat = false;
    for (const achse of ['y', 'x']) {
      const kette = []; for (let e = von && von.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) if (scrollt(e, achse)) kette.push(e);
      kette.push(document.scrollingElement || document.documentElement);
      for (const sc of kette) {
        const seite = sc === document.scrollingElement || sc === document.documentElement, r = seite ? { top: obenVerdeckt(), left: 0, bottom: innerHeight, right: innerWidth } : sc.getBoundingClientRect();
        const p = achse === 'y' ? y : x, a = achse === 'y' ? Math.max(0, r.top) : Math.max(0, r.left), e = achse === 'y' ? Math.min(innerHeight, r.bottom) : Math.min(innerWidth, r.right);
        const q = achse === 'y' ? x : y, qa = achse === 'y' ? r.left : r.top, qe = achse === 'y' ? r.right : r.bottom; if (q < qa || q > qe) continue;   /* der Zeiger steht quer gar nicht über diesem Kasten; über oder unter ihm (Kopfleiste) zählt er als Rand */
        const pos = achse === 'y' ? sc.scrollTop : sc.scrollLeft, max = achse === 'y' ? sc.scrollHeight - sc.clientHeight : sc.scrollWidth - sc.clientWidth;
        let d = 0; if (p < a + zone && pos > 0) d = -tempo(p - a); else if (p > e - zone && pos < max - 1) d = tempo(e - p);
        if (!d) continue;
        if (achse === 'y') sc.scrollTop = pos + d; else sc.scrollLeft = pos + d;
        if ((achse === 'y' ? sc.scrollTop : sc.scrollLeft) !== pos) { tat = true; break; }
      }
    }
    return tat;
  }
  /* Einen Posten ziehen (Paket K): mit der Maus sofort (ab 6 px), mit dem Finger nach 350 ms Langdruck – vorher scrollt der Finger die Liste wie
     immer, ein kurzer Tipp hakt ab. Ziel: ein Posten (davor/dahinter), eine Gruppe (ans Ende) oder ein Laden (in seiner Gruppe ans Ende). */
  let ez = null;
  const ezMarkenWeg = () => document.querySelectorAll('.ek-ziel-vor, .ek-ziel-nach, .ek-ziel-in').forEach((x) => x.classList.remove('ek-ziel-vor', 'ek-ziel-nach', 'ek-ziel-in'));
  function ezAn() {
    if (!ez || ez.weit) return; ez.weit = true; const r = ez.el.getBoundingClientRect(), g = ez.el.cloneNode(true);
    g.classList.add('ek-geist'); g.removeAttribute('data-h'); g.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;pointer-events:none;z-index:60`; ($('.mx') || document.body).appendChild(g);
    ez.geist = g; ez.dx = ez.x - r.left; ez.dy = ez.y - r.top; ez.el.classList.add('zieht'); if (navigator.vibrate) navigator.vibrate(15);
    const lauf = () => { if (!ez || !ez.weit) return; if (randScroll(ez.x, ez.y, ez.el)) ezZiel(); ez.raf = requestAnimationFrame(lauf); }; ez.raf = requestAnimationFrame(lauf);
  }
  function ezZiel() {
    ez.geist.style.left = ez.x - ez.dx + 'px'; ez.geist.style.top = ez.y - ez.dy + 'px'; ezMarkenWeg(); ez.ziel = null;
    const unter = document.elementFromPoint(ez.x, ez.y), laden = unter && unter.closest('.ek-laden'); if (!laden) return;
    const zeile = unter.closest('.posten'), gr = unter.closest('.gruppe-e');
    if (zeile && zeile !== ez.el && gr) { const r = zeile.getBoundingClientRect(), vorher = ez.y < r.top + r.height / 2, folg = [...gr.querySelectorAll('.posten')].filter((x) => x !== ez.el), i = folg.indexOf(zeile);
      zeile.classList.add(vorher ? 'ek-ziel-vor' : 'ek-ziel-nach'); ez.ziel = { laden: laden.dataset.l, gruppe: gr.dataset.g, vor: vorher ? zeile.dataset.k : (folg[i + 1] ? folg[i + 1].dataset.k : null), reihe: folg.map((x) => x.dataset.k) }; return; }
    if (gr) { const folg = [...gr.querySelectorAll('.posten')].filter((x) => x !== ez.el); (folg[folg.length - 1] || gr).classList.add(folg.length ? 'ek-ziel-nach' : 'ek-ziel-in'); ez.ziel = { laden: laden.dataset.l, gruppe: gr.dataset.g, vor: null, reihe: folg.map((x) => x.dataset.k) }; return; }
    laden.classList.add('ek-ziel-in'); ez.ziel = { laden: laden.dataset.l, gruppe: null };
  }
  function ezEnde(fallen) {
    const e = ez; ez = null; if (!e) return; clearTimeout(e.uhr); cancelAnimationFrame(e.raf); if (e.geist) e.geist.remove(); e.el.classList.remove('zieht'); ezMarkenWeg(); if (!e.weit) return;
    const schlucke = (c) => { c.stopPropagation(); c.preventDefault(); }; document.addEventListener('click', schlucke, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', schlucke, true), 0);   /* der Klick nach dem Loslassen kommt in derselben Aufgabe */
    if (!fallen || !e.ziel) { zeichne(); return; }
    const k = e.el.dataset.k, natur = e.el.dataset.n, jetzt = (e.el.closest('.gruppe-e') && e.el.closest('.gruppe-e').dataset.g) || natur;
    let ziel = e.ziel; if (ziel.gruppe == null) { const l = [...document.querySelectorAll('.ek-laden')].find((x) => x.dataset.l === ziel.laden), zg = l && l.querySelector(`.gruppe-e[data-g="${jetzt}"]`); ziel = { ...ziel, gruppe: jetzt, vor: null, reihe: zg ? [...zg.querySelectorAll('.posten')].map((x) => x.dataset.k).filter((x) => x !== k) : [] }; }
    app.A().einkaufLaeden = LM.zeileVerschieben(app.A().einkaufLaeden, k, { ...ziel, natur }); sichern(); zeichne();
  }
  document.addEventListener('pointerdown', (ev) => {
    if (ev.button > 0 || ez) return; const el = ev.target.closest && ev.target.closest('.ek-laden .posten'); if (!el) return;
    ez = { el, x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, maus: ev.pointerType === 'mouse', weit: false };
    if (!ez.maus) ez.uhr = setTimeout(ezAn, 350);
  });
  document.addEventListener('pointermove', (ev) => { if (!ez) return; ez.x = ev.clientX; ez.y = ev.clientY;
    if (!ez.weit) { const weg = Math.hypot(ev.clientX - ez.x0, ev.clientY - ez.y0); if (ez.maus && weg >= 6) ezAn(); else if (!ez.maus && weg > 10) { clearTimeout(ez.uhr); ez = null; } if (!ez || !ez.weit) return; }
    ezZiel(); });
  document.addEventListener('pointerup', () => ezEnde(true)); document.addEventListener('pointercancel', () => ezEnde(false));
  document.addEventListener('touchmove', (ev) => { if (ez && ez.weit) ev.preventDefault(); }, { passive: false });   /* während ein Finger zieht, scrollt die Seite nicht unter ihm weg */
  document.addEventListener('contextmenu', (ev) => { if (ez) ev.preventDefault(); });
  return { html, randScroll, offenJeLaden: ekOffenJeLaden };
}
