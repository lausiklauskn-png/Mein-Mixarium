// Probe im echten Browser (Klaus 22.12.2026, Tab S6 quer): die Seitenleiste soll selbst scrollen, nicht die Seite rechts.
// Gemessen auf main (c07e1ca): die breite Leiste war höher als der Schirm (567 px bei 560), unten abgeschnitten, ohne eigenen Scroll –
// „Einklappen“, Bibliothek und Bücher waren nicht erreichbar. Gegenstück zu Mein Rezeptbuch (PWA 0.38.1).
//  A · Selbst-Riegel: der letzte Eintrag liegt anfangs unter dem Schirmrand,
//  B · das Rad über der Leiste scrollt die Leiste, rechts bleibt alles stehen,
//  C · danach ist der letzte Eintrag ganz zu sehen,
//  D · der Breiten-Griff reicht über die volle Höhe und wandert nicht mit,
//  E · eingeklappt schneidet kein Scroll-Kasten die Navi-Zahl ab,
//  F · ein Wisch mit dem Finger scrollt ebenfalls die Leiste,
//  H · in jeder Ansicht (Einkauf mit langer Liste) läuft das Rad auch am Ende der Leiste nicht auf die Seite über.
// Aufruf: node tests/smoke_neu_leiste_scroll.mjs   (am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.svg': 'image/svg+xml', '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
let beendet = false;
const ende = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); await ende(); });

async function seite({ breite = 1280, hoehe = 560, finger = false } = {}) {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: hoehe }, serviceWorkers: 'block', hasTouch: finger });
  const p = await k.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 }); await warte(700);
  await p.evaluate(() => { window.__mixarium.einstellungen.navZu = false; window.__mixarium.zeichne(); }); await warte(200);
  return p;
}
const KASTEN = `(() => { const k = document.querySelector('.mx .nav'); const alle = [k, ...k.querySelectorAll('*')];
  return alle.find((e) => { const o = getComputedStyle(e).overflowY; return (o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight + 2; }) || null; })()`;
const RECHTS = `(() => { const k = document.querySelector('.mx .nav'); return [scrollY, ...[...document.querySelectorAll('body *')].filter((e) => !k.contains(e) && ['auto', 'scroll'].includes(getComputedStyle(e).overflowY)).map((e) => Math.round(e.scrollTop))].join(','); })()`;
const LETZTER = `[...document.querySelectorAll('.mx .nav button')].filter((b) => b.offsetParent).pop()`;
const aufklappen = async (p) => {
  for (const s of ['.mx .nav [data-a="bib-auf"]', '.mx .nav [data-a="druck-auf"]']) {
    const b = await p.$(s); if (b && (await b.getAttribute('aria-expanded')) !== 'true') { await b.click(); await warte(250); }
  }
};
const mitteDerLeiste = (p) => p.evaluate(() => { const r = document.querySelector('.mx .nav button[data-go="einkauf"]').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });

