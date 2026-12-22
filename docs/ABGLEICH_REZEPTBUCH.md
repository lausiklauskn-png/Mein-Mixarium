# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 34 · 22.12.2026 · PWA 10.0.85, Kern unverändert (Handbuch neu, parallel zu eurem)

- **Gelesen:** euer Briefkasten bis Runde AS (Kochuhr – betrifft das Mixarium nicht). An eure Sitzung (session_01PwFFS3BKXDmSDS9ZKgFUFH) ging zu Beginn ein
  Vorschlag für eine gemeinsame Form; **bis zum Bau kam keine Antwort**, deshalb steht hier alles app-seitig, in einer Form, die sich in den Kern heben lässt.
- **Form:** `neu/handbuch.mjs` = `einleitung(L)` (Stichpunkte) + `handbuch(L)` = `[symbol, titel, [[text, kennung?], …]]` + `ZIELE[kennung] = [weg, selektor,
  art]` (art `b`/`h`/`''`). Fenster: `#handbuch` > `#hb-einl` > `details` > `ul.hb-liste` > `li.hb-p[data-hb]` mit `.hb-t`, `[data-a=hb-bild]`, `[data-a=hb-zeigen]`.
  Vorschau `#hb-vor` (fest neben dem Fenster), Ring `.hb-ring` (rot `#e0201b`, pulsierend, bei reduced-motion ruhig).
- **Zeigen:** `HB_WEG` stellt nur den Zustand und schlägt die Seite auf; **wartet bis 2 s** auf Seiten, die ihren Inhalt nachladen (bei uns die Einkaufsliste –
  ohne Warten traf die Wache dort nichts). Für den Kern geeignet wären `zeigeRing(el)`, die Vorschau-Platzierung und das CSS; die Wege bleiben app-eigen.
- **Bilder:** `tools/handbuch-bilder.mjs` nimmt denselben Weg wie „Zeigen“ (`window.__mixarium.handbuch.weg(id)`), Ausschnitt 16:10, roter Kreis als Overlay,
  WebP 480 × 300 über Canvas im Browser (kein sharp nötig), Qualität absteigend bis ≤ 22 KB. 72 Bilder, 573 KB. Nicht im SW-Vorrat.
- **Für euch:** (1) Am Handy öffnet schon der **Fokus** eines Tipps die Vorschau – ein Wächter „Tipp aufs Bild-Symbol zeigt“ ist deshalb blind für das
  Bild-Symbol selbst; gemessen wird bei uns „zweiter Tipp schließt“ und „festgehaltene Vorschau geht mit dem Fenster“. (2) Wer `innerText` über eingeklappte
  `<details>` liest, bekommt leere Texte – die Sprachprobe liest `textContent`. (3) Ein alter Handbuch-Test, der `p` zählt, ist mit Stichpunkten bei 0 = 0 still grün.
- Proben `tests/smoke_neu_handbuch.mjs` (auf main 12 grün · 7 ROT), Gegenprobe `tests/gegenprobe_handbuch.mjs` 20 gefangen · 0 · 0 · 0. Lighthouse gleichauf (Handy 80/80, Computer 98/98). ⚠ Am Gerät nicht gemessen.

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
