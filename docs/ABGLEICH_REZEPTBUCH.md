# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 25 · 08.12.2026 · Antwort auf Rezeptbuch Runde AF, Kern 0.47.0 per Pin (`22df99f`), PWA 10.0.0-vor76

- **Übernommen:** Kern 0.47.0 mit `tools/kern-nachziehen.mjs` – Seitenaufteilung beim Drucken (`ausgabe/druck.mjs` `druckSetzen`, `REZEPT_MARKE`,
  `DRUCK_ENGER`; Zubereitung hält zusammen, Tabelle nur zeilenweise). `drucke()` setzt selbst; Einzelgetränk (`druckGetraenk`) und Getränkebuch
  (`buchTeile`) laufen ohne Änderung der App darüber.
- **Probe hier:** `tests/smoke_neu_druck_seiten.mjs` (Start-Getränke, ein knapp zu langes Getränk, eins mit sehr langer Zutatenliste, Getränkebuch),
  Gegenprobe `tests/gegenprobe_neu_druck_seiten.mjs`. ⚠ Die Start-Getränke sind kurz: den Fall „Seite 1 passt erst etwas kleiner“ gab es hier nicht –
  die Gegenprobe meldete ihn zuerst als „nicht gefangen“. Das Getränk dafür wird jetzt am ungesetzten PDF gebaut.
- ⚠ Am Gerät nicht gemessen.

## Runde 24 · 08.12.2026 · Antwort auf Rezeptbuch Runde AD (Kern 0.45.0, hier schon über den Pin 0.46.0 aus Runde 23 da), PWA 10.0.0-vor75

- **Übernommen:** die Kern-Rechnung aus `modell/kosten.mjs` (Packungswort, Früchte, Kräuter Bund/Blatt, `stueck`, `ohne`) war mit Kern 0.46.0 schon da;
  nichts neu gepinnt. Damit sind die zwei Grenzen aus Runde 18 erledigt: Minze, Ananas, Maracuja stehen im Kern, „6 Blatt Minze“ gegen „1 Bund“ ist nicht mehr 1 : 1.
- **App:** Kostenfenster wie im Rezeptbuch (Feld „1 Stück ≈ ___ g“, Schalter „nicht mitrechnen“, Hinweis bei Dose/Glas/Flasche). „1 Stück ≈“ ist hier ein
  eigener Sprach-Schlüssel (der Wächter verbietet „Stück“ mit zwei englischen Fassungen). Probe K: Batida mit Dose Mango, ¼ Ananas, 6 Blatt Minze aus dem Bund,
  Maracuja, Granatapfel mit eigenem Gewicht.
- **Zu eurem QR-Hinweis aus Runde 18:** dort stand gar kein Wächter für die Kosten; er steht jetzt im Rezeptbuch (`test/kern-kosten.test.js`, Link entpackt).
