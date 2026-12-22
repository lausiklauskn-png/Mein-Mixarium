// Probe im echten Browser (Klaus 22.12.2026, Tab S6 quer 2000 × 1200 und Handy, PWA 10.0.0-vor81 → vor82):
//  Z · Navi-Zahlen mittig: die Tinte der Ziffer hat oben und unten gleich viel Luft (±1 px), nichts abgeschnitten –
//      Seitenleiste breit und eingeklappt, unten, fliegende Leiste; auch mit Schriftgröße der Pille ×1,3 (Androids textZoom).
//  K · Detail-Kopf: der Titel schneidet das Bild nie, kein Wort läuft über, keine Silbentrennung, die Aktionen sind ganz zu sehen –
//      1280 × 800 und 2000 × 1200, Leiste eingeklappt / Vorgabe / weit, Schriftgröße 100 / 120 / 140 %, mit Liste und im Vollbild.
//  S · Seitenleiste nach links, rechts und unten legen: Tipp auf den Pfeile-Knopf (Menü), Langdruck mit dem Finger (CDP) und mit der Maus,
//      nach Neuladen bleibt sie, nichts läuft quer bei 1000 / 1280 / 2000 px, Bibliothek und Drucken ganz sichtbar, Inhalt nicht verdeckt;
//      unter 1000 px (Handy, Tablet-Teilansicht) bleibt die fliegende Leiste.
// Aufruf: node tests/smoke_neu_navi_seiten.mjs   (NUR=Z,K,S – S einzeln: SM Menü, SF Finger, SX Maus, SL Lagen, SU unten, SG Streichen, ST Teilansicht · am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const NUR = (process.env.NUR || 'Z,K,S').split(',');
const TYP = { '.svg': 'image/svg+xml', '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
let beendet = false;
const ende = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });

async function seite({ breite = 1280, hoehe = 800, finger = false, dsf = 1, kontext = null } = {}) {
  const k = kontext || await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: hoehe }, deviceScaleFactor: dsf, serviceWorkers: 'block', hasTouch: finger });
  const p = await k.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(600);
  return p;
}
const setze = (p, f) => p.evaluate(`(() => { const E = window.__mixarium.einstellungen, Z = window.__mixarium.zustand; (${f})(E, Z); window.__mixarium.zeichne(); })()`).then(() => warte(250));

/* ---------- Z · Tinte der Zahl ausmessen ---------- */
/* Die Pille bekommt für die Messung eine eigene Farbe (Magenta, schwarze Ziffer) und eckige Ränder – das ändert nichts an der Lage
   der Ziffer, trennt aber Tinte, Pille und Umgebung sicher. Gemessen wird im Bildschirmfoto der Pille (deviceScaleFactor 2). */
async function tinte(p, sel, zoom = 1) {
  const box = await p.evaluate(([sel, zoom]) => {
    const z = [...document.querySelectorAll(sel)].find((e) => e.offsetParent && /\d/.test(e.textContent)); if (!z) return null;
    if (zoom !== 1) z.style.fontSize = (parseFloat(getComputedStyle(z).fontSize) * zoom) + 'px';
    z.style.setProperty('background', '#ff00ff', 'important'); z.style.setProperty('color', '#000', 'important'); z.style.setProperty('border-radius', '0', 'important'); z.style.setProperty('box-shadow', 'none', 'important');
    const r = z.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, text: z.textContent.trim() };
  }, [sel, zoom]);
  if (!box) return null;
  const png = await p.screenshot({ clip: { x: Math.floor(box.x) - 2, y: Math.floor(box.y) - 2, width: Math.ceil(box.w) + 4, height: Math.ceil(box.h) + 4 } });
  const m = await p.evaluate(async ([b64, box]) => {
    const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
    const c = new OffscreenCanvas(bm.width, bm.height), x = c.getContext('2d'); x.drawImage(bm, 0, 0); const d = x.getImageData(0, 0, bm.width, bm.height).data;
    const s = bm.width / (Math.ceil(box.w) + 4), ox = (box.x - (Math.floor(box.x) - 2)) * s, oy = (box.y - (Math.floor(box.y) - 2)) * s;
    const px = (i, j) => { const o = (j * bm.width + i) * 4; return [d[o], d[o + 1], d[o + 2]]; };
    /* Pillen-Bereich: Magenta (R und B hoch, G niedrig) – Zeilen und Spalten, die ganz innen liegen */
    const y0 = Math.ceil(oy), y1 = Math.floor(oy + box.h * s) - 1, x0 = Math.ceil(ox), x1 = Math.floor(ox + box.w * s) - 1;
    let oben = null, unten = null, links = null, rechts = null, ausserhalb = 0;
    for (let j = 0; j < bm.height; j++) for (let i = 0; i < bm.width; i++) { const [r, g, bl] = px(i, j); const ink = r < 150 && bl < 150 && g < 150;
      const innen = j >= y0 && j <= y1 && i >= x0 && i <= x1;
      if (ink && innen) { oben = oben == null ? j : Math.min(oben, j); unten = unten == null ? j : Math.max(unten, j); links = links == null ? i : Math.min(links, i); rechts = rechts == null ? i : Math.max(rechts, i); }
      /* Tinte, die außerhalb der Pille unmittelbar an ihrem Rand liegt, wäre eine abgeschnittene bzw. herausragende Ziffer */
      if (ink && !innen && i >= x0 && i <= x1 && (j === y0 - 1 || j === y1 + 1)) { const [r2, g2, b2] = px(i, j < y0 ? y0 : y1); if (r2 > 150 && b2 > 150 && g2 < 120) ausserhalb++; } }
    if (oben == null) return { leer: true };
    return { luftOben: (oben - y0) / s, luftUnten: (y1 - unten) / s, luftLinks: (links - x0) / s, luftRechts: (x1 - rechts) / s, ausserhalb, hoehe: box.h };
  }, [png.toString('base64'), box]);
  return { ...m, text: box.text };
}
const mittig = (t) => t && !t.leer && Math.abs(t.luftOben - t.luftUnten) <= 1 && t.luftOben >= 1 && t.luftUnten >= 1 && t.luftLinks >= 0.5 && t.luftRechts >= 0.5;
const fmt = (t) => t ? JSON.stringify(Object.fromEntries(Object.entries(t).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 10) / 10 : v]))) : 'keine Zahl';

