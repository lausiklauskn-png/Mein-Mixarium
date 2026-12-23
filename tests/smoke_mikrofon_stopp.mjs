// Probe im echten Browser: das Mikrofon bleibt nach „Stopp“ nicht an (Kern 0.55.1, gemeldet von der Workflow-Hauptsitzung 22.12.2026).
// Nachgezogen aus Mein Rezeptbuch (#605, tests/smoke_mikrofon_stopp.mjs): Teile 1–6 prüfen den Kern wie dort, 7 und 8 die App hier
// (Testfeld in Einstellungen › Spracherkennung und Diktat in der Suche mit „Auf dem Gerät (Whisper)“).
// Befund auf main (944dac9): tippte man „Stopp“, bevor getUserMedia fertig war (Erlaubnis-Abfrage von Android, Sprachwechsel), ging das
// Mikrofon danach trotzdem auf und schloss nie; die Aufnahme-Zusage hing für immer (der Wächter in ende() las `onaudioprocess === null`,
// und das war vor dem Start immer null).
// getUserMedia ist gestellt: es liefert nach 1,5 s einen echten MediaStream (MediaStreamDestination, Spuren „live“). Alle Ströme werden gezählt.
// Geprüft:
//  1 · aufnehmen: Stopp nach 0,2 s → die Zusage endet sofort mit `abgebrochen`, kein Ton; nach dem Eintreffen bleibt keine Spur „live“.
//  2 · aufnehmen zweimal schnell hintereinander → höchstens ein offener Strom, nach Stopp keiner.
//  3 · Normaler Weg (Start, warten, Stopp): Ergebnis mit `abgebrochen: false`, alle Spuren aus; beiOffen kommt erst, wenn das Mikrofon offen ist.
//  4 · geraetErkennung (Whisper im Diktat): Phase „startet“ bis zum Mikrofon, früher Stopp → onend ohne Fehler und ohne Ergebnis, nichts an Whisper.
//  6 · Der Aufbau scheitert nach dem Öffnen (AudioContext, ScriptProcessor oder Verbinden wirft) → Fehler gemeldet, Mikrofon zu.
//  5 · diktat() mit der Whisper-Erkennung: Knopf zweimal tippen (an, aus) vor dem Mikrofon → keine Spur „live“; zweiter start() derselben Erkennung
//      hinterlässt keinen zweiten Strom.
//  7 · App, Testfeld „Whisper“: „Mikrofon startet …“ mit bedienbarem „Fertig“; „Fertig“ vor dem Mikrofon → keine Spur „live“, keine Zeile,
//      nichts an Whisper; normaler Weg: beiOffen schaltet auf „Whisper hört zu …“.
//  8 · App, Diktat in der Suche (Whisper gewählt): „Mikrofon startet …“ unter dem Feld; zweiter Tipp vor dem Mikrofon → keine Spur „live“.
// Die Whisper-Stufe „Klein“ ist gestellt: leere Einträge im Zwischenspeicher unter den Adressen der beiden großen Dateien (stufeDa prüft nur,
// ob sie da sind). Rechnen kann sie nicht – das braucht die Probe auch nicht, sie zählt nur, ob transformers.js angefragt wird.
// Keine Mikrofonwahl: weder Kern noch App kennen deviceId oder mikrofone() (gesucht 23.12.2026) – der Fall „Stopp während der Wahl“ entfällt.
// Aufruf: node tests/smoke_mikrofon_stopp.mjs
import { createRequire } from 'node:module';
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = process.env.WURZEL || process.cwd();
const TYP = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer(async (q, a) => { if (q.url === '/leer') { a.writeHead(200, { 'content-type': 'text/html' }); a.end('<!doctype html><title>leer</title>'); return; } let p = decodeURIComponent(q.url.split('?')[0]).replace(/^\/Mein-Mixarium/, ''); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(WURZEL, p)); a.writeHead(200, { 'content-type': TYP[extname(p)] || 'application/octet-stream' }); a.end(d); } catch { a.writeHead(404); a.end(); } });
await new Promise((r) => srv.listen(0, r));
const ORT = `http://localhost:${srv.address().port}/`;
let gruen = 0, rot = 0; const ok = (b, t, mehr = '') => { if (b) { gruen++; console.log('  ✓ ' + t); } else { rot++; console.log('  ✗ ROT: ' + t + (mehr ? ' — ' + mehr : '')); } };
const browser = await chromium.launch();
let beendet = false;
const ende = async () => { if (beendet) return; beendet = true; await browser.close().catch(() => {}); srv.close(); console.log(`\n${gruen} grün · ${rot} ROT`); process.exitCode = rot ? 1 : 0; };
process.on('unhandledRejection', async (f) => { rot++; console.log('  ✗ ROT: Absturz — ' + String(f?.message || f).split('\n')[0]); await ende(); });

