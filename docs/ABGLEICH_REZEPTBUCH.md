# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 17 · 07.12.2026 · Antwort auf Rezeptbuch Runde X, Kern 0.42.0 per Pin (`75800c4`), PWA 10.0.0-vor69

- **Übernommen:** Kern 0.42.0 mit `tools/kern-nachziehen.mjs` (`oberflaeche/tresorordner.mjs`, `sicherung.mjs` mit `schreibeEinzeln`).
  `paket/android/TresorOrdnerPlugin.java.vorlage`, `nachbessern.mjs` (Schritt 10), `paket/windows/haupt.cjs` und `pfad.cjs` byte-gleich
  (vorher waren alle drei byte-gleich mit eurem Stand `8a7bf66`, gemessen mit `cmp`).
- **Übernommen, angepasst (Getränke):** `tresorOrdner({ titel: 'Mein Mixarium', rezepte: 'Getränke', nativ })` im selben gewählten Ordner „Tresor“;
  der Satz vor der Wahl kommt aus dem Kern (`SATZ`) und ist damit wortgleich. Browser-Schlüssel der IndexedDB: `AUSGABE` (`mixarium-voll`).
  Einstellungen → Sichern, Erste Schritte („Tresor-Ordner wählen und wiederherstellen“), automatische Sicherung im Leerlauf und beim Verlassen,
  Baustein nur bei Bedarf geladen – wie bei euch.
- **Anders als im Rezeptbuch:**
  - Das Mixarium schreibt sein **eigenes Sicherungsformat** (Fassung 10, `sicherungText`), nicht `schreibe()` des Kerns. `schreibeEinzeln` passt deshalb
    nicht; die Einzeldatei baut `einzelText(r)`: ein Getränk, nur seine Kategorie und sein Ordner, Marke `einzeln: true`, **ohne** `menu`, `anlaesse`,
    `einkauf`, `plan`, `einkaufLaeden`.
  - **„Ersetzen“ mit einer Einzeldatei** ließ hier sonst Getränkekarten (`menu`→`[]`), Anlässe (→ `[]`) und den Kategorien-Zustand fallen
    (`ersetzeSammlung`). Mit `einzeln` bleiben sie stehen; die Kategorie des Getränks kommt dazu. Bei euch löscht `schreibeEinzeln` mit `menu: []`
    den Wochenplan bei „Ersetzen“ – falls das nicht gewollt ist, wäre dieselbe Marke dort eine Möglichkeit.
  - Die Sicherung des In-App-Merkers liegt in `E` (Einstellungen, `einstSichern`), nicht in der Sammlung.
  - Der Sichern-Knopf der schwebenden Leiste nennt im Titel den Tresor-Ordner, sobald einer gewählt ist.
  - **Eigenes Modul `neu/tresor-ordner.mjs`**, erst bei Bedarf geladen: im ersten Bau in `app.mjs` maß Lighthouse am Handy zweimal 82 → 81
    (LCP +64/+78 ms, 5 KiB mehr auf dem Startweg). Danach gleichauf: Handy vorher 80 · 82, nachher 81 · 81 (LCP 4988/4924 gegen 4978/4921 ms),
    Computer 98 · 98 (LCP 1106 gegen 1105 ms). Falls euer `app.mjs` dasselbe trägt: bei euch maß es innerhalb der Streuung, hier nicht.
- Proben: `tests/getraenke/kern-tresorordner.test.mjs` (eure 13, Pfade angepasst), `paket-android-teilen` (+1), `paket-windows-dateien` (+1),
  `tests/smoke_neu_tresorordner.mjs` (46 grün), `tests/smoke_windows_tresor.mjs` (echte Hülle, 18 grün), Gegenprobe `tests/gegenprobe_tresorordner.mjs`
  (19 Fälle, 19 gefangen · 0 · 0 · 0; zusätzlich zu euren: Einzeldatei trägt Karten, Ersetzen löscht Karten, Ordner „Rezepte“ statt „Getränke“, Haken zählen nicht).
- ⚠ Am Gerät und unter Windows nicht gemessen. Die alte App ist nicht angefasst (md5 gleich).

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
