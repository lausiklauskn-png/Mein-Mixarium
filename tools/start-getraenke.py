#!/usr/bin/env python3
"""Startgetränke der neuen PWA: das Geschenk mit Bildern, aber mit winzigen Vorschaubildern (Klaus 07.12.2026).

Klaus: „Das Starten der App darf durch die großen Bilder nicht behindert werden. Die Bilder sollen dann Stück für Stück
nach hinten geladen werden. Das Starten der App soll mit kleinen Vorschaubildern beginnen …“

Quelle: beispiele/getraenke-und-fingerfood-aus-dem-rezeptbuch.json (13 Rezepte, 2,2 MB, Bilder eingebettet).
Wie im Rezeptbuch (tools/start-rezepte.py, Pin dfa1d6a), nur mit dem Geschenk des Mixariums als Quelle.

Schreibt:
  neu/start-getraenke.json          dieselben 13 Getränke mit eingebettetem Vorschaubild (32 px) und `bildNach`
  neu/start-bilder/<uid>.webp       die vollen Bilder, byte-gleich aus dem Geschenk; die App holt sie im Leerlauf nach

Das Geschenk selbst (beispiele/…) bleibt unverändert; es steht weiter im Katalog.

Aufruf:  python3 tools/start-getraenke.py
"""
import base64, io, json, pathlib, re
from PIL import Image

WURZEL = pathlib.Path(__file__).resolve().parent.parent
QUELLE = WURZEL / 'beispiele' / 'getraenke-und-fingerfood-aus-dem-rezeptbuch.json'
ZIEL = WURZEL / 'neu' / 'start-getraenke.json'
BILDER = WURZEL / 'neu' / 'start-bilder'
VORSCHAU = 32   # höchstens 64 px (Klaus' Vorgabe über die Hauptsitzung)


def webp(im, guete):
    aus = io.BytesIO(); im.save(aus, 'WEBP', quality=guete, method=6); return aus.getvalue()


geschenk = json.loads(QUELLE.read_text(encoding='utf-8'))
rezepte = geschenk['recipes']
if any(not (r.get('img') or '').startswith('data:image/webp;base64,') for r in rezepte): raise SystemExit('Ein Getränk hat kein eingebettetes WebP-Bild.')

BILDER.mkdir(exist_ok=True)
for alt in BILDER.glob('*.webp'): alt.unlink()
start = []
for r in rezepte:
    roh = base64.b64decode(r['img'].split(',', 1)[1])
    datei = re.sub(r'[^A-Za-z0-9_-]', '_', r['uid']) + '.webp'
    (BILDER / datei).write_bytes(roh)
    klein = Image.open(io.BytesIO(roh)).convert('RGB'); klein.thumbnail((VORSCHAU, VORSCHAU), Image.LANCZOS)
    start.append({**r, 'img': 'data:image/webp;base64,' + base64.b64encode(webp(klein, 40)).decode('ascii'), 'bildNach': 'start-bilder/' + datei})
ZIEL.write_text(json.dumps({**geschenk, 'quelle': 'start-getraenke (das Geschenk mit Vorschaubildern, die Bilder kommen nach)', 'recipes': start},
                           ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

groesse = sum(f.stat().st_size for f in BILDER.glob('*.webp'))
print(f'{ZIEL.relative_to(WURZEL)}: {len(start)} Getränke, {ZIEL.stat().st_size // 1024} KB · '
      f'{BILDER.relative_to(WURZEL)}: {len(list(BILDER.glob("*.webp")))} Bilder, {groesse // 1024} KB')
