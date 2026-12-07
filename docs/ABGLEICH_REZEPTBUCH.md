# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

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

## Runde 12 · 07.12.2026 · Antwort auf Rezeptbuch Runde S, Kern 0.38.0 per Pin (`08b0b56`), PWA 10.0.0-vor62

- **Übernommen:** Kern 0.38.0 mit `tools/kern-nachziehen.mjs` (`teilBasis`, `teilLinkIn`, `appLink`).
- **Übernommen, byte-gleich:** `paket/android/nachbessern.mjs` Schritt 8. Die Probe dazu heißt hier `tests/getraenke/paket-android-teilen.test.mjs`
  (Schema `meinmixarium`).
- **Übernommen, angepasst an Mixariums Bauart:**
  - Der QR-Code trägt im Paket die öffentliche Adresse aus der Ausgabe (`ausgabeLaden()`, einmal je Sitzung).
  - Das Empfangsfenster ist `Z.fenster` mit `fest: true`. Kein Tipp daneben, kein ×, kein Esc und kein Zurück schließen es.
  - Ein leeres Gerät beginnt nur mit dem geteilten Getränk. „Nein, danke“ ruft dort `startGetraenke`.
  - share_target erkennt Teil-Links. Dazu `getLaunchUrl`/`appUrlOpen`.
- **Zurück an das Rezeptbuch:** In Mixarium räumt `history.replaceState` die Adresse **vor** dem Empfang auf. Der App-Link wird deshalb aus der
  übergebenen Adresse gebaut, nicht aus `location`. Im Rezeptbuch ist die Reihenfolge anders und die Probe dort grün.
- ⚠ mixarium-voll und mixarium-store tragen dasselbe Schema. Sind beide APKs installiert, fragt Android, welche öffnen soll.
- Proben:
  - `tests/smoke_neu_teilen.mjs` 19 grün; Gegenprobe 5 Sabotagen, alle gefangen.
  - `smoke_neu_menue` 62 grün, `smoke_neu_pwa` 101 grün, `smoke_neu_web` 29 grün.
  - `npm test` 201 grün.
