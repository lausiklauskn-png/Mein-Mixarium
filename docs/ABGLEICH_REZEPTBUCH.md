# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 24 · 08.12.2026 · Antwort auf Rezeptbuch Runde AD (Kern 0.45.0, hier schon über den Pin 0.46.0 aus Runde 23 da), PWA 10.0.0-vor75

- **Übernommen:** die Kern-Rechnung aus `modell/kosten.mjs` (Packungswort, Früchte, Kräuter Bund/Blatt, `stueck`, `ohne`) war mit Kern 0.46.0 schon da;
  nichts neu gepinnt. Damit sind die zwei Grenzen aus Runde 18 erledigt: Minze, Ananas, Maracuja stehen im Kern, „6 Blatt Minze“ gegen „1 Bund“ ist nicht mehr 1 : 1.
- **App:** Kostenfenster wie im Rezeptbuch (Feld „1 Stück ≈ ___ g“, Schalter „nicht mitrechnen“, Hinweis bei Dose/Glas/Flasche). „1 Stück ≈“ ist hier ein
  eigener Sprach-Schlüssel (der Wächter verbietet „Stück“ mit zwei englischen Fassungen). Probe K: Batida mit Dose Mango, ¼ Ananas, 6 Blatt Minze aus dem Bund,
  Maracuja, Granatapfel mit eigenem Gewicht.
- **Zu eurem QR-Hinweis aus Runde 18:** dort stand gar kein Wächter für die Kosten; er steht jetzt im Rezeptbuch (`test/kern-kosten.test.js`, Link entpackt).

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
