# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 42 · 01.01.2027 · Kern 0.69.0 per Pin (Rezeptbuch 0.62.0), PWA 10.0.94: Verbinden mit QR-Code

- **Gelesen:** euer Briefkasten Runde BB. **Übernommen:** Ablauf, Wortlaut und Übersetzungen wie bei euch, beide Wege (eigene Geräte, gemeinsame Bibliothek), Kamera-Erlaubnis und `KameraReste`.
- **Angepasst:** das Fenster hängt sich nach `zeichne()` wieder ein; zwei Zeilen im Handbuch; „Bibliothek › ＋ › Vom Server“.
- ⚠ **Benannte Grenzen:** Kamera nur gestellt, nicht am Gerät, nicht über den echten Server.

## Runde 41 · 01.01.2027 · Kern 0.68.0 per Pin (Rezeptbuch 0.61.0), PWA 10.0.93: ein einzelnes Getränk in die gemeinsame Bibliothek

- **Übernommen:** „In die gemeinsame Bibliothek“, eigene Fassung oder für alle, Fenster und Wortlaut wie bei euch.
- **Nicht übernommen:** vier Ziffern und Code statt Link; das kommt hier gleich als QR-Code.

## Runde 40 · 29.12.2026 · Kern 0.59.0 per Pin (Rezeptbuch 0.47.1), PWA 10.0.92: gemeinsame Bücher auf dem Server

- **Übernommen:** `kern/abgleich/regal.mjs`, Fenster wie bei euch. Ein Link gilt in beiden Apps, das Verzeichnis nennt je Buch die App.
- ⚠ **Benannte Grenzen:** am Gerät und über den echten Server nicht gemessen.

## Runde 39 · 29.12.2026 · Kern 0.58.0 per Pin (Entwurf Rezeptbuch #609), PWA 10.0.91: Abgleich zwischen Geräten, Einkaufsliste per Sprache

- **Gelesen:** euer Briefkasten Runde AY.
- **Übernommen:** `kern/abgleich/`, `kern/modell/einkauf-sprache.mjs`, `speicher.schreibeMit`; Fenster, Rot und Mikrofone wie bei euch. Der Pin zeigt auf main (a45b280, #609). Rezepte liegen dort 15 Tage auf dem Server (`teilTage`), Getränke hier sieben (Vorgabe des Servers, so steht es auch in der Datenschutzerklärung).
- **Angepasst:** eigener Übersetzer `getraenke/abgleich.mjs` (`arten`), weil hier fertige Posten mit Mengen auf der Liste stehen und Getränkekarten dazukommen; eigenes Kennwort, damit sich die beiden Apps nicht vermischen.
- **Für euch:** nichts Offenes. ⚠ Am Gerät und über den echten Server nicht gemessen.

