// Probe der neuen PWA: Einstellungen › Spracherkennung (Klaus 30.11.2026, nachgezogen aus Mein Rezeptbuch 0.21.0) – Wahl Google/Gerät,
// Stufen laden (echtes Whisper mit Pin), Testfeld mit Bar-Sätzen, Sprache und Messwerten, Diktat ins Suchfeld über die Stufe,
// Handy-Breite, Kontrast der Texte in JEDER Farbe hell und dunkel und mit hohem Kontrast, Bilder je Farbthema (BILDER=<Ordner>).
// Das Mikrofon spielt eine Aufnahme ab (Chromium), Bibliothek und Modell kommen von der Platte unter den Adressen der App.
// Aufruf: TRANSFORMERS_NPM=<…/node_modules> WHISPER_ABLAGE=<…> AUFNAHME=<russian-audio.wav> node tests/smoke_neu_spracherkennung.mjs
// Ohne die drei Angaben läuft nur der Teil ohne Modell (Gruppe, Testfeld, Sprache, Handy-Breite, Farben).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import { readFile, stat, mkdir } from 'node:fs/promises'; import { existsSync } from 'node:fs'; import { extname, join } from 'node:path';
const WURZEL = process.env.WURZEL || process.cwd(), NPM = process.env.TRANSFORMERS_NPM, ABLAGE = process.env.WHISPER_ABLAGE, AUFNAHME = process.env.AUFNAHME, BILDER = process.env.BILDER;
const MIT_MODELL = !!(NPM && ABLAGE && AUFNAHME && existsSync(join(NPM, '@huggingface/transformers')) && existsSync(AUFNAHME));
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };
const srv = http.createServer(async (q, a) => { let p = decodeURIComponent(q.url.split('?')[0]).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html';
  const hf = /^\/hf\/(onnx-community\/[^/]+)\/resolve\/[0-9a-f]{40}\/(.+)$/.exec(p);
  try { const d = await readFile(hf ? join(ABLAGE, hf[1], hf[2]) : join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const BASIS = `http://localhost:${srv.address().port}/`, ORT = BASIS + 'Mein-Mixarium/neu/';
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t + (mehr ? ' · ' + mehr : '')); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const SEK = AUFNAHME ? await (async () => { const b = await readFile(AUFNAHME); let o = 12, rate = 0, block = 0; while (o + 8 <= b.length) { const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4);
  if (id === 'fmt ') { rate = b.readUInt32LE(o + 12); block = b.readUInt16LE(o + 20); } if (id === 'data') return n / block / rate; o += 8 + n + (n % 2); } return 10; })() : 10;
const args = MIT_MODELL ? ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + AUFNAHME] : [];
const browser = await chromium.launch({ args }); const fehler = [];
const ende = async () => { try { await browser.close(); } catch { /* zu */ } srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (e) => { rot++; console.log('  ✗ ROT: Absturz — ' + String(e?.message || e).split('\n')[0]); await ende(); process.exit(1); });

const k = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', locale: 'de-DE' }), p = await k.newPage();
p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|speech|network/i.test(m.text()) && fehler.push(m.text()));
await p.route(/^https:\/\//, async (r) => { const u = new URL(r.request().url()); let d = null, m;
  if (u.host === 'cdn.jsdelivr.net' && NPM && (m = /^\/npm\/@huggingface\/transformers@4\.3\.2\/dist\/(.+)$/.exec(u.pathname))) d = join(NPM, '@huggingface/transformers/dist', m[1]);
  if (u.host === 'cdn.jsdelivr.net' && NPM && (m = /^\/npm\/onnxruntime-web@[^/]+\/dist\/(.+)$/.exec(u.pathname))) d = join(NPM, 'onnxruntime-web/dist', m[1]);
  if (!d || !existsSync(d)) return r.abort();
  return r.fulfill({ status: 200, body: await readFile(d), headers: { 'content-type': TYP[extname(d)] || 'application/octet-stream', 'content-length': String((await stat(d)).size), 'access-control-allow-origin': '*' } }); });