/* ---------- K · Detail-Kopf ---------- */
const LANG = 'Heißer Ingwer-Zitronen-Trunk (Kill the Cold)';
const KOPF = `(() => {
  const d = document.querySelector('.mx .detail'), h = document.querySelector('.mx .detail-kopf h2'); if (!d || !h) return null;
  const R = (r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });
  const rg = document.createRange(); rg.selectNodeContents(h); const zeilen = [...rg.getClientRects()].map(R).filter((r) => r.r - r.l > 1);
  /* das Bild: der sichtbare Inhalt der .foto (object-fit: contain) oder der Platzhalter */
  const f = document.querySelector('.mx .detail-kopf .held .foto, .mx .detail-kopf .held svg.platzbild'); let bild = null;
  if (f) { const r = f.getBoundingClientRect(); if (f.tagName === 'IMG' && f.naturalWidth) { const k = Math.min(r.width / f.naturalWidth, r.height / f.naturalHeight), w = f.naturalWidth * k, hh = f.naturalHeight * k; bild = { l: r.left + (r.width - w) / 2, t: r.top + (r.height - hh) / 2, r: r.left + (r.width + w) / 2, b: r.top + (r.height + hh) / 2 }; } else bild = R(r); }
  const schneidet = bild && zeilen.some((z) => z.l < bild.r - 1 && z.r > bild.l + 1 && z.t < bild.b - 1 && z.b > bild.t + 1);
  const dr = d.getBoundingClientRect();
  const se = document.querySelector('.mx .detail-kopf .seite').getBoundingClientRect(), rand = { l: Math.max(dr.left, se.left), r: Math.min(dr.right, se.right) };
  const knoepfe = [...document.querySelectorAll('.mx .detail-kopf .rz-aktion > *, .mx .detail-kopf .rz-aktion button, .mx .detail-kopf .rz-aktion small, .mx .detail-kopf .rz-aktion .portion *')].filter((e) => e.offsetParent || e.getClientRects().length);
  const abgeschnitten = knoepfe.filter((e) => { const r = e.getBoundingClientRect(); return r.left < rand.l - 1 || r.right > rand.r + 1 || e.scrollWidth > e.clientWidth + 1; }).map((e) => (e.textContent || e.className).trim().slice(0, 20));
  if (knoepfe.length < 6) abgeschnitten.push('Selbst-Riegel: nur ' + knoepfe.length + ' Elemente der Aktionszeile gefunden');
  const kinder = [...document.querySelectorAll('.mx .detail-kopf .rz-aktion > *')].filter((e) => e.getClientRects().length), reihen = new Set(kinder.map((e) => Math.round(e.getBoundingClientRect().top / 4))).size;
  const zweizeilig = [...document.querySelectorAll('.mx .detail-kopf .rz-aktion small, .mx .detail-kopf .rz-aktion .portion .pzahl, .mx .detail-kopf .rz-aktion .portion output')].filter((e) => e.getClientRects().length > 1 || e.getBoundingClientRect().height > parseFloat(getComputedStyle(e).fontSize) * 1.9).map((e) => e.textContent.trim());
  if (reihen > 2) abgeschnitten.push('Aktionszeile in ' + reihen + ' Reihen'); if (zweizeilig.length) abgeschnitten.push('umgebrochen: ' + zweizeilig.join('/'));
  const cs = getComputedStyle(h);
  return { schneidet: !!schneidet, bild: !!bild, zeilen: zeilen.length, ueber: h.scrollWidth > h.clientWidth + 1, trennt: cs.hyphens === 'auto' || cs.webkitHyphens === 'auto', schrift: parseFloat(cs.fontSize), spalte: Math.round(dr.width), abgeschnitten, quer: document.documentElement.scrollWidth > innerWidth + 1 };
})()`;

