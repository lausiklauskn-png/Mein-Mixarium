// Probe im echten Browser: Handbuch neu (Klaus 22.12.2026, gleiche Bauart wie Mein Rezeptbuch; seit PWA 10.0.86 Fenster, Suche, Vorschau und Ring aus dem
// Kern 0.55.0, kern/oberflaeche/handbuch.mjs).
//  1 · Aufbau: Einstellungen → Über → Handbuch zeigt zuerst „Was das Mixarium kann“ (8–12 Stichpunkte), dann Themen zum Aufklappen; mindestens 25 Punkte
//      tragen eine Kennung mit Vorschau-Knopf und „Zeigen“; jedes Bild liegt unter neu/handbuch-bilder/, höchstens 25 KB. Das Handbuch lädt erst beim
//      Öffnen (neu/handbuch.mjs nicht auf dem Startweg), kein Bild wird vor einem Hover geholt, kein Bild steht im Start-Vorrat des Service Workers.
//  2 · Wache gegen veraltete Punkte: jeder Weg schlägt seine Seite auf, und der Selektor trifft dort GENAU EIN sichtbares Element – an dem Schirm, für
//      den der Punkt gilt (b = 1280 px, h = 412 px, beides).
//  3 · Vorschau: Hover über einen Punkt zeigt sein Bild (geladen), weg vom Punkt verschwindet es; Fokus per Tastatur zeigt es; am Handy ein Tipp aufs
//      Bild-Symbol. Die Vorschau verschiebt nichts im Fenster.
//  4 · Zeigen: schließt das Handbuch, schlägt die Seite auf und legt einen pulsierenden roten Ring um genau die Stelle.
//  5 · Sprachen: Englisch vollständig; Spanisch ohne einen deutschen oder englischen Punkt (maschinell übersetzt).
// Aufruf: node tests/smoke_neu_handbuch.mjs   (NUR=1,2,3,4,5; am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd(), NUR = (process.env.NUR || '1,2,3,4,5').split(',');
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
let beendet = false;
const schluss = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await schluss(); });

async function seite({ breite = 1280, hoehe = 800, sprache = 'de-DE', touch = breite < 1000 } = {}) {
  const k = await browser.newContext({ locale: sprache, viewport: { width: breite, height: hoehe }, serviceWorkers: 'block', hasTouch: touch, reducedMotion: 'reduce' });
  const p = await k.newPage(); p.fehler = []; p.anfragen = []; p.on('pageerror', (e) => p.fehler.push(e.message)); p.on('request', (r) => p.anfragen.push(r.url()));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(600);
  return p;
}
async function oeffneHandbuch(p) {
  await p.evaluate(() => { const Z = window.__mixarium.zustand; Z.view = 'mehr'; Z.einstAuf = new Set(['ueber']); window.__mixarium.zeichne(); });
  const z = p.locator('.thema[data-g=ueber] [data-a=handbuch]'); if (!(await z.count())) return false;
  await z.click(); try { await p.waitForSelector('#handbuch', { timeout: 5000 }); } catch { return false; } return true;
}
const kennung = (p, s) => p.evaluate((s) => window.__mixarium.handbuch.kennung(s), s);
const stelle = (p, k) => p.evaluate((k) => window.__mixarium.handbuch.stelle(k), k);
const VOR = `(() => { const e = document.getElementById('hb-vorschau'); return e && !e.hidden ? e : null; })()`;
const ZIELE = async (p) => p.evaluate(() => window.__mixarium.handbuch ? window.__mixarium.handbuch.laden() : null);