await p.goto(ORT + '?leer'); await p.waitForSelector('.mx'); await p.waitForFunction(() => !document.getElementById('start'));
await p.evaluate(async (hf) => { (await import('/Mein-Mixarium/kern/oberflaeche/spracherkennung.mjs')).QUELLE.host = hf; }, BASIS + 'hf/');
const tick = () => p.waitForTimeout(80);
const SOLL = 'Бег на среднюю дистанцию — это относительно недорогой вид спорта, однако существует множество заблуждений насчёт небольшого количества оборудования, необходимого для участия.';
const gruppe = '.thema[data-g="spracherkennung"]';
const einstellungen = async () => { await p.evaluate(() => document.querySelector('[data-go="mehr"]').click()); await p.waitForSelector('.themen', { timeout: 8000 }).catch(() => {});
  if (!(await p.$('.gkopf[data-g="spracherkennung"]'))) { ok(false, 'die Gruppe „Spracherkennung“ steht in den Einstellungen und klappt auf'); await ende(); process.exitCode = 1; await new Promise(() => {}); }   /* ohne Gruppe nichts weiter: rot mit Namen statt Absturz */
  if (!(await p.$(gruppe + '.auf'))) { await p.click(`.gkopf[data-g="spracherkennung"]`); await tick(); } };
const testAuf = async () => { if (!(await p.$('#sr-test'))) { await p.click(gruppe + ' [data-a="sr-test"]'); await tick(); } };

console.log('\n1 · Gruppe in den Einstellungen');
await einstellungen();
ok(!!(await p.$(gruppe + '.auf')), 'die Gruppe „Spracherkennung“ steht in den Einstellungen und klappt auf');
ok(await p.$eval(gruppe + ' .gkopf span:not(.kfeld)', (e) => e.textContent.trim()) === 'Spracherkennung', 'Titel „Spracherkennung“');
ok(await p.$$eval('.themen > .thema', (l) => { const i = l.findIndex((e) => e.dataset.g === 'spracherkennung'); return i > 0 && l[i + 1]?.dataset.g === 'aufraeumen'; }), 'steht vor „Aufräumen“');
ok(await p.$eval(gruppe + ' [data-weg="google"]', (e) => e.getAttribute('aria-checked')) === 'true', 'ab Werk: Google');
ok(await p.$eval(gruppe + ' [data-weg="geraet"]', (e) => e.disabled), '„Auf dem Gerät“ ist gesperrt, solange keine Stufe geladen ist');
ok((await p.$$(gruppe + ' .sr-stufe')).length === 3, 'drei Stufen');
const unter = await p.$$eval(gruppe + ' .sr-stufe small', (l) => l.map((e) => e.textContent));
ok(/77 MB/.test(unter[0]) && /249 MB/.test(unter[1]) && /1085 MB/.test(unter[2]), 'Download-Größen aus den Prüfsummen-Angaben', unter.join(' | '));
ok(await p.$eval(gruppe + ' .frag summary', (e) => e.textContent.trim()) === 'i', 'Erklärung hinter dem „i“');
await testAuf();
ok(!!(await p.$('#sr-test')), 'das Testfeld öffnet sich');
const bsp = await p.$eval('.sr-satz', (e) => e.textContent);
ok(/cl|Limette|Eis|Minze|Glas/i.test(bsp) && !/Mehl/.test(bsp), 'Beispielsatz aus der Bar (art: bar), nicht aus der Küche', bsp.slice(0, 70));
await p.selectOption('#sr-test-sprache', 'ru-RU'); await tick();
const ru1 = await p.$eval('.sr-satz', (e) => e.textContent);
ok(/[а-яё]/i.test(ru1), 'Sprache Russisch → russischer Satz', ru1.slice(0, 60));
await p.click('[data-a="sr-satz"][data-w="anders"]'); await tick();
const ru2 = await p.$eval('.sr-satz', (e) => e.textContent);
ok(/[а-яё]/i.test(ru2) && ru2 !== ru1, '„Anderer Satz“ nimmt einen anderen Satz');
await p.click('[data-a="sr-satz"][data-w="eigen"]'); await tick();
ok(!!(await p.$('#sr-eigen')), '„Eigener Satz“ gibt ein Feld');
await p.click('[data-a="sr-satz"][data-w="bsp"]'); await tick();
ok((await p.$$eval('.sr-tab td:nth-child(3)', (l) => l.map((e) => e.textContent))).every((t) => t === '—'), 'vor dem Sprechen: keine Zahlen (nur Gemessenes)');
await p.evaluate(() => { document.querySelector('[data-a="sr-laden"][data-st="klein"]').click(); }); await p.waitForSelector('.fenster [data-a="fenster-ja"]');
ok(/77 MB/.test(await p.$eval('.fenster', (e) => e.textContent)), 'vor dem Laden: Rückfrage mit Größe');
if (!MIT_MODELL) { await p.click('.fenster [data-a="fenster-zu"]'); await tick(); }

