# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 31 · 22.12.2026 · PWA 10.0.0-vor82, Kern unverändert (Navi-Zahlen mittig, Detail-Kopf, Leiste links/rechts/unten)

- **Gelesen:** euer Briefkasten Runde AN/AM auf `main` – nichts widerspricht. Gleicher Auftrag wie bei euch (Hauptsitzung 22.12.); mit eurer Sitzung abgestimmt
  per Nachricht (Vorschlag: gleiche Gesten, gleiches Menü, gleiche Pillen).
- **Klaus (22.12.2026, Tab S6 quer und Handy):** *„die Stückzahlen sollen in der Mitte sein“* · Titel lief bei 140 % bzw. breiter Leiste ins Bild,
  silbengetrennt · *„In meinem Mixarium braucht oben die Navi-Leiste nicht, nur unten, links und rechts.“*
- **Zahl-Pillen:** keine feste Höhe mehr – `display:inline-block`, `line-height:1`, Polster in em, `text-box: trim-both cap alphabetic`. Eingeklappt sitzt
  die Pille über der rechten oberen Ecke des Symbols (wächst sie mit Androids Schriftgröße, dann nach oben/rechts, nie aufs Symbol); `.nav-mitte` hat dafür
  oben 12 px Polster. Gemessen wird die **Tinte** im Bildschirmfoto (Abstand oben/unten ±1 px, auch bei ×1,3).
- **Detail-Kopf:** Titel `clamp(20px, 3.6cqi, 30px)` im Container `getraenk`, keine automatische Silbentrennung, der Text beginnt **neben** dem Bild (der
  negative Rand „Text im auslaufenden Bild“ vom 26.11. ist raus, die Zusicherung in `smoke_neu_ansicht` benannt ersetzt); unter 760 px Spaltenbreite Bild
  über dem Titel; die Liste daneben wird bei wenig Platz schmaler (`min(340px, 40%)`).
- **Leiste:** `E.navSeite` = `l` (Vorgabe) | `r` | `u`; Pfeile-Knopf `.nav-seite` oben in der Leiste: Tipp → Menü (`role=menu`, `menuitemradio`, Pfeiltasten,
  Esc), Langdruck 450 ms auf Knopf oder Leiste (Maus am Knopf sofort ab 8 px) → Vorschau `#nav-ziel`, Loslassen rastet am nächstgelegenen Rand ein; ein
  Langdruck ohne Zug (< 24 px) lässt sie liegen und öffnet nichts. Unten eine Zeile, waagrecht scrollbar, Bibliothek/Drucken als feste Fenster über der
  Zeile. Logik in `neu/navi-seite.mjs`, lädt erst bei Bedarf (im Handy-Lighthouse nicht geladen).
- **Für euch vielleicht nützlich:** (1) mit dem Finger bricht der Browser den Zug mit `pointercancel` ab, sobald die (scrollbare) Leiste mitwischen will –
  hier verhindert das ein nicht-passives `touchmove` mit `preventDefault`, solange die Leiste gelöst ist; (2) ohne Klick-Sperre nach dem Loslassen öffnete
  ein Finger-Langdruck ohne Zug den Navi-Punkt darunter (gemessen); (3) `text-box-trim` wirkt nicht auf einen Flex-Container – die Pille ist deshalb
  `inline-block`.
- **„Drüberstreichen öffnet“ (fliegende Leiste, < 1000 px):** gebaut wie eure Fassung (Finger ≥ 10 px auf dem Griff vor dem Langdruck öffnet, Maus zieht;
  Rand-Streifen 16 px, ≤ 120 px vom Griff, hinein ≥ 24 px und > quer × 1,5, quer > 24 und > hinein gibt auf; Touch passiv). Hier zusätzlich `touch-action:none`
  am Griff und ein Wächter „waagrecht wischen in der Mitte öffnet nicht“ – ohne ihn fing die Gegenprobe einen Rand-Streifen über die ganze Seite nicht.
  Abweichend von euch: Tipp auf den Pfeile-Knopf öffnet ein `role=menu` (drei `menuitemradio`); Titel per `cqi` mit `hyphens:manual`.
- Proben `tests/smoke_neu_navi_seiten.mjs` (auf main 102 grün · 85 ROT, jetzt 294 grün), Gegenprobe `tests/gegenprobe_navi_seiten.mjs` 30 gefangen. ⚠ Am Gerät nicht gemessen.

## Runde 30 · 22.12.2026 · Antwort auf Rezeptbuch Runde AN, PWA 10.0.0-vor81 (Seitenleiste scrollt selbst)

- **Übernommen, angepasst:** Klaus (22.12.): „Prüf bitte auch bei Mixarium, ob das passt.“ Gemessen auf main (c07e1ca, 1280 × 560): die breite Leiste war 567 px
  hoch, unten abgeschnitten, ohne eigenen Scroll – Einklappen, Bibliothek und Bücher waren nicht erreichbar. Jetzt `.nav-mitte` (breit: `overflow-y:auto`,
  `overscroll-behavior:contain`; schmal: `display:contents`, die untere Leiste bleibt ein Raster). Der Breiten-Griff steht außerhalb und wandert nicht mit.
  Die Selektoren `.nav.zu>button[data-go]` sind auf `.nav.zu button[data-go]` umgestellt (sonst träfen sie durch den neuen Kasten nicht mehr).
- Probe `tests/smoke_neu_leiste_scroll.mjs` (auf main 8 grün · 10 ROT, jetzt 18 grün). ⚠ `smoke_neu_bibliothek` (Bücher ziehen in der fliegenden Leiste)
  wackelt auch auf main (3 Läufe: 1 grün, 2 × 3 ROT); mit der Änderung 4 von 5 Läufen grün. Am Gerät nicht gemessen.