const k = await browser.newContext({ serviceWorkers: 'block' });
await k.addInitScript(() => {
  window.__stroeme = [];
  const ac = () => (window.__ac ||= new AudioContext());
  navigator.mediaDevices.getUserMedia = () => new Promise((gut) => setTimeout(() => { const s = ac().createMediaStreamDestination().stream; window.__stroeme.push(s); gut(s); }, 1500));
  window.__live = () => window.__stroeme.reduce((n, s) => n + s.getTracks().filter((t) => t.readyState === 'live').length, 0);
  window.__offen = () => window.__stroeme.filter((s) => s.getTracks().some((t) => t.readyState === 'live')).length;
});
const p = await k.newPage();
await p.goto(ORT + 'leer');   /* gleiche Herkunft, ohne App */
const imp = `const SR = await import('${ORT}Mein-Mixarium/kern/oberflaeche/spracherkennung.mjs'); const D = await import('${ORT}Mein-Mixarium/kern/oberflaeche/diktat.mjs');`;
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

console.log('1 · Stopp nach 0,2 s');
{
  const r = await p.evaluate(`(async () => { ${imp}
    const a = SR.aufnehmen({ stilleEnde: Infinity }); await new Promise((r) => setTimeout(r, 200)); const t0 = performance.now(); a.stopp();
    const erg = await Promise.race([a.fertig, new Promise((r) => setTimeout(() => r('hängt'), 3000))]);
    const ms = performance.now() - t0;
    await new Promise((r) => setTimeout(r, 1800));
    return { erg: erg === 'hängt' ? erg : { abgebrochen: erg.abgebrochen, n: erg.audio.length }, ms, live: window.__live(), stroeme: window.__stroeme.length }; })()`);
  ok(r.erg !== 'hängt', 'die Aufnahme endet nach Stopp (hängt nicht)', JSON.stringify(r.erg));
  ok(r.erg !== 'hängt' && r.ms < 500, 'sie endet sofort, nicht erst mit dem Mikrofon', Math.round(r.ms) + ' ms');
  ok(r.erg?.abgebrochen === true && r.erg?.n === 0, 'kein Aufnahme-Ergebnis (abgebrochen, 0 Proben)', JSON.stringify(r.erg));
  ok(r.stroeme === 1, 'das Mikrofon ist danach wirklich aufgegangen (Selbst-Riegel)', String(r.stroeme));
  ok(r.live === 0, 'nach dem Eintreffen bleibt keine Spur „live“', String(r.live));
}

console.log('2 · zweimal Start schnell hintereinander');
{
  await p.reload();
  const r = await p.evaluate(`(async () => { ${imp}
    const a = SR.aufnehmen({ stilleEnde: Infinity }); await new Promise((r) => setTimeout(r, 100)); const b = SR.aufnehmen({ stilleEnde: Infinity });
    await new Promise((r) => setTimeout(r, 2200)); const offen = window.__offen(), stroeme = window.__stroeme.length;
    b.stopp(); await Promise.race([b.fertig, new Promise((r) => setTimeout(r, 2000))]); await new Promise((r) => setTimeout(r, 200));
    const ea = await Promise.race([a.fertig.then((x) => x.abgebrochen), new Promise((r) => setTimeout(() => r('hängt'), 500))]);
    return { offen, stroeme, nachher: window.__live(), ea }; })()`);
  ok(r.stroeme === 2, 'beide haben getUserMedia gerufen (Selbst-Riegel)', String(r.stroeme));
  ok(r.offen <= 1, 'höchstens ein Strom ist offen', String(r.offen));
  ok(r.ea === true, 'die erste Aufnahme endet als abgebrochen', String(r.ea));
  ok(r.nachher === 0, 'nach Stopp ist keiner mehr offen', String(r.nachher));
}

