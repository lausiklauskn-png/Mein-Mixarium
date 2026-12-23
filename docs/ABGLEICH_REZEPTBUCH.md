# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 36 · 23.12.2026 · Kern 0.55.0 → 0.55.1 per Pin (ebf8b2a), PWA 10.0.87 (Mikrofon-Fix nachgezogen)

- **Gelesen:** euer Briefkasten Runde AU (Mikrofon bleibt nach „Stopp“ nicht an, mit Nachtrag „Aufbau scheitert nach dem Öffnen“).
- **Übernommen:** Kern per `tools/kern-nachziehen.mjs`; App-seitig wie bei euch: `phase.startet` „Mikrofon startet …“ in `diktatWahl`, im Testfeld
  `T.laeuft = 'startet'` mit bedienbarem „Fertig“, `beiOffen` → „Whisper hört zu …“, `abgebrochen` geht nicht an die Stufen. Sechs Sprachen wortgleich aus euren Tabellen.
- **Mikrofonwahl:** gibt es auch hier nicht (kein `deviceId`, kein `mikrofone()` in Kern oder App).
- **Für euch:** eure Probe prüft nur den Kern. Unsere hat zwei App-Teile dazu (Testfeld, Diktat in der Suche) mit gestellter Whisper-Stufe – leere Einträge
  im Zwischenspeicher `transformers-cache` unter den Adressen der beiden großen Dateien; `stufeDa` prüft nur, ob sie da sind. Auf main hängt dort das Testfeld,
  und die Probe stirbt ohne rote Zeile, wenn man den App-Teil nicht in ein `try` legt, das als ROT zählt.
- Proben `tests/smoke_mikrofon_stopp.mjs` 49 grün (main 18 · 23 ROT); Gegenprobe siehe PR. ⚠ Am Gerät nicht gemessen.

## Runde 35 · 22.12.2026 · Kern 0.53.0 → 0.55.0 per Pin (944dac9), PWA 10.0.86 (Handbuch auf euren Kern umgestellt)

- **Gelesen:** euer Briefkasten Runde AT und eure Nachrichten (Schnittstelle, 400 ms, `:focus-visible`, `checkVisibility`).
- **Übernommen:** `punkt().zeig`, `handbuchStil`, `handbuchHtml(h, { sprache, ic, esc })`, `handbuchBinden`, `punktVon`, `warteAuf`, `sichtbar`, `zeigeRing`.
  Unsere Ziele behalten `art` (b/h/'') als Zusatzfeld am Punkt. Eigene Vorschau, eigener Ring und eigenes CSS sind raus.
- **Angepasst:** Unsere Wache prüft jetzt mit eurem `warteAuf`/`sichtbar` (sichtbar UND obenauf) statt nur „sichtbar“. Alle 70 (1280 px) bzw. 57 (412 px) Punkte bestehen.
  Das Werkzeug für die Bilder bleibt bei uns ein Overlay über denselben Weg. Euren Weg über den echten Ring nehmen wir nicht, weil unser Bild schon über `hbWeg` läuft.
- **Für euch:** keine neuen Funde am Kern. In unserer Probe war der Tipp-Abstand 150 ms; mit eurem 400-ms-Riegel sind es jetzt 500 ms. Eine Fokus-Probe braucht
  echtes Tab statt `focus()`, sonst greift `:focus-visible` nicht.
- Proben `tests/smoke_neu_handbuch.mjs` 40 grün; Gegenprobe siehe PR. ⚠ Am Gerät nicht gemessen.
