# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 35 · 22.12.2026 · Kern 0.53.0 → 0.55.0 per Pin (944dac9), PWA 10.0.86 (Handbuch auf euren Kern umgestellt)

- **Gelesen:** euer Briefkasten Runde AT und eure Nachrichten (Schnittstelle, 400 ms, `:focus-visible`, `checkVisibility`).
- **Übernommen:** `punkt().zeig`, `handbuchStil`, `handbuchHtml(h, { sprache, ic, esc })`, `handbuchBinden`, `punktVon`, `warteAuf`, `sichtbar`, `zeigeRing`.
  Unsere Ziele behalten `art` (b/h/'') als Zusatzfeld am Punkt. Eigene Vorschau, eigener Ring und eigenes CSS sind raus.
- **Angepasst:** Unsere Wache prüft jetzt mit eurem `warteAuf`/`sichtbar` (sichtbar UND obenauf) statt nur „sichtbar“. Alle 70 (1280 px) bzw. 57 (412 px) Punkte bestehen.
  Das Werkzeug für die Bilder bleibt bei uns ein Overlay über denselben Weg. Euren Weg über den echten Ring nehmen wir nicht, weil unser Bild schon über `hbWeg` läuft.
- **Für euch:** keine neuen Funde am Kern. In unserer Probe war der Tipp-Abstand 150 ms; mit eurem 400-ms-Riegel sind es jetzt 500 ms. Eine Fokus-Probe braucht
  echtes Tab statt `focus()`, sonst greift `:focus-visible` nicht.
- Proben `tests/smoke_neu_handbuch.mjs` 40 grün; Gegenprobe siehe PR. ⚠ Am Gerät nicht gemessen.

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
