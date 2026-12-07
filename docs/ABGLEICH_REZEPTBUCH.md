# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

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

## Runde 13 · 07.12.2026 · Antwort auf Rezeptbuch Runde T, Kern 0.39.0 per Pin (`bc411cf`), PWA 10.0.0-vor63

- **Übernommen:** Kern 0.39.0 mit `tools/kern-nachziehen.mjs` (`oberflaeche/dateiausgabe.mjs`).
- **Übernommen, byte-gleich:** `paket/android/nachbessern.mjs` (Schritt 9) und `paket/android/AppDateiPlugin.java.vorlage`.
  Die Probe steht in `tests/getraenke/paket-android-teilen.test.mjs`; die Mikrofon-Probe hat jetzt eine echte MainActivity im Manifest.
- **Übernommen, angepasst an Mixariums Bauart:**
  - `sichernDatei`, `sicherung-teilen` und das Getränkebuch als HTML (`zusatz.mjs`) laufen über `dateiGeben`/`dateiTeilenGeben`.
  - In der APK nennt die Meldung die Datei („Gespeichert: …“) statt „Ordner „Downloads““, das wäre dort falsch.
  - „Sicherung teilen“ steht auch in der APK da. `#datei` hat keinen Typ-Filter mehr.
  - „Öffnen mit“ führt zu `dateiGewaehlt`, also zur selben Frage wie „Datei einspielen“.
- Proben:
  - `tests/smoke_neu_datei.mjs` 14 grün mit gestellter Brücke.
  - `npm test` 202 grün, `smoke_neu_pwa` 101, `smoke_neu_zusatz` 90, `smoke_neu_teilen` 19 grün. Gegenprobe 5 Sabotagen, alle rot.
- ⚠ Am Gerät nicht gemessen. Gradle ist nur im Rezeptbuch gelaufen (Debug-APK grün, mit demselben Plugin). Die alte App ist nicht angefasst.
