// Mein Mixarium · Abgleich mit anderen Geräten (Klaus 29.12.2026, wie Mein Rezeptbuch): Einkaufsliste und Getränke auf Tablet und Handy gleich, über den eigenen Server. Fenster und Takt;
// der Ablauf steht im Kern (kern/abgleich/abgleich.mjs), der Übersetzer in getraenke/abgleich.mjs. Lädt erst, wenn der Abgleich an ist oder das Fenster geöffnet wird.
//  - Zwei Wege zum anderen Gerät: „Alles“ (das eigene Handy) oder „Nur die Einkaufsliste“ (jemand zu Hause). Wer nur die Liste bekommt, bekommt den Schlüssel der Getränke nie.
//  - Was ein anderes Gerät auf die Liste setzt, steht hier rot, bis es abgehakt oder gesehen ist (E.ekNeu, nur auf diesem Gerät).
//  - Solange die Liste zu sehen ist, wird alle 15 s nachgesehen, sonst jede Minute; dazu beim Öffnen, beim Zurückkehren und nach jeder Änderung. Bei geschlossener App läuft nichts.
import { ARTEN, alsZustand, inSammlung, dazugekommen } from '../getraenke/abgleich.mjs';
import { abgleich } from '../kern/abgleich/abgleich.mjs';
import { nachtragen } from '../kern/abgleich/gleich.mjs';
import { verbindenUi } from './verbinden-qr.mjs';

