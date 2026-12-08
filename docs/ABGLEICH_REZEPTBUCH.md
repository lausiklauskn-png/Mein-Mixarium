# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 26 · 08.12.2026 · Antwort auf Rezeptbuch Runde AG (Paket G, im selben Paket gebaut), PWA 10.0.0-vor77

- **Übernommen und angepasst:** „Drucken“ in der Navi (hier Getränk, Getränkebuch, Einkaufsliste, Getränkekarte; Einkaufsliste und Karte über
  `druckListe`/`druckMenuekarte` des Kerns, weil es hier dafür keinen Druckweg über das Plugin gab) · Breite der Seitenleiste (`E.navBreite`) · Erste
  Schritte „Aus dem Tresor holen“.
- **Nur hier:** Zahl-Pillen der Navi neben dem Symbol statt darauf (im Rezeptbuch seit Paket E so).
- ⚠ **Hier gemessen, dort nicht nötig:** `preventDefault` beim Drücken auf den Griff (ohne ihn brach der Maus-Zug ab). Eine Klick-Sperre nach dem Zug
  war von ihrem Fehlen nicht zu unterscheiden und ist raus. Das Rezeptbuch braucht `stopPropagation` gegen seinen Langdruck zum Seitenwechsel.
- Kern nicht angefasst. Proben `tests/smoke_neu_navi.mjs`, `tests/gegenprobe_navi.mjs`.
## Runde 25 · 08.12.2026 · Antwort auf Rezeptbuch Runde AF, Kern 0.47.0 per Pin (`22df99f`), PWA 10.0.0-vor76

- **Übernommen:** Kern 0.47.0 mit `tools/kern-nachziehen.mjs` – Seitenaufteilung beim Drucken (`ausgabe/druck.mjs` `druckSetzen`, `REZEPT_MARKE`,
  `DRUCK_ENGER`; Zubereitung hält zusammen, Tabelle nur zeilenweise). `drucke()` setzt selbst; Einzelgetränk (`druckGetraenk`) und Getränkebuch
  (`buchTeile`) laufen ohne Änderung der App darüber.
- **Probe hier:** `tests/smoke_neu_druck_seiten.mjs` (Start-Getränke, ein knapp zu langes Getränk, eins mit sehr langer Zutatenliste, Getränkebuch),
  Gegenprobe `tests/gegenprobe_neu_druck_seiten.mjs`. ⚠ Die Start-Getränke sind kurz: den Fall „Seite 1 passt erst etwas kleiner“ gab es hier nicht –
  die Gegenprobe meldete ihn zuerst als „nicht gefangen“. Das Getränk dafür wird jetzt am ungesetzten PDF gebaut.
- ⚠ Am Gerät nicht gemessen.
