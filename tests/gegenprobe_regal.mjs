// Gegenprobe zu tests/smoke_neu_regal.mjs: baut je einen Fehler in eine Wegwerf-Kopie der App, die Probe muss rot werden. Aufruf: node tests/gegenprobe_regal.mjs (NUR=1,3 · NUR_ANKER=1: nur die Stellen prüfen)
// Den Kern (kern/abgleich/regal.mjs) prüft Mein Rezeptbuch mit eigener Gegenprobe; hier geht es um den Anschluss im Mixarium.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process';
const W = process.cwd(), F = [
  ['die Getränkekarten gehen hinaus', 'neu/regal.mjs', '[tna]:', '[tn]:'],
  ['der Kern bekommt jedes Mal ein neues Objekt (der Korb gibt nichts zurück)', 'neu/regal.mjs', 'if (!merk || t.some((x, i) => x !== merk.t[i])) ', ''],
  ['Sterne gehen hinaus', 'neu/regal.mjs', "felder: ['rating', 'kosten']", "felder: ['kosten']"],
  ['die Marke fehlt im gespeicherten Buch', 'neu/app.mjs', 'if (marke) A.regal = marke; else delete A.regal; ', 'delete A.regal; '],
  ['der Link bleibt ungelesen', 'neu/app.mjs', "if (regalLink) rgUi()", "if (false) rgUi()"]];
let tot = 0; for (const [n, d, a] of F) { const k = fs.readFileSync(d, 'utf8').split(a).length - 1; if (k !== 1) { console.log(`✗ TOTER ANKER (${k}×): ${n}`); tot++; } } if (process.env.NUR_ANKER || tot) { console.log(`${F.length} Anker · ${tot} tot`); process.exit(tot ? 1 : 0); }
const lauf = ([n, d, a, b]) => new Promise((fertig) => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'mx-regal-')); for (const x of ['kern', 'neu', 'getraenke', 'icons', 'impressum.html']) fs.cpSync(path.join(W, x), path.join(k, x), { recursive: true }); const p = path.join(k, d); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(a, () => b));
  let aus = ''; const c = spawn('node', ['tests/smoke_neu_regal.mjs'], { cwd: W, env: { ...process.env, WURZEL: k, BILDER: '' } }); c.stdout.on('data', (x) => { aus += x; }); c.on('close', (r) => { fs.rmSync(k, { recursive: true, force: true }); const rot = aus.split('\n').filter((z) => /✗ ROT/.test(z)); console.log(`${r && rot.length ? '✓' : '✗ BLIND'} ${n} → ${(rot[0] || '').trim().slice(0, 150)}`); fertig(r && rot.length ? 0 : 1); }); });
const l = process.env.NUR ? process.env.NUR.split(',').map((i) => F[i - 1]) : [...F], m = l.length; let blind = 0; await Promise.all(Array.from({ length: 3 }, async () => { while (l.length) { const x = await lauf(l.shift()); blind += x; } })); console.log(`\n${m - blind} gefangen · ${blind} blind`); process.exit(blind ? 1 : 0);