if (MIT_MODELL) {
  console.log('\n2 · Stufe Klein laden (echtes Whisper, Pin)');
  await p.click('.fenster [data-a="fenster-ja"]');
  await p.waitForFunction(() => /geladen · belegt/.test(document.querySelector('.sr-stufe[data-st="klein"] small')?.textContent || ''), null, { timeout: 180000 });
  ok(true, 'Klein ist geladen', await p.$eval('.sr-stufe[data-st="klein"] small', (e) => e.textContent));
  ok(!(await p.$eval(gruppe + ' [data-weg="geraet"]', (e) => e.disabled)), '„Auf dem Gerät“ ist jetzt wählbar');
  await p.click(gruppe + ' [data-weg="geraet"]'); await tick();
  ok(await p.$eval(gruppe + ' [data-weg="geraet"]', (e) => e.getAttribute('aria-checked')) === 'true', 'gewählt: auf dem Gerät');
  ok(/in Gebrauch/.test(await p.$eval('.sr-stufe[data-st="klein"]', (e) => e.textContent)), 'Klein ist „in Gebrauch“');
  ok(await p.evaluate(() => { const e = window.__mixarium.einstellungen.erkennung; return !!e && e.weg === 'geraet' && e.stufe === 'klein'; }), 'Wahl in den Einstellungen');

  console.log('\n3 · Testfeld auf Russisch: einmal sprechen');
  await testAuf();
  await p.selectOption('#sr-test-sprache', 'ru-RU'); await tick();
  /* Die Aufnahme ist kein Probesatz: als „Eigener Satz“ steht ihr Wortlaut da, damit die Trefferquote etwas misst */
  await p.click('[data-a="sr-satz"][data-w="eigen"]'); await tick(); await p.fill('#sr-eigen', SOLL);
  await p.click('[data-a="sr-test-los"]'); await p.waitForSelector('[data-a="sr-test-stopp"]');
  await p.waitForTimeout(SEK * 1000); await p.click('[data-a="sr-test-stopp"]');
  await p.waitForFunction(() => !document.querySelector('[data-a="sr-test-los"]')?.disabled, null, { timeout: 180000 });
  const z = await p.$$eval('.sr-tab tbody tr', (l) => l.map((r) => [r.dataset.weg, ...[...r.children].map((c) => c.textContent.trim())]));
  const kl = z.find((x) => x[0] === 'klein') || [];
  ok(/[а-яё]/i.test(kl[2] || ''), 'Klein: russischer Text in der Zeile', (kl[2] || '').slice(0, 50));
  ok(/^\d+[,.]\d s$/.test(kl[3] || '') && /^\d+ %$/.test(kl[4] || '') && parseInt(kl[4]) >= 40 && /^\d+ MB$/.test(kl[5] || ''), 'Klein: Dauer, Treffer und Platz gemessen', `${kl[3]} · ${kl[4]} · ${kl[5]}`);
  const go = z.find((x) => x[0] === 'google') || [];
  ok(go.length && (go[2] && go[2] !== '—') && (go[3] === '—' ? go[4] === '—' : /s$/.test(go[3]) && /%$/.test(go[4])), 'Google: Text mit Zahlen oder ein Hinweis ohne Zahlen (hier ohne Netz)', (go.slice(2, 5).join(' · ')).slice(0, 80));
  ok(!!(await p.$('[data-a="sr-test-nehmen"][data-weg="klein"]')), 'nach dem Sprechen: „Diese Stufe nehmen“');

  console.log('\n4 · Diktat ins Suchfeld über die Stufe');
  await p.evaluate(() => document.querySelector('[data-go="start"]').click()); await p.waitForSelector('.mikro[data-ziel="#suche"]');
  await p.evaluate(() => { const e = document.querySelector('#suche'); e.value = ''; e.focus(); });
  await p.click('.mikro[data-ziel="#suche"]'); await p.waitForTimeout(SEK * 1000 + 500);
  if (await p.$('.mikro[data-ziel="#suche"][aria-pressed="true"]')) await p.click('.mikro[data-ziel="#suche"]');   /* aus: das letzte Ergebnis kommt noch an */
  await p.waitForFunction(() => (document.querySelector('#suche')?.value || '').trim().length > 10, null, { timeout: 180000 }).catch(() => {});
  const wert = await p.$eval('#suche', (e) => e.value);
  /* Wie im Rezeptbuch gemessen: die Oberfläche ist Deutsch, also bekommt Whisper „de“ – gesprochen ist Russisch, Whisper ÜBERSETZT ins Deutsche. */
  ok(wert.trim().length > 10 && !/[а-яё]/i.test(wert), 'im Suchfeld steht Text von Whisper, in der Sprache der Oberfläche', wert.slice(0, 60));
}

