// Probe im echten Browser für Paket G (Klaus 08.12.2026, Tab S6 quer, Mixarium-APK 10.0.75), wie Mein Rezeptbuch tests/smoke_neu_navi.mjs:
// (1) Erste Schritte: kein Kacheltext läuft über seine Kachel oder wird abgeschnitten („Tresor-Ordne… wiederherstel…“) – bei
//     320/412/800/1280/2000 px, Seitenleiste offen, in allen acht Sprachen, mit 100, 130 und 150 % Schrift wie Androids Schriftgröße;
// (2) Seitenleiste frei in der Breite ziehbar (Maus und Finger), gemerkt nach dem Neuladen, Grenzen (Hälfte des Fensters, einklappen
//     unter 120 px), Doppelklick = Vorgabe, kein Querlaufen;
// (3) Zahl-Pillen der Navi verdecken ihr Symbol nicht: offen rechts neben dem Wort, eingeklappt in der Ecke, in der fliegenden Leiste ebenso;
// (4) „Drucken“ in der Navi: aufklappbar in Seitenleiste und fliegender Leiste, jeder Unterpunkt löst einen Druckweg aus (APK-Brücke
//     „Drucken“ gestellt, das gedruckte Dokument ist lesbar), „Dieses Getränk“ nur bei offenem Getränk.
// Aufruf: node tests/smoke_neu_navi.mjs   Schlusszeile „N grün · M ROT“. WURZEL=<Pfad> misst eine Kopie, NUR=1|2|3|4 einen Teil. Am Gerät NICHT gemessen.
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), NUR = process.env.NUR || '';
const TYP = { '.svg': 'image/svg+xml', '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
let beendet = false;
const ende = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });

async function seite({ breite = 1280, hoehe = 800, sprache = 'de-DE', apk = false, navOffen = true } = {}) {
  const k = await browser.newContext({ locale: sprache, viewport: { width: breite, height: hoehe }, serviceWorkers: 'block' });
  if (apk) await k.addInitScript(() => {
    window.__gedruckt = []; const datei = {};
    window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: (n) => n === 'Drucken', Plugins: { App: { getLaunchUrl: async () => undefined, addListener: () => ({ remove() {} }) } },
      nativePromise: async (plugin, m, o) => {
        if (plugin !== 'Drucken') throw Object.assign(new Error(`"${plugin}" plugin is not implemented on android`), { code: 'UNIMPLEMENTED' });
        if (m === 'beginne') { const id = 'd' + Object.keys(datei).length; datei[id] = ''; return { id }; }
        if (m === 'teil') { datei[o.id] += o.text; return {}; }
        if (m === 'drucke') { window.__gedruckt.push(datei[o.id]); return { art: 'geoeffnet' }; }
        return {};
      } };
  });
  const p = await k.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(700);
  if (navOffen && breite >= 1000) { await p.evaluate(() => { window.__mixarium.einstellungen.navZu = false; window.__mixarium.zeichne(); }); await warte(200); }
  return p;
}
const neuLaden = async (p) => { await p.reload(); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(700); };
const navB = (p) => p.evaluate(() => Math.round(document.querySelector('.nav').getBoundingClientRect().width));
const quer = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const griff = (p) => p.evaluate(() => { const e = document.querySelector('.nav .nav-breite'); if (!e) return null; const r = e.getBoundingClientRect(), n = document.querySelector('.nav').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, rand: Math.abs(r.left + r.width / 2 - n.right), h: r.height }; });
/** Wie Androids Schriftgröße in der WebView (textZoom): jede Schrift wächst um f, Breiten und Abstände in px bleiben. */
const SCHRIFT = (f) => { const alle = [...document.querySelectorAll('#erste, #erste *')];
  for (const e of alle) if (!e.dataset.fs0) e.dataset.fs0 = getComputedStyle(e).fontSize;
  for (const e of alle) e.style.fontSize = parseFloat(e.dataset.fs0) * f + 'px'; };

