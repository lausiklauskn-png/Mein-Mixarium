// Mein Mixarium · Tresor-Ordner (Klaus 07.12.2026: „Die Sicherungen können als JSON gemacht werden, aber das Backup der App, und das soll
// alles im Prinzip alles an einem Ort sein. Auch von meinem Mixarium.“, wie Mein Rezeptbuch 0.27.0). Kern: oberflaeche/tresorordner.mjs.
// Ein Ordner, einmal gewählt, derselbe wie im Rezeptbuch; darin <Ordner>/Mein Mixarium/Sicherungen und …/Getränke. Der Tresor im Gerät bleibt.
// ⚠ EIGENES MODUL, erst bei Bedarf geladen (Einstellungen, ein Tipp, oder ein Ordner ist schon gewählt): im ersten Bau stand dieser Teil in
// app.mjs, und Lighthouse am Handy maß zweimal 82 → 81 (LCP +64 / +78 ms, 5 KiB mehr auf dem Startweg). E.tresorOrdner = { ort } merkt sich nur,
// DASS einer gewählt ist; die Erlaubnis hält die Plattform. `h` reicht den Zustand der App herein (A, E, Z als Getter, weil A neu zugewiesen wird).
export function tresorTeil(h) {
  const { L, I, esc, fuelle, melde, zeichne, einstSichern, frageP, W, G, kats, katVonRezept, ordWahl, sicht, katNameVon, ordnerVonRezept, sicherungText, dateiGewaehlt, FASSUNG, sprache } = h;
  const TO = { t: null, m: null, stand: null, laedt: null };
  function tresorOrdnerBereit() {
    return (TO.laedt = TO.laedt || import('../kern/oberflaeche/tresorordner.mjs').then(async (m) => { TO.m = m; TO.t = m.tresorOrdner({ titel: 'Mein Mixarium', rezepte: 'Getränke', nativ: await m.tresorNativ(globalThis, h.AUSGABE) }); TO.stand = await TO.t.stand(); return TO.t; }).catch((f) => { TO.laedt = null; throw f; }));
  }
  const toSatz = () => (TO.m ? L(TO.m.SATZ.de, TO.m.SATZ.en) : '');
  async function toStandNeu() { if (!TO.t) return null; TO.stand = await TO.t.stand(); if (TO.stand.gewaehlt) { h.E.tresorOrdner = { ort: TO.stand.ort }; einstSichern(); } return TO.stand; }
  const toBereit = () => !!(TO.t && TO.t.kann && TO.stand && TO.stand.gewaehlt && TO.stand.erlaubnis === 'ja');
  const toTag = (ms) => new Date(ms).toLocaleString(sprache(), { dateStyle: 'medium', timeStyle: 'short' });
  const toGroesse = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  /* Die Zeilen in Einstellungen → Sichern. Bis der Kern geladen ist, steht eine Zeile „…“ da; danach wird neu gezeichnet. */
  function toZeilen(z) {
    if (!TO.t) { tresorOrdnerBereit().then(() => { if (h.Z.view === 'mehr') zeichne(); }).catch(() => {}); return `<div class="ezeile to-zeile" id="to-stand">${I('folder')}<span><b>${L('Tresor-Ordner', 'Vault folder')}</b><small>…</small></span></div>`; }
    if (!TO.t.kann) return `<div class="ezeile to-zeile" id="to-stand" data-to="keiner">${I('folder')}<span><b>${L('Tresor-Ordner', 'Vault folder')}</b><small>${L('In diesem Browser lässt sich kein fester Ordner wählen; Sicherungen landen im Download-Ordner. In der App und am Computer (Chrome, Edge) geht es.', 'This browser cannot keep a fixed folder; backups go to the downloads folder. It works in the app and on a computer (Chrome, Edge).')}</small></span></div>`;
    const st = TO.stand || {}, auto = h.E.tresorOrdnerAuto && h.E.tresorOrdnerAuto.tag ? ' · ' + fuelle(L('automatisch zuletzt {0}', 'last automatic {0}'), h.E.tresorOrdnerAuto.tag) : '';
    if (!st.gewaehlt) return z(I('folder'), L('Tresor-Ordner wählen', 'Choose vault folder'), esc(toSatz()), 'data-a="to-waehlen" id="to-stand" data-to="frei"');
    return z(I('folder'), L('Tresor-Ordner', 'Vault folder'), `„${esc(st.ort)}“ · ${L('ändern', 'change')}${esc(auto)}`, 'data-a="to-waehlen" id="to-stand" data-to="gewaehlt"')
      + (st.erlaubnis === 'fragen' ? z(I('check'), L('Zugriff auf den Tresor-Ordner bestätigen', 'Confirm access to the vault folder'), L('nach einem Neustart des Browsers einmal', 'once after the browser restarted'), 'data-a="to-bestaetigen" id="to-bestaetigen"') : '')
      + z(I('drinks'), L('Einzelne Getränke in den Tresor-Ordner', 'Single drinks to the vault folder'), L('ankreuzen, je Getränk eine Datei', 'tick them, one file per drink'), 'data-a="to-getraenke"');
  }
  /* Wählen: vorher der Satz, damit alle Apps denselben Ordner nehmen. Zurück true, wenn danach einer gewählt ist. */
  async function toWaehlen() {
    const t = await tresorOrdnerBereit(); if (!t.kann) { melde(L('In diesem Browser lässt sich kein Ordner wählen.', 'This browser cannot choose a folder.')); return false; }
    const ja = await frageP(L('Tresor-Ordner wählen', 'Choose vault folder'), `<p class="ftext" id="to-satz">${esc(toSatz())}</p><p class="ftext">${esc(fuelle(L('Darin legt die App den Ordner „{0}“ an, mit „Sicherungen“ und „Getränke“. Einmal gewählt, bleibt er gemerkt.', 'The app creates the folder “{0}” in it, with “Sicherungen” and “Getränke”. Once chosen, it is remembered.'), t.ordner.app))}</p>`, L('Ordner wählen', 'Choose folder'));
    if (!ja) return false;
    try { const r = await t.waehlen(); if (!r) { melde(L('Kein Ordner gewählt', 'No folder chosen')); return false; } }
    catch (f) { const x = String((f && (f.message || f.code)) || f); melde(/not implemented|UNIMPLEMENTED/i.test(x) ? L('Diese Fassung der App kennt den Tresor-Ordner noch nicht. Bitte die App aktualisieren.', 'This version of the app does not know the vault folder yet. Please update the app.') : fuelle(L('Der Ordner ließ sich nicht wählen: {0}', 'The folder could not be chosen: {0}'), x)); return false; }
    const st = await toStandNeu(); h.E.tresorOrdnerAuto = null; einstSichern();
    melde(fuelle(L('Tresor-Ordner: „{0}“', 'Vault folder: “{0}”'), (st && st.ort) || '')); tresorAutoPlanen(1500);
    return !!(st && st.gewaehlt);
  }
  /* Bereit machen für eine Handlung: geladen, gewählt, Zugriff bestätigt. Fragt nur, wenn nötig. */
  async function toKlar(wahlAnbieten = true) {
    await tresorOrdnerBereit(); await toStandNeu();
    if (toBereit()) return true;
    if (TO.stand && TO.stand.gewaehlt && TO.stand.erlaubnis === 'fragen') { if (await TO.t.bestaetigen()) { await toStandNeu(); return toBereit(); } melde(L('Kein Zugriff auf den Tresor-Ordner', 'No access to the vault folder')); return false; }
    return wahlAnbieten && TO.t.kann ? toWaehlen() : false;
  }
  /* „Sicherung einspielen“ mit gewähltem Ordner: die Dateien darin, neueste zuerst, Sicherungen und Getränke getrennt. Der Dateiwähler bleibt. */
  async function toListeFenster() {
    const t = TO.t; let l;
    try { l = await W.mit(L('Tresor-Ordner wird gelesen …', 'Reading the vault folder …'), () => t.liste()); } catch (f) { melde(fuelle(L('Der Tresor-Ordner ließ sich nicht lesen: {0}', 'The vault folder could not be read: {0}'), String((f && f.message) || f))); return; }
    const z = (art, x) => `<button class="ezeile" data-a="to-lesen" data-art="${art}" data-name="${esc(x.name)}">${I(art === 'rezepte' ? 'drinks' : x.auto ? 'timer' : 'safe')}<span><b>${esc(x.name.replace(/\.json$/i, ''))}</b><small>${x.datum ? esc(toTag(x.datum)) + ' · ' : ''}${esc(toGroesse(x.groesse))}${x.auto ? ' · ' + L('automatisch', 'automatic') : ''}</small></span>${I('right')}</button>`;
    const teil = (titel, art, liste, leer) => `<h3 class="eh to-teil">${esc(titel)}</h3>${liste.length ? `<div class="eliste to-liste" data-teil="${art}">${liste.map((x) => z(art, x)).join('')}</div>` : `<p class="ftext" data-teil="${art}">${esc(leer)}</p>`}`;
    h.Z.fenster = { titel: L('Sicherung einspielen', 'Restore a backup'), kopfHtml: `<h2 class="mit-frag">${I('folder')}<span>${L('Sicherung einspielen', 'Restore a backup')}<small>${esc(fuelle(L('Tresor-Ordner „{0}“ · {1}', 'Vault folder “{0}” · {1}'), (TO.stand && TO.stand.ort) || '', t.ordner.app))}</small></span></h2>`,
      html: `${teil(L('Sicherungen', 'Backups'), 'sicherungen', l.sicherungen, L('Noch keine Sicherung im Tresor-Ordner.', 'No backup in the vault folder yet.'))}${teil(L('Einzelne Getränke', 'Single drinks'), 'rezepte', l.rezepte, L('Noch keine einzelnen Getränke im Tresor-Ordner.', 'No single drinks in the vault folder yet.'))}<div class="reihe ende" style="margin-top:12px"><button class="knopf hell" data-a="einspielen-datei">${I('upload')}${L('Andere Datei wählen …', 'Choose another file …')}</button></div>` };
    zeichne();
  }
  async function toLesen(art, name, alt = false) {   /* alt (Erste Schritte, „Aus dem Tresor holen“): ausdrücklich gewollt, also die bisherige Frage (Paket J) */
    let text; try { text = await W.mit(L('Datei wird eingelesen …', 'Reading the file …'), () => TO.t.lies(art, name)); } catch (f) { melde(L('Die Datei konnte nicht gelesen werden.', 'The file could not be read.')); return; }
    await dateiGewaehlt({ text: async () => text, name }, name, alt); zeichne(true);
  }
  /* Komplett-Sicherung von Hand in den Ordner. Ohne Ordner (oder ohne Tür) wie bisher als Datei. */
  async function toSichern() {
    const text = sicherungText();
    try { const r = await TO.t.sicherungSpeichern(text); melde(L('Sicherung gespeichert', 'Backup saved') + ' · ' + r.name); h.E.tresorOrdnerAuto = { ...(h.E.tresorOrdnerAuto || {}), pruef: await TO.m.pruefwert(text) }; einstSichern(); }
    catch (f) { melde(fuelle(L('Speichern ging nicht: {0}', 'Saving failed: {0}'), String((f && f.message) || f))); }
  }
  /* Ein Getränk als eigene Datei (wie schreibeEinzeln im Kern, im Format dieser App): nur seine Kategorie und sein Ordner; ohne Karten,
     Anlässe, Einkauf und Plan. `einzeln` sagt „Ersetzen“, dass Karten, Anlässe und Kategorien bleiben (sonst löschte eine Einzeldatei sie). */
  function einzelText(r) {
    const k = h.A.kategorien || {}, cat = r.cat, oid = ordnerVonRezept(r, h.A.ordner);
    const kz = { ...k, eigene: (k.eigene || []).filter((c) => c.id === cat), namen: cat && k.namen && k.namen[cat] ? { [cat]: k.namen[cat] } : {}, ausgeblendet: [], folge: [] };
    return JSON.stringify({ version: G.SICHERUNG_VERSION, exported: new Date().toISOString(), app: 'Mein Mixarium ' + FASSUNG, einzeln: true, knoten: h.A.knoten || undefined, recipes: [r], folders: h.A.ordner.filter((o) => oid && String(o.id) === String(oid)), kategorien: G.katListeFuerSicherung(kz), kategorienZustand: kz });
  }
  /* Einzelne Getränke ankreuzen → je Getränk eine Datei unter seinem Namen in „Getränke“. Vorgewählt: die gezeigte Kategorie.
     Das Fenster zeichnet sich aus TR (Getter) wie das QR-Paket: zeichnet eine Meldung die App neu, bleiben die Haken. */
  const TR = { wahl: new Set(), liste: [] };
  const toAnzahl = () => (TR.wahl.size === 1 ? L('1 Getränk speichern', 'Save 1 drink') : fuelle(L('{0} Getränke speichern', 'Save {0} drinks'), TR.wahl.size));
  function toGetraenkeFenster() {
    const gl = h.A.getraenke.filter(G.istSichtbar), reihe = kats().flatMap(({ c }) => gl.filter((r) => katVonRezept(r) === c.id));
    TR.liste = [...reihe, ...gl.filter((r) => !reihe.includes(r))];
    TR.wahl = new Set(h.Z.kat !== 'all' && !ordWahl() ? TR.liste.filter((r) => katVonRezept(r) === h.Z.kat).map((r) => r.uid) : []);
    h.Z.fenster = { titel: L('Einzelne Getränke in den Tresor-Ordner', 'Single drinks to the vault folder'), kopfHtml: `<h2 class="mit-frag">${I('drinks')}<span>${L('Einzelne Getränke in den Tresor-Ordner', 'Single drinks to the vault folder')}<small>${esc(TO.t.ordner.rezepte)}</small></span></h2>`,
      get html() { return `<p class="ftext">${L('Je Getränk eine Datei unter seinem Namen, mit Bild. Die App liest sie wieder ein.', 'One file per drink under its name, with the picture. The app reads them back in.')}</p>
  <div class="reihe"><button class="knopf hell klein" data-a="to-alle">${L('Alle', 'All')}</button><button class="knopf hell klein" data-a="to-keine">${L('Keine', 'None')}</button></div>
  <div class="eliste pq-liste" id="to-liste">${TR.liste.map((r) => `<label class="ezeile pq-zeile"><input type="checkbox" class="to-wahl" value="${esc(r.uid)}"${TR.wahl.has(r.uid) ? ' checked' : ''}><span><b>${esc(sicht(r).name)}</b><small>${esc(katNameVon(r))}</small></span></label>`).join('') || `<p class="leer">${L('Noch keine Getränke in der Sammlung.', 'No drinks in the collection yet.')}</p>`}</div>
  <div class="reihe ende"><button class="knopf gross" data-a="to-getraenke-los" id="to-getraenke-los">${I('download')}<span id="to-anzahl">${toAnzahl()}</span></button></div>`; } };
    zeichne();
  }
  async function toGetraenkeLos() {
    const rz = TR.liste.filter((r) => TR.wahl.has(r.uid)); if (!rz.length) { melde(L('Bitte Getränke ankreuzen.', 'Please tick some drinks.')); return; }
    try { const r = await W.mit(L('Getränke werden gespeichert …', 'Saving the drinks …'), () => TO.t.rezepteSpeichern(rz.map((x) => ({ name: x.name, text: einzelText(x) })))); h.Z.fenster = null;
      melde(r.namen.length === 1 ? fuelle(L('Gespeichert: {0}', 'Saved: {0}'), r.namen[0]) : fuelle(L('{0} Getränke im Tresor-Ordner gespeichert', '{0} drinks saved in the vault folder'), r.namen.length)); }
    catch (f) { melde(fuelle(L('Speichern ging nicht: {0}', 'Saving failed: {0}'), String((f && f.message) || f))); }
  }
  /* Automatische Sicherung: höchstens einmal am Tag, nur nach einer Änderung, die letzten fünf bleiben (Kern; bis 0.44 zehn). Läuft im Leerlauf, frühestens
     einige Sekunden nach dem Start, und beim Verlassen der App – nie auf dem Weg zum ersten Bild. Ohne gewählten Ordner geschieht nichts
     (der Kern-Baustein wird dann gar nicht erst geladen). */
  let toAutoUhr = 0, toAutoLaeuft = false;
  function tresorAutoPlanen(ms = 8000) { if (!h.E.tresorOrdner) return; clearTimeout(toAutoUhr); toAutoUhr = setTimeout(() => (window.requestIdleCallback || ((f) => setTimeout(f, 50)))(() => tresorAutoOrdner(), { timeout: 10000 }), ms); }
  async function tresorAutoOrdner() {
    if (toAutoLaeuft || !h.E.tresorOrdner || !h.A || !h.A.getraenke.some(G.istSichtbar)) return; toAutoLaeuft = true;
    try { const t = await tresorOrdnerBereit(); if (!t.kann) return; const r = await t.autoSichern(sicherungText(), h.E.tresorOrdnerAuto); TO.stand = await t.stand();
      if (r.art === 'geschrieben') { h.E.tresorOrdnerAuto = r.merker; einstSichern(); } else if (r.art === 'kein-ordner') { h.E.tresorOrdner = null; einstSichern(); } }
    catch (e) { /* nächstes Mal wieder; die Sicherung von Hand bleibt */ } finally { toAutoLaeuft = false; }
  }
  /* Leiste „Erste Schritte“ auf einem frischen Gerät: Ordner wählen und die neueste Komplett-Sicherung einspielen. */
  async function toWiederherstellen() {
    if (!(await toKlar())) return;
    if (h.bibAngebot && await h.bibAngebot().catch(() => false)) return;   /* Bibliothek (08.12.2026): liegt dort ein Buch, wird es angeboten */
    let l; try { l = await TO.t.liste(); } catch (e) { l = { sicherungen: [] }; }
    const neu = l.sicherungen.find((x) => x.groesse > 0);   /* eine leere Datei (Schreiben unterbrochen) ist keine Sicherung */
    if (!neu) { melde(fuelle(L('Im Tresor-Ordner liegt noch keine Sicherung von {0}.', 'There is no backup of {0} in the vault folder yet.'), TO.t.ordner.app)); return toListeFenster(); }
    await toLesen('sicherungen', neu.name, true);
  }
  return { bereit: () => tresorOrdnerBereit(), istBereit: toBereit, t: () => TO.t, m: () => TO.m, stand: () => TO.stand, satz: toSatz, zeilen: toZeilen, waehlen: toWaehlen, klar: toKlar, liste: toListeFenster, lesen: toLesen, sichern: toSichern,
    getraenke: toGetraenkeFenster, getraenkeLos: toGetraenkeLos, autoPlanen: tresorAutoPlanen, auto: tresorAutoOrdner, wiederherstellen: toWiederherstellen, einzelText,
    alle: () => TR.liste.forEach((r) => TR.wahl.add(r.uid)), keine: () => TR.wahl.clear(), wahl: (x) => { if (x.checked) TR.wahl.add(x.value); else TR.wahl.delete(x.value); const a = document.querySelector('#to-anzahl'); if (a) a.textContent = toAnzahl(); } };
}
