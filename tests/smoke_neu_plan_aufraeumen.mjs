// Probe im echten Browser: ein gelöschtes Getränk bleibt nicht als unsichtbare Kennung im Wochenplan liegen (Klaus 08.12.2026, wie Mein Rezeptbuch 0.28.2).
// Geprüft: (1) alte Waisen räumt der Start weg (gespeichert), der übrige Plan bleibt; (2) Löschen nimmt das Getränk aus dem Plan; (3) „Rückgängig“
// bringt Getränk und Plan-Platz zurück. Aufruf: node tests/smoke_neu_plan_aufraeumen.mjs   (am Gerät NICHT gemessen)
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, normalize(p))); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/Mein-Mixarium/neu/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
process.on('unhandledRejection', (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); });
const browser = await chromium.launch(); const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const idb = (p, was, z) => p.evaluate(async ([was, z]) => { const d = await new Promise((g, s) => { const a = indexedDB.open('KuechenKern-mixarium', 1); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); });
  return new Promise((g, s) => { const t = d.transaction('zustand', was === 'lies' ? 'readonly' : 'readwrite'); const o = t.objectStore('zustand');
    if (was === 'lies') { const a = o.get('alles'); a.onsuccess = () => g(a.result); a.onerror = () => s(a.error); } else { o.put(z, 'alles'); t.oncomplete = () => g(); t.onerror = () => s(t.error); } }); }, [was, z]);
const stand = async (p) => { for (let i = 0; i < 40; i++) { const z = await idb(p, 'lies'); if (z?.getraenke?.length) return z; await warte(150); } return null; };
try {
  const k = await browser.newContext({ locale: 'de-DE', viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  const p = await k.newPage(); const fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
  await p.goto(ORT); await p.waitForSelector('[data-d]', { timeout: 30000 }); await warte(1200);
  let z = await stand(p); ok(!!z && z.getraenke.length > 2, 'Ausgangslage: Startgetränke gespeichert', String(z?.getraenke?.length));
  const [a, b] = z.getraenke.map((r) => r.uid);
  console.log('1 · Alte Waisen räumt der Start weg');
  z.plan = { '2026-12-08': [a, 'geist'], '2026-12-09': ['geist'], '2026-12-10': [b] };
  await idb(p, 'schreibe', z); await p.reload(); await p.waitForSelector('[data-d]'); await warte(1500);
  z = await stand(p);
  ok(JSON.stringify(z.plan) === JSON.stringify({ '2026-12-08': [a], '2026-12-10': [b] }), 'keine Waise mehr, der übrige Plan bleibt (gespeichert)', JSON.stringify(z.plan));
  console.log('2 · Löschen nimmt das Getränk aus dem Plan');
  await p.click(`[data-d="${a}"]`); await warte(500);
  if (!(await p.locator('[data-a=loeschen]:visible').count())) { await p.locator('[data-a=bildwerk]:visible').first().click(); await warte(300); }
  await p.locator('[data-a=loeschen]:visible').first().click(); await warte(300); await p.click('[data-a=fenster-ja]'); await warte(900);
  z = await stand(p);
  ok(!z.getraenke.some((r) => r.uid === a), 'das Getränk ist gelöscht');
  ok(JSON.stringify(z.plan) === JSON.stringify({ '2026-12-10': [b] }), 'Plan: nur dieses Getränk ist weg, der übrige Plan bleibt', JSON.stringify(z.plan));
  console.log('3 · Rückgängig bringt alles zurück');
  await p.click('[data-a=toast-tun]'); await warte(900); z = await stand(p);
  ok(z.getraenke.some((r) => r.uid === a), 'das Getränk ist zurück');
  ok(JSON.stringify(z.plan) === JSON.stringify({ '2026-12-08': [a], '2026-12-10': [b] }), 'sein Platz im Plan ist zurück', JSON.stringify(z.plan));
  ok(!fehler.length, 'keine Fehler auf der Seite', fehler.join(' | '));
} catch (f) { rot++; console.log('  ✗ ROT: Absturz — ' + (f?.message || f)); }
await browser.close(); srv.close();
console.log(`${gruen} grün · ${rot} ROT`);
process.exitCode = rot ? 1 : 0;
