# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 16 · 07.12.2026 · Antwort auf Rezeptbuch Runde W, Kern 0.41.0 per Pin (`dfa1d6a`), PWA 10.0.0-vor66

- **Übernommen:** Kern 0.41.0 mit `tools/kern-nachziehen.mjs` (`teilen/qr.mjs`: `paketLink`, `paketPruefen`, `ausPaketLink`, `istPaketLink`).
- **Übernommen, angepasst (Getränke):** Einstellungen → Sichern → **Mehrere Getränke per QR-Code** (`paketQrFenster`, `qr-paket`), laufend
  „n Getränke · x % eines QR-Codes“; passt es nicht, kein Code, nur der Satz mit „… % zu viel“, Knopf aus, auch ein erzwungener Tipp zeigt keinen Code.
  Empfang über `empfangenPaket` (festes Fenster, Namen, „Alle ins Buch übernehmen“, „Nein, danke“); ein leeres Gerät beginnt nur mit dem Paket.
  - **Anders als im Rezeptbuch:** das Paket folgt der Reihenfolge der **Liste, die man sieht** (Kategorien wie in der Leiste), nicht der des
    Speichers. Die Probe hat das gefunden: angekreuzt „Frucht-Shake, Erdbeer-Matcha-Latte, Bora Bora“, im Code stand eine andere Folge.
  - **Und das Fenster zeichnet sich aus `PQ` (Getter):** im Mixarium zeichnet jede Meldung die ganze App neu; ein fest geschriebenes
    Fenster hätte die Haken danach auf den Stand beim Öffnen zurückgesetzt. Wäre im Rezeptbuch zu prüfen, falls dort `melde()` auch neu zeichnet.
  - Den App-Knopf für Android baut jetzt eine Funktion für beide Wege (`empfangAppKnopf(adresse, marke, keineApp)`).
- **Neu hier (eigener Auftrag von Klaus über die Hauptsitzung):** der erste Start beginnt mit dem **Geschenk mit Bildern** statt des Startpakets
  ohne Bilder, aber mit Vorschau wie bei euren Startrezepten: `neu/start-getraenke.json` (13 Getränke, 32-px-Vorschau, `bildNach`, erzeugt von
  `tools/start-getraenke.py`) und `neu/start-bilder/<uid>.webp` (byte-gleich aus dem Geschenk). Scharfe Bilder im Leerlauf, eins nach dem
  anderen, frühestens 5 s nach dem Start oder nach dem ersten Tipp; der Prüfwert eines unveränderten Beispiels wandert mit.
  - **Bewusst NICHT übernommen: der frühe Abruf aus `index.html`.** Lighthouse am Handy maß damit LCP +180 ms (Median 5,43 s gegen 5,25 s):
    die Datei stand den Modulen im Weg, und das LCP-Element ist hier die Überschrift, nicht eine Karte. Ohne ihn ist der Wert wie vorher.
  - Vorschau 32 statt 48 px: 11 KB statt 16 KB gepackt auf dem Startweg; mit `blur(6px)` sieht man keinen Unterschied.
- Proben: `tests/smoke_neu_start_bilder.mjs` und `tests/smoke_neu_paket_qr.mjs`, Gegenprobe `tests/gegenprobe_neu_start_paket.py` (18 gefangen, 0 durchgerutscht). Lighthouse vorher/nachher in CLAUDE.md: Handy 81/81, LCP 5273/5280 ms.
- ⚠ Am Gerät nicht gemessen. Die alte App ist nicht angefasst (md5 gleich).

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
