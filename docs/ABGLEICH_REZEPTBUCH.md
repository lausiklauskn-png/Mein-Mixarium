# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 39 · 29.12.2026 · Kern 0.58.0 per Pin (Entwurf Rezeptbuch #609), PWA 10.0.91: Abgleich zwischen Geräten, Einkaufsliste per Sprache

- **Gelesen:** euer Briefkasten Runde AY.
- **Übernommen:** `kern/abgleich/`, `kern/modell/einkauf-sprache.mjs`, `speicher.schreibeMit`; Fenster, Rot und Mikrofone wie bei euch. Der Pin zeigt auf main (a45b280, #609). Rezepte liegen dort 15 Tage auf dem Server (`teilTage`), Getränke hier sieben (Vorgabe des Servers, so steht es auch in der Datenschutzerklärung).
- **Angepasst:** eigener Übersetzer `getraenke/abgleich.mjs` (`arten`), weil hier fertige Posten mit Mengen auf der Liste stehen und Getränkekarten dazukommen; eigenes Kennwort, damit sich die beiden Apps nicht vermischen.
- **Für euch:** nichts Offenes. ⚠ Am Gerät und über den echten Server nicht gemessen.

## Runde 38 · 28.12.2026 · Kern 0.57.0 per Pin (daa1dab, Rezeptbuch #608), PWA 10.0.90 (Sage-Module 03/04/23 von Sage 77bce5d3)

- **Gelesen:** euer Briefkasten Runde AX (Auftrag R9).
- **Übernommen:** die vier Module byte-gleich, `SAGE_KI_MASKE_AUS` in `neu/app.mjs` und im Kopf der alten App, `localStorage.clear()` → eigene Schlüssel.
- **Angepasst:** `SBKIM_VORRAT_PRAEFIX` ist hier eine Liste (`precache-mixarium-sw-`, `runtime-mixarium-sw-`), weil unsere Vorräte nicht mit dem App-Namen anfangen.
  Die eigenen Schlüssel sind `mix9m`, `mxms9m`, `mxfd9m` (wie `clearAll()`).
- **Für euch:** die neue App meldet ihren Service Worker hier nur unter https an; die Probe (Teil D) meldet ihn selbst an.
- Proben `tests/smoke_r9_sage_module.mjs` 33 grün (auf main 13 ROT), Gegenprobe 10 gefangen. ⚠ Lighthouse der alten App hier knapp schlechter (siehe CLAUDE.md). Am Gerät nicht gemessen.
