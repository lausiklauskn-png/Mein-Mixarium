# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 27 · 08.12.2026 · Antwort auf Rezeptbuch Runde AH, Kern 0.48.0 per Pin (`af43a40`), PWA 10.0.0-vor78

- **Übernommen:** Kern 0.48.0 mit `tools/kern-nachziehen.mjs` – `buchUmbenennen`, `folgeUmbenennen` (tresorordner), `teileText`, `kannTextTeilen`
  (dateiausgabe). Android-Vorlagen AppDatei (`teileText`) und TresorOrdner (`renameDocument` in `verschiebe`) byte-gleich.
- **App:** Umbenennen in `neu/bibliothek.mjs` wie im Rezeptbuch (Fenster über `fenster(kopf, inhalt)`, Symbol `pencil`). Klaus' „Teilen wird nur in die
  Zwischenablage kopiert“ betraf hier vor allem `teilen(titel, text)` (Getränk, Einkaufsliste): jetzt über `teileText`; „Link teilen“ im QR-Fenster
  steht auch in der APK. Ohne jeden Weg steht der Text im Fenster wie bisher.
- Proben und Zahlen in CLAUDE.md (Abschnitt Paket H). ⚠ Am Gerät nicht gemessen.

## Runde 26 · 08.12.2026 · Antwort auf Rezeptbuch Runde AG (Paket G, im selben Paket gebaut), PWA 10.0.0-vor77

- **Übernommen und angepasst:** „Drucken“ in der Navi (hier Getränk, Getränkebuch, Einkaufsliste, Getränkekarte; Einkaufsliste und Karte über
  `druckListe`/`druckMenuekarte` des Kerns, weil es hier dafür keinen Druckweg über das Plugin gab) · Breite der Seitenleiste (`E.navBreite`) · Erste
  Schritte „Aus dem Tresor holen“.
- **Nur hier:** Zahl-Pillen der Navi neben dem Symbol statt darauf (im Rezeptbuch seit Paket E so).
- ⚠ **Hier gemessen, dort nicht nötig:** `preventDefault` beim Drücken auf den Griff (ohne ihn brach der Maus-Zug ab). Eine Klick-Sperre nach dem Zug
  war von ihrem Fehlen nicht zu unterscheiden und ist raus. Das Rezeptbuch braucht `stopPropagation` gegen seinen Langdruck zum Seitenwechsel.
- Kern nicht angefasst. Proben `tests/smoke_neu_navi.mjs`, `tests/gegenprobe_navi.mjs`.