try {
  if (NUR.includes('Z')) {
    console.log('Z · Navi-Zahlen mittig (Tinte im Bildschirmfoto, deviceScaleFactor 2)');
    for (const [b, h, art] of [[1280, 800, 'breit'], [2000, 1200, 'breit'], [412, 860, 'handy']]) {
      const p = await seite({ breite: b, hoehe: h, dsf: 2 });
      const faelle = art === 'handy'
        ? [['fliegende Leiste', async () => { await setze(p, '(E, Z) => { Z.flAuf = true; Z.flPos = false; }'); }, '.mx .fl-knoepfe .nzahl']]
        : [['Seitenleiste offen', async () => setze(p, '(E) => { E.navZu = false; E.navSeite = "l"; }'), '.mx .nav .nzahl'],
           ['Seitenleiste eingeklappt', async () => setze(p, '(E) => { E.navZu = true; E.navSeite = "l"; }'), '.mx .nav .nzahl'],
           ['Leiste unten', async () => setze(p, '(E) => { E.navZu = false; E.navSeite = "u"; }'), '.mx .nav .nzahl'],
           ['Leiste unten eingeklappt', async () => setze(p, '(E) => { E.navZu = true; E.navSeite = "u"; }'), '.mx .nav .nzahl']];
      for (const [name, vor, sel] of faelle) for (const zoom of [1, 1.3]) {
        await vor(); const t = await tinte(p, sel, zoom);
        ok(mittig(t), `Z · ${b} px, ${name}${zoom !== 1 ? ', Schrift der Pille ×1,3' : ''}: Ziffer mittig, nichts abgeschnitten`, fmt(t));
        const lage = await p.evaluate((sel) => { const z = [...document.querySelectorAll(sel)].find((e) => e.offsetParent && /\d/.test(e.textContent)); const s = z.parentElement.querySelector('svg.ico, svg'); const a = z.getBoundingClientRect(), c = s.getBoundingClientRect();
          let e = z.parentElement, clip = { l: -1e9, t: -1e9, r: 1e9, b: 1e9 }; while (e && !e.classList.contains('mx')) { const o = getComputedStyle(e); if (o.overflowX !== 'visible' || o.overflowY !== 'visible') { const bb = e.getBoundingClientRect(); clip = { l: Math.max(clip.l, bb.left), t: Math.max(clip.t, bb.top), r: Math.min(clip.r, bb.right), b: Math.min(clip.b, bb.bottom) }; } e = e.parentElement; }
          return { aufSymbol: a.left < c.right - 0.5 && a.right > c.left + 0.5 && a.top < c.bottom - 0.5 && a.bottom > c.top + 0.5, beschnitten: a.left < clip.l - 0.5 || a.right > clip.r + 0.5 || a.top < clip.t - 0.5 || a.bottom > clip.b + 0.5 }; }, sel);
        ok(!lage.aufSymbol && !lage.beschnitten, `Z · ${b} px, ${name}${zoom !== 1 ? ', ×1,3' : ''}: die Pille liegt nicht auf dem Symbol, kein Rahmen schneidet sie ab`, JSON.stringify(lage));
      }
      ok(!p.fehler.length, `Z · ${b} px: keine Fehler auf der Seite`, p.fehler.join(' | '));
      await p.context().close();
    }
  }

  if (NUR.includes('K')) {
    console.log('K · Detail-Kopf: Titel nie über dem Bild, Aktionen ganz zu sehen');
    for (const [b, h] of [[1280, 800], [2000, 1200]]) {
      const p = await seite({ breite: b, hoehe: h });
      await p.click('.mx .karte'); await warte(500);
      await p.evaluate((n) => { const A = window.__mixarium.sammlung, Z = window.__mixarium.zustand; const r = A.getraenke.find((x) => x.uid === Z.uid); r.name = n; }, LANG);
      const roh = [];
      for (const leiste of ['zu', 'vorgabe', 'weit']) for (const schrift of [100, 120, 140]) for (const fokus of [false, true]) {
        await setze(p, `(E, Z) => { E.navSeite = 'l'; E.navZu = ${leiste === 'zu'}; ${leiste === 'weit' ? 'E.navBreite = 99999;' : 'delete E.navBreite;'} E.schrift = ${schrift}; Z.fokus = ${fokus}; Z.bildWerk = false; }`);
        await warte(150);
        const m = await p.evaluate(KOPF); const name = `${b}×${h}, Leiste ${leiste}, Schrift ${schrift} %, ${fokus ? 'Vollbild' : 'mit Liste'}`;
        roh.push(name);
        ok(m && m.bild, `K · ${name}: Selbst-Riegel – Titel und Bild sind da`, JSON.stringify(m));
        ok(m && !m.schneidet, `K · ${name}: der Titel schneidet das Bild nicht`, JSON.stringify(m));
        ok(m && !m.ueber && !m.trennt, `K · ${name}: kein Wort läuft über, keine Silbentrennung`, JSON.stringify(m));
        ok(m && !m.abgeschnitten.length && !m.quer, `K · ${name}: Aktionen und Portionen ganz zu sehen, nichts läuft quer`, JSON.stringify(m));
      }
      ok(!p.fehler.length, `K · ${b} px: keine Fehler auf der Seite`, p.fehler.join(' | '));
      await p.context().close();
    }
  }

  if (NUR.some((n) => n[0] === 'S')) {
    const teil = (k) => NUR.includes('S') || NUR.includes(k); let l;
    console.log('S · Seitenleiste nach links, rechts, unten');
    const lage = (p) => p.evaluate(() => {
      const n = document.querySelector('.mx .nav'), h = document.querySelector('.mx .haupt'); if (!n || !h) return null;
      const a = n.getBoundingClientRect(), b = h.getBoundingClientRect();
      const ueber = !(a.right <= b.left + 1 || a.left >= b.right - 1 || a.bottom <= b.top + 1 || a.top >= b.bottom - 1);
      const seite = a.top > innerHeight / 2 ? 'u' : a.left > innerWidth / 2 ? 'r' : 'l';
      const knopf = n.querySelector('.nav-seite');
      /* unten heißt: die Leiste geht über die ganze Breite, der Inhalt darüber auch; links/rechts: Leiste und Inhalt stoßen aneinander */
      const form = seite === 'u' ? a.width >= innerWidth - 2 && b.width >= innerWidth - 2 && b.bottom <= a.top + 1 : Math.abs(seite === 'l' ? b.left - a.right : a.left - b.right) <= 2 && a.height >= innerHeight / 2;
      return { seite, form, ueber, quer: document.documentElement.scrollWidth > innerWidth + 1 || document.querySelector('.mx').scrollWidth > innerWidth + 1, nav: [Math.round(a.left), Math.round(a.top), Math.round(a.width), Math.round(a.height)], knopf: !!(knopf && knopf.offsetParent), gemerkt: window.__mixarium.einstellungen.navSeite || 'l' };
    });

    /* 1 · Tipp auf den Pfeile-Knopf öffnet ein Menü mit drei Zielen; die Wahl gilt und bleibt nach dem Neuladen */
    if (teil('SM')) {
    const p = await seite({ breite: 1280, hoehe: 800 });
    await setze(p, '(E) => { E.navZu = false; delete E.navSeite; }');
    l = await lage(p);
    ok(l && l.seite === 'l' && l.knopf, 'S · Vorgabe: links, mit dem Pfeile-Knopf oben in der Leiste', JSON.stringify(l));
    const menue = async () => { await p.click('.mx .nav .nav-seite'); await warte(250); return p.evaluate(() => { const m = document.querySelector('[role=menu].nav-seite-menue'); if (!m || !m.getClientRects().length) return null; const r = m.getBoundingClientRect(); return { ziele: [...m.querySelectorAll('[role=menuitemradio]')].map((b) => [b.dataset.seite, b.getAttribute('aria-checked')]), ganz: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }); };
    let m = await menue();
    ok(m && m.ziele.map((z) => z[0]).join() === 'l,r,u', 'S · Tipp auf den Knopf: Menü mit Links, Rechts, Unten (kein Oben)', JSON.stringify(m));
    ok(m && m.ziele.find((z) => z[0] === 'l')?.[1] === 'true' && m.ganz, 'S · die jetzige Seite ist angehakt, das Menü steht ganz im Bild', JSON.stringify(m));
    for (const s of ['r', 'u', 'l', 'r']) {
      if (!(await p.$('[role=menu].nav-seite-menue'))) await menue();
      await p.click(`.nav-seite-menue [data-seite="${s}"]`); await warte(300); l = await lage(p);
      ok(l && l.seite === s && l.form && l.gemerkt === s && !l.ueber && !l.quer, `S · Menü → ${s}: die Leiste liegt dort, verdeckt nichts, nichts läuft quer`, JSON.stringify(l));
    }
    ok(!(await p.$('[role=menu].nav-seite-menue')), 'S · nach der Wahl ist das Menü zu');
    await warte(400);
    await p.reload(); await p.waitForSelector('.karte'); await warte(600); l = await lage(p);
    ok(l && l.seite === 'r', 'S · nach dem Neuladen bleibt sie rechts', JSON.stringify(l));
    ok(!p.fehler.length, 'S · Menü: keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
    }

    /* 2 · Langdruck mit dem Finger (CDP) auf die Leiste, ziehen, loslassen – jede Seite */
    if (teil('SF')) {
    const f = await seite({ breite: 1280, hoehe: 800, finger: true });
    await setze(f, '(E) => { E.navZu = false; E.navSeite = "l"; }');
    const cdp = await f.context().newCDPSession(f);
    const fingerZug = async (von, nach) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: von.x, y: von.y }] }); await warte(600);
      const vorschau = await f.evaluate(() => { const z = document.getElementById('nav-ziel'); return z ? z.className : null; });
      for (let i = 1; i <= 12; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: von.x + (nach.x - von.x) * i / 12, y: von.y + (nach.y - von.y) * i / 12 }] }), await warte(16);
      const vorschau2 = await f.evaluate(() => { const z = document.getElementById('nav-ziel'); return z ? z.className : null; });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await warte(500);
      return [vorschau, vorschau2];
    };
    const mitteVon = (sel) => f.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }, sel);
    const vor = await f.evaluate(() => window.__mixarium.zustand.view);
    let z = await fingerZug(await mitteVon('.mx .nav button[data-go="einkauf"]'), { x: 1240, y: 400 });
    l = await lage(f);
    ok(z[0] && /nav-ziel/.test(z[0]), 'S · Finger: nach dem Langdruck löst sich die Leiste (Vorschau des Ablageziels)', JSON.stringify(z));
    ok(z[1] && /\br\b/.test(z[1]), 'S · Finger: die Vorschau folgt dem Finger nach rechts', JSON.stringify(z));
    ok(l && l.seite === 'r' && l.gemerkt === 'r', 'S · Finger: Loslassen rechts → die Leiste rastet rechts ein', JSON.stringify(l));
    ok((await f.evaluate(() => window.__mixarium.zustand.view)) === vor, 'S · Finger: der Langdruck auf „Einkaufen“ hat nicht nebenbei die Ansicht gewechselt');
    z = await fingerZug(await mitteVon('.mx .nav .nav-seite'), { x: 640, y: 780 }); l = await lage(f);
    ok(l && l.seite === 'u' && !l.ueber, 'S · Finger: Langdruck auf den Pfeile-Knopf, nach unten → unten, verdeckt nichts', JSON.stringify(l));
    z = await fingerZug(await mitteVon('.mx .nav button[data-go="labor"]'), { x: 30, y: 400 }); l = await lage(f);
    ok(l && l.seite === 'l', 'S · Finger: aus der unteren Leiste nach links → links', JSON.stringify(l));
    const kurz = await mitteVon('.mx .nav button[data-go="einkauf"]');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [kurz] }); await warte(80); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await warte(500);
    l = await lage(f);
    ok(l && l.seite === 'l' && (await f.evaluate(() => window.__mixarium.zustand.view)) === 'einkauf', 'S · Finger: ein kurzer Tipp löst nichts, er öffnet „Einkaufen“', JSON.stringify(l));
    const still = await mitteVon('.mx .nav button[data-go="karte"]');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [still] }); await warte(700); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await warte(500);
    l = await lage(f);
    ok(l && l.seite === 'l' && (await f.evaluate(() => window.__mixarium.zustand.view)) === 'einkauf', 'S · Finger: Langdruck ohne Zug – die Leiste bleibt liegen, und „Karten“ öffnet sich nicht nebenbei', JSON.stringify(l));
    ok(!f.fehler.length, 'S · Finger: keine Fehler auf der Seite', f.fehler.join(' | '));
    await f.context().close();
    }

    /* 3 · Maus: am Pfeile-Knopf sofort ziehen; Langdruck auf einen Navi-Eintrag */
    if (teil('SX')) {
    const mm = await seite({ breite: 1280, hoehe: 800 });
    await setze(mm, '(E) => { E.navZu = false; E.navSeite = "l"; }');
    const kn = await mm.evaluate(() => { const r = document.querySelector('.mx .nav .nav-seite').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await mm.mouse.move(kn.x, kn.y); await mm.mouse.down(); for (let i = 1; i <= 10; i++) { await mm.mouse.move(kn.x + (1250 - kn.x) * i / 10, kn.y + (300 - kn.y) * i / 10); await warte(16); }
    const mv = await mm.evaluate(() => document.getElementById('nav-ziel')?.className || null);
    await mm.mouse.up(); await warte(400); l = await lage(mm);
    ok(mv && /\br\b/.test(mv) && l.seite === 'r', 'S · Maus: am Pfeile-Knopf ziehen → Vorschau rechts, rastet rechts ein', `${mv} ${JSON.stringify(l)}`);
    const ein = await mm.evaluate(() => { const r = document.querySelector('.mx .nav button[data-go="karte"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await mm.mouse.move(ein.x, ein.y); await mm.mouse.down(); await warte(600); for (let i = 1; i <= 10; i++) { await mm.mouse.move(ein.x + (640 - ein.x) * i / 10, ein.y + (790 - ein.y) * i / 10); await warte(16); }
    await mm.mouse.up(); await warte(400); l = await lage(mm);
    ok(l.seite === 'u' && (await mm.evaluate(() => window.__mixarium.zustand.view)) !== 'karte', 'S · Maus: Langdruck auf „Karten“, nach unten → unten, ohne die Ansicht zu wechseln', JSON.stringify(l));
    ok(!mm.fehler.length, 'S · Maus: keine Fehler auf der Seite', mm.fehler.join(' | '));
    await mm.context().close();
    }

    /* 4 · jede Seite bei 1000 / 1280 / 2000 px: nichts quer, nichts verdeckt, Bibliothek und Drucken ganz sichtbar */
    if (teil('SL')) for (const [b, h] of [[1000, 700], [1280, 800], [2000, 1200]]) {
      const q = await seite({ breite: b, hoehe: h });
      for (const s of ['l', 'r', 'u']) for (const zu of [false, true]) {
        await setze(q, `(E, Z) => { E.navSeite = '${s}'; E.navZu = ${zu}; Z.bibAuf = false; Z.druckAuf = false; }`);
        l = await lage(q);
        ok(l && l.seite === s && l.form && !l.ueber && !l.quer, `S · ${b} px, ${s}${zu ? ', eingeklappt' : ''}: Leiste dort, Inhalt nicht verdeckt, nichts quer`, JSON.stringify(l));
        for (const [knopf, inhalt] of [['bib-auf', '.bib-inhalt'], ['druck-auf', '.dr-inhalt']]) {
          await q.click(`.mx .nav [data-a="${knopf}"]`); await warte(300);
          const g = await q.evaluate((sel) => { const e = document.querySelector('.mx .nav ' + sel); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); const k = [...e.querySelectorAll('button')].filter((x) => x.getClientRects().length);
            const sicht = (x, y) => { const t = document.elementFromPoint(x, y); return !!(t && e.contains(t)); };
            return { ganz: r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, knoepfe: k.length, oben: k.every((x) => { const rr = x.getBoundingClientRect(); return sicht(rr.left + rr.width / 2, rr.top + Math.min(rr.height / 2, 10)); }), quer: document.documentElement.scrollWidth > innerWidth + 1 }; }, inhalt);
          ok(g && g.ganz && g.knoepfe > 0 && g.oben && !g.quer, `S · ${b} px, ${s}${zu ? ', eingeklappt' : ''}: ${knopf === 'bib-auf' ? 'Bibliothek' : 'Drucken'} klappt auf und ist ganz zu sehen`, JSON.stringify(g));
          await setze(q, '(E, Z) => { Z.bibAuf = false; Z.druckAuf = false; }');
        }
      }
      ok(!q.fehler.length, `S · ${b} px: keine Fehler auf der Seite`, q.fehler.join(' | '));
      await q.context().close();
    }

    /* 5 · unten: eine Zeile, waagrecht scrollbar, wenn sie nicht passt; der Inhalt endet über ihr */
    if (teil('SU')) {
    const u = await seite({ breite: 1000, hoehe: 700 });
    await setze(u, '(E) => { E.navSeite = "u"; E.navZu = false; E.schrift = 100; }');
    const zeile = await u.evaluate(() => { const n = document.querySelector('.mx .nav'), k = [...n.querySelectorAll('button[data-go]')].filter((b) => b.offsetParent); const tops = new Set(k.map((b) => Math.round(b.getBoundingClientRect().top)));
      const sc = [n, ...n.querySelectorAll('*')].find((e) => ['auto', 'scroll'].includes(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 2);
      return { reihen: tops.size, namen: k.every((b) => [...b.querySelectorAll('span')].some((s) => !s.classList.contains('nzahl') && s.offsetParent && s.textContent.trim())), scroll: !!sc, hoch: Math.round(n.getBoundingClientRect().height) }; });
    ok(zeile.reihen === 1 && zeile.namen && zeile.hoch <= 90, 'S · unten: eine Zeile, Symbol und Name, flach', JSON.stringify(zeile));
    await setze(u, '(E) => { E.navZu = true; }');
    const zz = await u.evaluate(() => { const k = [...document.querySelectorAll('.mx .nav button[data-go]')].filter((b) => b.offsetParent); return { nurSymbol: k.every((b) => ![...b.querySelectorAll('span')].some((s) => !s.classList.contains('nzahl') && s.offsetParent && s.textContent.trim())), name: k.every((b) => b.getAttribute('aria-label')) }; });
    ok(zz.nurSymbol && zz.name, 'S · unten eingeklappt: nur Symbole, jedes mit Namen für den Vorleser', JSON.stringify(zz));
    await setze(u, '(E) => { E.navZu = false; }');
    await u.setViewportSize({ width: 1000, height: 700 }); await u.evaluate(() => { document.querySelector('.mx .nav').style.setProperty('--test-schmal', '1'); });
    await setze(u, '(E) => { E.schrift = 100; }');
    const passt = await u.evaluate(() => { const n = document.querySelector('.mx .nav'); n.style.fontSize = '24px'; n.querySelectorAll('button').forEach((b) => { b.style.fontSize = '24px'; }); const sc = [n, ...n.querySelectorAll('*')].find((e) => ['auto', 'scroll'].includes(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 2); return { scroll: !!sc, quer: document.documentElement.scrollWidth > innerWidth + 1 }; });
    ok(passt.scroll && !passt.quer, 'S · unten: passt die Zeile nicht, scrollt sie waagrecht – die Seite läuft nicht quer', JSON.stringify(passt));
    ok(!u.fehler.length, 'S · unten: keine Fehler auf der Seite', u.fehler.join(' | '));
    await u.context().close();
    }

    /* 7 · Griff wie in der Familienakte (Klaus 22.12.2026, Runde 4b; ersetzt „ein Strich über den Griff öffnet“ aus vor82): unter 1000 px öffnet ein Tipp,
       Ziehen ab 6 px verschiebt den Griff am Rand entlang (gemerkt, angedockt am Werksplatz), Maus-Nähe und Berührung machen ihn ≈ 1,5× größer, eine
       Fangzone von 44 px greift nur, wo nichts Bedienbares liegt; der Wisch vom Rand herein öffnet weiter, Scrollen daneben nicht, Langdruck setzt frei. */
    if (teil('SG')) for (const [b, h] of [[412, 860], [800, 1000]]) {
      const g = await seite({ breite: b, hoehe: h, finger: true }); const c = await g.context().newCDPSession(g);
      const zug = async (pkte, halt = 0, nachher = 700) => { await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pkte[0]] }); if (halt) await warte(halt);
        for (const q of pkte.slice(1)) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [q] }); await warte(16); }
        await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await warte(nachher); };
      const linie = (x0, y0, x1, y1, n = 10) => Array.from({ length: n + 1 }, (_, i) => ({ x: Math.round(x0 + (x1 - x0) * i / n), y: Math.round(y0 + (y1 - y0) * i / n) }));
      const griff = () => g.evaluate(() => { const e = document.querySelector('.mx .fl-griff'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), l: Math.round(r.left), w: r.width, h: r.height }; });
      const auf = () => g.evaluate(() => !!document.querySelector('.mx .fl-knoepfe'));
      const zu = async (oben = 64) => { await setze(g, `(E, Z) => { Z.flAuf = false; Z.flPos = false; E.fl = { seite: "r", oben: ${oben} }; Z.view = "start"; Z.uid = null; }`); await warte(300); };
      await zu(); let q = await griff(); const basis = q;
      ok(q && !(await auf()), `SG · ${b} px: Selbst-Riegel – die fliegende Leiste steht als Griff am rechten Rand`, JSON.stringify(q));
      /* Ziehen verschiebt am Rand entlang, öffnet nicht */
      /* nach drei Schritten (unter 400 ms, vor dem Langdruck) muss der Griff schon gleiten – sonst fängt der Langdruck-Weg einen langsamen Zug auf und
         ein Fehler am Gleiten bliebe grün (Fund der Rezeptbuch-Sitzung) */
      { const l = linie(q.x, q.y, q.x, q.y - 150, 12), t0 = Date.now(); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [l[0]] });
        for (const p of l.slice(1, 4)) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p] });
        const mitte = await g.evaluate(() => { const e = document.querySelector('.mx .fl-griff'); if (!e) return { y: null, frei: false, weg: true }; return { y: Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2), frei: !!document.querySelector('.mx .fl-leiste.zieht') }; }), dt = Date.now() - t0;
        ok(dt < 400 && !mitte.weg && !mitte.frei && q.y - mitte.y >= 20, `SG · ${b} px: der Griff gleitet sofort mit (nach drei Schritten, ${dt} ms, nicht im Langdruck-Weg)`, `${q.y} → ${mitte.y}${mitte.frei ? ' frei' : ''}${mitte.weg ? ' (kein Griff mehr – die Leiste ging auf)' : ''}`);
        for (const p of l.slice(4)) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p] }); await warte(16); }
        await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await warte(700); }
      let n = await griff();
      ok(n && Math.abs((q.y - n.y) - 150) <= 12 && Math.abs(n.x - q.x) <= 2 && !(await auf()), `SG · ${b} px: mit dem Finger nach oben ziehen verschiebt den Griff am Rand entlang (öffnet nicht)`, `${q.y} → ${n?.y}`);
      const gemerkt = await g.evaluate(() => window.__mixarium.einstellungen.fl.oben);
      await warte(300); await g.reload(); await g.waitForSelector('.karte'); await warte(700); const nr = await griff();
      ok(nr && Math.abs(nr.y - n.y) <= 2, `SG · ${b} px: nach dem Neuladen steht der Griff am neuen Platz`, `${n.y} → ${nr?.y} (oben ${gemerkt} %)`);
      /* angedockt: nah an den Werksplatz zurück */
      await zug(linie(nr.x, nr.y, nr.x, basis.y - 15, 12)); n = await griff();
      const werk = await g.evaluate(() => window.__mixarium.einstellungen.fl.oben);
      ok(werk === 64 && Math.abs(n.y - basis.y) <= 2, `SG · ${b} px: knapp neben dem Werksplatz losgelassen → angedockt (genau dort)`, `oben ${werk}, ${basis.y} / ${n.y}`);
      /* Maus nimmt denselben Weg */
      await zu(); q = await griff();
      await g.mouse.move(q.x, q.y); await g.mouse.down(); for (let i = 1; i <= 10; i++) { await g.mouse.move(q.x, q.y + 12 * i); await warte(16); } await g.mouse.up(); await warte(500); n = await griff();
      ok(n && Math.abs((n.y - q.y) - 120) <= 12 && !(await auf()), `SG · ${b} px: mit der Maus ziehen verschiebt den Griff ebenso`, `${q.y} → ${n?.y}`);
      /* Tipp öffnet */
      await zu(); q = await griff(); await zug([{ x: q.x, y: q.y }]);
      ok(await auf(), `SG · ${b} px: ein Tipp auf den Griff öffnet die Leiste`);
      /* Berührung macht größer, Loslassen kleiner */
      await zu(); q = await griff();
      await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: q.x, y: q.y }] }); await warte(250);
      const gefasst = await g.evaluate(() => { const e = document.querySelector('.mx .fl-griff'); return { fasst: e.dataset.fasst, w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height }; });
      /* abgebrochen statt losgelassen: dann zeichnet die App nicht neu, und nur das Aufräumen am Griff macht ihn wieder klein */
      await c.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); await warte(300);
      const losgelassen = await g.evaluate(() => { const e = document.querySelector('.mx .fl-griff'); return { fasst: e.dataset.fasst || null, w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height }; });
      ok(gefasst.w >= basis.w * 1.4 && gefasst.h >= basis.h * 1.4, `SG · ${b} px: der Finger auf dem Griff macht ihn ≈ 1,5× größer`, `${basis.w}×${basis.h} → ${gefasst.w}×${gefasst.h}`);
      ok(!losgelassen.fasst && Math.abs(losgelassen.w - basis.w) < 1 && Math.abs(losgelassen.h - basis.h) < 1, `SG · ${b} px: nach dem Loslassen (hier: Abbruch) wieder klein`, JSON.stringify(losgelassen));
      /* Maus in der Nähe macht größer, weit weg wieder klein */
      q = await griff(); await g.mouse.move(q.l - 30, q.y); await warte(300);
      const nah = await g.evaluate(() => { const e = document.querySelector('.mx .fl-griff'); return { nah: e.dataset.nah, w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height }; });
      await g.mouse.move(Math.round(b / 2) - 100, 300); await warte(300);
      const weit = await g.evaluate(() => { const e = document.querySelector('.mx .fl-griff'); return { nah: e.dataset.nah || null, w: e.getBoundingClientRect().width }; });
      ok(nah.nah === 'ja' && nah.w >= basis.w * 1.4 && nah.h >= basis.h * 1.4, `SG · ${b} px: Maus auf 30 px heran → der Griff wird ≈ 1,5× größer`, JSON.stringify(nah));
      ok(!weit.nah && Math.abs(weit.w - basis.w) < 1, `SG · ${b} px: Maus weit weg → wieder klein`, JSON.stringify(weit));
      /* Fangzone: an einer freien Stelle neben dem Griff greift sie; liegt ein Knopf daneben, geht der Tipp an ihn */
      await zu(36); q = await griff(); const fx = q.l - 14;
      const frei = await g.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? { frei: !e.closest('button, a[href], input, textarea, select, summary, label, [role=button], [tabindex]:not([tabindex="-1"])'), in: !!e.closest('.haupt'), was: e.className.toString().slice(0, 20) } : null; }, [fx, q.y]);
      ok(frei && frei.frei && frei.in, `SG · ${b} px: Selbst-Riegel – neben dem Griff liegt hier nichts Bedienbares (Inhalt der Seite)`, JSON.stringify(frei));
      await zug([{ x: fx, y: q.y }]);
      ok(await auf(), `SG · ${b} px: Tipp in die Fangzone neben dem Griff öffnet`);
      await zu(36); q = await griff(); const roll0 = await g.evaluate(() => document.querySelector('.mx .haupt').scrollTop);
      await zug(linie(fx, q.y, fx, q.y + 120, 12)); n = await griff(); const roll1 = await g.evaluate(() => document.querySelector('.mx .haupt').scrollTop);
      ok(n && n.y - q.y >= 100 && roll1 === roll0 && !(await auf()), `SG · ${b} px: Ziehen aus der Fangzone verschiebt den Griff, die Seite scrollt dabei nicht`, `Griff ${q.y} → ${n?.y}, Seite ${roll0} → ${roll1}`);
      await zu(64); q = await griff();
      const knY = await g.evaluate(([x, h]) => { const B = 'button, a[href], input, textarea, select, summary, label, [role=button], [tabindex]:not([tabindex="-1"])';
        for (let y = 200; y < h - 120; y += 6) { const e = document.elementFromPoint(x, y), k = e && e.closest(B); if (k && !k.closest('.fl-leiste') && k.getBoundingClientRect().height >= 40) return Math.round(y); } return null; }, [q.l - 14, h]);
      if (knY) { await zu(Math.round(knY / h * 1000) / 10); q = await griff(); }
      const kn = await g.evaluate(([x, y0, hh]) => { const B = 'button, a[href], input, textarea, select, summary, label, [role=button], [tabindex]:not([tabindex="-1"])';
        for (let y = y0 - hh / 2 + 4; y < y0 + hh / 2 - 4; y += 4) { const e = document.elementFromPoint(x, y), k = e && e.closest(B); if (k && !k.closest('.fl-leiste')) { window.__getippt = null; k.addEventListener('click', (ev) => { window.__getippt = true; ev.preventDefault(); ev.stopImmediatePropagation(); }, { capture: true, once: true }); return { y: Math.round(y), was: (k.className || k.tagName).toString().slice(0, 24) }; } } return null; }, [q.l - 14, q.y, q.h]);
      ok(!!kn, `SG · ${b} px: Selbst-Riegel – neben dem Griff liegt hier etwas Bedienbares`, JSON.stringify(kn));
      if (kn) { await zug([{ x: q.l - 14, y: kn.y }]); const getippt = await g.evaluate(() => window.__getippt);
        ok(!(await auf()) && getippt === true, `SG · ${b} px: was neben dem Griff liegt, bleibt tippbar (die Fangzone verdeckt es nicht)`, `${kn.was}: ${getippt}`); }
      /* Rand-Wisch, Scrollen, waagrechter Wisch, Langdruck */
      await zu(); q = await griff();
      const randY = Math.round(q.y + q.h / 2 + 40);
      ok(await g.evaluate(([x, y]) => !document.elementFromPoint(x, y)?.closest('.fl-griff'), [b - 4, randY]), `SG · ${b} px: Selbst-Riegel – der Rand-Wisch beginnt neben dem Griff, nicht auf ihm`);
      await zug(linie(b - 4, randY, b - 70, randY));
      ok(await auf(), `SG · ${b} px: Wisch vom Rand herein (neben dem Griff) öffnet die Leiste`);
      await zu(); q = await griff();
      const vor = await g.evaluate(() => document.querySelector('.mx .haupt').scrollTop);
      await zug(linie(Math.round(b / 2), h - 200, Math.round(b / 2), 200, 14));
      const nach = await g.evaluate(() => document.querySelector('.mx .haupt').scrollTop);
      ok(!(await auf()) && nach > vor, `SG · ${b} px: senkrecht scrollen in der Mitte öffnet nicht, die Seite scrollt`, `${vor} → ${nach}`);
      await zu(); q = await griff();
      const ly = await g.evaluate(() => { const r = document.querySelector('.mx .leiste').getBoundingClientRect(); return Math.round(r.top + r.height / 2); });
      await zug(linie(Math.round(b / 2) + 70, ly, Math.round(b / 2) - 70, ly));
      ok(!(await auf()), `SG · ${b} px: waagrecht wischen in der Mitte (über die Kategorien) öffnet nicht`);
      await zug(linie(b - 6, q.y + q.h / 2 + 30, b - 6, q.y + q.h / 2 + 150, 10));
      ok(!(await auf()), `SG · ${b} px: am Rand entlang (unter dem Griff) streichen öffnet nicht`);
      await zu(); q = await griff();
      await zug([{ x: q.x, y: q.y }, ...linie(q.x, q.y, 20, Math.round(h / 2), 12)], 600);
      const fl = await g.evaluate(() => window.__mixarium.einstellungen.fl.seite);
      ok(fl === 'l' && !(await auf()), `SG · ${b} px: Langdruck und Ziehen setzt die Leiste frei auf die andere Seite (links), ohne zu öffnen`, fl);
      ok(!g.fehler.length, `SG · ${b} px: keine Fehler auf der Seite`, g.fehler.join(' | '));
      await g.context().close();
    }
    /* 7b · eingeklappte Seitenleiste am breiten Schirm: Maus nah oder Finger drauf → die Symbole wachsen sichtbar, die Spalte bleibt gleich breit */
    if (teil('SG')) {
      const w = await seite({ breite: 1280, hoehe: 800 });
      await setze(w, '(E) => { E.navZu = true; E.navSeite = "l"; }');
      const mass = () => w.evaluate(() => { const n = document.querySelector('.mx .nav'), i = n.querySelector('button[data-go="einkauf"] .ico'); return { nah: n.dataset.nah || null, sym: Math.round(i.getBoundingClientRect().width * 10) / 10, spalte: Math.round(n.getBoundingClientRect().width) }; });
      await w.mouse.move(900, 400); await warte(250); const fern = await mass();
      await w.mouse.move(100, 400); await warte(300); const nahe = await mass();
      await w.mouse.move(900, 400); await warte(300); const wieder = await mass();
      ok(nahe.nah === 'ja' && nahe.sym >= fern.sym * 1.2 && nahe.spalte === fern.spalte, 'SG · 1280 px, eingeklappt: Maus nah → die Symbole wachsen, die Spalte bleibt gleich breit', `${JSON.stringify(fern)} → ${JSON.stringify(nahe)}`);
      ok(!wieder.nah && Math.abs(wieder.sym - fern.sym) < 0.5, 'SG · 1280 px, eingeklappt: Maus weg → wieder normal', JSON.stringify(wieder));
      ok(!w.fehler.length, 'SG · 1280 px: keine Fehler auf der Seite', w.fehler.join(' | '));
      await w.context().close();
    }

    /* 6 · unter 1000 px (Tablet-Teilansicht, Handy): fliegende Leiste, keine Seitenleiste – auch wenn „unten“ gemerkt ist */
    if (teil('ST')) for (const b of [600, 800, 900, 412]) {
      const t = await seite({ breite: b, hoehe: 1000 });
      await setze(t, '(E) => { E.navSeite = "u"; }');
      const r = await t.evaluate(() => ({ fl: !!document.querySelector('.mx .fl-leiste'), nav: !!document.querySelector('.mx .nav') }));
      ok(r.fl && !r.nav, `S · ${b} px: die einklappbare fliegende Leiste, keine Seitenleiste`, JSON.stringify(r));
      await t.context().close();
    }
  }
} catch (e) { rot++; console.log('  ✗ ROT: Absturz — ' + e.message); }
await ende();
