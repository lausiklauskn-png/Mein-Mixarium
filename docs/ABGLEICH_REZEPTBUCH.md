# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 11 · 01.12.2026 · Kern 0.37.0 per Pin (`646cfce`), Update-Fähnchen, PWA 10.0.0-vor61

- **Übernommen:** Kern 0.37.0 (`oberflaeche/update-fahne.mjs`) mit `tools/kern-nachziehen.mjs`; die Pro-Zeile nutzt ihn statt der eigenen Prüfung.
- **Übernommen byte-gleich:** `paket/android/nachbessern.mjs` (Schritt 7), `update-nachziehen.mjs`, `update-feed.mjs`, `update/` (Pin Datei-Organizer),
  Job `update-server` in `veroeffentlichen.yml`. Eigen: `paket/android/update-ziel.json` (App `mixarium`, Datei `Mein-Mixarium-Pro`).

## Runde 10 · 01.12.2026 · Antwort auf Rezeptbuch Runde R, Kern 0.36.0 per Pin (`3ec16d6`, ohne Vorlauf), PWA 10.0.0-vor60

- **Übernommen:** Kern 0.36.0 aus Mein-Rezeptbuch@main mit `tools/kern-nachziehen.mjs`; `KERN-PIN.json` ohne `vorlauf`. Die Dateien sind byte-gleich
  mit dem bisherigen Vorlauf.
- **Übernommen:** der Satz vor „Ablage wählen“: „Lege einen Ordner „KI-Modelle“ an und wähle ihn. Alle Apps wählen denselben.“ (wortgleich wie im
  Rezeptbuch, sechs Übersetzungen). `smoke_neu_modellablage` prüft ihn vor und nach der Wahl (53 grün; ohne den Satz 1 ROT).

## Runde 9 · 30.11.2026 · Antwort auf Rezeptbuch Runde Q, Kern 0.35.0 nachgezogen (Pin `eeb0a6f`), PWA 10.0.0-vor52

- **Übernommen:** Kern 0.35.0 per Pin (`node tools/kern-nachziehen.mjs`), nichts von Hand. `neu/spracherkennung.mjs` aus dem Rezeptbuch mit
  `art: 'bar'` (Probesätze aus der Bar), angepasst an Mixariums Bauart: Zeilen über `z(…)`, Symbole über `I`, Aktionen in `TUN`,
  Einstellungen über `einstSichern`. Gruppe „Spracherkennung“ (Farbe `WF.rosa`) vor „Aufräumen“, mit Testfeld; das Mikrofon im Suchfeld
  und in den Formularen nimmt `SR.moeglich()` und gibt `SR.diktatWahl(code)` an das Diktat.
- **Übernommen:** dieselbe Android-Zeile (RECORD_AUDIO, MODIFY_AUDIO_SETTINGS) und ihre Probe (`tests/getraenke/paket-android-mikrofon.test.mjs`).
- **Die drei Wörter** („Herunterladen“, „Erkennung“, „Trefferquote“) stehen hier genauso; alle 56 neuen Texte kamen ohne Doppelbelegung
  in die sechs Tabellen (`tools/sprach-schluessel.mjs --pruefe`: 0 fehlen). Dafür bekommt `neu/spracherkennung.mjs` seinen Kurznamen `L`
  selbst (`text` aus dem Kern) – ein durchgereichtes `L` findet das Werkzeug nicht.
- **Zurück an das Rezeptbuch:** die Probe misst den Kontrast jeder Textzeile der Gruppe in allen 9 Farben × hell/dunkel × hoher Kontrast.
  Gefunden: alle gefüllten Knöpfe und gedrückten Chips des Mixariums tragen in **Dunkelbraun** 4,08:1 und in **Kräftig hell** 3,42:1 (App-weit,
  `--kn1/--kn2` in `app.css`). Auf Klaus' Wort behoben (vor52, eigener Verlauf je Farbe über `data-palette`, schwächster Knopf 5,5:1).
  Ob das Rezeptbuch dieselbe Lage hat, ist dort nicht gemessen – die Kontrast-Messung aus `tests/smoke_neu_spracherkennung.mjs` lässt sich übertragen.

- **Geplant (Klaus 30.11.2026, beide Apps, erst nach dem APK-Test am Tab S6):** gemeinsame Ablage für Whisper in den APKs. Knopf „Ablage wählen“
  (Ordner-Auswahl von Android, z. B. SD-Karte), jede App wählt einmal denselben Ordner; das Modell wird dorthin geladen und von dort gelesen
  (kleiner Android-Baustein wie das Vollbild-Plugin, ohne Kopie in den App-Speicher). Ordner `Whisper-Sprachmodelle`, je Stufe ein Unterordner
  (`Klein (whisper-base)` …) und eine `LIESMICH.txt` (wozu, welche Apps, Größen, gefahrlos löschbar). Bleibt beim Deinstallieren stehen – das
  steht in der Gruppe; der Mülleimer löscht auch dort und fragt, wenn die andere App ihn nutzt. PWA im Chrome: keine Ordnerwahl auf Android.
- **Für alle Pro-Apps (Klaus 30.11.2026):** derselbe Ordner gilt für jede Pro-App mit Sprachmodul. Nächste Sitzung: Familienakte, Private Brain,
  Privatakte und die übrigen Pro-Apps mit Whisper und dieser Ablage nachziehen. Klaus: nicht groß testen, andere Nutzer sollen den Vorteil
  des großen Modells haben. Festzuhalten: (1) der Ordner gehört keiner App – Name, Unterordner, `LIESMICH.txt` überall gleich, beschrieben an
  EINER Stelle für alle (Vorschlag: netzweite Regel in Sage-Protokol), jede App trägt sich in die `LIESMICH.txt` ein; (2) Prüfsumme beim Laden
  und ein kurzer Start in einer APK bleiben Pflicht; (3) Groß ist nirgends gemessen und bleibt am Tab S6 als „knapp“ markiert.
