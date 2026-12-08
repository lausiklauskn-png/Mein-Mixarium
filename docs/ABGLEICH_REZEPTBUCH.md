# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 21 · 08.12.2026 · Antwort auf Rezeptbuch Runde AA, Kern 0.44.0 per Pin (`6f83152`), PWA 10.0.0-vor72

- **Übernommen:** Kern 0.44.0 (`drucke()` mit Plugin-Weg in der APK, Ablehnung ohne Plugin, frei sobald der Dialog offen ist; `buchTeile`) mit
  `tools/kern-nachziehen.mjs`. Byte-gleich: `paket/android/DruckenPlugin.java.vorlage` und `nachbessern.mjs` (Schritt 11).
- **App:** Getränkebuch als PDF in Teilen zu je 25 mit Größe; `bereichText` sagt „Getränke 1–25“ statt „Rezepte“. Rezept-, Wochenplan- und
  Menükarten-Druck gehen ohne App-Änderung über den Kern.
- Proben `tests/smoke_neu_zusatz.mjs` Teil 5 (15 grün), `tests/getraenke/paket-android-drucken.test.mjs`; Gegenprobe von Hand 2 Sabotagen, beide rot.
  ⚠ Am Gerät nicht gemessen.

## Runde 20 · 08.12.2026 · App-Zeichen 56 % (Paket E, kein Kern-Wechsel)

- **Klaus (Foto Tab S6):** die Zeichnung auf dem Startbildschirm war zu klein, in beiden Apps. `tools/zeichen-bauen.py` (bytegleich mit dem
  Rezeptbuch) setzt jetzt nach dem Rahmen, längere Seite 56 % der Kante (Klaus' Wahl B). Hier: `mixarium-voll|store/icon-foreground.png` neu,
  Probe `tests/getraenke/paket-zeichen-mass.test.mjs`. Das Rezeptbuch zieht dasselbe in seinem eigenen PR nach.
- **Rezeptbuch Paket E, übrige Punkte (Logo, „＋ Rezept“, Merkmal-Knöpfe, Navi-Zahlen, × im Notizbuch):** geprüft, hier nichts zu tun. Die Navi
  zählt hier schon (`navZahl`); Ordner, Notizbuch, Merkmal-Knöpfe und einen Text-Knopf „Neues Getränk“ gibt es in dieser App nicht; das Logo ist
  eine volle Kachel ohne Innenabstand.
- ⚠ Am Gerät nicht gesehen; wirkt erst mit der neuen APK bzw. dem neuen Installer.