console.log('\n5 · Farben: Kontrast der Texte in jeder Farbe, hell und dunkel, und mit hohem Kontrast');
await einstellungen(); await testAuf();
const FARBEN = await p.evaluate(async () => Object.keys((await import('/Mein-Mixarium/kern/oberflaeche/farben.mjs')).FARBEN));
const messen = () => p.evaluate((gr) => {
  const zahl = (s) => { const m = /color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/.exec(s); if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] == null ? 1 : +m[4]];
    const r = /rgba?\(([\d.]+),? ([\d.]+),? ([\d.]+)(?:,? \/? ?([\d.]+))?\)/.exec(s); return r ? [+r[1], +r[2], +r[3], r[4] == null ? 1 : +r[4]] : null; };
  const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const kon = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const misch = (o, u) => [0, 1, 2].map((i) => o[i] * o[3] + u[i] * (1 - o[3])).concat(1);
  /* Hintergründe von innen nach außen; ein Verlauf zählt mit jeder seiner Farben (die schlechteste gewinnt) */
  const gruende = (el) => { const st = []; for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e), bi = c.backgroundImage;
      if (bi && bi !== 'none' && /gradient/.test(bi)) { let f = [...bi.matchAll(/(color\(srgb[^)]*\)|rgba?\([^)]*\))/g)].map((m) => zahl(m[1])).filter(Boolean);
        /* Die Gruppen-Fläche (.thema, 100deg, weiß bis 45 %, dann leicht getönt): gemessen wird die Farbe UNTER dem Text, an seiner Stelle.
           Jeder andere Verlauf (Knöpfe, Chips) zählt mit jeder Farbe, die schlechteste gewinnt. */
        const m = /^linear-gradient\(100deg, .+ 45%, /.exec(bi);
        if (m && f.length === 2) { const r = e.getBoundingClientRect(), q = el.getBoundingClientRect(), t = Math.min(1, Math.max(0, (q.right - r.left) / r.width)), u = t <= 0.45 ? 0 : (t - 0.45) / 0.55; f = [[0, 1, 2].map((i) => f[0][i] + (f[1][i] - f[0][i]) * u).concat(1)]; }
        if (f.length) { st.push(f); if (f.every((x) => x[3] >= 0.99)) break; } }
      const b = zahl(c.backgroundColor); if (b && b[3] > 0) { st.push([b]); if (b[3] >= 0.99) break; } }
    let unten = [[255, 255, 255, 1]]; for (const ebene of st.reverse()) unten = ebene.flatMap((o) => unten.map((u) => misch(o, u))); return unten; };
  const sel = ['.sr-wahl .chip:not([disabled])', '.sr-wahl small', '.sr-stufe b', '.sr-stufe small', '.sr-marke', '.sr-an', '.sr-info small', '.sr-stufe .knopf', '.sr-satz', '.sr-chips .chip', '.sr-los .knopf', '.sr-tab th', '.sr-tab td', '.sr-leer', '.sr-fuss', '.ezeile[data-a="sr-test"] b', '.ezeile[data-a="sr-test"] small'];
  /* Vergleich: ein gewöhnlicher Knopf der App an derselben Stelle. Trägt ein gefüllter Knopf oder Chip der Gruppe genau seinen Verlauf und
     seine Schrift, ist ein zu schwacher Kontrast ein Befund der ganzen App, nicht dieser Gruppe – gemessen, nicht angenommen. */
  const ref = document.createElement('button'); ref.className = 'knopf'; ref.textContent = 'x'; document.querySelector(gr + ' .eliste').append(ref);
  const rs = getComputedStyle(ref), refBild = rs.backgroundImage, refFarbe = rs.color; ref.remove();
  const aus = [];
  for (const s of sel) for (const el of document.querySelectorAll(gr + ' ' + s)) { if (!el.textContent.trim() || !el.getClientRects().length) continue;
    const c = getComputedStyle(el), f = zahl(c.color); if (!f) { aus.push([s, 0, 'Farbe unlesbar: ' + c.color]); continue; }
    const w = Math.min(...gruende(el).map((g) => kon(misch(f, g), g))), gross = parseFloat(c.fontSize) >= 24 || (parseFloat(c.fontSize) >= 18.66 && +c.fontWeight >= 700);
    aus.push([s, +w.toFixed(2), gross ? 3 : 4.5, c.backgroundImage === refBild && c.color === refFarbe]); }
  return aus; }, gruppe);
