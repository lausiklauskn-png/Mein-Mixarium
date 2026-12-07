// Die Startgetränke (neu/start-getraenke.json + neu/start-bilder/) müssen zum Geschenk passen (Klaus 07.12.2026, PWA 10.0.0-vor66).
// Ändert sich beispiele/getraenke-und-fingerfood-aus-dem-rezeptbuch.json, ohne dass tools/start-getraenke.py lief, wird das hier rot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const geschenk = JSON.parse(readFileSync(join(W, 'beispiele/getraenke-und-fingerfood-aus-dem-rezeptbuch.json'), 'utf8'));
const start = JSON.parse(readFileSync(join(W, 'neu/start-getraenke.json'), 'utf8'));
const roh = (url) => Buffer.from(String(url).split(',')[1] || '', 'base64');
/* Breite und Höhe eines WebP (VP8 verlustbehaftet, VP8L verlustfrei, VP8X erweitert), ohne Bibliothek. */
function webpMass(b) {
  const art = b.toString('ascii', 12, 16);
  if (art === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (art === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  if (art === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  return [0, 0];
}

test('dieselben Getränke wie im Geschenk, in derselben Reihenfolge, Texte unverändert', () => {
  assert.deepEqual(start.recipes.map((r) => r.uid), geschenk.recipes.map((r) => r.uid));
  for (const [i, r] of start.recipes.entries()) {
    const { img, bildNach, ...rest } = r, { img: gImg, ...gRest } = geschenk.recipes[i];
    assert.deepEqual(rest, gRest, r.name);
  }
});

test('jedes Vorschaubild ist eingebettet und höchstens 64 px groß', () => {
  for (const r of start.recipes) {
    assert.match(r.img, /^data:image\/webp;base64,/, r.name);
    const [b, h] = webpMass(roh(r.img));
    assert.ok(b > 0 && h > 0 && b <= 64 && h <= 64, `${r.name}: ${b}×${h}`);
    assert.ok(r.img.length < 8000, `${r.name}: ${r.img.length} Zeichen (die App erkennt eine Vorschau an < 8000)`);
  }
});

test('das scharfe Bild liegt daneben, byte-gleich mit dem Geschenk', () => {
  for (const [i, r] of start.recipes.entries()) {
    assert.match(r.bildNach, /^start-bilder\/[A-Za-z0-9_-]+\.webp$/, r.name);
    const p = join(W, 'neu', r.bildNach); assert.ok(existsSync(p), r.bildNach);
    assert.ok(readFileSync(p).equals(roh(geschenk.recipes[i].img)), r.name);
  }
  assert.equal(readdirSync(join(W, 'neu/start-bilder')).length, start.recipes.length, 'keine verwaisten Bilder');
});

test('der Startweg bleibt klein (unter 40 KB statt 2,2 MB)', () => {
  assert.ok(readFileSync(join(W, 'neu/start-getraenke.json')).length < 40 * 1024);
});