console.log('3 · normaler Weg');
{
  await p.reload();
  const r = await p.evaluate(`(async () => { ${imp}
    let offenBei = -1; const t0 = performance.now();
    const a = SR.aufnehmen({ stilleEnde: Infinity, beiOffen: () => { if (offenBei < 0) offenBei = performance.now() - t0; } }); await new Promise((r) => setTimeout(r, 2200));
    const liveVor = window.__live(); a.stopp();
    const erg = await Promise.race([a.fertig, new Promise((r) => setTimeout(() => r('hängt'), 3000))]);
    return { liveVor, erg: erg === 'hängt' ? erg : { abgebrochen: erg.abgebrochen, rate: erg.rate }, offenBei, live: window.__live() }; })()`);
  ok(r.liveVor === 1, 'während der Aufnahme ist das Mikrofon offen', String(r.liveVor));
  ok(r.erg?.abgebrochen === false && r.erg?.rate === 16000, 'Stopp nach dem Öffnen gibt ein Aufnahme-Ergebnis', JSON.stringify(r.erg));
  ok(r.offenBei >= 1400, 'beiOffen kommt erst mit dem Mikrofon', Math.round(r.offenBei) + ' ms');
  ok(r.live === 0, 'danach sind alle Spuren aus', String(r.live));
}

console.log('4 · geraetErkennung: früher Stopp');
{
  await p.reload();
  const r = await p.evaluate(`(async () => { ${imp}
    const phasen = []; const E = SR.geraetErkennung({ stufe: 'klein', beiPhase: (x) => phasen.push(x) }); const e = new E(); const ev = [];
    e.onresult = () => ev.push('ergebnis'); e.onerror = (x) => ev.push('fehler:' + x.error); const zu = new Promise((r) => { e.onend = () => { ev.push('ende'); r(); }; });
    e.start(); await new Promise((r) => setTimeout(r, 200)); const phaseVor = phasen.slice(); e.stop();
    await Promise.race([zu, new Promise((r) => setTimeout(r, 3000))]); await new Promise((r) => setTimeout(r, 1800));
    return { phaseVor, phasen, ev, live: window.__live(), whisper: SR.geladeneStufe() }; })()`);
  ok(r.phaseVor.includes('startet') && !r.phaseVor.includes('hoert'), 'vor dem Mikrofon steht die Phase „startet“', JSON.stringify(r.phaseVor));
  ok(r.ev.join() === 'ende', 'Stopp → nur ein Ende, kein Fehler, kein Ergebnis', JSON.stringify(r.ev));
  ok(!r.phasen.includes('laedt') && !r.phasen.includes('erkennt') && !r.whisper, 'nichts geht an Whisper', JSON.stringify(r.phasen));
  ok(r.live === 0, 'keine Spur bleibt „live“', String(r.live));
}

console.log('5 · Diktat mit Whisper: an, aus vor dem Mikrofon · zweiter start()');
{
  await p.reload();
  const r = await p.evaluate(`(async () => { ${imp}
    const f = document.createElement('textarea'); document.body.append(f); const E = SR.geraetErkennung({ stufe: 'klein' });
    const stand = []; D.diktat(f, 'de', (an) => stand.push(an), { Erkennung: E }); await new Promise((r) => setTimeout(r, 300));
    D.diktat(f, 'de', (an) => stand.push(an), { Erkennung: E });
    await new Promise((r) => setTimeout(r, 2000)); const live1 = window.__live(), s1 = window.__stroeme.length;
    const e = new E(); e.onend = () => {}; e.start(); await new Promise((r) => setTimeout(r, 100)); e.start();
    await new Promise((r) => setTimeout(r, 2000)); const offen = window.__offen(); e.stop(); await new Promise((r) => setTimeout(r, 300));
    return { stand, live1, s1, offen, live2: window.__live(), laeuft: D.diktatLaeuft ? D.diktatLaeuft() : null }; })()`);
  ok(r.s1 === 1, 'das Diktat hat das Mikrofon angefragt (Selbst-Riegel)', String(r.s1));
  ok(r.live1 === 0, 'Diktat an und gleich aus → kein Mikrofon bleibt offen', String(r.live1));
  ok(r.stand.at(-1) === false, 'der Knopf steht danach auf aus', JSON.stringify(r.stand));
  ok(r.offen <= 1, 'zweimal start() derselben Erkennung → höchstens ein offener Strom', String(r.offen));
  ok(r.live2 === 0, 'nach Stopp keiner', String(r.live2));
}
console.log('6 · der Aufbau scheitert NACH dem Öffnen');
{
  await p.reload();
  const r = await p.evaluate(`(async () => { ${imp}
    const echt = window.AudioContext, aus = {};
    class AcWirft { constructor() { throw new Error('AudioContext kaputt'); } }
    class SpWirft extends echt { createScriptProcessor() { throw new Error('ScriptProcessor kaputt'); } }
    class VerbWirft extends echt { createScriptProcessor(...a) { const k = super.createScriptProcessor(...a); k.connect = () => { throw new Error('connect kaputt'); }; return k; } }
    for (const [n, AC] of [['ac', AcWirft], ['sp', SpWirft], ['verb', VerbWirft]]) {
      const vor = window.__stroeme.length; const a = SR.aufnehmen({ stilleEnde: Infinity, AC });
      const e = await Promise.race([a.fertig.then(() => 'gut', (f) => 'fehler:' + f.message), new Promise((r) => setTimeout(() => r('hängt'), 3000))]);
      aus[n] = { e, offen: window.__stroeme.length > vor, live: window.__live() };
    }
    const E = SR.geraetErkennung({ stufe: 'klein', aufnahme: (o) => SR.aufnehmen({ ...o, AC: SpWirft }) }); const g = new E(); const ev = [];
    g.onerror = (x) => ev.push('fehler'); const zu = new Promise((r) => { g.onend = () => { ev.push('ende'); r(); }; }); g.start();
    await Promise.race([zu, new Promise((r) => setTimeout(r, 3000))]);
    aus.erk = { ev, live: window.__live() };
    return aus; })()`);
  for (const [n, name] of [['ac', 'AudioContext wirft'], ['sp', 'ScriptProcessor wirft'], ['verb', 'Verbinden wirft']]) {
    ok(r[n].offen, `${name}: das Mikrofon war offen (Selbst-Riegel)`, JSON.stringify(r[n]));
    ok(String(r[n].e).startsWith('fehler:'), `${name}: die Aufnahme meldet den Fehler`, r[n].e);
    ok(r[n].live === 0, `${name}: danach ist das Mikrofon zu`, String(r[n].live));
  }
  ok(r.erk.ev.join() === 'fehler,ende', 'geraetErkennung meldet den Fehler und endet', JSON.stringify(r.erk.ev));
  ok(r.erk.live === 0, 'geraetErkennung: danach ist das Mikrofon zu', String(r.erk.live));
}

