// Die Fassung ist eine gewöhnliche Versionsnummer X.Y.Z (Klaus 22.12.2026 zu „Pro 10.0.0-vor82“: „So schreibt man keine Versionsnummern.“). Seit 10.0.83
// heißt sie in der App genau wie Release-Tag, APK und Setup. Rot, wenn irgendwo wieder „-vor“ steht, wenn die Stellen auseinanderlaufen oder wenn die
// Zählung rückwärts läuft. Die Release-Regel (paket/release-fassung.mjs, byte-gleich mit Mein Rezeptbuch) bleibt unverändert: sie nimmt X.Y.Z wie es ist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { releaseFassung } from '../../paket/release-fassung.mjs';
const W = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), lies = (d) => readFileSync(join(W, d), 'utf8');
const fassungIn = (t) => (t.match(/\bconst FASSUNG = '([^']+)'/) || [])[1];
const F = fassungIn(lies('neu/app.mjs'));

test('die Fassung ist X.Y.Z, ohne „-vor“', () => {
  assert.match(F, /^(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,2})\.(0|[1-9]\d{0,2})$/, `FASSUNG ist „${F}“`);
});
test('Service-Worker und Startseite nennen dieselbe Fassung, nirgends „-vor“', () => {
  const sw = lies('neu/sw.js'), ix = lies('neu/index.html');
  assert.equal((sw.match(/const FASSUNG = '([^']+)'/) || [])[1], 'mixarium-neu-' + F);
  const v = [...(sw + ix).matchAll(/\?v=([^'"]+)/g)].map((m) => m[1]).filter((x) => !/^\d+$/.test(x));   /* ?v=2 an den Symbolen ist deren eigene Nummer */
  assert.ok(v.length >= 4, 'Selbst-Riegel: Adressen mit Fassung gefunden'); assert.deepEqual([...new Set(v)], [F]);
  for (const [d, t] of [['neu/sw.js', sw], ['neu/index.html', ix], ['neu/manifest.webmanifest', lies('neu/manifest.webmanifest')], ['package.json', lies('package.json')]]) assert.doesNotMatch(t, /\d+\.\d+\.\d+-vor\d+/, d);
});
test('das Update ist neuer als die letzte „vor“-Fassung (10.0.0-vor82 = Release 10.0.82)', () => {
  const r = releaseFassung(F), alt = releaseFassung('10.0.0-vor82');
  assert.ok(r, 'die Release-Regel nimmt die Fassung an'); assert.equal(r.release, F);
  assert.ok(r.nummer > alt.nummer, `versionCode ${r.nummer} muss über ${alt.nummer} liegen`);
});
test('die Zählung läuft nicht rückwärts (gegen origin/main, wo vorhanden)', (t) => {
  let main; try { main = fassungIn(execFileSync('git', ['show', 'origin/main:neu/app.mjs'], { cwd: W, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch { /* ohne Git-Geschichte */ }
  if (!main) return t.skip('origin/main nicht erreichbar');
  const a = releaseFassung(main), n = releaseFassung(F);
  assert.ok(a && n && n.nummer >= a.nummer, `${F} (${n?.nummer}) ist älter als origin/main ${main} (${a?.nummer})`);
});
