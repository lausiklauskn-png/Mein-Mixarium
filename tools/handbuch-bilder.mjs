// Vorschaubilder fürs Handbuch (Klaus 22.12.2026: „mit der Maus auf den Punkt … als Vorschau ein Bild davon, und die Stelle ist rot eingekreist“).
// Für jede Kennung aus neu/handbuch.mjs (ZIELE) schlägt die App über denselben Weg wie „Zeigen“ die Seite auf (window.__mixarium.handbuch.weg),
// ein Ausschnitt um die Stelle wird aufgenommen, ein roter Kreis eingezeichnet und als WebP 480 × 300 unter neu/handbuch-bilder/<kennung>.webp
// abgelegt (Ziel ≤ 22 KB, die Probe erlaubt 25 KB). Schirm: 1280 × 800 (art 'b' und ''), 412 × 860 (art 'h'); frisches Gerät mit den Startgetränken.
// Aufruf: node tools/handbuch-bilder.mjs            (alle)
//         NUR=kosten,sinn node tools/handbuch-bilder.mjs   (einzelne)
// Danach: node tests/smoke_neu_handbuch.mjs. Wer einen Punkt ändert oder ein Knopf wandert, baut die Bilder neu.
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { mkdirSync, writeFileSync, readdirSync, statSync, rmSync } from 'node:fs'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.cwd(), ZIEL = join(WURZEL, 'neu/handbuch-bilder'), NUR = (process.env.NUR || '').split(',').filter(Boolean);
const B = 480, H = 300, GRENZE = 22 * 1024;
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
const { ZIELE } = await import(join(WURZEL, 'neu/handbuch.mjs'));
mkdirSync(ZIEL, { recursive: true });
const browser = await chromium.launch();
const fehlt = []; let n = 0;
for (const [art, breite, hoehe] of [['b', 1280, 800], ['h', 412, 860]]) {
  const ids = Object.entries(ZIELE).filter(([id, [, , a]]) => (art === 'b' ? a !== 'h' : a === 'h') && (!NUR.length || NUR.includes(id))).map(([id]) => id);
  if (!ids.length) continue;
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: breite, height: hoehe }, serviceWorkers: 'block', hasTouch: art === 'h', reducedMotion: 'reduce' });
  const p = await k.newPage(); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(ORT); await p.waitForSelector('.karte', { timeout: 30000 });
  await p.mouse.click(2, hoehe - 2);   /* der erste Tipp lässt die scharfen Startbilder nachladen */
  await p.waitForFunction(() => !document.querySelector('img.foto.vorschau'), null, { timeout: 30000 }).catch(() => {});
  await p.addStyleTag({ content: '*{transition:none!important;animation:none!important;caret-color:transparent!important}.mxtoast{display:none!important}' });
  for (const id of ids) {
    const [, wahl] = ZIELE[id];
    const t = await p.evaluate((id) => window.__mixarium.handbuch.weg(id), id);
    if (!t || t.roh !== 1 || !t.da) { fehlt.push(`${id} (${t ? t.roh : 0} Treffer${t && !t.da ? ', verdeckt' : ''})`); continue; }
    await p.waitForTimeout(250);
    const r = await p.evaluate((wahl) => { const e = [...document.querySelectorAll(wahl)].find((x) => x.getClientRects().length); e.scrollIntoView({ block: 'center', inline: 'nearest' }); const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; }, wahl);
    /* Ausschnitt 16:10 um die Stelle: groß genug für Umgebung (Faktor 2,6), mindestens 360 px breit, höchstens der ganze Schirm. */
    let w = Math.max(360, r.w * 2.6, r.h * 2.6 * B / H); w = Math.min(w, breite, hoehe * B / H); const h = w * H / B;
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const clip = { x: Math.max(0, Math.min(breite - w, cx - w / 2)), y: Math.max(0, Math.min(hoehe - h, cy - h / 2)), width: w, height: h };
    const s = w / B, dick = Math.max(4, 3.5 * s), pad = Math.max(10, 8 * s);
    await p.evaluate(({ r, dick, pad, clip }) => { const d = document.createElement('div'); d.id = 'hb-kreis';
      const x = Math.max(clip.x + dick, r.x - pad), y = Math.max(clip.y + dick, r.y - pad), x2 = Math.min(clip.x + clip.width - dick, r.x + r.w + pad), y2 = Math.min(clip.y + clip.height - dick, r.y + r.h + pad);
      d.style.cssText = `position:fixed;z-index:9999;pointer-events:none;left:${x}px;top:${y}px;width:${x2 - x}px;height:${y2 - y}px;border:${dick}px solid #e0201b;border-radius:50%;box-shadow:0 0 0 ${dick / 2}px rgba(255,255,255,.8)`;
      document.body.append(d); }, { r, dick, pad, clip });
    const png = await p.screenshot({ clip });
    await p.evaluate(() => document.getElementById('hb-kreis')?.remove());
    let q = 0.72, webp;
    do {
      webp = Buffer.from((await p.evaluate(async ({ b64, B, H, q }) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = B; c.height = H; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, B, H); return c.toDataURL('image/webp', q); }, { b64: png.toString('base64'), B, H, q })).split(',')[1], 'base64');
      q -= 0.08;
    } while (webp.length > GRENZE && q > 0.2);
    writeFileSync(join(ZIEL, id + '.webp'), webp); n++;
    console.log(`  ${id.padEnd(14)} ${art} ${String(Math.round(webp.length / 1024)).padStart(3)} KB  q ${(q + 0.08).toFixed(2)}`);
  }
  await k.close();
}
await browser.close(); srv.close();
/* Bilder, deren Kennung es nicht mehr gibt, fliegen heraus (nur beim vollen Lauf). */
if (!NUR.length) for (const f of readdirSync(ZIEL)) if (!ZIELE[f.replace(/\.webp$/, '')]) { rmSync(join(ZIEL, f)); console.log('  entfernt: ' + f); }
const summe = readdirSync(ZIEL).reduce((s, f) => s + statSync(join(ZIEL, f)).size, 0);
console.log(`\n${n} Bilder geschrieben · zusammen ${Math.round(summe / 1024)} KB in neu/handbuch-bilder/${fehlt.length ? ' · NICHT gefunden: ' + fehlt.join(', ') : ''}`);
process.exitCode = fehlt.length ? 1 : 0;
