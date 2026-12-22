// Seitenleiste nach links, rechts oder unten legen (Klaus 22.12.2026, Tab S6 quer: „längerer Druck auf den Knopf mit den 4 Pfeilen oder auf
// die Navi-Leiste, egal wohin … Navi-Leiste löst sich und ich kann sie hinlegen“ · „In meinem Mixarium braucht oben die Navi-Leiste nicht,
// nur unten, links und rechts.“). Gegenstück zu Mein Rezeptbuch (dort `rail-seite`, zusätzlich oben).
// Lädt erst bei Bedarf: beim ersten Druck auf die Leiste, beim Tipp auf den Pfeile-Knopf oder im Leerlauf am breiten Schirm – der Startweg
// am Handy (dort gibt es die Seitenleiste gar nicht) bleibt unberührt. Die Seite steht in den Einstellungen dieser App (E.navSeite).
//   Langdruck 450 ms auf die Leiste oder den Knopf (Maus am Knopf: sofort ab 8 px Zug) → die Leiste löst sich, ein Rahmen zeigt das
//   nächstgelegene Ziel, Loslassen rastet dort ein. Ein Tipp auf den Knopf öffnet ein kleines Menü mit den drei Zielen (Vorleser-tauglich).
export function navSeiteMit(h) {
  const { E, Z, L, I, esc, einstSichern, zeichne, breit, $ } = h;
  const SEITEN = [['l', 'left', () => L('Links', 'Left')], ['r', 'right', () => L('Rechts', 'Right')], ['u', 'up', () => L('Unten', 'Bottom')]];
  const seite = () => (['r', 'u'].includes(E.navSeite) ? E.navSeite : 'l');
  const nimm = (s) => { if (s === seite()) return false; if (s === 'l') delete E.navSeite; else E.navSeite = s; einstSichern(); return true; };
  /* das nächstgelegene Ziel zum Zeiger: unten, wenn die Unterkante näher ist als die Seiten */
  const zielVon = (x, y) => { const dl = x, dr = innerWidth - x, du = innerHeight - y; return du < Math.min(dl, dr) ? 'u' : dl <= dr ? 'l' : 'r'; };
  /* erst ein echter Zug wählt ein neues Ziel: ein Langdruck, der stehen bleibt, lässt die Leiste, wo sie ist */
  const zielVonZug = (z) => (Math.hypot(z.lx - z.x, z.ly - z.y) < 24 ? seite() : zielVon(z.lx, z.ly));

  /* ---------- Menü ---------- */
  function menueHtml() {
    if (!Z.navSeiteMenue) return '';
    return `<div class="nav-seite-menue" role="menu" aria-label="${esc(L('Leiste hinlegen', 'Place the bar'))}">${SEITEN.map(([s, i, n]) => `<button role="menuitemradio" aria-checked="${seite() === s}" data-a="nav-seite-setzen" data-seite="${s}" tabindex="-1">${I(i, s === 'u' ? 'dreh' : '')}<span>${esc(n())}</span>${seite() === s ? I('check', 'ns-haken') : ''}</button>`).join('')}</div>`;
  }
  /* Menü, Bibliothek und Drucken an der unteren Leiste: fest über ihr, ganz im Bild (die Zeile selbst scrollt waagrecht und schnitte sie ab) */
  function legen(el, anker, unten) {
    el.style.left = '0px'; el.style.top = '0px'; el.style.bottom = 'auto'; el.style.maxHeight = '';
    const a = anker.getBoundingClientRect(), n = $('.mx .nav').getBoundingClientRect(), k = $('.mx .kopf'), oben = (k ? k.getBoundingClientRect().bottom : 0) + 8;
    const platz = unten ? n.top - 6 - oben : innerHeight - a.bottom - 8;
    el.style.maxHeight = Math.max(120, Math.round(platz)) + 'px';
    const r0 = el.getBoundingClientRect(), w = r0.width, hh = Math.min(r0.height, platz);
    const x = Math.min(innerWidth - w - 8, Math.max(8, seite() === 'r' && !unten ? a.right - w : a.left)), y = unten ? n.top - 6 - hh : a.bottom + 4;
    el.style.left = Math.round(x - r0.left) + 'px'; el.style.top = Math.round(y - r0.top) + 'px';
  }
  function nachZeichnen() {
    const m = $('.nav-seite-menue'), knopf = $('.mx .nav .nav-seite');
    if (m && knopf) { legen(m, knopf, seite() === 'u'); if (Z.navSeiteFokus) { Z.navSeiteFokus = false; (m.querySelector('[aria-checked="true"]') || m.querySelector('button')).focus(); } }
    if (seite() === 'u' && breit()) for (const [kopf, inhalt] of [['.bib-kopf', '.bib-inhalt'], ['.dr-kopf', '.dr-inhalt']]) { const i = $('.mx .nav ' + inhalt), kk = $('.mx .nav ' + kopf); if (i && kk) legen(i, kk, true); }
  }
  function menueAuf(auf = !Z.navSeiteMenue) { Z.navSeiteMenue = auf; Z.navSeiteFokus = auf; zeichne(); }
  function setzen(s) { Z.navSeiteMenue = false; nimm(s); zeichne(); const k = $('.mx .nav .nav-seite'); if (k) k.focus(); }
  document.addEventListener('keydown', (ev) => {
    const m = ev.target.closest?.('.nav-seite-menue'); if (!m) return;
    const k = [...m.querySelectorAll('button')], i = k.indexOf(ev.target);
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); k[(i + (ev.key === 'ArrowDown' ? 1 : k.length - 1)) % k.length].focus(); }
    else if (ev.key === 'Home' || ev.key === 'End') { ev.preventDefault(); k[ev.key === 'Home' ? 0 : k.length - 1].focus(); }
    else if (ev.key === 'Tab') { Z.navSeiteMenue = false; zeichne(); }
  });

  /* ---------- Langdruck und Ziehen ---------- */
  let zug = null, gezogen = 0;
  const zielZeigen = (s) => { let z = document.getElementById('nav-ziel'); if (!z) { z = document.createElement('div'); z.id = 'nav-ziel'; z.setAttribute('aria-hidden', 'true'); $('.mx').appendChild(z); } z.className = `nav-ziel ${s}${E.navZu ? ' zu' : ''}`; };
  const an = () => { if (!zug || zug.weit) return; zug.weit = true; document.body.classList.add('nav-zieht'); const n = $('.mx .nav'); if (n) n.classList.add('loest'); zielZeigen(zielVonZug(zug)); try { navigator.vibrate?.(15); } catch { /* ohne Brummen */ } };
  function druck(ev) {
    if (!breit() || ev.button > 0) return;
    zug = { x: ev.clientX, y: ev.clientY, lx: ev.clientX, ly: ev.clientY, id: ev.pointerId, knopf: !!ev.target.closest('.nav-seite'), maus: ev.pointerType === 'mouse', weit: false, uhr: setTimeout(an, 450) };
  }
  document.addEventListener('pointermove', (ev) => {
    if (!zug || ev.pointerId !== zug.id) return; zug.lx = ev.clientX; zug.ly = ev.clientY;
    if (!zug.weit) { if (Math.hypot(ev.clientX - zug.x, ev.clientY - zug.y) < 8) return; if (zug.knopf && zug.maus) an(); else { clearTimeout(zug.uhr); zug = null; return; } }
    zielZeigen(zielVonZug(zug));
  });
  /* Mit dem Finger: ist die Leiste gelöst, scrollt ein Wisch nicht mehr die Leiste (sonst bräche der Browser den Zug mit pointercancel ab) */
  document.addEventListener('touchmove', (ev) => { if (zug && zug.weit) ev.preventDefault(); }, { passive: false });
  const los = (ev) => {
    if (!zug || ev.pointerId !== zug.id) return; const z = zug; zug = null; clearTimeout(z.uhr); if (!z.weit) return;
    gezogen = Date.now(); document.body.classList.remove('nav-zieht'); document.getElementById('nav-ziel')?.remove(); $('.mx .nav')?.classList.remove('loest');
    Z.navSeiteMenue = false; nimm(zielVonZug(z)); zeichne();
  };
  document.addEventListener('pointerup', los); document.addEventListener('pointercancel', los);
  /* das Loslassen nach dem Ziehen ist kein Tipp: weder Navi-Punkt noch Knopf */
  document.addEventListener('click', (ev) => { if (Date.now() - gezogen < 450) { ev.preventDefault(); ev.stopPropagation(); } }, true);
  document.addEventListener('contextmenu', (ev) => { if (breit() && ev.target.closest?.('.mx .nav')) ev.preventDefault(); });

  return { druck, menueHtml, menueAuf, setzen, nachZeichnen, seite };
}
