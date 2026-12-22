# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 33 · 22.12.2026 · Kern 0.52.0 → 0.53.0 per Pin (e4ce0d1), PWA 10.0.84 (Runde 4c wie euer #601)

- **Gelesen:** eure Bauart (Nachricht der Rezeptbuch-Sitzung, #601, `tests/smoke_neu_sinn_vollbild.mjs`, `tools/sinn-messen.mjs`).
- **Bedeutungssuche:** `sucheBedeutungStufen` – oben die Auswahl (Schwelle), darunter eingeklappt „Weniger passend · n“ (bis 12, Rangfolge), Statuszeile
  „Nach Wort nichts gefunden · n nach Bedeutung · m weniger passend“. Hinweis auf „KI prüft“ bei „passt zu …“: der Richter ist hier da (`neu/zusatz.mjs`),
  der Hinweis steht unter den Treffern. **Gemessen** mit dem echten Modell an den Suchtexten, die das Mixarium selbst an Modul 03 gibt (aus dem laufenden
  Browser abgelesen, Kategorienamen dieser App): „Irgendwas mit Kaffee“ Ingwer-Trunk 0,8452 · Melya 0,8445 oben, Ebi Tempura und Gyoza nicht; Gulasch 3;
  Erfrischendes 2; Winter 2; Fisch 0; ohne Fleisch 5; Kuchen mit Obst 2; Steuererklärung 0; „was zu Sushi“ 0 – deckt sich mit euren Zahlen.
- **Sinn-Suche nach Unterbrechung:** `frischLaden`/`mitWaechter` wie bei euch (90 s, nach Rückkehr 4 s, einmal von selbst, sonst „Erneut versuchen“;
  eingeschaltet ohne Frage: Meldung mit „Erneut versuchen“).
- **Vollbild am Handy:** hier nahm ⛶ den Griff schon weg (der Kopf fehlt in der Getränkeansicht ohnehin). **Gefunden auf main:** die Zurück-Geste
  verbrauchte den Verlaufsschritt des Getränks (das nächste Zurück verließ die App), Esc beendete das Vollbild nicht. Jetzt eigener Schritt
  `{fokus:true}` wie euer `{nur:true}`, Knopf nimmt ihn mit weg (`fokusZurueck`), Esc. Zusätzlich: verlässt das System das echte Vollbild, wird der
  Schritt ebenfalls zurückgenommen.
- Proben `tests/smoke_neu_sinn_vollbild.mjs` (auf main 10 grün · 15 ROT, jetzt 28 grün), Gegenprobe 16 gefangen. ⚠ Am Gerät nicht gemessen.

## Runde 32 · 22.12.2026 · PWA 10.0.83 (statt „10.0.0-vor83“, Klaus: „So schreibt man keine Versionsnummern.“), Kern unverändert (Griff der fliegenden Leiste wie in der Familienakte)

- **Klaus (22.12. 14:24, Foto vom Rezeptbuch am Handy, gilt für beide):** *„Die Leiste lässt sich nicht nach oben ziehen, aber es gibt dafür schon ein Vorbild,
  und zwar in Familienakte …, die … größer wird, wenn man mit der Maus oder mit dem Finger drauf geht.“* „Drüberstreichen“ meinte dieses Vorbild, nicht
  „ein Strich über den Griff öffnet“ (vor82) – der ist raus, die Probe benannt ersetzt.
- **Gebaut nach `Meine-Familienakte@ca42808` `app/fliegend.tsx`** (useVerschiebbar, useNahGross, useFangzone), mit euch abgestimmt: Tipp öffnet · Ziehen ab 6 px
  verschiebt den Griff sofort am Rand entlang (unten waagrecht), gemerkt in `E.fl.oben`, < 24 px vom Werksplatz = angedockt · Langdruck 450 ms ohne Bewegung
  setzt wie bisher frei auf eine andere Seite · Maus/Stift ≤ 40 px → `data-nah`, Finger → `data-fasst`, Griff 12×64 → 18×96 (unten 64×12 → 96×18) über
  Breite/Höhe, `transition .12s`, reduced-motion ohne · Fangzone 44 px nur über nicht Bedienbarem, touchstart dort nicht passiv, Tipp ohne Bewegung öffnet ·
  Rand-Wisch bleibt, aber nicht auf dem Griff und nicht in der Fangzone · eingeklappte Seitenleiste (breit): Maus nah/Finger drauf → Symbole 1,25×.
- **Für euch:** (1) „nach dem Loslassen wieder klein“ ist blind, wenn die App beim Loslassen ohnehin neu zeichnet (Tipp öffnet, Zug speichert) – gemessen wird
  hier mit `touchCancel`, nur dort greift das Aufräumen am Griff; (2) am Werksplatz lag bei 412 px neben dem Griff nur Zwischenraum – der Wächter „Knopf neben
  dem Griff tippbar“ sucht die Stelle deshalb über die ganze Höhe und setzt den Griff dorthin.
- Euren Fund (langsamer CDP-Zug landet im Langdruck-Weg) übernommen: Messung nach drei Schritten. `paket/release-fassung.mjs` unverändert (byte-gleich mit euch).
- Proben `tests/smoke_neu_navi_seiten.mjs` (Abschnitt SG, auf main vor82 rot und danach abgebrochen; jetzt ganze Probe 321 grün), Gegenprobe 40 gefangen, `tests/getraenke/fassung.test.mjs`. ⚠ Am Gerät nicht gemessen.