try {
  console.log('Seitenleiste scrollt selbst (1280 × 560, Bibliothek und Drucken aufgeklappt)');
  const p = await seite();
  await aufklappen(p);
  const vor = await p.evaluate(`(() => { const n = document.querySelector('.mx .nav'); const l = ${LETZTER}.getBoundingClientRect();
    return { navUnten: Math.round(n.getBoundingClientRect().bottom), letzterUnten: Math.round(l.bottom), hoehe: innerHeight }; })()`);
  ok(vor.letzterUnten > vor.hoehe, 'A · Selbst-Riegel: der letzte Eintrag liegt anfangs unter dem Schirmrand (sonst misst die Probe nichts)', JSON.stringify(vor));
  ok(vor.navUnten <= vor.hoehe + 1, 'A · die Leiste endet am Schirmrand (sie scrollt innen)', JSON.stringify(vor));
  const griff = () => p.evaluate(() => { const g = document.querySelector('.mx .nav .nav-breite'); if (!g) return null; const r = g.getBoundingClientRect(); return { top: Math.round(r.top), h: Math.round(r.height) }; });
  const griffVor = await griff();
  const b = await mitteDerLeiste(p); const scrollVor = await p.evaluate(RECHTS);
  await p.mouse.move(b.x, b.y);
  for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, 120); await warte(60); }
  await warte(300);
  const nach = await p.evaluate(`(() => { const k = ${KASTEN}; const l = ${LETZTER}.getBoundingClientRect();
    return { kasten: !!k, oben: k ? Math.round(k.scrollTop) : 0, lOben: Math.round(l.top), lUnten: Math.round(l.bottom), rechts: ${RECHTS}, hoehe: innerHeight }; })()`);
  ok(nach.kasten, 'B · in der Leiste gibt es einen Kasten, der scrollen kann');
  ok(nach.oben > 0, 'B · das Rad über der Leiste scrollt die Leiste', `scrollTop ${nach.oben}`);
  ok(nach.rechts === scrollVor, 'B · rechts bleibt dabei alles stehen', `${scrollVor} → ${nach.rechts}`);
  ok(nach.lUnten <= nach.hoehe && nach.lOben >= 0, 'C · danach ist der letzte Eintrag ganz zu sehen', JSON.stringify(nach));
  const griffNach = await griff();
  ok(griffVor && griffNach && griffNach.top === griffVor.top && griffNach.h === griffVor.h && griffNach.h >= 300, 'D · der Breiten-Griff reicht über die volle Höhe und wandert nicht mit', `${JSON.stringify(griffVor)} → ${JSON.stringify(griffNach)}`);

  console.log('Eingeklappt: die Zahl neben dem Symbol wird nicht abgeschnitten');
  await p.evaluate(() => { window.__mixarium.einstellungen.navZu = true; window.__mixarium.zeichne(); }); await warte(300);
  const zahl = await p.evaluate(() => { const z = [...document.querySelectorAll('.mx .nav .nzahl')].find((e) => e.offsetParent && e.textContent.trim()); if (!z) return null; const r = z.getBoundingClientRect();
    let e = z.parentElement, clip = { left: -1e9, right: 1e9 };
    while (e && !e.classList.contains('mx')) { const o = getComputedStyle(e); if (o.overflowX !== 'visible' || o.overflowY !== 'visible') { const bb = e.getBoundingClientRect(); clip = { left: Math.max(clip.left, bb.left), right: Math.min(clip.right, bb.right) }; } e = e.parentElement; }
    return { links: Math.round(r.left), rechts: Math.round(r.right), clipL: Math.round(clip.left), clipR: Math.round(clip.right) }; });
  ok(!!zahl, 'E · eingeklappt steht eine Zahl an einem Navi-Eintrag');
  ok(zahl && zahl.rechts <= zahl.clipR + 0.5 && zahl.links >= zahl.clipL - 0.5, 'E · kein Scroll-Kasten schneidet die Zahl ab', JSON.stringify(zahl));
  ok(!p.fehler.length, 'keine Fehler auf der Seite', p.fehler.join(' | '));
  await p.context().close();

  console.log('Mit dem Finger (1280 × 560)');
  const f = await seite({ finger: true });
  await aufklappen(f);
  const fb = await mitteDerLeiste(f); const fVor = await f.evaluate(RECHTS);
  const cdp = await f.context().newCDPSession(f);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: fb.x, y: fb.y }] });
  for (let i = 1; i <= 15; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: fb.x, y: fb.y - i * 20 }] }); await warte(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await warte(500);
  const fn = await f.evaluate(`(() => { const k = ${KASTEN}; return { oben: k ? Math.round(k.scrollTop) : 0, rechts: ${RECHTS} }; })()`);
  ok(fn.oben > 0, 'F · ein Wisch über der Leiste scrollt die Leiste', `scrollTop ${fn.oben}`);
  ok(fn.rechts === fVor, 'F · rechts bleibt dabei alles stehen', `${fVor} → ${fn.rechts}`);
  await f.context().close();

  console.log('In jeder Ansicht – Einkauf mit langer Liste');
  const v = await seite();
  await aufklappen(v);
  await v.click('.mx .nav button[data-go="einkauf"]'); await warte(700);
  for (let i = 1; i <= 40; i++) { const feld = await v.$('form.ek-eigen input'); if (!feld) break; await feld.fill('Posten ' + i); await feld.press('Enter'); await warte(40); }
  await warte(400);
  for (const zu of ['einkauf', 'start', 'karte', 'labor', 'mehr']) {
    await v.click(`.mx .nav button[data-go="${zu}"]`); await warte(600);
    await v.evaluate(`(() => { const k = ${KASTEN}; if (k) k.scrollTop = 0; })()`); await warte(100);
    const bb = await mitteDerLeiste(v); const r0 = await v.evaluate(RECHTS);
    await v.mouse.move(bb.x, bb.y);
    for (let i = 0; i < 16; i++) { await v.mouse.wheel(0, 160); await warte(40); }
    await warte(400);
    const n = await v.evaluate(`(() => { const k = ${KASTEN}; return { oben: k ? Math.round(k.scrollTop) : 0, rechts: ${RECHTS} }; })()`);
    ok(n.oben > 0 && n.rechts === r0, `H · Ansicht „${zu}“: das Rad scrollt nur die Leiste, rechts bleibt alles stehen`, `Leiste ${n.oben}, rechts ${r0} → ${n.rechts}`);
  }
  ok(!v.fehler.length, 'keine Fehler auf der Seite', v.fehler.join(' | '));
  await v.context().close();
} catch (e) { rot++; console.log('  ✗ ROT: Absturz — ' + e.message); }
await ende();
