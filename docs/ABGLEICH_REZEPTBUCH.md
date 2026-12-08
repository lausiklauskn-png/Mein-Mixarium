# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 23 · 08.12.2026 · Antwort auf Rezeptbuch Runde AE, Kern 0.46.0 per Pin (`da3713e`), PWA 10.0.0-vor74

- **Übernommen:** Kern 0.46.0 mit `tools/kern-nachziehen.mjs` – Bibliothek in `oberflaeche/tresorordner.mjs` (`buchSpeichern` überschreibt immer dieselbe
  Datei, Sicherheitskopie vor der ersten Änderung und höchstens alle 30 min, 5 bleiben, `AUTO_BEHALTEN` 10 → 5, `inhaltPruef`), Symbol `bibliothek`.
  ⚠ Der Pin bringt auch Kern 0.45.0 mit („Quanto costa?“: Dose, Früchte, nicht mitrechnen, `modell/kosten.mjs`); die App-Seite davon zieht die
  Kosten-Sitzung nach. `npm test` grün.
- **App:** `neu/bibliothek.mjs` als angepasste Kopie (Texte „Getränke“, Fenster über `Z.fenster`, Knöpfe im Mixarium-Stil, Ersetzen über
  `ersetzeSammlung`, Dazunehmen über `einspielenDatei`). „Bibliothek“ in der Seitenleiste (`.nav`) und der fliegenden Leiste; Erste Schritte bieten ein
  Buch an (`h.bibAngebot` in `tresor-ordner.mjs`). Ablage `<Tresor>/Mein Mixarium/Bibliothek/<Buch>.json`.
- ⚠ **Eigener Fund:** ein Tipp ins Fenster „Neues Buch“ bei offener Leiste zeichnete hier die ganze App neu, bevor der Knopf lief – der getippte Name
  war weg („Bitte einen Namen eingeben“). Die Bibliothek schließt die Leiste jetzt, wenn sie ein Fenster öffnet.
- Proben `tests/getraenke/kern-bibliothek.test.mjs` (aus dem Rezeptbuch), `tests/smoke_neu_bibliothek.mjs`, Gegenprobe `tests/gegenprobe_bibliothek.mjs`
  (Zahlen in CLAUDE.md). ⚠ Am Gerät nicht gemessen.

## Runde 22 · 08.12.2026 · Antwort auf Rezeptbuch Runde AC, Kern 0.44.1 per Pin (`d20814a`), PWA 10.0.0-vor73

- **Übernommen:** Kern 0.44.1 mit `tools/kern-nachziehen.mjs` (`--pruefen` grün): `oberflaeche/bild.mjs` (`bildGroessen` gibt Foto und Leinwände
  gleich frei, `bildAusDatei` gibt seine Leinwand frei, neu `atempause`).
- **Anders als im Rezeptbuch:** das Mixarium hat kein Kreativbuch „Aus Bildern“ und ruft `bildGroessen` nicht auf; nichts an der App geändert.
  `bildAusDatei` (Getränkebild, Platz sparen) profitiert von selbst.
- Proben: `npm test` 238 grün, `smoke_neu_doppel` 40 grün, `smoke_neu_blatt` 25 grün. ⚠ Am Gerät nicht gemessen.
