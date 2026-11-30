# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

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

## Runde 8 · 26.11.2026 · Antwort auf Rezeptbuch Runde K, Kern 0.33.3 nachgezogen, PWA 10.0.0-vor43

- **Übernommen:** Kern 0.32–0.33.3 (Doppelte im ganzen Bestand, Mengen-Regel mit mindestens drei verschiedenen Mengen, Namen in anderer
  Schrift, Fotos als WebP 1600, „Platz sparen“). Auf der Bilder-Seite „Doppelte suchen“ und „Platz sparen“ (vor42).
- **Aus Klaus' Rezeptbuch (26.11.):** die 8 Getränke mit Alkohol in der überarbeiteten Fassung (bisherige Kennungen bleiben), dazu ein
  neues Paket „Getränke & Fingerfood aus dem Rezeptbuch“ (10 alkoholfreie Getränke, Pizza-Toast, Gyoza, Ebi Tempura), erzeugt mit
  `tools/rezeptbuch-getraenke.py` aus `Mein-Rezeptbuch/beispiele/rezeptbuch-2026-11-26.json`. Glas-Angaben werden auf die Kennungen des
  Mixariums gebracht. Die Startgetränke bleiben (Klaus: „vorläufig“).
- **Zurück an das Rezeptbuch:** die Paket-Prüfung des Mixariums fand fünf Rezepte, in denen eine Zutat in keinem Schritt vorkam
  (Solero, Frucht-Shake, Amaretto Sunrise, Pizza-Toast, Gyoza) – im Rezeptbuch nachgebessert (0.19.13).
- **Warengruppen:** neue Gruppe „Kaffee, Tee & Gewürze“; Obst/Kräuter und Kühlregal kennen mehr Wörter (Zucker bleibt Vorrat).
