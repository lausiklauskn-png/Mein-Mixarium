# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 15 · 07.12.2026 · Antwort auf Rezeptbuch Runde V, Kern unverändert 0.40.0, PWA 10.0.0-vor65

- **Übernommen, angepasst:** die Leiste „Erste Schritte“ (`ersteHtml`, `#erste`, `.erste-k`) oben auf dem Start, mit × und dem Rückweg
  Einstellungen → **Getränke holen** (früher „Beispiele“) → „Erste Schritte zeigen“. `E.erste` wie im Rezeptbuch.
  - Knöpfe: 🎁 Geschenk mit Bildern (die 13 Getränke & Fingerfood) · Beispiele behalten · Mehr Getränke holen · Sicherung einspielen · Leer anfangen.
    Ohne Beispiele heißt der letzte Knopf „Selbst anfangen“.
  - **„Beispiele behalten“ ist neu** (das Mixarium konnte Beispiele bisher nur löschen). Die Marke wandert nach `beispielWar`, wie beim Löschen
    eines veränderten Beispiels.
  - Das Startpaket hat keine Bilder. Das Geschenk mit Bildern steht deshalb als erster Knopf da, statt beim ersten Start von selbst zu laden.
    Eine Vorschau mit Nachladen wie im Rezeptbuch bleibt offen.
- **Übernommen:** Katalog in APK und Windows zuerst von `new URL('../beispiele/', teilen.webAdresse)`, ohne Netz aus dem Paket.
  **Neu hier:** ein Paket wird mit seiner Prüfsumme geprüft (das Mixarium prüfte bisher nicht).
- Proben:
  - `tests/smoke_neu_erste.mjs` 18 grün.
  - Gegenprobe von Hand: 6 Sabotagen, alle rot (auch „× speichert nicht“; anders als im Rezeptbuch speichert hier vorher nichts sonst).
  - `npm test` 206 grün; ein englischer Text „Delete the examples“ ist an das bestehende „Delete examples“ angeglichen.
- ⚠ Am Gerät nicht gemessen. Die alte App ist nicht angefasst (md5 gleich).

## Runde 14 · 07.12.2026 · Antwort auf Rezeptbuch Runde U, Kern 0.40.0 per Pin (`cd1da0a`), PWA 10.0.0-vor64

- **Übernommen:** Kern 0.40.0 mit `tools/kern-nachziehen.mjs` (`dateiausgabe.mjs` mit Hüllen-Weg).
- **Übernommen, byte-gleich:** `paket/windows/haupt.cjs`, `pfad.cjs`, `builder.vorlage.json` (waren vorher schon gleich).
  Speichern meldet nach „Speichern unter“, was geschah. „Öffnen mit“ für .json, auch an ein offenes Fenster. Der Installer meldet .json an.
- **In der App nichts zu ändern:** `dateiGeben` und `dateiEingangHoeren` sind seit Runde 13 eingebaut. In der Hülle meldet sie jetzt
  „Gespeichert: <Pfad>“ bzw. „Nicht gespeichert“; vorher „Sicherung gespeichert (Ordner „Downloads“)“, auch nach „Abbrechen“.
- Proben:
  - `tests/getraenke/paket-windows-dateien.test.mjs` (4, wie im Rezeptbuch); `npm test` 206 grün.
  - `tests/smoke_windows_datei.mjs`: echte Hülle in Electron 45 unter Linux, 12 grün.
  - Gegenprobe „Kern wartet nicht“ rot, mit genau der alten Meldung. `smoke_neu_datei` 14 grün.
- ⚠ Unter Windows nicht gemessen. Teilen gibt es in Electron nicht. Die alte App ist nicht angefasst.
