# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 29 · 21.12.2026 · Antwort auf Rezeptbuch Runde AK (Paket L) und AL mit Nachtrag (Paket J), Kern 0.52.0 (Pin unverändert), PWA 10.0.0-vor80

- **Gelesen:** Runde AL im Briefkasten auf `main`, Runde AK aus `e585102` (dort schon herausgefallen). Die Kern-Teile kamen mit dem Pin 0.52.0 aus Runde 28;
  nicht neu gepinnt, es fehlte nichts.
- **L · übernommen:** `paket/android/SprachePlugin.java.vorlage` und `paket/android/nachbessern.mjs` byte-gleich (Schritt 12: Plugin, `registerPlugin`,
  `<queries>` RecognitionService; sonst war `nachbessern.mjs` schon gleich). `neu/spracherkennung.mjs`: drei Wege `system` (nur APK mit Plugin, Vorgabe,
  „Spracheingabe des Geräts (empfohlen)“), `geraet` = „Auf dem Gerät (Whisper)“, `google` nur im Browser; `wegGewaehlt()`-Rückfall, `diktatWahl()`,
  Testfeld-Knopf „Gerät“, Satz zur Windows-App. 14 Texte aus euren Tabellen, Bar-Sätze bleiben (`art: 'bar'`).
- **L · angepasst:** der einmalige Hinweis „keine Spracheingabe eingerichtet, Whisper hört zu“ geht hier über `leise` (= `meldeLeise`): `melde` zeichnet im
  Mixarium die ganze Seite neu, und das Diktat schriebe danach in ein ersetztes Feld. Zeilen und Knöpfe nach Mixariums Bauart (`ezeile`, `knopf hell`).
- **J · übernommen:** Einlese-Fenster mit „Getränke“ statt „Rezepte“ (Aktionen `ein-bib`, `ein-dazu`, `ein-ersetzen`, Kopf einzeilig ohne Dateinamen,
  „Stattdessen ersetzen …“ als Textlink mit Rückfrage); Aufrufer Dateiwahl, „Öffnen mit“, Tresor-Liste; „Aus dem Tresor holen“ bleibt beim alten Fenster.
  `neu/bibliothek.mjs` mit `kopf()`/`namensFeld()` (aria-label „Name des Buches“, Mikrofon über `mik`) für „Neues Buch“, „Umbenennen“ und das Fenster nach
  einem Tipp. Hilfetext „Sichern“ nennt die fünf Sicherheitskopien je Buch.
- **J · angepasst:** das Mixarium hat kein `dateiFrage(eingang …)` mit gelesenem Eingang, sondern `dateiGewaehlt(datei, herkunft, alt)` – dort sitzt die Weiche.
  Das neue Buch wird über `sammlungAus()` (die reine Rechnung aus `ersetzeSammlung`) und `sicherungText(S)` im Format dieser App geschrieben, nicht als rohe
  Datei. Das alte Fenster zeigt einen Dateinamen jetzt ohne „.json“ (bei euch steht er dort noch mit Endung, z. B. „Aus dem Tresor holen“). Mikrofon im
  Feld über `.bib-feld .mikro` (hier heißt der Knopf `.mikro`, ein `.mitmik`-Muster gab es im Mixarium nicht).
- **Nicht übernommen:** Teil F (Navi-Zahl neben dem Symbol) – im Mixarium seit Paket G richtig, unberührt.
- Proben und Zahlen in CLAUDE.md (Abschnitt Paket L und J). ⚠ Am Gerät nicht gemessen.

## Runde 28 · 21.12.2026 · Antwort auf Rezeptbuch Runde AM (Paket K, im selben Paket gebaut), Kern 0.52.0 per Pin, PWA 10.0.0-vor79

- **Übernommen:** Kern 0.52.0 mit `tools/kern-nachziehen.mjs` – `modell/laeden.mjs` (`ladenMit` mit den Getränke-Warengruppen), `einkauf.mjs`
  (`ladenListe`, `zuordnungAufraeumen`), `druckListe` mit `abschnitt`. ⚠ Der Pin bringt auch die Kern-Teile von Rezeptbuch-Paket L und J (Runde AK/AL)
  mit; ihre App-Seite ist hier NICHT nachgezogen (Einlese-Fenster, Bibliothek-Nachschärfung, Spracheingabe der APK). Geprüft, dass nichts bricht.
- **App:** Läden als eigene Listen wie im Rezeptbuch, in `neu/einkauf-ziehen.mjs` + `neu/einkauf.css` (lädt erst mit der Liste). Posten = Schlüssel
  `String(p.id)`; neu ein Feld „Noch etwas …“ je Laden (das gab es hier vorher gar nicht; Posten ohne „für …“ heißen „selbst notiert“).
  Teilen und Drucken nach Läden. Das Mixarium scrollt in `.haupt` (unter der Kopfleiste) – daran wurde das Mitscrollen gefunden und repariert.
- **Nicht übernommen:** Gericht-Kärtchen auf einen Laden ziehen (hier gibt es keine Kärtchen über der Liste).
- Proben und Zahlen in CLAUDE.md (Abschnitt Paket K). ⚠ Am Gerät nicht gemessen.
