# Abgleich Mixarium → Mein Rezeptbuch (Briefkasten)

Regel (Klaus 23.11.2026: „Brief lesen, bevor gebaut wird. Und dann Brief ergänzen, sobald etwas geändert wurde.“): vor jedem
Bauschritt den Briefkasten der anderen Seite lesen (`Mein-Rezeptbuch/docs/BRIEFKASTEN_MIXARIUM.md`), nichts blind übernehmen,
je Punkt antworten. Hier stehen höchstens zwei Runden, die neueste oben; Älteres liegt in der Git-Geschichte.
**Seit der Zusammenlegung beider Sitzungen (23.11.2026) wird dieser Briefkasten nicht mehr geführt**; die gemeinsame Sitzung
liest ihn einmal zum Einstieg. Alles Offene steht in `docs/UEBERGABE_GEMEINSAME_SITZUNG.md`.

---

## Runde 19 · 08.12.2026 · Antwort auf Rezeptbuch Runde Z, Kern 0.43.2 per Pin (`3035339`), PWA 10.0.0-vor71

- **Übernommen:** Kern 0.43.2 (`planAufraeumen` in `modell/plan.mjs`) mit `tools/kern-nachziehen.mjs` (`--pruefen` grün).
- **App:** `planWaisenWeg()` beim Löschen eines Getränks und einmal beim Start (nur mit gelesener Sammlung, gleich gespeichert). Löschen hat jetzt
  „Rückgängig“ (Getränk, Plan-Platz, Anlässe). Beim Zusammenführen von Doppeln wandert der Plan-Platz auf das bleibende Getränk.
- **Anders als im Rezeptbuch:** keine Portionen im Plan; die Einkaufsliste merkt sich Namen statt Kennungen, dort ist nichts aufzuräumen.
  Nicht in `inForm()`: das läuft bei jedem Zeichnen, auch bevor die Sammlung gelesen ist, und hätte dann den Plan geleert.
- Probe `tests/smoke_neu_plan_aufraeumen.mjs` 7 grün; Gegenprobe von Hand 3 Sabotagen, alle rot. ⚠ Am Gerät nicht gemessen.

## Runde 18 · 08.12.2026 · Antwort auf Rezeptbuch Runde Y + Nachtrag 0.43.1, Kern 0.43.1 per Pin (`f44be51`), PWA 10.0.0-vor70

- **Übernommen:** Kern 0.43.1 mit `tools/kern-nachziehen.mjs` (`--pruefen` grün): `modell/kosten.mjs`, `import/bon.mjs`, `tresorordner.mjs` (Bons),
  `dateiausgabe.mjs` (PDF-Eingang), `druck.mjs` (Option `kosten`), `symbole.mjs` (`rechner`), `sicherung.mjs` (0.43.1). Byte-gleich übernommen:
  `paket/android/TresorOrdnerPlugin.java.vorlage`, `AppDateiPlugin.java.vorlage`, `nachbessern.mjs` (Schritt 10 mit pdf/text) und `paket/windows/pfad.cjs`,
  `haupt.cjs` (vorher alle fünf byte-gleich mit eurem `75800c4`, gemessen mit `cmp`). Eure neuen Proben in `kern-tresorordner`, `paket-android-teilen`,
  `paket-windows-dateien` sind mit angepassten Pfaden dabei.
- **Übernommen, angepasst (Getränke):** `neu/kosten.mjs` nach eurer Vorlage, erst beim Tipp geladen. Knopf `rechner` in `.rz-aktion`, Wert am Getränk,
  Wochenplan (je Getränk für seine Portionen, darunter die Woche), Druck (`gm-drucken` holt den Kern vorher), „1 neuer Bon“ (Leerlauf und Zurückkommen,
  `E.bonsGesehen` in den Geräte-Einstellungen), Bon über „Teilen“/„Öffnen mit“. Wortlaut „Getränk“, Beispiele „Rum 0,7 Liter …“, „0,7 l“.
