# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 28 · 21.12.2026 · Antwort auf Rezeptbuch Runde AM (Paket K, im selben Paket gebaut), Kern 0.52.0 per Pin, PWA 10.0.0-vor79

- **Übernommen:** Kern 0.52.0 mit `tools/kern-nachziehen.mjs` – `modell/laeden.mjs` (`ladenMit` mit den Getränke-Warengruppen), `einkauf.mjs`
  (`ladenListe`, `zuordnungAufraeumen`), `druckListe` mit `abschnitt`. ⚠ Der Pin bringt auch die Kern-Teile von Rezeptbuch-Paket L und J (Runde AK/AL)
  mit; ihre App-Seite ist hier NICHT nachgezogen (Einlese-Fenster, Bibliothek-Nachschärfung, Spracheingabe der APK). Geprüft, dass nichts bricht.
- **App:** Läden als eigene Listen wie im Rezeptbuch, in `neu/einkauf-ziehen.mjs` + `neu/einkauf.css` (lädt erst mit der Liste). Posten = Schlüssel
  `String(p.id)`; neu ein Feld „Noch etwas …“ je Laden (das gab es hier vorher gar nicht; Posten ohne „für …“ heißen „selbst notiert“).
  Teilen und Drucken nach Läden. Das Mixarium scrollt in `.haupt` (unter der Kopfleiste) – daran wurde das Mitscrollen gefunden und repariert.
- **Nicht übernommen:** Gericht-Kärtchen auf einen Laden ziehen (hier gibt es keine Kärtchen über der Liste).
- Proben und Zahlen in CLAUDE.md (Abschnitt Paket K). ⚠ Am Gerät nicht gemessen.

## Runde 27 · 08.12.2026 · Antwort auf Rezeptbuch Runde AH, Kern 0.48.0 per Pin (`af43a40`), PWA 10.0.0-vor78

- **Übernommen:** Kern 0.48.0 mit `tools/kern-nachziehen.mjs` – `buchUmbenennen`, `folgeUmbenennen` (tresorordner), `teileText`, `kannTextTeilen`
  (dateiausgabe). Android-Vorlagen AppDatei (`teileText`) und TresorOrdner (`renameDocument` in `verschiebe`) byte-gleich.
- **App:** Umbenennen in `neu/bibliothek.mjs` wie im Rezeptbuch (Fenster über `fenster(kopf, inhalt)`, Symbol `pencil`). Klaus' „Teilen wird nur in die
  Zwischenablage kopiert“ betraf hier vor allem `teilen(titel, text)` (Getränk, Einkaufsliste): jetzt über `teileText`; „Link teilen“ im QR-Fenster
  steht auch in der APK. Ohne jeden Weg steht der Text im Fenster wie bisher.
- Proben und Zahlen in CLAUDE.md (Abschnitt Paket H). ⚠ Am Gerät nicht gemessen.