try {
  if (!NUR || NUR === '1') {
    console.log('1 · Erste Schritte: kein Kacheltext über den Rand oder abgeschnitten (5 Breiten × 8 Sprachen × Schrift 100/130/150 %)');
    const SPR = ['de-DE', 'en-US', 'es-ES', 'fr-FR', 'it-IT', 'pt-PT', 'ru-RU', 'zh-CN'], fehl = [];
    let kacheln = 0, mitTresor = 0;
    for (const sprache of SPR) for (const breite of [320, 412, 800, 1280, 2000]) {
      const p = await seite({ breite, sprache });
      await p.waitForSelector('#erste .erste-k', { timeout: 8000 }).catch(() => {});
      for (const f of [1, 1.3, 1.5]) {
        if (f > 1) await p.evaluate(SCHRIFT, f);
        const m = await p.evaluate(() => { const aus = []; let n = 0, tresor = 0;
          for (const k of document.querySelectorAll('#erste .erste-k')) { n++; if (k.dataset.a === 'erste-tresor') tresor++; const r = k.getBoundingClientRect();
            if (k.scrollWidth > k.clientWidth + 1 || k.scrollHeight > k.clientHeight + 1) aus.push(`${k.dataset.a}: Kachel ${k.clientWidth}×${k.clientHeight}, Inhalt ${k.scrollWidth}×${k.scrollHeight}`);
            for (const t of k.querySelectorAll('strong,small')) { const q = t.getBoundingClientRect(), s = getComputedStyle(t);
              if (q.right > r.right + 0.5 || q.left < r.left - 0.5 || q.bottom > r.bottom + 0.5) aus.push(`${k.dataset.a} „${t.textContent}“ ragt hinaus (${Math.round(q.right - r.right)} px)`);
              if (t.scrollWidth > t.clientWidth + 1 || s.textOverflow === 'ellipsis' && t.scrollWidth > t.clientWidth) aus.push(`${k.dataset.a} „${t.textContent}“ abgeschnitten (${t.scrollWidth}/${t.clientWidth})`); } }
          return { n, tresor, aus, nav: innerWidth >= 1000 ? !!document.querySelector('.mx.breit:not(.navzu)') : null }; });
        if (f === 1) { kacheln += m.n; mitTresor += m.tresor; }
        if (m.aus.length) fehl.push(`${sprache} ${breite} px Schrift ${f * 100} %: ${m.aus.join(' · ')}`);
        if (m.nav === false) fehl.push(`${sprache} ${breite} px: Seitenleiste nicht offen`);
      }
      await p.context().close();
    }
    ok(kacheln >= 40 * 4, 'Selbst-Riegel: in jedem Lauf stehen Kacheln da', `${kacheln} Kacheln`);
    ok(mitTresor === 40, 'Selbst-Riegel: die Tresor-Kachel ist in allen 40 Läufen dabei', String(mitTresor));
    ok(!fehl.length, 'kein Kacheltext breiter oder höher als seine Kachel, keiner abgeschnitten', fehl.slice(0, 5).join(' | ') + (fehl.length > 5 ? ` … (+${fehl.length - 5})` : ''));
    const p = await seite({ breite: 1280 });
    const t = await p.evaluate(() => { const k = document.querySelector('#erste [data-a=erste-tresor]'); return k && { s: k.querySelector('strong').textContent, title: k.title }; });
    ok(t?.s === 'Aus dem Tresor holen', 'Tresor-Kachel: kurzer Titel', JSON.stringify(t));
    ok(/neueste Sicherung/.test(t?.title || ''), 'die lange Erklärung steht als Hinweis (title) daneben', JSON.stringify(t));
    await p.context().close();
  }

  if (!NUR || NUR === '2') {
    console.log('2 · Seitenleiste: Breite ziehen');
    const p = await seite({ breite: 1280 });
    ok((await navB(p)) === 212, 'Vorgabe 212 px', String(await navB(p)));
    const g = await griff(p);
    ok(!!g, 'Griff am Rand der Seitenleiste vorhanden');
    if (g) {
      ok(g.rand <= 2 && g.h > 400, 'Griff sitzt am rechten Rand, über die ganze Höhe', JSON.stringify(g));
      await p.mouse.move(g.x, g.y); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(g.x + 25 * i, g.y); await p.mouse.up(); await warte(300);
      ok(Math.abs((await navB(p)) - 412) <= 2, 'Maus: 200 px nach rechts → 412 px breit', String(await navB(p)));
      ok((await quer(p)) <= 0, 'kein Querlaufen nach dem Ziehen');
      ok(!(await p.evaluate(() => document.querySelector('.mx').classList.contains('navzu'))), 'der Zug klappt die Leiste nicht zu');
      ok((await p.evaluate(() => window.__mixarium.zustand.view)) === 'start', 'der Zug löst keinen Tipp auf einen Navi-Knopf aus');
      await warte(400); await neuLaden(p);
      ok(Math.abs((await navB(p)) - 412) <= 2, 'nach dem Neuladen gleich breit', String(await navB(p)));
      ok(Math.abs((await p.evaluate(() => window.__mixarium.einstellungen.navBreite)) - 412) <= 2, 'gemerkt in den Einstellungen dieser App (navBreite)');
      let h = await griff(p); await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.mouse.move(h.x + 900, h.y, { steps: 8 }); await p.mouse.up(); await warte(300);
      ok((await navB(p)) === 640, 'Grenze: höchstens die Hälfte des Fensters (640 von 1280)', String(await navB(p)));
      ok((await quer(p)) <= 0, 'kein Querlaufen bei der größten Breite');
      await p.setViewportSize({ width: 1000, height: 800 }); await warte(400);
      ok((await navB(p)) <= 500, 'schmaleres Fenster: die Leiste bleibt bei der Hälfte', String(await navB(p)));
      await p.setViewportSize({ width: 1280, height: 800 }); await warte(400);
      h = await griff(p); await p.mouse.click(h.x, h.y); await p.mouse.click(h.x, h.y); await warte(400);
      ok((await navB(p)) === 212, 'Doppelklick auf den Griff: zurück auf 212 px', String(await navB(p)));
      const fz = await p.evaluate(async () => { const e = document.querySelector('.nav .nav-breite'), r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + 300;
        const pe = (typ, cx, ziel = e) => ziel.dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: y, button: 0, buttons: typ === 'pointerup' ? 0 : 1 }));
        pe('pointerdown', x); for (let i = 1; i <= 6; i++) { pe('pointermove', x + i * 20, document); await new Promise((g) => setTimeout(g, 16)); } pe('pointerup', x + 120, document);
        await new Promise((g) => setTimeout(g, 300)); return Math.round(document.querySelector('.nav').getBoundingClientRect().width); });
      ok(Math.abs(fz - 332) <= 2, 'Finger: 120 px nach rechts → 332 px', String(fz));
      h = await griff(p); await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.mouse.move(h.x - 260, h.y, { steps: 8 }); await p.mouse.up(); await warte(400);
      ok(await p.evaluate(() => document.querySelector('.mx').classList.contains('navzu')), 'unter 120 px gezogen: die Leiste klappt ein');
      ok((await navB(p)) === 68, 'eingeklappt 68 px wie bisher', String(await navB(p)));
      ok(!(await p.locator('.nav .nav-breite').count()), 'eingeklappt: kein Breiten-Griff');
      await p.click('.nav .navgriff'); await warte(400);
      ok(Math.abs((await navB(p)) - 332) <= 2, 'wieder ausgeklappt: die gemerkte Breite (332) ist zurück', String(await navB(p)));
      await p.focus('.nav .nav-breite'); await p.keyboard.press('ArrowRight'); await warte(200);
      ok(Math.abs((await navB(p)) - 348) <= 2, 'Tastatur: Pfeil rechts +16 px', String(await navB(p)));
    }
    ok(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | '));
    await p.context().close();
  }

  if (!NUR || NUR === '3') {
    console.log('3 · Zahl-Pillen verdecken ihr Symbol nicht');
    const daten = async (p) => { await p.evaluate(() => { const m = window.__mixarium, A = m.sammlung, r = A.getraenke.filter((x) => x.name);
      A.anlaesse = [{ id: 77, titel: 'Gartenfest', datum: '', gaeste: 4, posten: [{ id: 1, uid: r[0].uid, abschnitt: 0, anzahl: 4 }] }, { id: 78, titel: 'Zweite', datum: '', gaeste: 2, posten: [] }];
      A.einkauf = [{ id: 1, name: 'Limetten', unit: 'Stück', wert: 3, text: '', fuer: ['x'], ok: false }]; m.zeichne(); }); await warte(200); };
    const mess = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].filter((b) => b.querySelector('.nzahl')).map((b) => { const z = b.querySelector('.nzahl').getBoundingClientRect(), i = b.querySelector('svg').getBoundingClientRect(), w = [...b.querySelectorAll('span')].find((s) => !s.classList.contains('nzahl'));
      const ws = w && getComputedStyle(w).display !== 'none' ? w.getBoundingClientRect() : null, nav = b.closest('.nav, .fl-knoepfe').getBoundingClientRect();
      const schneidet = (a, c) => a.left < c.right - 0.5 && c.left < a.right - 0.5 && a.top < c.bottom - 0.5 && c.top < a.bottom - 0.5;
      return { name: b.dataset.go, zahl: b.querySelector('.nzahl').textContent, ueberSymbol: schneidet(z, i), rechtsVomWort: ws ? z.left >= ws.right - 0.5 : null, imRahmen: z.left >= nav.left - 0.5 && z.right <= nav.right + 0.5 && z.top >= nav.top - 0.5, w: Math.round(z.width), h: Math.round(z.height) }; }), sel);
    let p = await seite({ breite: 1280 }); await daten(p);
    let m = await mess(p, '.nav > button[data-go]');
    ok(m.length >= 3, 'Selbst-Riegel: offen tragen mindestens drei Knöpfe eine Zahl', JSON.stringify(m.map((x) => x.name + ':' + x.zahl)));
    ok(m.every((x) => !x.ueberSymbol), 'offen: keine Zahl liegt auf ihrem Symbol', JSON.stringify(m.filter((x) => x.ueberSymbol)));
    ok(m.every((x) => x.rechtsVomWort), 'offen: die Zahl steht rechts neben dem Wort', JSON.stringify(m.filter((x) => !x.rechtsVomWort)));
    await p.evaluate(() => { window.__mixarium.einstellungen.navZu = true; window.__mixarium.zeichne(); }); await warte(300);
    m = await mess(p, '.nav > button[data-go]');
    ok(m.length >= 3, 'Selbst-Riegel: eingeklappt tragen mindestens drei Knöpfe eine Zahl', String(m.length));
    ok(m.every((x) => !x.ueberSymbol), 'eingeklappt: keine Zahl liegt auf ihrem Symbol', JSON.stringify(m.filter((x) => x.ueberSymbol)));
    ok(m.every((x) => x.imRahmen), 'eingeklappt: die Zahl bleibt in der Leiste (nicht abgeschnitten)', JSON.stringify(m.filter((x) => !x.imRahmen)));
    ok(m.every((x) => x.h <= 14), 'eingeklappt: klein (höchstens 14 px hoch)', JSON.stringify(m.map((x) => x.h)));
    await p.context().close();
    p = await seite({ breite: 412 }); await daten(p); await p.click('.fl-griff'); await warte(300);
    m = await mess(p, '.fl-knoepfe button[data-go]');
    ok(m.length >= 3, 'Selbst-Riegel: fliegende Leiste mit Zahlen', String(m.length));
    ok(m.every((x) => !x.ueberSymbol), 'fliegende Leiste: keine Zahl liegt auf ihrem Symbol', JSON.stringify(m.filter((x) => x.ueberSymbol)));
    await p.context().close();
  }

  if (!NUR || NUR === '4') {
    console.log('4 · „Drucken“ in der Navi');
    let p = await seite({ breite: 1280, apk: true });
    ok(await p.locator('.nav .dr-kopf').count() === 1, 'Seitenleiste: Eintrag „Drucken“ vorhanden');
    if (await p.locator('.nav .dr-kopf').count()) {
      ok((await p.locator('.nav .dr-kopf span').first().innerText()) === 'Drucken', 'beschriftet „Drucken“');
      ok(!(await p.locator('.nav [data-druck]').count()), 'zugeklappt: keine Unterpunkte');
      await p.click('.nav .dr-kopf'); await warte(200);
      ok((await p.getAttribute('.nav .dr-kopf', 'aria-expanded')) === 'true', 'klappt auf (aria-expanded)');
      let punkte = await p.$$eval('.nav [data-druck]', (l) => l.map((b) => b.dataset.druck));
      ok(['buch', 'einkauf'].every((x) => punkte.includes(x)), 'Unterpunkte Getränkebuch, Einkaufsliste', punkte.join(','));
      ok(!punkte.includes('getraenk'), '„Dieses Getränk“ fehlt, solange keins offen ist', punkte.join(','));
      ok(!punkte.includes('karte'), 'ohne Getränkekarte mit Getränken keine Karte', punkte.join(','));
      await p.click('.nav [data-druck=einkauf]'); await warte(300);
      ok(/nichts Offenes/.test(await p.locator('.mxtoast').first().innerText().catch(() => '')), 'Einkaufsliste leer: eine Meldung, nichts gedruckt');
      ok((await p.evaluate(() => window.__gedruckt.length)) === 0, 'leer: nichts gedruckt');
      await p.evaluate(() => { const m = window.__mixarium, A = m.sammlung, r = A.getraenke.filter((x) => x.name);
        A.anlaesse = [{ id: 77, titel: 'Gartenfest', datum: '', gaeste: 4, posten: [{ id: 1, uid: r[0].uid, abschnitt: 0, anzahl: 4 }, { id: 2, uid: r[1].uid, abschnitt: 2, anzahl: 4 }] }];
        A.einkauf = [{ id: 1, name: 'Probe-Limetten', unit: 'Stück', wert: 3, text: '', fuer: ['x'], ok: false }]; m.zeichne(); }); await warte(200);
      const druckt = async (sel) => { const n = await p.evaluate(() => window.__gedruckt.length); await p.click(sel); for (let i = 0; i < 30; i++) { await warte(100); if ((await p.evaluate(() => window.__gedruckt.length)) > n) return p.evaluate(() => window.__gedruckt.at(-1)); } return ''; };
      let d = await druckt('.nav [data-druck=einkauf]'); ok(/Einkaufsliste/.test(d) && /Probe-Limetten/.test(d), 'Einkaufsliste: druckt die offenen Posten', d.slice(0, 80));
      ok(await p.locator('.nav [data-druck=karte]').count() === 1, 'mit Getränkekarte: „Getränkekarte · Gartenfest“ steht da');
      const r0 = await p.evaluate(() => window.__mixarium.sammlung.getraenke.filter((x) => x.name)[0].name);
      d = await druckt('.nav [data-druck=karte]'); ok(/Gartenfest/.test(d) && d.includes(r0), 'Getränkekarte: druckt die Karte mit ihren Getränken (auch in der APK)', d.slice(0, 80));
      await p.click('.nav [data-druck=buch]'); await warte(300);
      ok(await p.locator('.fenster[aria-label="Getränkebuch als PDF"]').count() === 1, 'Getränkebuch als PDF: öffnet das vorhandene Buch-Fenster');
      await p.click('.fenster [data-a=fenster-zu]'); await warte(200);
      await p.locator('.karte').first().click(); await warte(500); const name = await p.evaluate(() => window.__mixarium.sammlung.getraenke.find((x) => x.uid === window.__mixarium.zustand.uid)?.name);
      if (!(await p.locator('.nav [data-druck]').count())) await p.click('.nav .dr-kopf');
      ok(await p.locator('.nav [data-druck=getraenk]').count() === 1, 'Getränk offen: „Dieses Getränk“ erscheint');
      d = await druckt('.nav [data-druck=getraenk]'); ok(!!name && d.includes(name), 'Dieses Getränk: druckt genau das offene Getränk', name + ' · ' + d.slice(0, 60));
      await p.evaluate(() => { window.__mixarium.einstellungen.navZu = true; window.__mixarium.zustand.druckAuf = false; window.__mixarium.zeichne(); }); await warte(200);
      await p.click('.nav .dr-kopf'); await warte(300);
      ok(!(await p.evaluate(() => document.querySelector('.mx').classList.contains('navzu'))), 'eingeklappte Leiste: „Drucken“ klappt sie aus');
      ok(!p.fehler.length, 'keine Skriptfehler', p.fehler.join(' | '));
    }
    await p.context().close();
    p = await seite({ breite: 412, sprache: 'en-US', apk: true });
    await p.click('.fl-griff'); await warte(200);
    ok(await p.locator('.fl-knoepfe .dr-kopf').count() === 1, 'fliegende Leiste: Eintrag vorhanden');
    if (await p.locator('.fl-knoepfe .dr-kopf').count()) {
      ok(/Print/.test(await p.locator('.fl-knoepfe .dr-kopf').innerText()), 'Englisch: „Print“');
      await p.click('.fl-knoepfe .dr-kopf'); await warte(200);
      const punkte = await p.$$eval('.fl-knoepfe [data-druck]', (l) => l.map((b) => b.dataset.druck));
      ok(punkte.includes('buch') && punkte.includes('einkauf'), 'fliegende Leiste: Unterpunkte da (die Leiste bleibt offen)', punkte.join(','));
      ok((await quer(p)) <= 0, 'schmal: kein Querlaufen');
    }
    await p.context().close();
  }
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await ende();