/** app: { L, esc, I, frag, fuelle, Z, TUN, A(), setzeA, E, einstSichern, sichern, zeichne, melde, fZu, geh, getr, lager, siegel, gespeichert(), diktatLaeuft, sprache } */
export function abgleichUi(app) {
  const { L, esc, I, frag, fuelle, Z, TUN, E, melde, zeichne } = app; const $ = (s) => document.querySelector(s);
  let an = false, uhr = 0, bald = 0, zahlFrage = null, dreht = false, gefragt = false, fremdes = [], sagen = null;

  // ---------- Verbindung zum Kern ----------
  const x = abgleich({
    arten: ARTEN, lager: app.lager, zustand: () => alsZustand(app.A()), siegel: app.siegel, buchName: () => E.buch?.name || '', sperre: 'mixarium', server: globalThis.__abgleichServer, takt: globalThis.__abgleichTakt,
    schreibe: (dazu) => app.lager.schreibeMit(app.gespeichert(), dazu),
    kopieName: (name, geraet) => `${name} (${geraet || L('anderes Gerät', 'other device')})`,
    setze(z, { art, kopien = [], weg = [], still, erst, vorher }) {
      /* Für „Rückgängig“: was in dieser Zeit von anderen kam. Kopien, denn die App ändert Posten und Getränke an Ort und Stelle. */
      const zeit = Date.now(), gleich = new Set(vorher.rezepte), alle = new Set(z.rezepte), fest = (y) => ({ ...y, rezepte: y.rezepte.map((r) => (gleich.has(r) && alle.has(r) ? { ...r } : structuredClone(r))), einkaufPosten: structuredClone(y.einkaufPosten), karten: structuredClone(y.karten) }); fremdes = [...fremdes.filter((y) => y.zeit > zeit - 60000), { zeit, vor: fest(vorher), nach: fest(z) }];
      app.setzeA(inSammlung(app.A(), z)); if (still) return;
      if (art !== 'liste') { if (kopien.length) sagen = fuelle(L('„{0}“ wurde auf zwei Geräten geändert. Beide Fassungen stehen im Buch.', '“{0}” was changed on two devices. Both versions are in the book.'), kopien[0].name); else if (weg.length) sagen = weg.length === 1 ? fuelle(L('„{0}“ wurde auf einem anderen Gerät gelöscht', '“{0}” was deleted on another device'), weg[0].name) : fuelle(L('{0} Getränke wurden auf einem anderen Gerät gelöscht', '{0} drinks were deleted on another device'), weg.length); return; }
      if (erst) return; const neu = dazugekommen(vorher.einkaufPosten, z.einkaufPosten); let auf = false;
      for (const p of app.A().einkauf) { const k = String(p.id); if (!neu[k] || !p.ok) continue; if (neu[k] === 'mehr') { p.ok = false; auf = true; } else delete neu[k]; }   /* schon abgehakt, jetzt wird mehr gebraucht: wieder offen, sonst vergisst man es */
      if (auf) { x.geaendert(); setTimeout(() => jetzt(), 50); }
      const da = new Set(app.A().einkauf.map((p) => String(p.id))); E.ekNeu = { ...Object.fromEntries(Object.entries(E.ekNeu || {}).filter(([k]) => da.has(k))), ...neu }; app.einstSichern();
    },
    gemeldet(l) {
      dreht = !!l.laeuft; document.body.classList.toggle('abg-laeuft', dreht); if (l.beendet) { if (x.an()) sagen = LISTE_AUS(); else { ende(); sagen = L('Der Abgleich wurde auf einem anderen Gerät beendet. Deine Getränke bleiben.', 'Syncing was ended on another device. Your drinks stay.'); } }
      if (!l.buch?.frage) gefragt = false; else if (!gefragt && !dreht) { gefragt = true; fragenZeigen(); }
      if (l.anders || l.bilder || l.beendet) neuZeichnen(); else if (!dreht) standZeigen(); if (Z.fenster?.abg === 'haupt' && !dreht) { const html = hauptHtml(); if (html !== Z.fenster.html) { Z.fenster.html = html; zeichne(); } }
    },
  });
  const LISTE_AUS = () => L('Die Einkaufsliste wird nicht mehr abgeglichen. Bitte den Abgleich hier beenden und neu verbinden.', 'The shopping list is no longer synced. Please end syncing here and connect again.');
  /** Fenster, Diktat, Ziehen und Mixen nicht stören. */
  const beschaeftigt = () => !!(Z.fenster || Z.menue || Z.zs || Z.bildVoll || Z.view === 'mix' || app.diktatLaeuft() || $('.zieht, .ek-geist, .schleier'));
  /** Eine offene Frage hält den Abgleich der Getränke an: sie kommt von selbst auf den Schirm, sobald nichts anderes offen ist. */
  function fragenZeigen() { if (!x.lage().buch?.frage || $('.fenster .abg-frage')) return; if (beschaeftigt()) { setTimeout(fragenZeigen, 900); return; } void auf(); }
  /** Nach einer Änderung von außen neu zeichnen, ohne jemandem das Feld unter den Fingern wegzunehmen. */
  function neuZeichnen() {
    clearTimeout(neuZeichnen.uhr); if (beschaeftigt()) { neuZeichnen.uhr = setTimeout(neuZeichnen, 900); return; }
    if (Z.view === 'getraenk' && !app.getr(Z.uid)) { Z.view = 'start'; Z.uid = null; }
    const f = document.activeElement, id = f?.closest?.('main') && 'value' in f ? f.id : '', wert = id && f.value, m = id && [f.selectionStart, f.selectionEnd]; if (sagen) { const t = sagen; sagen = null; melde(t); } else zeichne();
    const n = id && document.getElementById(id); if (n) { n.value = wert; n.focus({ preventScroll: true }); try { n.setSelectionRange(...m); } catch { /* Feld ohne Schreibmarke */ } }
  }
  function standZeigen() { const e = $('#ek-abg-stand'); if (e) { e.textContent = kurzStand(); e.classList.toggle('abg-fehler', schlecht()); } }

  // ---------- Takt ----------
  const jetzt = (e) => x.jetzt(e).catch(() => null);
  function start() { if (an) return; an = true; takt(); void jetzt(); }
  function ende() { an = false; clearTimeout(uhr); clearTimeout(bald); E.abgleich = false; delete E.ekNeu; app.einstSichern(); }
  function takt() { clearTimeout(uhr); if (!an) return; uhr = setTimeout(() => { if (document.visibilityState === 'visible' && navigator.onLine !== false) jetzt().then(takt); else takt(); }, globalThis.__abgleichTakt ? 400 : Z.view === 'einkauf' ? 15000 : 60000); }
  document.addEventListener('visibilitychange', () => { if (an) { void jetzt(); takt(); } }); addEventListener('online', () => { if (an) void jetzt(); });
  function geaendert() { if (!an) return; x.geaendert(); clearTimeout(bald); bald = setTimeout(jetzt, globalThis.__abgleichTakt ? 100 : 1500); }

  // ---------- Texte ----------
  const FEHLER = () => ({
    netz: L('Der Server ist gerade nicht zu erreichen.', 'The server cannot be reached right now.'), gesperrt: L('Zu viele Versuche. Bitte in einer Viertelstunde noch einmal.', 'Too many attempts. Please try again in a quarter of an hour.'), code: L('Dieser Zugangscode gilt nicht.', 'This access code is not valid.'),
    codeform: L('Der Zugangscode hat zwölf Zeichen, zum Beispiel 7K4M-P2QX-9TRB.', 'The access code has twelve characters, for example 7K4M-P2QX-9TRB.'), zu_viele: L('Mit diesem Zugangscode sind schon zu viele Abgleiche eingerichtet.', 'Too many syncs are already set up with this access code.'), voll: L('Auf dem Server ist kein Platz mehr.', 'There is no space left on the server.'),
    ziffern: L('Bitte die vier Ziffern vom anderen Gerät eingeben.', 'Please enter the four digits from the other device.'), raum: L('Diese Zahl gilt nicht (mehr). Bitte auf dem anderen Gerät eine neue holen.', 'This number is not valid (any more). Please get a new one on the other device.'), abgebrochen: L('Auf dem anderen Gerät wurde abgebrochen.', 'It was cancelled on the other device.'), unsicher: L('Die Verbindung war nicht sicher und wurde abgebrochen.', 'The connection was not secure and was cancelled.'),
    fach: L('Auf dem Server liegt dieser Abgleich nicht mehr. Bitte hier beenden und neu verbinden.', 'This sync is no longer on the server. Please end it here and connect again.'), listeaus: LISTE_AUS(), fassung: L('Das andere Gerät hat eine neuere Fassung. Bitte beide aktualisieren.', 'The other device has a newer version. Please update both.') });
  const fehlerSatz = (f) => FEHLER()[f?.art || f] || L('Das hat nicht geklappt. Bitte noch einmal.', 'That did not work. Please try again.');
  const zeit = (t) => { if (!t) return ''; const d = new Date(t), h = new Date(); return d.toDateString() === h.toDateString() ? d.toLocaleTimeString(app.sprache(), { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(app.sprache(), { day: '2-digit', month: '2-digit' }); };
  const schlecht = () => { const l = x.lage(); return !!(l.liste?.fehler || l.buch?.frage || (l.buch && !l.liste)); };
  const kurzStand = () => { const { liste: l, buch: b } = x.lage(); return b?.frage ? L('Frage offen', 'Question open') : !l ? (b ? L('nicht abgeglichen', 'not synced') : '') : l.fehler ? L('nicht abgeglichen', 'not synced') : l.zuletzt ? fuelle(L('abgeglichen {0}', 'synced {0}'), zeit(l.zuletzt)) : ''; };
  const geraetName = () => (/iPad|Tablet/i.test(navigator.userAgent) || (/Android/i.test(navigator.userAgent) && !/Mobile/i.test(navigator.userAgent)) ? 'Tablet' : /Android|iPhone|Mobile/i.test(navigator.userAgent) ? L('Handy', 'Phone') : 'PC');

  // ---------- Fenster ----------
  const TITEL = () => L('Mit anderen Geräten abgleichen', 'Sync with other devices');
  /** Zeigt eine Ansicht im selben Fenster; `ansicht` sagt, welche. Schließt es jemand, endet auch ein begonnenes Verbinden. */
  function zeige(ansicht, html, hilfe = '') {
    const kopfHtml = `<h2 class="mit-frag">${I('geraete')}<span>${TITEL()}</span>${hilfe ? frag(hilfe) : ''}</h2>`;
    if (Z.fenster?.abg) Object.assign(Z.fenster, { abg: ansicht, html, kopfHtml }); else Z.fenster = { titel: TITEL(), abg: ansicht, html, kopfHtml, zu() { x.abbrechen(); if (zahlFrage) { const f = zahlFrage; zahlFrage = null; f(false); } } };
    Z.flAuf = false; zeichne();
  }
  const offen = () => !!Z.fenster?.abg, zu = `<button class="knopf hell" type="button" data-a="fenster-zu">${L('Schließen', 'Close')}</button>`;
  const zeile = (a, i, t, u = '') => `<button class="ezeile" data-a="${a}">${I(i)}<span><b>${esc(t)}</b>${u ? `<small>${esc(u)}</small>` : ''}</span>${I('right')}</button>`;
  const fragenHtml = (f) => `<div class="abg-frage" role="alert"><p>${esc(f.art === 'viele' ? fuelle(L('{0} Getränke sind hier nicht mehr da. Auch auf den anderen Geräten löschen?', '{0} drinks are no longer here. Delete them on the other devices too?'), f.zahl) : L('Dieses Buch wurde ersetzt. Soll es so auf allen Geräten gelten?', 'This book was replaced. Should it be like this on all devices?'))}</p><div class="reihe"><button class="knopf" data-a="abg-dort">${L('Nein, zurückholen', 'No, bring back')}</button><button class="knopf rot" data-a="abg-hier">${f.art === 'viele' ? L('Überall löschen', 'Delete everywhere') : L('Ja, überall', 'Yes, everywhere')}</button></div></div>`;
  function hauptHtml() {
    const l = x.lage(); if (!l.liste && !l.buch) return `<div class="eliste">${zeile('abg-qr', 'qr', L('Mit QR-Code verbinden', 'Connect with QR code'), L('mit einem Gerät, das schon abgleicht', 'to a device that already syncs'))}${zeile('abg-neu', 'plus', L('Hier beginnen', 'Start here'), L('erstes Gerät, mit Zugangscode', 'first device, with access code'))}${zeile('abg-dazu', 'geraete', L('Mit einem Gerät verbinden, das schon abgleicht', 'Connect to a device that already syncs'), L('mit vier Ziffern', 'with four digits'))}</div><div class="reihe" style="margin-top:10px">${zu}</div>`;
    const b = l.buch, h = l.liste || b, f = l.liste ? h.fehler || b?.fehler : 'listeaus', bi = b?.bilder, n = (bi?.hoch || 0) + (bi?.runter || 0), korb = x.korb();
    return `${b?.frage ? fragenHtml(b.frage) : ''}
     <div class="abg-stand">${l.liste ? `<p>${I('cart')}<span>${L('Einkaufsliste', 'Shopping list')}</span></p>` : ''}${b ? `<p>${I('book')}<span>${b.ruht ? esc(fuelle(L('Getränke ruhen: abgeglichen wird „{0}“', 'Drinks paused: “{0}” is synced'), b.buch || L('Ohne Buch', 'No book'))) : esc(L('Getränke', 'Drinks') + (b.buch ? ` · ${b.buch}` : ''))}</span>${b.ruht ? `<button class="chip" data-a="abg-dieses">${L('Dieses Buch abgleichen', 'Sync this book')}</button>` : ''}</p>` : ''}
     <p>${I('geraete')}<span>${h.geraete.map((g) => esc(g.name) + (g.ich ? ` (${L('dieses', 'this one')})` : '')).join(' · ')}</span></p>
     <p class="${f ? 'abg-fehler' : ''}">${I('abgleich')}<span>${esc(f ? fehlerSatz(f) : h.zuletzt ? fuelle(L('abgeglichen {0}', 'synced {0}'), zeit(h.zuletzt)) : '…')}${n ? ' · ' + esc(fuelle(bi.wartet ? L('{0} Bilder warten auf WLAN', '{0} pictures wait for Wi-Fi') : L('noch {0} Bilder', '{0} pictures to go'), n)) : ''}${bi?.zuGross ? ' · ' + esc(fuelle(L('{0} Bilder sind zu groß zum Abgleichen', '{0} pictures are too large to sync'), bi.zuGross)) : ''}${bi?.voll ? ' · ' + esc(fehlerSatz('voll')) : ''}</span></p></div>
     <div class="reihe"><button class="knopf" data-a="abg-jetzt">${I('abgleich')}${L('Jetzt', 'Now')}</button><button class="knopf hell" data-a="abg-weiteres">${I('plus')}${L('Weiteres Gerät', 'Another device')}</button>${zu}</div>
     <div class="eliste" style="margin-top:12px">${korb.length ? zeile('abg-korb', 'back', L('Anderswo gelöscht', 'Deleted elsewhere'), String(korb.length)) : ''}${zeile('abg-ende', 'x', L('Abgleich beenden', 'End syncing'))}</div>`;
  }
  const HILFE = () => L('Einkaufsliste und Getränke sind auf allen verbundenen Geräten gleich. Sie gehen verschlüsselt über den eigenen Server, lesen kann er sie nicht. Abgeglichen wird, solange die App offen ist.', 'Shopping list and drinks are the same on all connected devices. They travel encrypted via your own server, which cannot read them. Syncing runs while the app is open.');
  async function auf() { await x.laden(); zeige('haupt', hauptHtml(), HILFE()); }
  const namenFeld = () => `<label>${L('Name dieses Geräts', 'Name of this device')}<input class="feld" name="n" maxlength="40" value="${esc(geraetName())}" required autocomplete="off"></label>`;
  const codeHtml = (warum = '', code = '') => `<form class="felder" data-form="abg-code"><label>${L('Zugangscode', 'Access code')}<input class="feld" name="c" placeholder="7K4M-P2QX-9TRB" value="${esc(code)}" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>${namenFeld()}<p class="abg-fehler" role="alert">${esc(warum)}</p><div class="reihe"><button class="knopf" type="submit">${L('Beginnen', 'Start')}</button>${zu}</div></form>`;
  const CODEHILFE = () => L('Den Zugangscode erzeugst du auf dateien.family-projekt.de nach der Anmeldung mit dem Hauptcode. Es darf derselbe sein wie für das Portemonnaie.', 'You create the access code at dateien.family-projekt.de after signing in with the main code. It may be the same as for the wallet.');
  const dazuHtml = (warum = '') => `<form class="felder" data-form="abg-zahl"><label>${L('Vier Ziffern vom anderen Gerät', 'Four digits from the other device')}<input class="feld abg-zahlfeld" name="z" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required></label>${namenFeld()}<p class="ftext">${L('Deine Getränke und deine Liste bleiben. Die vom anderen Gerät kommen dazu.', 'Your drinks and your list stay. Those from the other device are added.')}</p><p class="abg-fehler" role="alert">${esc(warum)}</p><div class="reihe"><button class="knopf" type="submit">${L('Verbinden', 'Connect')}</button>${zu}</div></form>`;
  /** Prüfzahl auf beiden Geräten vergleichen. */
  const vergleiche = (z) => new Promise((fertig) => { if (!offen()) { fertig(false); return; } zahlFrage = fertig; zeige('zahl', `<p class="ftext">${L('Steht auf dem anderen Gerät dieselbe Zahl?', 'Does the other device show the same number?')}</p><p class="abg-zahl" data-abg-pruef>${esc(z)}</p><div class="reihe"><button class="knopf" data-a="abg-gleich">${L('Ja, dieselbe', 'Yes, the same')}</button><button class="knopf hell" data-a="abg-ungleich">${L('Nein', 'No')}</button></div>`); });
  const antwort = (ja) => { const f = zahlFrage; zahlFrage = null; if (!f) return; if (ja) zeige('warten', `<p class="ftext" data-abg-warten>${L('Wird verbunden …', 'Connecting …')}</p>`); f(ja); };
  const eingeschaltet = () => { E.abgleich = true; app.einstSichern(); an = false; start(); };
  async function weiteres(nur) {
    zeige('einladen', '<p class="ftext" data-abg-warten>…</p>');
    try { const ok = await x.einladen(nur, (n) => { if (offen()) zeige('nummer', `<p class="ftext">${L('Auf dem anderen Gerät: Einstellungen › Sichern › „Mit anderen Geräten abgleichen“ › „Mit einem Gerät verbinden, das schon abgleicht“. Dort diese Zahl eingeben:', 'On the other device: Settings › Backup › “Sync with other devices” › “Connect to a device that already syncs”. Enter this number there:')}</p><p class="abg-zahl" data-abg-nummer>${esc(n)}</p><p class="ftext">${L('Sie gilt fünf Minuten.', 'It is valid for five minutes.')}</p><div class="reihe">${zu}</div>`); }, vergleiche); if (ok) { melde(L('Verbunden', 'Connected')); await jetzt(); } if (offen()) await auf(); }
    catch (f) { if (offen()) zeige('fehler', `<p class="abg-fehler" role="alert">${esc(fehlerSatz(f))}</p><div class="reihe"><button class="knopf" data-a="abg-weiteres">${L('Noch einmal', 'Try again')}</button>${zu}</div>`); }
  }
  const korbHtml = () => `<p class="ftext">${L('Auf einem anderen Gerät gelöscht, hier noch 30 Tage zurückzuholen:', 'Deleted on another device, can be brought back here for 30 days:')}</p><div class="eliste">${x.korb().map((r) => `<div class="ezeile"><span><b>${esc(r.name)}</b><small>${esc(zeit(r.zeit))}</small></span><button class="chip" data-a="abg-zurueck" data-uid="${esc(r.uid)}">${L('Zurückholen', 'Restore')}</button></div>`).join('')}</div><div class="reihe" style="margin-top:10px">${zu}</div>`;
  /** Mit QR-Code: eigene Geräte. Getränke und Liste kommen dazu, ersetzt wird nichts. */
  const qr = verbindenUi({ L, esc, Z, zeichne }, { sorte: 'kueche', titel: TITEL, kopf: () => `<h2 class="mit-frag">${I('geraete')}<span>${TITEL()}</span></h2>`, server: x.server, hallo: async () => ({ name: x.lage().liste?.name || geraetName(), buch: await x.kennzeichen() }), satz: fehlerSatz, zurueck: () => void auf(),
    tippen: () => { if (x.lage().liste) TUN['abg-weiteres'](); else void auf(); },
    wahlen: () => [...(x.lage().buch ? [['alles', L('Mein Gerät: alles', 'My device: everything')]] : []), ['liste', L('Nur die Einkaufsliste', 'Only the shopping list')]], wahlSatz: () => (x.lage().buch ? L('„Alles“ heißt: Einkaufsliste und Getränke. Gehört das Gerät jemand anderem, nimm „Nur die Einkaufsliste“.', '“Everything” means: shopping list and drinks. If the device belongs to someone else, take “Only the shopping list”.') : ''),
    geben: (id) => x.zugangGeben(id === 'alles' ? '' : 'liste'), gegeben: () => { void jetzt(); takt(); }, nehmSatz: (p, name) => fuelle(p.buch ? L('„{0}“ teilt mit diesem Gerät Einkaufsliste und Getränke. Deine bleiben, beides kommt zusammen.', '“{0}” shares its shopping list and drinks with this device. Yours stay, both are combined.') : L('„{0}“ teilt mit diesem Gerät die Einkaufsliste. Deine bleibt, beides kommt zusammen.', '“{0}” shares its shopping list with this device. Yours stays, both are combined.'), name),
    nehmen: async (p) => { await x.zugangNehmen(p, geraetName()); eingeschaltet(); },
    saetze: { frage: (name) => fuelle(L('Was soll „{0}“ bekommen?', 'What should “{0}” get?'), name), verschieden: () => L('Beide Geräte gleichen schon ab, aber nicht miteinander. Beende den Abgleich zuerst auf einem davon.', 'Both devices already sync, but not with each other. First end syncing on one of them.'), schon: (name) => fuelle(L('Mit „{0}“ ist dieses Gerät schon verbunden.', 'This device is already connected to “{0}”.'), name),
      neu: (hier, name) => (hier ? L('Beide Geräte sind neu. Richte zuerst dieses hier ein, dann zeig den QR-Code noch einmal.', 'Both devices are new. Set up this one first, then show the QR code again.') : fuelle(L('Beide Geräte sind neu. Richte zuerst „{0}“ ein, dann scanne noch einmal.', 'Both devices are new. Set up “{0}” first, then scan again.'), name)) } });
  const nichts = (f) => (b) => { void f(b); return false; };   /* die Fenster zeichnen selbst */
  Object.assign(TUN, {
    'abg-qr': nichts(() => qr.auf()), 'abg-neu': nichts(() => zeige('code', codeHtml(), CODEHILFE())), 'abg-dazu': nichts(() => zeige('dazu', dazuHtml())),
    'abg-weiteres': nichts(() => { if (!x.lage().buch) return weiteres('liste'); zeige('wahl', `<p class="ftext">${L('Was soll das andere Gerät bekommen?', 'What should the other device get?')}</p><div class="eliste">${zeile('abg-qr', 'qr', L('Mit QR-Code verbinden', 'Connect with QR code'), L('das andere Gerät scannt ihn', 'the other device scans it'))}${zeile('abg-alles', 'book', L('Einkaufsliste und Getränke', 'Shopping list and drinks'), L('dein eigenes anderes Gerät', 'your own other device'))}${zeile('abg-nur-liste', 'cart', L('Nur die Einkaufsliste', 'Only the shopping list'), L('zum Beispiel für jemanden zu Hause', 'for example for someone at home'))}</div><div class="reihe" style="margin-top:10px">${zu}</div>`); }),
    'abg-alles': nichts(() => weiteres()), 'abg-nur-liste': nichts(() => weiteres('liste')), 'abg-gleich': nichts(() => antwort(true)), 'abg-ungleich': nichts(() => antwort(false)),
    'abg-hier': nichts(() => jetzt({ buch: 'hier' })), 'abg-dort': nichts(() => jetzt({ buch: 'dort' })), 'abg-dieses': nichts(() => x.diesesBuch().catch(() => {})), 'abg-korb': nichts(() => zeige('korb', korbHtml())),
    'abg-zurueck': nichts(async (b) => { const r = await x.zurueck(b.dataset.uid); if (!r) return; const A = app.A(), g = r.alcohol === 'nein' ? { ...r, alcohol: false } : r; if (!app.getr(g.uid)) app.setzeA({ ...A, getraenke: [...A.getraenke, g] }); app.sichern(); if (x.korb().length) zeige('korb', korbHtml()); else await auf(); melde(fuelle(L('„{0}“ ist wieder da', '“{0}” is back'), g.name)); }),
    'abg-ende': nichts(() => zeige('ende', `<p class="ftext">${L('Getränke und Liste bleiben auf jedem Gerät.', 'Drinks and list stay on every device.')}</p><div class="reihe"><button class="knopf hell" data-a="abg-ende-hier">${L('Nur dieses Gerät abmelden', 'Sign off only this device')}</button>${x.lage().liste?.nurGast ? '' : `<button class="knopf rot" data-a="abg-ende-alle">${L('Für alle beenden', 'End for all')}</button>`}${zu}</div>`)),
    'abg-ende-hier': nichts(() => beenden(false)), 'abg-ende-alle': nichts(() => beenden(true)),
  });
  async function beenden(alle) { try { await x.beenden(alle); ende(); Z.fenster = null; melde(L('Abgleich beendet', 'Syncing ended')); } catch (f) { melde(fehlerSatz(f)); } }
  document.addEventListener('submit', async (ev) => {
    const f = ev.target.dataset?.form; if (f !== 'abg-code' && f !== 'abg-zahl') return; ev.preventDefault();
    const d = new FormData(ev.target), knopf = ev.target.querySelector('[type=submit]'), sag = ev.target.querySelector('.abg-fehler'); if (knopf.disabled) return; knopf.disabled = true; knopf.textContent = L('Einen Moment …', 'One moment …'); if (sag) sag.textContent = '';
    try { if (f === 'abg-code') { await x.beginnen(d.get('c'), d.get('n')); eingeschaltet(); await auf(); } else { const l = await x.beitreten(String(d.get('z')).trim(), d.get('n'), vergleiche); if (!l) { if (offen()) zeige('dazu', dazuHtml()); return; } eingeschaltet(); if (offen()) await auf(); melde(L('Verbunden', 'Connected')); } }
    catch (e) { if (offen()) { if (f === 'abg-code') zeige('code', codeHtml(fehlerSatz(e), d.get('c')), CODEHILFE()); else zeige('dazu', dazuHtml(fehlerSatz(e))); } }
  });

  return { auf, start, geaendert, vorWechsel: x.vorWechsel, geoeffnet: x.geoeffnet, umbenannt: x.umbenannt, lage: () => ({ ...x.lage(), stand: kurzStand(), schlecht: schlecht(), dreht }),
    /** Für „Rückgängig“ (`seit`: wann die Meldung kam): trägt danach ein, was seitdem von anderen Geräten kam (true = es war etwas dabei). Der alte Stand kann etwas älter sein als die Meldung: was bis zu fünf Sekunden davor kam, zählt mit, aber nur wo hier seitdem nichts geändert wurde. */
    nachtragen(seit) { const z0 = alsZustand(app.A()); let z = z0; for (const y of fremdes) if (y.zeit >= seit - 5000) z = nachtragen(z, y.vor, y.nach, false, y.zeit < seit); if (z === z0) return false; app.setzeA(inSammlung(app.A(), structuredClone(z))); return true; },
    /** Von Hand (⟳): sagt danach, was war. */
    async jetzt() { const l = await jetzt(), f = l?.liste ? l.liste.fehler : 'listeaus'; if (l?.buch?.frage && !$('.fenster .abg-frage')) await auf(); else if (f) melde(fehlerSatz(f)); else if (!offen()) { const n = Object.keys(E.ekNeu || {}).length; melde(n ? fuelle(L('Abgeglichen · {0} neu auf der Liste', 'Synced · {0} new on the list'), n) : L('Abgeglichen', 'Synced')); } } };
}
