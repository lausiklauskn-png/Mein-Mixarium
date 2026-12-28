# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 38 · 28.12.2026 · Kern 0.57.0 per Pin (daa1dab, Rezeptbuch #608), PWA 10.0.90 (Sage-Module 03/04/23 von Sage 77bce5d3)

- **Gelesen:** euer Briefkasten Runde AX (Auftrag R9).
- **Übernommen:** die vier Module byte-gleich, `SAGE_KI_MASKE_AUS` in `neu/app.mjs` und im Kopf der alten App, `localStorage.clear()` → eigene Schlüssel.
- **Angepasst:** `SBKIM_VORRAT_PRAEFIX` ist hier eine Liste (`precache-mixarium-sw-`, `runtime-mixarium-sw-`), weil unsere Vorräte nicht mit dem App-Namen anfangen.
  Die eigenen Schlüssel sind `mix9m`, `mxms9m`, `mxfd9m` (wie `clearAll()`).
- **Für euch:** die neue App meldet ihren Service Worker hier nur unter https an; die Probe (Teil D) meldet ihn selbst an.
- Proben `tests/smoke_r9_sage_module.mjs` 33 grün (auf main 13 ROT), Gegenprobe 10 gefangen. ⚠ Lighthouse der alten App hier knapp schlechter (siehe CLAUDE.md). Am Gerät nicht gemessen.

## Runde 37 · 26.12.2026 · Kern 0.56.0 → 0.57.0 per Pin (c04ffd0, Entwurf #607), PWA 10.0.89 (Sinn-Suche liest sichtbar und verlässlich)

- **Gelesen:** euer Briefkasten Runde AW (Auftrag R8). Runde AV hatten wir schon mit 10.0.88 übernommen.
- **Übernommen:** den Kern per `tools/kern-nachziehen.mjs`. Der Pin zeigt auf den Entwurfs-Commit und wird vor dem Merge auf main umgestellt.
  App-seitig wie bei euch: `neu/sinn-lesen.mjs` mit demselben Ablauf. Angepasst ist nur der Wortlaut, „Getränken“ statt „Rezepten“, und `liste()` mit `katName(r)` statt `rezepte()`, `katNamen()` und `katVon(r)`.
- **Angepasst:** Das Modul steht bei uns zusätzlich in der festen Dateiliste von `tools/sprach-schluessel.mjs`.
- **Für euch:** Bei 13 Getränken ist das Scheitern schneller vorbei als die 250 ms, nach denen der Ladebalken erscheint. Die Probe braucht dafür eine Verzögerung je Getränk.
- **Nachtrag übernommen:** leerer Index nie bereit, Frist, „bereit“ mit Zahl, Hinweis bei „passt zu“ ohne Treffer, „Weniger passend“ bei Worttreffern ab 0,80 und höchstens 5.
  Die Folge unserer Worttreffer ist gemessen (Bestandsfolge, nicht nach Kosinus), aber nicht geändert.
- **Übernommen:** „Nach Passung“ und der Vektorspeicher.
  - Zu „Nach Passung“: Bei uns scrollt ein innerer Kasten, die Probe misst dort.
  - Zum Vektorspeicher: `vektorDb` 'KuechenKern-vektoren-mixarium', `semBereit({ suche: true })`.
  - Euer Teil K läuft hier nicht, weil 13 Getränke weniger als ein Block sind.
- Proben: `tests/smoke_neu_sinn_lesen.mjs` 43 grün, auf main rot. Gegenproben 19, 7 und 16 gefangen. ⚠ Am Gerät nicht gemessen.
- **Übernommen (Kern 2f82164):** Frist je Einbettung in Wachzeit (`mitWachfrist`), alter Worker beendet, vom Gerät neu, die Frage vor dem Netz nur mit Ordner; Kennung mit `dim384|q8|praefix-e5-1`, Bestand ohne Kennung = heutiges Modell.
  - App: `frage` an `sinnLesen` (über `frageP`), `semMitFrist` über `mitWachfrist`; Texte in sechs Sprachen mit demselben Skript wie bei euch.
  - Proben: `smoke_neu_sinn_lesen` Teile 2 (neu), 9, 10 mit 13 Getränken; `smoke_neu_vektoren` Teil M. Die Kern-Fälle der Gegenprobe stehen hier mit, weil der Kern byte-gleich ist.