/* ---------- 7 und 8: die App ---------- */
const APP = ORT + 'Mein-Mixarium/neu/', gruppe = '.thema[data-g="spracherkennung"]';
try {
const ka = await browser.newContext({ locale: 'de-DE', viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
await ka.addInitScript(() => {
  window.__stroeme = [];
  const ac = () => (window.__ac ||= new AudioContext());
  navigator.mediaDevices.getUserMedia = () => new Promise((gut) => setTimeout(() => { const s = ac().createMediaStreamDestination().stream; window.__stroeme.push(s); gut(s); }, 1500));
  window.__live = () => window.__stroeme.reduce((n, s) => n + s.getTracks().filter((t) => t.readyState === 'live').length, 0);
  /* Chromium kennt SpeechRecognition: nachgestellt, damit nichts an die echte Erkennung geht */
  window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => this.onend && this.onend(), 0); } stop() {} abort() {} };
});
const fremd = [];
const pa = await ka.newPage();
await pa.route(/^https?:\/\/(?!localhost)/, (r) => { fremd.push(r.request().url()); r.abort(); });
await pa.goto(ORT + 'leer');
await pa.evaluate(`(async () => { const SR = await import('${ORT}Mein-Mixarium/kern/oberflaeche/spracherkennung.mjs'); const S = SR.STUFEN.klein, c = await caches.open('transformers-cache');
  for (const d of Object.keys(S.dateien)) await c.put(SR.QUELLE.host + S.modell + '/resolve/' + S.revision + '/' + d, new Response('x', { headers: { 'content-length': '1' } })); })()`);
await pa.goto(APP); await pa.waitForSelector('.karte', { timeout: 30000 }); await pa.waitForLoadState('networkidle').catch(() => {}); await pa.waitForTimeout(800);
const einst = async () => { await pa.evaluate(() => document.querySelector('[data-go="mehr"]').click()); await pa.waitForSelector('.themen');
  if (!(await pa.$(gruppe + '.auf'))) await pa.click(`.gkopf[data-g="spracherkennung"]`); await pa.waitForSelector(gruppe + '.auf .sr-wahl'); };
const losText = () => pa.$eval('.sr-los', (e) => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => '');
const trans = () => fremd.filter((u) => /transformers|onnx|huggingface/.test(u)).length;