const schlecht = [], appweit = [];
/* Gefüllte Knöpfe und gedrückte Chips tragen den Verlauf der App (--kn1/--kn2 aus app.css). Bis 30.11.2026 lag er in Dunkelbraun bei 4,08:1
   und in Kräftig hell bei 3,42:1 – seitdem haben beide einen eigenen, dunkleren Verlauf. Ein Fehler dort wird getrennt benannt (App statt
   Gruppe), wenn das Element genau aussieht wie ein gewöhnlicher Knopf der App – rot ist es in beiden Fällen. */
let gemessen = 0;
for (const farbe of FARBEN) for (const ton of ['hell', 'dunkel']) for (const kontrast of [false, true]) {
  await p.evaluate(([f, t, kk]) => { const E = window.__mixarium.einstellungen; E.farbe = f; E.ton = t; E.kontrast = kk; window.__mixarium.zeichne(); }, [farbe, ton, kontrast]);
  /* erst messen, wenn jeder Farbübergang fertig ist – mitten im Übergang wäre es eine Mischfarbe (gemessen: Grün hell 4,41 statt 4,88) */
  await p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})))); await tick();
  const m = await messen(); gemessen += m.length;
  for (const [s, w, soll, wieApp] of m) if (!(w >= soll)) (wieApp ? appweit : schlecht).push(`${farbe}/${ton}${kontrast ? '/Kontrast' : ''} ${s} ${w}<${soll}`);
  if (BILDER && !kontrast) { await mkdir(BILDER, { recursive: true }); await p.locator(gruppe).screenshot({ path: join(BILDER, `mixarium-${farbe}-${ton}.jpg`), type: 'jpeg', quality: 82 }); }
}
ok(gemessen > FARBEN.length * 4 * 15, 'Kontrast gemessen', `${FARBEN.length} Farben × hell/dunkel × Kontrast an/aus, ${gemessen} Texte`);
ok(!schlecht.length, 'jeder Text der Gruppe erreicht 4,5:1 (große Schrift 3:1)', `${schlecht.length}× ` + [...new Set(schlecht)].slice(0, 8).join(' | '));
ok(!appweit.length, 'auch die gewöhnlichen Knöpfe und gedrückten Chips der App erreichen 4,5:1 (Klaus 30.11.: „der Kontrast muss lesbar sein“)', `${appweit.length}×`);
if (appweit.length) console.log(`  ⚠ Befund der App, nicht dieser Gruppe: ${appweit.length}× in ${[...new Set(appweit.map((x) => x.split(' ')[0].replace(/\/Kontrast/, '') + ' ' + x.split(' ').pop().split('<')[0]))].join(', ')}`);
ok(await p.evaluate(() => { window.__mixarium.einstellungen.ton = 'dunkel'; window.__mixarium.zeichne(); return document.querySelector('.mx').classList.contains('dunkel'); }), 'dunkel greift auf der Seite (sonst hätte „dunkel“ nichts gemessen)');
await p.evaluate(() => { const E = window.__mixarium.einstellungen; E.farbe = 'blau'; E.ton = 'hell'; E.kontrast = false; window.__mixarium.zeichne(); });

console.log('\n6 · Handy-Breite');
await einstellungen(); await p.setViewportSize({ width: 360, height: 800 }); await p.waitForTimeout(300);   /* am Handy gibt es keine Leiste mit „Einstellungen“ zum Antippen: vorher hingehen */
if (!(await p.$(gruppe + '.auf'))) { await p.click(`.gkopf[data-g="spracherkennung"]`); await tick(); } await testAuf();
const quer = await p.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.haupt, .innen-p')].map((e) => e.scrollWidth - e.clientWidth)));
ok(quer <= 0, 'am Handy (360 px) läuft nichts quer', `${quer} px`);
const rechts = await p.$$eval(gruppe + ' .sr-stufe .sr-knoepfe, ' + gruppe + ' .sr-los', (l) => Math.max(...l.map((e) => e.getBoundingClientRect().right)));
ok(rechts <= 360, 'Knöpfe der Stufen und „Einmal sprechen“ bleiben im Bild', `${Math.round(rechts)} px`);
/* „Transition was aborted … Viewport size changed“ kommt vom Umstellen der Fenstergröße durch die Probe, nicht von der App */
for (let i = fehler.length - 1; i >= 0; i--) if (/Viewport size changed/.test(fehler[i])) fehler.splice(i, 1);
ok(!fehler.length, 'keine Fehler auf der Seite', fehler.slice(0, 3).join(' | '));
await ende();
