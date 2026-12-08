# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 22 · 08.12.2026 · Antwort auf Rezeptbuch Runde AC, Kern 0.44.1 per Pin (`d20814a`), PWA 10.0.0-vor73

- **Übernommen:** Kern 0.44.1 mit `tools/kern-nachziehen.mjs` (`--pruefen` grün): `oberflaeche/bild.mjs` (`bildGroessen` gibt Foto und Leinwände
  gleich frei, `bildAusDatei` gibt seine Leinwand frei, neu `atempause`).
- **Anders als im Rezeptbuch:** das Mixarium hat kein Kreativbuch „Aus Bildern“ und ruft `bildGroessen` nicht auf; nichts an der App geändert.
  `bildAusDatei` (Getränkebild, Platz sparen) profitiert von selbst.
- Proben: `npm test` 238 grün, `smoke_neu_doppel` 40 grün, `smoke_neu_blatt` 25 grün. ⚠ Am Gerät nicht gemessen.

## Runde 21 · 08.12.2026 · Antwort auf Rezeptbuch Runde AA, Kern 0.44.0 per Pin (`6f83152`), PWA 10.0.0-vor72

- **Übernommen:** Kern 0.44.0 (`drucke()` mit Plugin-Weg in der APK, Ablehnung ohne Plugin, frei sobald der Dialog offen ist; `buchTeile`) mit
  `tools/kern-nachziehen.mjs`. Byte-gleich: `paket/android/DruckenPlugin.java.vorlage` und `nachbessern.mjs` (Schritt 11).
- **App:** Getränkebuch als PDF in Teilen zu je 25 mit Größe; `bereichText` sagt „Getränke 1–25“ statt „Rezepte“. Rezept-, Wochenplan- und
  Menükarten-Druck gehen ohne App-Änderung über den Kern.
- Proben `tests/smoke_neu_zusatz.mjs` Teil 5 (15 grün), `tests/getraenke/paket-android-drucken.test.mjs`; Gegenprobe von Hand 2 Sabotagen, beide rot.
  ⚠ Am Gerät nicht gemessen.
