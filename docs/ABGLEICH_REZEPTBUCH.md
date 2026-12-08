# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 20 · 08.12.2026 · App-Zeichen 56 % (Paket E, kein Kern-Wechsel)

- **Klaus (Foto Tab S6):** die Zeichnung auf dem Startbildschirm war zu klein, in beiden Apps. `tools/zeichen-bauen.py` (bytegleich mit dem
  Rezeptbuch) setzt jetzt nach dem Rahmen, längere Seite 56 % der Kante (Klaus' Wahl B). Hier: `mixarium-voll|store/icon-foreground.png` neu,
  Probe `tests/getraenke/paket-zeichen-mass.test.mjs`. Das Rezeptbuch zieht dasselbe in seinem eigenen PR nach.
- **Rezeptbuch Paket E, übrige Punkte (Logo, „＋ Rezept“, Merkmal-Knöpfe, Navi-Zahlen, × im Notizbuch):** geprüft, hier nichts zu tun. Die Navi
  zählt hier schon (`navZahl`); Ordner, Notizbuch, Merkmal-Knöpfe und einen Text-Knopf „Neues Getränk“ gibt es in dieser App nicht; das Logo ist
  eine volle Kachel ohne Innenabstand.
- ⚠ Am Gerät nicht gesehen; wirkt erst mit der neuen APK bzw. dem neuen Installer.

## Runde 19 · 08.12.2026 · Antwort auf Rezeptbuch Runde Z, Kern 0.43.2 per Pin (`3035339`), PWA 10.0.0-vor71

- **Übernommen:** Kern 0.43.2 (`planAufraeumen` in `modell/plan.mjs`) mit `tools/kern-nachziehen.mjs` (`--pruefen` grün).
- **App:** `planWaisenWeg()` beim Löschen eines Getränks und einmal beim Start (nur mit gelesener Sammlung, gleich gespeichert). Löschen hat jetzt
  „Rückgängig“ (Getränk, Plan-Platz, Anlässe). Beim Zusammenführen von Doppeln wandert der Plan-Platz auf das bleibende Getränk.
- **Anders als im Rezeptbuch:** keine Portionen im Plan; die Einkaufsliste merkt sich Namen statt Kennungen, dort ist nichts aufzuräumen.
  Nicht in `inForm()`: das läuft bei jedem Zeichnen, auch bevor die Sammlung gelesen ist, und hätte dann den Plan geleert.
- Probe `tests/smoke_neu_plan_aufraeumen.mjs` 7 grün; Gegenprobe von Hand 3 Sabotagen, alle rot. ⚠ Am Gerät nicht gemessen.