try {
  if (NUR.includes('1')) {
    console.log('1 · Aufbau: Einleitung, Themen, Punkte mit Bild und „Zeigen“; lädt erst bei Bedarf');
    const p = await seite();
    ok(!p.anfragen.some((u) => /handbuch\.mjs/.test(u)), 'neu/handbuch.mjs und der Handbuch-Kern laden beim Start nicht (nicht auf dem Startweg)', p.anfragen.filter((u) => /handbuch/.test(u)).join(' '));
    const da = await oeffneHandbuch(p);
    ok(da, 'Einstellungen → Über → Handbuch öffnet das Handbuch');
    const einl = da ? await p.locator('#handbuch .hb-einl li').allInnerTexts() : [];
    const vorne = da && await p.evaluate(() => { const h = document.getElementById('handbuch'); return h.firstElementChild && h.firstElementChild.classList.contains('hb-einl') && /Was das Mixarium kann/.test(h.firstElementChild.querySelector('h3').textContent); });
    ok(da && await p.evaluate(() => !!document.getElementById('hb-stil') && !!document.getElementById('hb-suche') && /hb-ring/.test(document.getElementById('hb-stil').textContent)), 'Fenster, Suchfeld und Stil kommen aus dem Kern (#hb-stil, #hb-suche)');
    ok(vorne && einl.length >= 8 && einl.length <= 12, 'vorne „Was das Mixarium kann“ mit 8–12 Stichpunkten', `${einl.length} Stichpunkte`);
    const themen = await p.locator('#handbuch details').count(), offen = await p.locator('#handbuch details[open]').count();
    ok(themen >= 15 && offen === 0, 'mindestens 15 Themen, alle eingeklappt', `${themen} Themen, ${offen} offen`);
    const punkte = await p.locator('#handbuch details li').evaluateAll((l) => l.map((e) => ({ id: e.querySelector('.hb-zeig') ? window.__mixarium.handbuch.kennung(e.dataset.hb) || '?' : '', t: e.querySelector('.hb-t').textContent.trim(), bild: !!e.querySelector('.hb-bild'), zeig: !!e.querySelector('.hb-zeig') })));
    const mit = punkte.filter((x) => x.id), ziele = await ZIELE(p) || {};
    ok(mit.length >= 25, 'mindestens 25 Punkte tragen eine Kennung (Vorschau und Zeigen)', `${mit.length} von ${punkte.length}`);
    ok(mit.every((x) => x.bild && x.zeig), 'jeder Punkt mit Kennung hat einen Vorschau-Knopf und „Zeigen“', mit.filter((x) => !x.bild || !x.zeig).map((x) => x.id).join(' '));
    ok(mit.every((x) => ziele[x.id]), 'jede Kennung hat ein Ziel (Weg und Selektor)', mit.filter((x) => !ziele[x.id]).map((x) => x.id).join(' '));
    ok(Object.keys(ziele).every((id) => mit.some((x) => x.id === id)), 'jedes Ziel gehört zu einem Punkt (keine Waisen)', Object.keys(ziele).filter((id) => !mit.some((x) => x.id === id)).join(' '));
    ok(punkte.every((x) => x.t.length >= 12 && x.t.length <= 220), 'jeder Punkt ist kurz (Stichpunkt, höchstens 220 Zeichen)', punkte.filter((x) => x.t.length > 220).map((x) => x.t.slice(0, 40)).join(' · '));
    const ohne = [], gross = []; let summe = 0;
    for (const id of Object.keys(ziele)) { const f = join(WURZEL, 'neu/handbuch-bilder', id + '.webp'); if (!existsSync(f)) { ohne.push(id); continue; } const n = statSync(f).size; summe += n; if (n > 25 * 1024) gross.push(`${id} ${Math.round(n / 1024)} KB`); }
    ok(!ohne.length, 'zu jeder Kennung liegt ein Vorschaubild unter neu/handbuch-bilder/', ohne.join(' '));
    ok(!gross.length, 'jedes Vorschaubild höchstens 25 KB', gross.join(' · '));
    console.log(`    (Bilder zusammen ${Math.round(summe / 1024)} KB für ${Object.keys(ziele).length} Punkte)`);
    ok(!p.anfragen.some((u) => /handbuch-bilder\//.test(u)), 'beim Öffnen wird noch kein Bild geholt');
    await p.fill('#hb-suche', 'Laden');
    const such = await p.evaluate(() => ({ sicht: [...document.querySelectorAll('#handbuch details li')].filter((e) => !e.hidden && e.closest('details').open).map((e) => e.querySelector('.hb-t').textContent), offen: document.querySelectorAll('#handbuch details[open]').length }));
    ok(such.sicht.length >= 2 && such.sicht.every((x) => /laden/i.test(x) || /Einkauf/.test(x)), 'Suchfeld „Laden“ zeigt nur passende Punkte, die Themen klappen dafür auf', JSON.stringify(such).slice(0, 200));
    await p.fill('#hb-suche', '');
    const sw = readFileSync(join(WURZEL, 'neu/sw.js'), 'utf8');
    ok(!/handbuch-bilder/.test(sw), 'kein Vorschaubild im Start-Vorrat des Service Workers');
    ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
    await p.context().close();
  }

  if (NUR.includes('2')) {
    console.log('2 · Wache: jeder Selektor trifft auf seiner Seite genau ein sichtbares Element');
    for (const [breite, hoehe, art] of [[1280, 800, 'b'], [412, 860, 'h']]) {
      const p = await seite({ breite, hoehe }); const ziele = await ZIELE(p) || {};
      const falsch = [];
      for (const [id, [, , a]] of Object.entries(ziele)) { if (a && a !== art) continue; const n = await p.evaluate((id) => window.__mixarium.handbuch.weg(id), id); if (n.roh !== 1 || !n.da) falsch.push(`${id}=${n.roh}${n.da ? '' : ' verdeckt'}`); }
      const geprueft = Object.values(ziele).filter(([, , a]) => !a || a === art).length;
      ok(geprueft >= (art === 'b' ? 25 : 20) && !falsch.length, `${breite} px: ${geprueft} Punkte, jeder trifft genau ein Element, sichtbar und obenauf`, falsch.join(' '));
      ok(!p.fehler.length, `${breite} px: keine Fehler beim Aufschlagen der Seiten`, p.fehler.join(' | '));
      await p.context().close();
    }
  }

  if (NUR.includes('3')) {
    console.log('3 · Vorschau bei Hover, Fokus und Tipp');
    const p = await seite(); await oeffneHandbuch(p);
    await p.locator('#handbuch summary').nth(1).click();
    const li = p.locator('#handbuch details[open] li[data-hb]:has(.hb-zeig)').first(), id = await kennung(p, await li.getAttribute('data-hb'));
    const vorher = await li.boundingBox();
    await li.locator('.hb-t').hover(); await warte(150);
    const v = await p.evaluate(async (VOR) => { const e = eval(VOR); if (!e) return null; const i = e.querySelector('img'); if (!i.complete) await new Promise((r) => { i.onload = i.onerror = r; }); const r = e.getBoundingClientRect(), z = document.querySelector('#handbuch details[open] li[data-hb]:has(.hb-zeig) .hb-t').getBoundingClientRect(); return { src: i.getAttribute('src'), w: i.naturalWidth, x: r.left, y: r.top, b: r.width, h: r.height, ueber: !(r.right <= z.left || r.left >= z.right || r.bottom <= z.top || r.top >= z.bottom) }; }, VOR);
    ok(v && v.src.endsWith('handbuch-bilder/' + id + '.webp') && v.w >= 400, 'Hover über einen Punkt zeigt sein Vorschaubild (geladen, mindestens 400 px breit)', JSON.stringify(v));
    ok(v && !v.ueber && v.x >= 0 && v.x + v.b <= 1280 && v.y >= 0 && v.y + v.h <= 800, 'die Vorschau verdeckt den Punkt nicht und steht ganz auf dem Schirm', JSON.stringify(v));
    const nachher = await li.boundingBox();
    ok(vorher && nachher && Math.abs(vorher.y - nachher.y) < 1 && Math.abs(vorher.height - nachher.height) < 1, 'die Vorschau verschiebt nichts im Fenster', JSON.stringify({ vorher, nachher }));
    ok(p.anfragen.filter((u) => /handbuch-bilder\//.test(u)).length === 1, 'geholt wurde genau dieses eine Bild', p.anfragen.filter((u) => /handbuch-bilder\//.test(u)).join(' '));
    await p.mouse.move(5, 5); await warte(150);
    ok(await p.evaluate((VOR) => !eval(VOR), VOR), 'weg vom Punkt verschwindet die Vorschau');
    /* Fokus per Tastatur: der Kern zeigt die Vorschau nur bei :focus-visible – also wirklich mit Tab dorthin, nicht mit focus(). */
    const zweiter = p.locator('#handbuch details[open] li[data-hb]:has(.hb-zeig)').nth(1), id2 = await kennung(p, await zweiter.getAttribute('data-hb'));
    await p.locator('#handbuch details[open] li[data-hb]:has(.hb-zeig)').first().locator('.hb-zeig').focus(); await p.keyboard.press('Tab'); await warte(150);
    ok(await p.evaluate(([VOR, id]) => { const e = eval(VOR); return !!e && document.activeElement.closest('li[data-hb]') && e.querySelector('img').getAttribute('src').endsWith('/' + id + '.webp'); }, [VOR, id2]), 'Fokus per Tastatur (Tab) auf einen Punkt zeigt seine Vorschau', id2);
    await p.keyboard.press('Escape'); await warte(200);
    ok(await p.evaluate((VOR) => !document.getElementById('handbuch') && !eval(VOR), VOR), 'Handbuch zu → keine Vorschau bleibt stehen');
    await p.context().close();
    const q = await seite({ breite: 412, hoehe: 860 }); await oeffneHandbuch(q);
    await q.locator('#handbuch summary').nth(1).tap();
    const lh = q.locator('#handbuch details[open] li[data-hb]:has(.hb-zeig)').first(), idh = await kennung(q, await lh.getAttribute('data-hb'));
    await lh.locator('.hb-bild').tap(); await warte(500);   /* der Kern schließt per 🖼 nur eine Vorschau, die älter als 400 ms ist */
    const vh = await q.evaluate((VOR) => { const e = eval(VOR); if (!e) return null; const r = e.getBoundingClientRect(); return { src: e.querySelector('img').getAttribute('src'), x: r.left, r: r.right, y: r.top, u: r.bottom }; }, VOR);
    ok(vh && vh.src.endsWith('/' + idh + '.webp') && vh.x >= 0 && vh.r <= 412 && vh.y >= 0 && vh.u <= 860, 'am Handy: Tipp aufs Bild-Symbol zeigt die Vorschau, ganz auf dem Schirm', JSON.stringify(vh));
    await lh.locator('.hb-bild').tap(); await warte(500);
    ok(await q.evaluate((VOR) => !eval(VOR), VOR), 'noch ein Tipp aufs Bild-Symbol (später als 400 ms) schließt sie wieder');
    /* Offen per Tipp, dann das Handbuch mit × schließen: die Vorschau hängt am body und muss trotzdem gehen. */
    await lh.locator('.hb-bild').tap(); await warte(500);
    await q.locator('.fkopf [data-a=fenster-zu]').tap(); await warte(250);
    ok(await q.evaluate((VOR) => !document.getElementById('handbuch') && !eval(VOR), VOR), 'am Handy: Handbuch mit × zu → die Vorschau geht mit');
    await q.context().close();
  }

  if (NUR.includes('4')) {
    console.log('4 · Zeigen: Seite aufschlagen, roter Ring um die Stelle');
    const fall = async (p, kennung, wahl, seite) => {
      await oeffneHandbuch(p);
      const s = await stelle(p, kennung), det = p.locator(`#handbuch details:has(li[data-hb="${s}"])`); await det.locator('summary').click();
      await p.locator(`#handbuch li[data-hb="${s}"] .hb-zeig`).click(); await warte(500);
      const r = await p.evaluate((wahl) => { const ring = document.querySelector('.hb-ring'), el = document.querySelector(wahl); if (!ring || !el) return { ring: !!ring, el: !!el };
        const a = ring.getBoundingClientRect(), b = el.getBoundingClientRect(), s = getComputedStyle(ring);
        return { ring: true, el: true, umschliesst: a.left <= b.left && a.top <= b.top && a.right >= b.right && a.bottom >= b.bottom && a.width <= b.width + 40, rot: /rgb\(224, 48, 42\)/.test(s.borderTopColor), sicht: b.top >= 0 && b.bottom <= innerHeight, view: window.__mixarium.zustand.view, fenster: !!document.querySelector('.fenster') }; }, wahl);
      ok(r.ring && r.el && r.umschliesst && r.rot && r.sicht && !r.fenster && r.view === seite, `„Zeigen“ bei ${kennung}: Handbuch zu, Seite „${seite}“ offen, roter Ring genau um die Stelle`, JSON.stringify(r));
      return r;
    };
    const p = await seite();
    await fall(p, 'kosten', '[data-a=kosten]', 'getraenk');
    await fall(p, 'toWaehlen', '[data-a=to-waehlen]', 'mehr');
    await fall(p, 'ladenNeu', '[data-a=ek-laden-neu]', 'einkauf');
    const puls = await p.evaluate(() => getComputedStyle(document.querySelector('.hb-ring')).animationName);
    ok(puls === 'none', 'bei „weniger Bewegung“ pulsiert der Ring nicht', puls);
    await p.mouse.click(640, 400); await warte(150);
    ok(!(await p.locator('.hb-ring').count()), 'ein Tipp irgendwohin nimmt den Ring weg');
    ok(!p.fehler.length, 'keine Fehler', p.fehler.join(' | '));
    await p.context().close();
    const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
    const q = await k.newPage(); q.fehler = []; q.on('pageerror', (e) => q.fehler.push(e.message)); await q.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await q.goto(ORT); await q.waitForSelector('.karte'); await warte(500);
    await fall(q, 'sinn', '.suchfeld [data-a=sinn]', 'start');
    ok(await q.evaluate(() => getComputedStyle(document.querySelector('.hb-ring')).animationName === 'hb-puls'), 'sonst pulsiert der Ring');
    await k.close();
  }

  if (NUR.includes('5')) {
    console.log('5 · Sprachen: Englisch, Spanisch (maschinell)');
    const texte = async (p) => p.locator('#handbuch .hb-t, #handbuch summary span, #handbuch .hb-einl h3').evaluateAll((l) => l.map((e) => e.textContent.trim()));   /* textContent: eingeklappte Themen haben kein innerText */
    const de = await seite(); await oeffneHandbuch(de); const tDe = await texte(de); await de.context().close();
    const en = await seite({ sprache: 'en-US' }); await oeffneHandbuch(en); const tEn = await texte(en);
    ok(tEn.length === tDe.length && tEn.every((x, i) => x !== tDe[i] || /^[\d\s·⛶✦✥＋✎×AA→]+$/.test(x)) && /What the Mixarium can do/.test(tEn.join('|')), 'auf Englisch ist jeder Text englisch', tEn.filter((x, i) => x === tDe[i]).slice(0, 3).join(' · '));
    await en.context().close();
    const es = await seite({ sprache: 'es-ES' }); await oeffneHandbuch(es); const tEs = await texte(es);
    const gleich = tEs.filter((x) => tDe.includes(x) || tEn.includes(x));
    ok(tEs.length === tDe.length && !gleich.length, 'auf Spanisch steht kein deutscher oder englischer Text (maschinell übersetzt)', gleich.slice(0, 3).join(' · '));
    await es.context().close();
  }
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.stack || f)); }
await schluss();