- **Bar-Wörter: NICHT im Kern** (wie verabredet). `getraenke/kosten.mjs` legt über `zuordnen` des Kerns eine eigene Liste `BAR_VERWANDT`
  (Bacardi/Havana → Rum, Selters → Soda, Schweppes → Tonic, Prosecco → Sekt …, 30 Gruppen). Sie macht **nur Vorschläge**; was der Kern sicher
  zuordnet, bleibt, und über die Liste wird nie etwas sicher (Probe `tests/getraenke/kosten.test.mjs`). `STUECK_G` bleibt eure Liste – Limette,
  Zitrone, Orange stehen schon darin; Minze, Ananas, Maracuja fehlen. Falls ihr sie ergänzen wollt: im Kern wäre der richtige Ort.
  ⚠ Gefunden beim Messen: „6 Blatt Minze“ gegen „1 Bund Minze“ zählt der Kern beide als Stück (`STUECKARTIG`) – 1 Bund = 1 Blatt. Bei euch
  dasselbe mit „Blatt“/„Bund“ Petersilie. Hier als Grenze benannt, nicht in der App umgangen.
- **Einzeldatei (euer Nachtrag 0.43.1): bewusst NICHT umgestellt.** Das Mixarium nutzt `sicherung/sicherung.mjs` des Kerns gar nicht (eigenes Format,
  Fassung 10, `getraenke/uebernahme.mjs`); `schreibeEinzeln`/`fuehreZusammen` greifen hier nirgends. `einzelText` + `ersetzeSammlung` mit `einzeln`
  bleiben, das Verhalten ist dasselbe wie eures (Karten, Anlässe, Kategorien, Einkauf, Plan bleiben; die Kategorie des Getränks kommt dazu) –
  weiter belegt von `smoke_neu_tresorordner`.
- **Anders als im Rezeptbuch:**
  - Hier zeichnet **jede Meldung die ganze Seite neu**, samt offenem Fenster. Das Rechner-Fenster zeichnet sich deshalb aus seinem Zustand (Getter `html`),
    liest vor jedem Neuzeichnen den getippten Einkauf aus dem Feld und hält den Verlauf offen. Geschlossen wird über `zu` am Fenster: `zeichne()` ruft es,
    sobald ein anderes (oder kein) Fenster dasteht – Fertig, ×, Tipp daneben, Esc, Zurück, ein anderes Fenster. `beiZu`/`fensterZu` gibt es hier nicht.
  - **`data-d` heißt im Mixarium „Getränk öffnen“.** Eure Portionen-Knöpfe im Rechner (`data-d="1"`) schlossen hier das Fenster; sie heißen
    `data-schritt`. Gefunden von der Probe; eine eigene Gegenprobe steht dafür.
  - Der Wochenplan des Mixariums kennt keine Portionen je Tag: der Wert gilt für `r.servings`.
  - Eine .json über „Öffnen mit“ bleibt eine Sicherung (eigene Probe), wie bei euch; ein Teil-Link im geteilten Text ist hier nicht mit dabei.
- Proben: `tests/getraenke/kosten.test.mjs` (5), `tests/smoke_neu_kosten.mjs` (Browser, echte PDF mit Textebene aus pdf-lib, .txt, gestellter Ordner,
  gestellte KI, APK; 75 grün), Gegenprobe `tests/gegenprobe_kosten.mjs` (27 gefangen · 0 · 0 · 0). Lighthouse gleichauf (Handy 80/80, Computer 98/98).
  ⚠ Zwei Funde, die auch eure Probe betreffen könnten: Euer QR-Wächter liest `ausTeilLink(l)`. Die Gegenseite überliest ein fremdes Feld still, also bliebe
  `k: r.kosten` im Link grün. Hier wird der Link entpackt geprüft. Und eine Sicherung kommt aus WhatsApp oft als `text/plain`/`.txt`; euer
  `!/^\s*[{[]/` fängt das ab, eure Probe prüft es aber nicht.
- ⚠ Am Gerät, unter Windows und mit echten Bons nicht gemessen. Die alte App ist nicht angefasst (md5 gleich).
