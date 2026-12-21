// Probe der neuen PWA für Paket K (Klaus 21.12.2026, wie Mein Rezeptbuch 0.35): Läden der Einkaufsliste als eigene Listen, Posten ziehen (in
// einen anderen Laden, eine andere Warengruppe, an eine andere Stelle), Notieren je Laden, Umbenennen und Löschen, Druck nach Läden – und das
// Rand-Mitscrollen beim Ziehen. A = 1280 px mit der Maus, B = 1280 px kurzes Fenster (Mitscrollen), C = 360 px mit dem Finger über CDP.
//   node tests/smoke_neu_einkauf_laeden.mjs · NUR=A,B,C · WURZEL=<Kopie>   Schlusszeile „N grün · M ROT“.   (am Gerät NICHT gemessen)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const ART = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html';
  try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': ART[extname(p)] || 'application/octet-stream' }); a.end(d); } catch (e) { a.writeHead(404); a.end('fehlt'); } });
await new Promise((r) => server.listen(0, r));
const U = `http://localhost:${server.address().port}/Mein-Mixarium/`, ORT = U + 'neu/';
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const b = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const schluss = async () => { try { await b.close(); } catch (e) { /* schon zu */ } server.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (e) => { rot++; console.log('  ✗ ROT: Absturz — ' + String(e && e.message || e).split('\n')[0]); await schluss(); });
const LIMO = { id: 1, uid: 'g-limo', name: 'Ingwer-Limonade', cat: 'limo', glass: 'highball', temp: 'kalt', servings: 2, prepTime: 10, alcohol: false, folder: '', img: '', notes: '', ings: [{ id: 0, amt: '4', unit: 'cl', name: 'Ingwersirup', note: '' }], steps: [{ txt: 'Mischen.' }], created: '2026-12-01T10:00:00.000Z', modified: '2026-12-01T10:00:00.000Z' };
const NAMEN = ['Orangensaft', 'Ananassaft', 'Maracujasaft', 'Mangonektar', 'Grenadinesirup', 'Holundersirup', 'Sodawasser', 'Tonic Water', 'Mineralwasser', 'Weißer Rum', 'Gin', 'Wodka', 'Milch', 'Sahne', 'Joghurt', 'Zitronen', 'Limetten', 'Orangen', 'Minze', 'Honig', 'Zimt', 'Kardamom', 'Strohhalme', 'Servietten'];
const POSTEN = [1, 2, 3].flatMap((n) => NAMEN.map((x, i) => ({ id: n * 100 + i + 0.5, name: n === 1 ? x : `${x} ${n}`, unit: 'cl', wert: 10, text: '', fuer: ['Ingwer-Limonade'], ok: false })));
async function seite(breite, hoehe, handy, lae = { laeden: { Supermarkt: [], 'Getränkemarkt': [] }, laden: 'Supermarkt' }) {
  const c = await b.newContext({ viewport: { width: breite, height: hoehe }, locale: 'de-DE', serviceWorkers: 'block', hasTouch: handy, isMobile: handy }), p = await c.newPage(); p.fehler = []; p.geladen = []; p.on('request', (q) => p.geladen.push(q.url()));
  p.on('pageerror', (e) => p.fehler.push(e.message)); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(U + 'impressum.html'); await p.evaluate(({ g, e, l }) => new Promise((ja) => { const a = indexedDB.open('KuechenKern-mixarium', 1); a.onupgradeneeded = () => a.result.createObjectStore('zustand'); a.onsuccess = () => { const t = a.result.transaction('zustand', 'readwrite'), s = t.objectStore('zustand');
    s.put({ getraenke: g, ordner: [], karten: [], einkauf: e, einkaufLaeden: l, anlaesse: [], einstellungen: { ohneAlkohol: false, sprache: null }, knoten: null }, 'alles'); s.put({ ton: 'hell' }, 'einst'); t.oncomplete = () => { a.result.close(); ja(); }; }; }), { g: [LIMO], e: POSTEN, l: lae });
  await p.goto(ORT); await p.waitForSelector('.mx .titel'); await warte(600); p.vorEinkauf = p.geladen.some((u) => u.includes('einkauf-ziehen') || u.includes('einkauf.css') || u.includes('laeden.mjs'));
  await p.evaluate(() => { const z = window.__mixarium.zustand; z.view = 'einkauf'; window.__mixarium.zeichne(); }); await p.waitForSelector('.ek-laden, .gruppe-e'); await warte(300);
  return { p, c, cdp: handy ? await c.newCDPSession(p) : null };
}
const lae = (p) => p.evaluate(() => JSON.parse(JSON.stringify(window.__mixarium.sammlung.einkaufLaeden)));
const ek = (p) => p.evaluate(() => JSON.parse(JSON.stringify(window.__mixarium.sammlung.einkauf)));
const laden = (p, l) => p.locator(`.ek-laden[data-l="${l}"]`);
const zs = (k) => `.ek-laden .posten[data-k="${k}"]`;
const mitteVon = (p, sel) => p.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: r.top, b: r.bottom, l: r.left, r: r.right, w: r.width }; });
const oben = (p, sel, y) => p.locator(sel).first().evaluate((e, y) => { let sc = e.parentElement; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement; (sc && sc !== document.body ? sc : document.scrollingElement).scrollTop += e.getBoundingClientRect().top - y; }, y).then(() => warte(100));
const ladenVonK = (p, k) => p.locator(zs(k)).first().evaluate((e) => e.closest('.ek-laden').dataset.l);
const gruppeVonK = (p, k) => p.locator(zs(k)).first().evaluate((e) => e.closest('.gruppe-e').dataset.g);
const rollStand = (p) => p.evaluate(() => Math.round([document.scrollingElement, ...document.querySelectorAll('.mx *')].reduce((n, e) => n + (e.scrollTop || 0), 0)));
async function mausZug(p, von, nach, { halten = 0 } = {}) {
  await p.mouse.move(von.x, von.y); await p.mouse.down(); await p.mouse.move(von.x + 3, von.y + 4); await p.mouse.move(von.x + 6, von.y + 8);
  for (let i = 1; i <= 10; i++) await p.mouse.move(von.x + (nach.x - von.x) * i / 10, von.y + (nach.y - von.y) * i / 10);
  if (halten) { const ende = Date.now() + halten; let i = 0; while (Date.now() < ende) { await p.mouse.move(nach.x, nach.y + (i++ % 2)); await warte(60); } }
}
const finger = (cdp, type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const NUR = process.env.NUR ? process.env.NUR.split(',') : null;
const block = async (n, f) => { if (NUR && !NUR.includes(n)) return; try { await f(); } catch (x) { rot++; console.log('  ✗ ROT: Absturz — ' + String(x && x.message || x).split('\n')[0]); } };

await block('A', async () => {
  console.log('A · 1280 px mit der Maus');
  const { p, c } = await seite(1280, 820, false);
  ok(!p.vorEinkauf, 'der Start lädt den Baustein der Läden nicht (erst die Einkaufsliste)'); ok(p.geladen.some((u) => u.includes('einkauf-ziehen')), 'mit der Einkaufsliste ist er geladen');
  ok(await p.locator('.ek-laden').count() === 2 && await laden(p, 'Getränkemarkt').locator('.posten').count() === 0 && await laden(p, 'Supermarkt').locator('.posten').count() === POSTEN.length, 'alte Daten: zwei Läden als Listen, alles im ersten');
  let a = await mitteVon(p, '.ek-laden[data-l="Supermarkt"]'), b2 = await mitteVon(p, '.ek-laden[data-l="Getränkemarkt"]');
  ok(Math.abs(a.t - b2.t) < 2 && b2.l >= a.r - 1 && a.w >= 280 && b2.w >= 280, 'breit: die Läden stehen nebeneinander, jede Spalte mindestens 280 px', `${a.t}/${b2.t} ${a.w}/${b2.w}`);
  const rum = '109.5'; await oben(p, zs(rum), 200); let von = await mitteVon(p, zs(rum)), nach = { x: (await mitteVon(p, '.ek-laden[data-l="Getränkemarkt"]')).x, y: von.y };   /* seitlich in die kurze Spalte, weit unter ihrem Inhalt */
  await mausZug(p, von, nach); ok(await laden(p, 'Getränkemarkt').evaluate((e) => e.classList.contains('ek-ziel-in')), 'ein Rahmen zeigt den Ziel-Laden, auch weit unter dem Inhalt einer kurzen Spalte'); await p.mouse.up(); await warte(200);
  let l = await lae(p); ok(l.zuLaden && l.zuLaden[rum] === 'Getränkemarkt' && await ladenVonK(p, rum) === 'Getränkemarkt', 'der Rum steht jetzt im Getränkemarkt, gespeichert', JSON.stringify(l.zuLaden));
  ok(!(await ek(p)).find((x) => String(x.id) === rum).ok, 'das Ziehen hat nicht abgehakt');
  const saftL = await laden(p, 'Supermarkt').locator('.gruppe-e[data-g="saft"] .posten').evaluateAll((z) => z.map((x) => x.dataset.k));
  const letzter = saftL[saftL.length - 1]; await oben(p, '.ek-laden[data-l="Supermarkt"] .gruppe-e[data-g="wasser"]', 400); von = await mitteVon(p, zs(letzter)); nach = await mitteVon(p, '.ek-laden[data-l="Supermarkt"] .gruppe-e[data-g="wasser"] h3');
  await mausZug(p, von, nach); await p.mouse.up(); await warte(200); l = await lae(p);
  ok(l.zuGruppe && l.zuGruppe[letzter] === 'wasser' && await gruppeVonK(p, letzter) === 'wasser', 'ein Posten in eine andere Warengruppe gezogen', JSON.stringify(l.zuGruppe));
  await oben(p, '.ek-laden[data-l="Supermarkt"] .gruppe-e[data-g="saft"]', 150); von = await mitteVon(p, zs(saftL[2])); const e0 = await mitteVon(p, zs(saftL[0]));
  await mausZug(p, von, { x: e0.x, y: e0.t + 4 }); ok(await p.locator(zs(saftL[0])).evaluate((z) => z.classList.contains('ek-ziel-vor')), 'ein Strich zeigt, wohin der Posten fällt'); await p.mouse.up(); await warte(200);
  const r1 = await laden(p, 'Supermarkt').locator('.gruppe-e[data-g="saft"] .posten').evaluateAll((z) => z.map((x) => x.dataset.k));
  ok(r1[0] === saftL[2] && r1[1] === saftL[0], 'an eine andere Stelle gezogen: er steht dort', r1.slice(0, 3).join(','));
  await p.locator(zs(r1[3])).click(); await warte(150); ok((await ek(p)).find((x) => String(x.id) === r1[3]).ok, 'ein kurzer Klick hakt ab');
  await p.locator('.ek-laden[data-l="Getränkemarkt"] [data-form=ek-eigen] input').fill('Eiswürfel'); await p.keyboard.press('Enter'); await warte(200);
  ok(await laden(p, 'Getränkemarkt').locator('.posten', { hasText: 'Eiswürfel' }).count() === 1 && await laden(p, 'Supermarkt').locator('.posten', { hasText: 'Eiswürfel' }).count() === 0, 'im Getränkemarkt notiert → steht im Getränkemarkt');
  await p.click('[data-a=ek-laden-neu]'); await p.fill('#ladenform input', 'Wochenmarkt'); await p.click('#ladenform button[type=submit]'); await warte(200);
  await p.click('[data-a=ek-laden-neu]'); await p.fill('#ladenform input', 'Bäcker'); await p.click('#ladenform button[type=submit]'); await warte(200);
  const sp = await p.locator('.ek-laden').evaluateAll((x) => x.map((e) => { const r = e.getBoundingClientRect(); return { t: Math.round(r.top), w: Math.round(r.width) }; }));
  ok(sp.length === 4 && sp.every((x) => x.t === sp[0].t && x.w >= 280), 'vier Läden in einer Reihe, keine Spalte schmaler als 280 px', JSON.stringify(sp));
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'die Seite läuft nicht quer');
  await p.click('.ek-laden[data-l="Getränkemarkt"] [data-a=ek-laden-menue]'); await p.fill('#ladenumform input', 'Getränkehandel'); await p.click('#ladenumform button[type=submit]'); await warte(200); l = await lae(p);
  ok(Object.keys(l.laeden).join() === 'Supermarkt,Getränkehandel,Wochenmarkt,Bäcker' && l.zuLaden[rum] === 'Getränkehandel', 'umbenannt: Platz und Posten ziehen mit', Object.keys(l.laeden).join());
  await p.locator('.ek-laden[data-l="Bäcker"]').scrollIntoViewIfNeeded(); await p.locator(zs(rum)).scrollIntoViewIfNeeded(); von = await mitteVon(p, zs(rum)); nach = await mitteVon(p, '.ek-laden[data-l="Bäcker"] .ek-laden-leer');
  await mausZug(p, von, nach); await p.mouse.up(); await warte(200);
  await p.click('.ek-laden[data-l="Bäcker"] [data-a=ek-laden-menue]'); await p.click('[data-a=ek-laden-weg]');
  ok(/zurück in „Supermarkt“/.test(await p.locator('.fenster').innerText()), 'Löschen fragt vorher und sagt, wohin die Posten gehen'); await p.click('[data-a=fenster-ja]'); await warte(200); l = await lae(p);
  ok(!l.laeden['Bäcker'] && await ladenVonK(p, rum) === 'Supermarkt', 'gelöscht: seine Posten stehen wieder im ersten Laden');
  await p.evaluate(() => { window.__gedruckt = 0; const alt = HTMLIFrameElement.prototype.__lookupGetter__('contentWindow'); Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', { get() { const w = alt.call(this); if (w && this.hasAttribute('data-kern-druck')) w.print = () => { window.__gedruckt++; }; return w; } }); });
  if (!(await p.locator('[data-a=ek-drucken]').count())) await p.click('[data-a=druck-auf]'); await p.click('[data-a=ek-drucken]'); await p.waitForFunction(() => window.__gedruckt === 1, null, { timeout: 10000 }).catch(() => {});
  const html = await p.evaluate(() => [...document.querySelectorAll('iframe[data-kern-druck]')].pop()?.srcdoc || '');
  const iS = html.indexOf('<h2 class="abschnitt">Supermarkt'), iG = html.indexOf('<h2 class="abschnitt">Getränkehandel'), iE = html.indexOf('Eiswürfel');
  ok(iS > 0 && iG > iS && iE > iG, 'gedruckt wird je Laden unter seiner eigenen Überschrift', `${iS} ${iG} ${iE}`);
  const sich = JSON.parse(await p.evaluate(() => window.__mixarium.sicherung()));
  ok(sich.einkaufLaeden && sich.einkaufLaeden.zuGruppe && sich.einkaufLaeden.zuGruppe[letzter] === 'wasser', 'die Sicherung trägt die Zuordnung');
  ok(p.fehler.length === 0, 'keine Fehler auf der Seite', p.fehler.join(' | '));
  await c.close();
});

await block('B', async () => {
  console.log('B · 1280 px, kurzes Fenster: Mitscrollen mit der Maus');
  const { p, c } = await seite(1280, 520, false);
  const gsel = (await p.locator('.ek-laden').count()) ? '.ek-laden[data-l="Supermarkt"] ' : '';
  const letzteGr = await p.locator(gsel + '.gruppe-e').last().getAttribute('data-g');
  await p.locator(`${gsel}.gruppe-e[data-g="${letzteGr}"] h3`).scrollIntoViewIfNeeded(); const r0 = await rollStand(p); const h3 = await mitteVon(p, `${gsel}.gruppe-e[data-g="${letzteGr}"] h3`);
  ok(r0 > 400, 'Ausgangslage: die Liste ist so lang, dass unten gescrollt werden musste', String(r0));
  await p.mouse.move(h3.x, h3.y); await p.mouse.down(); await warte(400); { const ende = Date.now() + 4000; let i = 0; while (Date.now() < ende) { await p.mouse.move(h3.x, 8 + (i++ % 2)); await warte(60); } }
  const r1 = await rollStand(p); const lage = await p.evaluate(() => { const z = document.querySelector('.gruppe-e.zieht'); return z ? Math.round(z.getBoundingClientRect().top) : null; });
  ok(r1 < r0 - 300, 'eine ganze Warengruppe: am oberen Rand scrollt die Liste mit', `${r0} → ${r1}`);
  ok(lage != null && lage > -80 && lage < 120, 'die gezogene Gruppe bleibt beim Mitscrollen unter dem Zeiger', String(lage));
  const g1 = await mitteVon(p, gsel + '.gruppe-e:not(.zieht) h3'); await p.mouse.move(h3.x, g1.t + 2); await warte(100); await p.mouse.up(); await warte(300);
  ok((await p.locator(gsel + '.gruppe-e').first().getAttribute('data-g')) === letzteGr, 'die letzte Gruppe steht danach ganz oben');
  const unten = await laden(p, 'Supermarkt').locator('.posten').last().getAttribute('data-k'), obenGr = await laden(p, 'Supermarkt').locator('.gruppe-e').first().getAttribute('data-g');
  await p.locator(zs(unten)).scrollIntoViewIfNeeded(); const q0 = await rollStand(p); const von = await mitteVon(p, zs(unten));
  await mausZug(p, von, { x: von.x, y: 8 }, { halten: 4000 }); const q1 = await rollStand(p);
  ok(q1 < q0 - 300, 'ein Posten: am oberen Rand scrollt die Liste mit (Maus)', `${q0} → ${q1}`);
  const z1 = await mitteVon(p, `.ek-laden[data-l="Supermarkt"] .gruppe-e[data-g="${obenGr}"] .posten`);
  for (let i = 1; i <= 6; i++) await p.mouse.move(von.x, 8 + (z1.t + 4 - 8) * i / 6); await warte(100); await p.mouse.up(); await warte(300);
  ok(await gruppeVonK(p, unten) === obenGr, 'der Posten von ganz unten steht jetzt oben in der ersten Gruppe', `${unten}: ${await gruppeVonK(p, unten)}`);
  ok(p.fehler.length === 0, 'keine Fehler auf der Seite', p.fehler.join(' | '));
  await c.close();
});

await block('C', async () => {
  console.log('C · 360 px mit dem Finger');
  const { p, c, cdp } = await seite(360, 740, true, { laeden: { Supermarkt: [], 'Getränkemarkt': [] }, laden: 'Supermarkt', zuLaden: { '109.5': 'Getränkemarkt' } });
  const a = await mitteVon(p, '.ek-laden[data-l="Supermarkt"]'), b2 = await mitteVon(p, '.ek-laden[data-l="Getränkemarkt"]');
  ok(b2.t >= a.b - 1 && Math.abs(a.l - b2.l) < 2, 'schmal: die Läden stehen untereinander', `${a.b}/${b2.t}`);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'schmal: nichts läuft quer');
  const tipK = await laden(p, 'Supermarkt').locator('.posten').nth(1).getAttribute('data-k'); await p.locator(zs(tipK)).scrollIntoViewIfNeeded(); let t = await mitteVon(p, zs(tipK));
  await finger(cdp, 'touchStart', t.x, t.y); await warte(60); await finger(cdp, 'touchEnd'); await warte(200);
  ok((await ek(p)).find((x) => String(x.id) === tipK).ok, 'ein kurzer Fingertipp hakt ab');
  const k = '109.5'; await p.locator(zs(k)).scrollIntoViewIfNeeded(); const f0 = await rollStand(p); t = await mitteVon(p, zs(k));
  ok(f0 > 800, 'Ausgangslage: der Getränkemarkt liegt weit unten', String(f0));
  await finger(cdp, 'touchStart', t.x, t.y); await warte(500); for (let i = 1; i <= 8; i++) { await finger(cdp, 'touchMove', t.x, t.y + (30 - t.y) * i / 8); await warte(25); }
  { const ende = Date.now() + 6000; let i = 0; while (Date.now() < ende) { await finger(cdp, 'touchMove', t.x, 30 + (i++ % 2)); await warte(60); } }
  const f1 = await rollStand(p); ok(f1 < f0 - 600, 'am oberen Rand scrollt die Liste unter dem Finger mit', `${f0} → ${f1}`);
  const z = await mitteVon(p, '.ek-laden[data-l="Supermarkt"] .gruppe-e .posten');
  for (let i = 1; i <= 6; i++) { await finger(cdp, 'touchMove', t.x, 30 + (z.t + 4 - 30) * i / 6); await warte(30); } await finger(cdp, 'touchEnd'); await warte(400);
  ok(await ladenVonK(p, k) === 'Supermarkt' && (await lae(p)).zuLaden[k] === 'Supermarkt', 'der Rum ist von unten nach oben in den Supermarkt gezogen, gespeichert');
  ok(!(await ek(p)).find((x) => String(x.id) === k).ok, 'das Ziehen mit dem Finger hat nicht abgehakt');
  ok(p.fehler.length === 0, 'keine Fehler auf der Seite', p.fehler.join(' | '));
  await c.close();
});
await schluss();