console.log('7 · App, Testfeld „Whisper“');
{
  await einst();
  ok(!(await pa.$eval(gruppe + ' [data-a="sr-weg"][data-weg="geraet"]', (b) => b.disabled)), 'die gestellte Stufe „Klein“ gilt als geladen (Selbst-Riegel)');
  await pa.click(gruppe + ' [data-a="sr-test"]'); await pa.waitForSelector('#sr-test');
  await pa.click('.sr-los [data-a="sr-test-los"][data-weg="geraet"]');
  await pa.waitForSelector('.sr-los [data-a="sr-test-stopp"]', { timeout: 3000 }).catch(() => {});
  const t1 = await losText(), stroeme0 = await pa.evaluate(() => window.__stroeme.length);
  ok(/Mikrofon startet …/.test(t1), 'vor dem Mikrofon steht „Mikrofon startet …“', t1);
  ok(stroeme0 === 0 && await pa.$('.sr-los [data-a="sr-test-stopp"]') != null, '„Fertig“ ist schon da, bevor das Mikrofon offen ist', t1 + ' · Ströme ' + stroeme0);
  const zeilen0 = await pa.$$eval('.sr-tab tbody tr', (l) => l.length), tr0 = trans();
  await pa.click('.sr-los [data-a="sr-test-stopp"]');
  await pa.waitForTimeout(2200);
  const n = await pa.evaluate(() => ({ live: window.__live(), s: window.__stroeme.length }));
  ok(n.s === 1, 'das Mikrofon ist danach wirklich aufgegangen (Selbst-Riegel)', String(n.s));
  ok(n.live === 0, '„Fertig“ vor dem Mikrofon → keine Spur bleibt „live“', String(n.live));
  ok(await pa.$$eval('.sr-los [data-a="sr-test-los"]', (l) => l.length) > 0 && !/Erkennt|startet|hört zu/.test(await losText()), 'das Testfeld steht wieder auf den Start-Knöpfen', await losText());
  ok((await pa.$$eval('.sr-tab tbody tr', (l) => l.length)) === zeilen0 && trans() === tr0, 'keine Zeile, nichts an Whisper', JSON.stringify(fremd));

  await pa.click('.sr-los [data-a="sr-test-los"][data-weg="geraet"]');
  const hoert = await pa.waitForFunction(() => /Whisper hört zu …/.test(document.querySelector('.sr-los')?.textContent || ''), null, { timeout: 4000 }).then(() => true).catch(() => false);
  ok(hoert, 'normaler Weg: mit dem Mikrofon schaltet es auf „Whisper hört zu …“', await losText());
  ok(await pa.evaluate(() => window.__live()) === 1, 'während des Zuhörens ist das Mikrofon offen');
  await pa.click('.sr-los [data-a="sr-test-stopp"]'); await pa.waitForTimeout(400);
  ok(await pa.evaluate(() => window.__live()) === 0, 'nach „Fertig“ ist das Mikrofon zu');
  await pa.waitForFunction(() => document.querySelectorAll('.sr-los [data-a="sr-test-los"]').length > 0, null, { timeout: 8000 }).catch(() => {});
  ok(trans() > 0, 'nach einer echten Aufnahme fragt das Testfeld transformers.js an – der Zähler oben kann anspringen (Selbst-Riegel)', JSON.stringify(fremd));
  /* Whisper wählen für Teil 8 */
  await pa.click(gruppe + ' [data-a="sr-weg"][data-weg="geraet"]');
}

console.log('8 · App, Diktat in der Suche mit Whisper');
{
  await pa.evaluate(() => document.querySelector('[data-go="start"]')?.click()); await pa.waitForSelector('#suche');
  const MIK = '.suchfeld .mikro[data-a="diktat"]', s0 = await pa.evaluate(() => window.__stroeme.length), tr0 = trans();
  await pa.click(MIK);
  const st = await pa.waitForFunction(() => /Mikrofon startet …/.test([...document.querySelectorAll('.denkt')].map((e) => e.textContent).join(' ')), null, { timeout: 1200 }).then(() => true).catch(() => false);
  ok(st, 'unter dem Suchfeld steht „Mikrofon startet …“', await pa.$$eval('.denkt', (l) => l.map((e) => e.textContent).join(' | ')));
  await pa.click(MIK);
  await pa.waitForTimeout(2200);
  const n = await pa.evaluate(() => ({ live: window.__live(), s: window.__stroeme.length }));
  ok(n.s === s0 + 1, 'das Diktat hat das Mikrofon angefragt (Selbst-Riegel)', JSON.stringify(n));
  ok(n.live === 0, 'an und gleich aus → keine Spur bleibt „live“', String(n.live));
  ok(await pa.$eval(MIK, (b) => b.getAttribute('aria-pressed')) === 'false', 'der Knopf steht auf aus');
  ok(trans() === tr0 && !(await pa.$$eval('.denkt', (l) => l.map((e) => e.textContent).join(' '))).match(/Modell/), 'nichts geht an Whisper', JSON.stringify(fremd));
}
} catch (f) { ok(false, 'die App startet und Teil 7/8 läuft durch', String(f?.message || f).split('\n')[0]); }
await ende();
