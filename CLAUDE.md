**🔬 Regel: Forschung nur in Kimhub (Klaus 2026-10-31: „einheitlich alles in Kimhub … in den einzelnen Repos soll keine Forschungseinträge sein“):** jeder Forschungseintrag (Sitzungs-Befunde, Messungen, Stunden-Auswertungen, Forschungsnotizen) kommt nach **Kimhub `forschung/messungen/`**; in diesem Repo werden keine Forschungseinträge geführt und keine Forschungsdateien angelegt. Öffentliche Forschungs**aufgaben** stehen in Sage-Protokol.

# Projektregeln für Claude – Mein Mixarium

---

## ⚠️ PFLICHT-CHECKLISTE NACH JEDER ÄNDERUNG AN DER APP

Mein Mixarium hat **keinen** Build-Schritt. `index.html` und `QC_Mixarium_20_04_26.html` sind **byte-identisch** und müssen synchron gehalten werden.

Nach jeder Änderung am App-Code muss Claude diese Checkliste ausgeben:

```
✅ 1. QC-Datei geändert:   QC_Mixarium_*.html       ← erledigt
✅ 2. index.html:          1:1 Spiegel-Update        ← erledigt
✅ 3. md5sum-Vergleich:    QC und index identisch    ← verifiziert
```

**Claude darf eine Aufgabe NICHT als erledigt melden, ohne diese Checkliste anzuzeigen.**

Pflicht-Verifikation:
```bash
md5sum index.html QC_Mixarium_*.html
# Beide Hashes MÜSSEN identisch sein.
```

---

## Projektübersicht

### Repo: `lausiklauskn-png/Mein-Mixarium`
- **App-Name:** Mein Mixarium — persönliches Getränke-Labor (Mocktails, Smoothies, Cocktails, Limonaden, Tees, Sirupe)
- **Aktuelle Version:** v9.5
- **Lokaler Pfad:** `/home/user/Mein-Mixarium/`
- **Domäne:** Getränke (Trinkbares) — *nicht* Essen
- **Architektur:** Single-File-PWA, offline-first nach Erstinstallation

### Kein Schwesterprojekt
Mein Mixarium ist eigenständig. Es gibt **keine** funktional gespiegelte Sister-App. Frühere `mr-*.html`-Dateien im Repo stammen aus Muttis-Rezeptbuch und gehören nicht zur App — siehe „Fremdkörper" weiter unten.

---

## Dateistruktur

| Datei | Bedeutung |
|---|---|
| `QC_Mixarium_20_04_26.html` | **Quell- und Arbeitsdatei** (v9.5) — hier werden Änderungen primär vorgenommen |
| `index.html` | **Produktionsdatei** — *byte-identisches Spiegelbild* der QC-Datei. Kein `_CR`-Block, kein Build-Schritt. Bei jeder Änderung muss `index.html` synchron gehalten werden. |
| `manifest.json` | PWA-Manifest |
| `app-sw.js` | Service Worker (precached: `./`, `index.html`, `manifest.json`, `mixarium_icon.svg`, `mixarium_icon.png`) |
| `mixarium_icon.svg` / `mixarium_icon.png` | App-Icons |
| `gift.html`, `gift2.html`, `invite-v5.html` | Eigenständige Mein-Mixarium-Seiten (Geschenk / Einladung) |
| `impressum.html` | Impressum (eigenständig) |
| `mr-gift.html`, `mr-gift2.html`, `mr-invite-v5.html` | **Fremdkörper aus Muttis-Rezeptbuch** (Weiterleitung auf fremdes Repo). Aktuell nicht referenziert von der App. Nicht eigenmächtig löschen — Klärung mit User. |
| `Mein_Mixarium_*.pdf` | Marktanalyse / Kosten-Nutzen-Analyse |
| `scripts/check_i18n.js` | Übersetzungs-Konsistenz-Prüfung |
| `README.md`, `CLAUDE.md`, `RELEASE_POINT.txt` | Projekt-Doku |

### Kein Build-Skript
Es gibt **kein** `build.py`, **kein** `_cr_block.txt`, **kein** `extract_cr.py`. Anders als bei Muttis-Rezeptbuch hat Mein Mixarium keinen Schutz-Block — `index.html` ist 1:1 die QC-Datei.

---

## Externe Datenquellen

### TheCocktailDB (öffentliche REST-API)
```
https://www.thecocktaildb.com/api/json/v1/1/
```
- Genutzt im „Bekannte Drinks entdecken"-Panel (Funktion `discoverToggle()` in QC ab Zeile ~4904)
- Liefert: Stammdaten, Bilder, Zutaten, Anleitungen in 7 Sprachen (DE/ES/FR/IT/ZH/PT/RU)
- Übernommene Drinks bekommen `dbId: String(d.idDrink)` als Referenz
- **Internet erforderlich** (nur dann)

### Anthropic API
- Modell: `claude-haiku-4-5-20251001` (Labor-Generierung, KI-Scan)
- API-Key in `localStorage` unter `mxkey9m`
- Direct-Browser-Access: `anthropic-dangerous-direct-browser-access: true`
- **Internet erforderlich** für KI-Funktionen

### Offline-Verhalten
Aus dem Manual (Zitat aus Code, `hlpOfflineSub`):
> *Die App speichert sich beim ersten Öffnen automatisch auf deinem Gerät – danach läuft sie vollständig ohne Internet. Wenn du Browserdaten löschst, wird dieser Speicher ebenfalls gelöscht. Danach einfach einmal online gehen – die App lädt sich neu.*

Die App selbst läuft offline. KI-Features (Scan, Labor, Übersetzung, geplante SBKIM-Funktionen) brauchen Internet — das ist Teil des Designs, kein Konflikt.

---

## LocalStorage-Konvention

| Key | Inhalt |
|---|---|
| `mxkey9m` | Anthropic API-Key |
| `mxlang9m` | Aktuelle Sprache (`CL`) |
| `mxms9m` | Menüplan-Daten |
| `mxfd9m` | Ordner-Struktur |
| `mxtheme9m` | Theme |

**Regel:** Neue Persistenz-Keys folgen dem Schema `mx<thema>9m`.

---

## Übersetzungssystem
- `LANGS`-Objekt im JS (1 Definition, 8 Sprachblöcke)
- Funktion `T(k)` (in QC bei Zeile ~4145): `function T(k){return(LANGS[CL]||LANGS.de)[k]||k;}`
- **8 Sprachen:** de, en, ru, zh, es, fr, it, pt
- Aktuelle Sprache: `CL` (geladen aus `localStorage.mxlang9m`)
- Konsistenz-Check: `node scripts/check_i18n.js`

---

## Workflow-Regeln

### Entwicklung
1. Änderungen primär in `QC_Mixarium_*.html` vornehmen
2. Direkt danach `index.html` synchron halten (`cp QC_Mixarium_20_04_26.html index.html` oder identische Bearbeitung)
3. md5sum vergleichen — beide Dateien MÜSSEN identisch sein
4. Commit-Nachrichten auf **Deutsch**

## Selbst-Merge-Freibrief

Die Sitzung merget ihre **eigenen** PRs selbstständig nach `main`, sobald sie getestet,
abgegrenzt und nicht architektonisch zweifelhaft sind — ohne auf ein Wort zu warten.
**Nicht** bei echtem Zweifel oder wenn Klaus vorher draufschauen will; Klaus' Browser-
Sichttest läuft **nach** dem Merge. Jede Entscheidung wird dokumentiert, ein Widerspruch
besprochen statt abgewartet. Volltext: [NETZWEIT § 1](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/NETZWEIT.md).
## Eigenständige HTML-Seiten

Die folgenden Dateien sind **eigenständige HTML-Seiten** — direkt bearbeiten + committen:

| Datei | Typ |
|---|---|
| `gift.html` | Geschenk-Landing-Seite |
| `gift2.html` | Geschenk-Variante |
| `invite-v5.html` | Einladungs-Seite |
| `impressum.html` | Impressum |

**Pflicht-Checkliste nach Änderungen:**
```
✅ Datei direkt geändert
✅ Alle internen Links auf Korrektheit geprüft (keine fremden URLs)
✅ Icons inline als Base64 (keine externen Datei-Referenzen)
```

### Fremdkörper im Repo (nicht von Mein Mixarium genutzt)
Die `mr-*.html`-Dateien (`mr-gift.html`, `mr-gift2.html`, `mr-invite-v5.html`) stammen aus Muttis-Rezeptbuch und enthalten Weiterleitungen auf `lausiklauskn-png.github.io/Muttis-Rezeptbuch/...`. Sie werden von Mein Mixarium nirgends verlinkt.

**Regel:** Nicht eigenmächtig löschen. Bei Bedarf erst mit User klären, dann atomar entfernen.

---

## ⚠️ REGEL 2026-08-08: Icons der HAUPT-App als Datei mit Versionsnummer

Die Symbole der App steckten als Base64 in `index.html` — 439 KB, die bei
**jedem** Seitenaufruf auf dem kritischen Pfad lagen, obwohl sie während des
Ladens niemand sieht (Tab- und Startbildschirm-Symbole).

| | vorher | nachher |
|---|---|---|
| Dokument | 1.385 K | **946 K** |
| erster Anstrich | 3,7 s | **2,0 s** |
| Leistung (Handy, lokal) | 39 · 55 | **65 · 66** |
| übertragen | 1.330 KiB | **804 KiB** |

**Regel:** Icons als Datei verlinken, mit **Versionsnummer in der Adresse**:

```html
<link rel="icon" type="image/png" sizes="192x192" href="icons/mixarium-192.png?v=1">
```

Eine geänderte Adresse ist für den Cache ein **anderes** Bild — deshalb ersetzt
die Versionsnummer den früheren Zweck der Einbettung (aggressives
Favicon-Caching) vollständig.

**Nach jeder Icon-Änderung `?v=` um eins hochzählen** — in `index.html`, in der
QC-Datei **und** in `app-sw.js`. Alle drei müssen dieselbe Adresse nennen.

**Pflicht dabei:** jedes verlinkte Icon gehört in `PRECACHE_FRISCH` in
`app-sw.js`, sonst fehlen die Symbole offline.

**Das gilt NICHT für die eigenständigen Seiten** — siehe die nächste Regel.

---

## ⚠️ REGEL: Icons in eigenständigen Seiten müssen inline sein

Externe Icon-Referenzen (`href="icons/icon-book-blue.svg"`) sind **verboten** — wenn die Icon-Datei umbenannt oder verschoben wird, bricht das Icon lautlos. Pflicht: alle Icons in `gift.html`, `gift2.html`, `invite-v5.html`, `impressum.html` als **inline Base64 data-URI**.

```html
<!-- FALSCH -->
<link rel="icon" href="icons/something.svg">

<!-- RICHTIG -->
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,...">
```

**Verifizieren:**
```bash
grep -n 'rel="icon"' gift.html gift2.html invite-v5.html impressum.html
# Jede Zeile muss "data:" enthalten
```

---

## ⚠️ REGEL: Icon-Änderungen erfordern einen einzigen vollständigen Durchgang

Erfahrung: Icon in einer Seite geändert → ein Commit → danach Nachbesserung nötig, weil andere Seiten vergessen wurden.

**Vor dem ersten Icon-Commit** alle Stellen inventarisieren:
```bash
grep -rn 'rel="icon"\|rel="apple-touch-icon"\|icons:\[' \
  index.html QC_Mixarium_*.html gift.html gift2.html invite-v5.html \
  impressum.html manifest.json app-sw.js
```

**Alle Stellen in EINEM Commit** aktualisieren — kein „andere Seiten später".

**Vier Orte, wo Icons stecken können:**
1. `<link rel="icon">` — Tab-Favicon
2. `<link rel="apple-touch-icon">` — iOS-Icon
3. PWA-Install-Dialog (im JS, suchen nach `icons:[`)
4. `manifest.json` + `<img src="data:...">` im Seiteninhalt

---

## ⚠️ PFLICHT-REGEL: Dateien umbenennen (atomisch)

Wenn eine Datei umbenannt wird, MÜSSEN alle Querverweise in EINEM Commit aktualisiert werden. Zwischen zwei Commits deployt GitHub Pages Zwischenzustände → 404-Fenster.

**Pflicht-Checkliste:**
1. Vor dem Umbenennen: `grep -rn "alter-name" --include="*.html" --include="*.js" --include="*.json" .`
2. In EINEM Commit:
   - `git mv alter.html neuer.html`
   - alle `href=`, `src=`, `location.replace(`, `window.open(` aktualisieren
   - `manifest.json`, `app-sw.js` prüfen
   - absolute GitHub-Pages-URLs ersetzen
3. Nach dem Commit: `grep -rn "alter-name" ...` muss leer sein

---

## Häufige Aufgaben

### Neue Funktion hinzufügen
1. In `QC_Mixarium_*.html` implementieren
2. `index.html` synchron halten (siehe Workflow-Regeln)
3. md5sum verifizieren — beide Dateien identisch
4. Hochladen

### Sprache hinzufügen
- Im `LANGS`-Objekt neuen Sprachblock ergänzen (DE als Master)
- `CL`-Variable und `T(k)`-Funktion funktionieren automatisch
- Neue Sprache zum Sprach-Picker im UI hinzufügen
- `node scripts/check_i18n.js` für Konsistenz-Check

### Swipe / Touch / Drag & Drop
- Swipe-Handler: IIFE im Bereich `// ── SWIPE-NAVIGATION ──` (vor `boot()`)
- Touch-Drag: `setupTouchDrag()`, `setupWkTouchDrag()`
- Drag-Selektoren: `.drag-hdl`, `.ing-drag-hdl`, `.fld-drag-hdl`, `.wk-drag-hdl`

---

## Menüleiste (Bottom Nav)

### navTo() — Schritt-zurück-Verhalten
**Alle Nav-Buttons** rufen `navTo(n)` statt `showSc(n)` auf.

`navTo(n)` schließt zuerst offene `fov`-Overlays (Import, Export, API-Key, Sprache, Hilfe, Manual), **bevor** zum Ziel-Tab navigiert wird. Ist ein Overlay offen → wird nur geschlossen (ein Schritt zurück). Ist keins offen → normaler `showSc(n)`-Aufruf.

```javascript
// QC-Datei: showSc() ist bei Zeile ~4667, navTo() direkt danach (~4686)
function navTo(n){ ... }
```

**Regel:** Neue Nav-Buttons immer mit `navTo()` statt `showSc()` anlegen.

---

## Mein-Menü-Overlay (`.mv-*`) — Design-Parität mit Import-Overlay (`.fov-*`)

Das `#mv`-Overlay (Mein Menü / Wochenplan) soll **optisch identisch** mit dem `#importOv`-Overlay sein. CSS-Klassen `.mv-*` spiegeln `.fov-*` (Header, Tabs, Spektral-Verlauf).

**Regel:** Bei Änderungen an `.fov-hdr` / `.fovtab` immer prüfen, ob `.mv-hdr` / `.mvtab` ebenfalls anzupassen ist.

---

## Labor-Funktion

### Lab-Generierung (`labGenerate()`)
- Eingabe: Kategorie (`LAB_CAT`), Geschmacks-Tags (`LAB_TASTES`), optionale Zutaten
- Modell: `claude-haiku-4-5-20251001`
- Antwort-Schema: JSON mit `titel/beschreibung/zutaten/schritte/tags/glastyp/alkohol/portionen/zubereitungszeit_min/schwierigkeit`
- Speicherung: `R[]`-Array mit `labGen: true`, `labStatus: 'experimentell'`
- Bewertung: 4 Dimensionen (taste/practicality/originality/description), gewichtet nach `LAB_WEIGHTS`

### Lab-Pool-Workflow
- `experimentell` → User-Bewertung → `accepted` (ins Buch) oder `removed`
- Schon nach 1 Bewertung kann der Status wechseln

---

## ⚠ ZWEI WEGE ZUR SPORE — und sie rechnen den Vektor VERSCHIEDEN (2026-09-10)

Klaus hat das Siegel fotografiert: im Semantik-Feld stand ein **88-Zeichen-Zweizeiler**
(„Klaus Mixarium - Cocktails, Mocktails, Smoothies und mehr; Knabbereien als
Begleit-Plus."), während in `sbkim/siegel-inhalt.js` ein ausgearbeiteter Text von
über 1400 Zeichen lag. Der Mycel-Mitschnitt desselben Tages zeigt: **genau dieser
Zweizeiler stand im Raum.**

**Zwei Ursachen, beide behoben:**

1. **`sbkim/sbkim-init.js` trug einen ANDEREN Text** als das Siegel. Zwei Wege zur
   Spore, zwei Texte — also zwei verschiedene Vektoren für denselben Knoten, je
   nachdem, welchen Weg der Nutzer nimmt. Beide tragen jetzt denselben Text und
   dieselben Stichworte, und ein Wächter vergleicht sie wortgleich.
2. **Die gespeicherte Spore überschrieb den Vorschlag der App still.** Wer neu
   signierte, bekam den Zweizeiler zurück. Jetzt gewinnt der Vorschlag der App;
   der zuletzt signierte bleibt hinter einem Knopf erreichbar, und eine Zeile
   **nennt jedes Mal**, welcher der beiden im Feld steht.

### ⚠ ABER DER VEKTOR KOMMT HIER NICHT AUS DER BESCHREIBUNG

Das ist die Besonderheit dieser App, und wer sie nicht kennt, sucht am falschen
Ende:

| Weg | was eingebettet wird |
|---|---|
| **Siegel** (`reSignWithDescription`) | `embedPassage(beschreibung)` — der **Text** |
| **stille Erst-Anmeldung** (`sbkim-init.js`) | `embedContentVector(samples)` — die **Getränke-Namen**, wenn welche da sind; sonst `allText` aus Kategorien + Stichworten |

Gemessen an der Spore im Raum vom 2026-09-02: `embeddingSource: "content"`.
**Mixariums Zahl im Register stammt also aus den Drinks, nicht aus der
Selbstbeschreibung.** Das ist die Entscheidung vom 2026-06-28 („wenn echte
Drinks vorhanden sind, entscheidet der INHALT statt der Selbstbeschreibung") und
bleibt so — sie ist ehrlicher.

**Daraus folgt für die Praxis:** eine bessere Beschreibung wirkt hier **nur**,
wenn über das **Siegel** neu signiert wird. Wer nur die Datei ändert und darauf
wartet, dass die Zahl steigt, wartet vergeblich.

### ✅ Und es hat gewirkt — gemessen am 2026-09-10, 16:29

Klaus hat über das **Siegel** neu signiert. Der Mycel-Mitschnitt danach:

| | vorher | nachher |
|---|---|---|
| gegen Sage | 0.826040 | **0.883142** |
| Text im Raum | 88 Zeichen | **2141** |
| Kennung | `6U3aniLM3Rps…` | **dieselbe** — die Identität hat den Wechsel überlebt |
| Vektor-Grundlage | `embeddingSource: "content"` (Drinks) | die **Beschreibung** (14 Schnipsel, Siegel-Weg) |

⚠ **Das ist nicht nur ein besserer Text, es ist eine andere MESSGRUNDLAGE.**
Vorher rechnete die Zahl aus den Getränke-Namen, jetzt aus der
Selbstbeschreibung. Beide Wege sind gewollt (siehe oben) — wer die Zahlen über
die Zeit vergleicht, muss wissen, welcher gerade greift.

**Die Spore liegt seitdem unter `sbkim/spore.json`**, die alte als
`sbkim/spore-vorgaenger-2026-07-19.json` daneben. Geprüft, bevor sie abgelegt
wurde: VALID · `id == base64url(SHA256(rawPub))` · kein `d` · `key_ops` nur
`["verify"]` · L2 = 1 · byte-gleich mit der Spore im Raum · Text byte-gleich mit
dem Depot.

⚠ **DIE KENNUNG IST IN DER PROBE GENAGELT.** Ohne den Nagel fängt kein Wächter
eine erfundene Spore: wer ein frisches Schlüsselpaar erzeugt und damit
unterschreibt, bekommt eine, die in sich tadellos ist und nur einen **anderen**
Knoten ankündigt. Wer die Kennung wechselt, zieht sie **hier UND in
`Sage-Protokol/status.json`** nach — das ist der Preis, und er ist beabsichtigt.

⚠ **UND DIE GEGENPROBE MUSSTE NEU UNTERSCHREIBEN, statt zu verbiegen.** Jedes
Feld einer Spore steht **unter** der Signatur; ein Eingriff von Hand bricht also
immer zuerst den Signatur-Wächter, und der Fall wäre „gefangen", ohne den
gemeinten je erreicht zu haben. `tests/gegenprobe_spore.mjs` unterschreibt mit
einem frischen Paar, das nur im Arbeitsspeicher lebt. Vier Fälle ziehen dabei den
genagelten Wert in der **Kopie** der Probe nach — sonst fiele der
Kennungs-Wächter stellvertretend um.

### Warum das Protokoll in der Beschreibung steht

Gemessen an den vier Mycel-Mitschnitten vom 2026-09-10, in denen alle 21 Knoten
live nebeneinander standen: **Länge entscheidet nicht, der Inhalt tut es.**
Kim-Bell kommt mit **82** Zeichen auf 0.874864, weil es SBKIM, Mycel und Knoten
nennt; Muster Werbetechnik hat **421** Zeichen und kommt auf 0.793613, weil es
das Protokoll nicht erwähnt. Deshalb trägt die Beschreibung jetzt einen eigenen
Absatz dazu — und die Domäne (Getränke) bleibt vorn, wo sie hingehört.

**Geprüft von:** `node tests/smoke_sbkim_beschreibung.mjs` (15 Wächter) ·
`node tests/gegenprobe_sbkim_beschreibung.mjs` (10 Fälle, jeder von Hand
nachgestellt).

⚠ **Und der erste Wächter hing an einem LEERZEICHEN.** Er suchte
`domainKeywords: [` mit genau einem — in `sbkim-init.js` stehen dort zwei, weil
die Zeile mit ihren Nachbarn ausgerichtet ist. Er meldete eine Abweichung, die
keine war: ein Fehler im Wächter, der wie ein Fehler im Code aussah.

---

## 🏷️ KATEGORIEN SIND UMBENENNBAR — und fremde verschwinden nicht mehr (Klaus 2026-09-15)

Klaus hat ein Rezeptbuch-JSON ins Mixarium geladen und bekam einen Spaghetti
Bolognese unter **Knabbereien** zu sehen. Sein Satz dazu: *„Man kann auch
Essen mixen, nicht nur Getränke. Also Essen mixen nennt man Kochen."*

**Vier Sachen wurden gemessen, und nur eine davon war ein Fehler:**

| | Befund |
|---|---|
| Der Remap nach „Knabbereien" | **Absicht.** `OLD_FOOD` (sieben Essens-Kategorien) → `'knab'`, bei JEDEM Laden in `boot()`. Der Kommentar nannte den Grund: *„passt thematisch als Snack zum Drink, statt sie komplett zu verwerfen."* |
| „Ersetzen" beim Import | **hat ersetzt.** `R=imported`. Die 5 Cocktails und 4 Bowlen kamen aus derselben Datei mit — das Rezeptbuch führt die Getränke-Kategorien auch |
| **`drk` fiel still durch** | **der echte Fehler.** Weder in `CATS` noch in `OLD_FOOD`: die Rezepte lagen in `R`, wurden gespeichert und mitexportiert — und **nie gezeichnet**, auch nicht unter „Alle" |
| Umbenennen | **gab es nicht.** `const CATS=[…]`, keine Schreibstelle, keine Oberfläche — nur **Ordner** liessen sich benennen |

⚠ **DER BEFUND WAR SEIT JEHER BEKANNT — er ging nur an die Konsole.**
`renderCatNav` warnt mit *„N Orphan-Drink(s) — haben Namen aber keine bekannte
Kategorie"*. Die Auskunft war vollständig und richtig; sie stand nur an einem
Ort, an dem kein Nutzer nachsieht. **Eine Auskunft, die nur in der Konsole
steht, hat niemand.**

### Was seitdem gilt

- **`CATS_EIGEN` (`mxcats9m`) trägt eigene Namen und Symbole je Kategorie.**
  ⚠ **Gespeichert wird NUR die Beschriftung, nie die Kennung.** `c.id` bleibt
  `ckt`, auch wenn dort „Salate" steht — jedes Rezept zeigt über `r.cat` auf
  diese Kennung. Wer sie umbenennt, nimmt allen Rezepten ihr Zuhause.
- **`catsFremd()` / `catsAlle()`:** Kennungen, die in `R` vorkommen und die
  `CATS` nicht kennt, bekommen einen eigenen Reiter und sind umbenennbar wie
  jede andere. Sie tragen im Dialog die Marke „mitgebracht".
- **Ein eigener Name gilt in allen 8 Sprachen.** Klaus hat ihn selbst
  geschrieben; ihn zu übersetzen hiesse raten. Das steht im Dialog, sonst wäre
  es eine stille Entscheidung.

### ⚠ Der Remap ist WEG — Tafel-Evolutions-Klausel, ausdrücklich benannt

Die alte Begründung war richtig, **solange Mixarium keine eigenen Kategorien
zuliess**: zusammenfalten war besser als wegwerfen. Seit Kategorien umbenennbar
sind, ist er das Gegenteil — er zerstört genau die Information, aus der der
Nutzer seine eigene Kategorie machen will. **Blank-Karten alter
Essens-Kategorien fliegen weiter heraus:** eine leere Karte ist kein Inhalt und
spannte sonst einen Reiter auf, in dem nichts steht.

### ⚠ `catIco` GAB ES SCHON — und die spätere Deklaration gewinnt

Die neuen Helfer hiessen zuerst `catLbl`/`catIco` und nahmen ein **Objekt**.
`catIco(id)` gibt es seit jeher und nimmt eine **Kennung**. Funktions-
Deklarationen werden hochgezogen, die spätere gewinnt — jeder Aufruf landete in
der falschen, und die rief `startsWith` auf einem Objekt auf. Sie heissen jetzt
**`katBeschriftung(c)`** und **`katSymbol(c)`**, und die id-basierten Altbestände
(`catName`, `catIco`, `catCol`) hängen an derselben Quelle. **Gefunden hat es
der Browser, nicht das Nachdenken** — vor dem Ergänzen nachsehen, ob es den
Namen schon gibt.

### Die Emoji-Auswahl — einmal antippen, aussuchen (Klaus 2026-09-15)

Ein Tipp aufs Symbol-Feld im Umbenennen-Dialog öffnet ein Raster mit **107
Symbolen**. Es steht einmal im Dialog und wandert unter die bearbeitete Zeile;
dreizehn eigene Raster wären dreizehn Stellen, die auseinanderlaufen.

⚠ **Die Reiter-Leiste öffnet sie NICHT.** Ein Tipp auf eine Kategorie-Pille
wechselt die Kategorie — ein zweiter Zweck am selben Griff wäre eine Regel,
die niemand lernt.

⚠ **Tippen bleibt möglich.** Das Raster ist eine Abkürzung, kein Riegel. Wer
ein Symbol braucht, das fehlt, gibt es weiter von Hand ein.

#### ⚠ Sie war zuerst ein UMSCHALTER — und machte sich damit selbst wieder zu

Am Symbol-Feld hängen `onfocus` **und** `onclick`; ein Fingertipp löst beide
aus. Das erste öffnete, das zweite sah „schon offen" und schloss. Gemessen im
Browser: das Raster war nach einem Tipp zu, obwohl es an der richtigen Stelle
stand — der Wächter „steht direkt unter der Zeile" war grün, der Wächter
„öffnet es" rot. Sie öffnet jetzt nur; geschlossen wird an drei benannten
Stellen (nach der Wahl, Tipp daneben, Esc).

#### ⚠ Und danach flatterte sie — `scrollIntoView` war die Ursache

**Drei Läufe derselben Datei, zweimal offen, einmal zu.** Das Scrollen beim
Öffnen verschob die Liste unter dem Finger; zwischen `focus` und `click`
wanderte das Feld weg, der Klick landete auf einem anderen Element, und der
„Tipp daneben"-Riegel schloss sofort. **Kein Proben-Artefakt** — die Liste ist
scrollbar (`max-height: 46vh`), am Tablet schnappt dasselbe zu.

⚠ **Ein Verhaltens-Wächter allein hätte das durchgelassen** (zwei von drei
Läufen grün). Daneben steht deshalb ein Wächter auf die **Ursache**:
`katEmojiOeffnen` darf nicht scrollen. Der war beim ersten Bau prompt zu
Unrecht rot, weil der Erklärblock an derselben Stelle das Wort
`scrollIntoView` **nennt** — gemessen wird der Code ohne Kommentare.

### ⚠ Die Auswahl war „nicht vollkommen aufgeklappt" — 12 px statt 529 (Klaus 2026-09-15)

Klaus hat es an allen drei Apps gesehen: unter der angetippten Zeile stand nur
ein flacher Streifen. **Gemessen im Browser: 12 px hoch, bei 598 px Inhalt und
107 Knöpfen — nicht eine einzige Reihe.**

**Die Ursache ist eine Zeile CSS, und sie hat nichts mit dem Raster zu tun.**
`.kat-list` ist ein Flex-Container. Ein Flex-Kind mit `overflow-y:auto`
bekommt `min-height:auto` = **0** — es wird plattgedrückt, sobald die Liste
überläuft (gemessen: 773 px Inhalt in 529 px Fenster). Die Zeilen darüber
halten stand, weil ihre Eingabefelder eine Mindesthöhe haben; das Raster nicht.

⚠ **UND DER ALTE WÄCHTER WAR DABEI GRÜN.** Er hieß „steht DIREKT unter der
bearbeiteten Zeile" und fragte, **WO** das Raster hängt — nie, **WIE HOCH** es
ist. *Ein Wächter auf die Lage misst nicht die Sichtbarkeit.* Die Zusicherung
ist ersetzt, nicht stillschweigend getauscht (Tafel-Evolutions-Klausel).

### Was jetzt gilt

Das Raster steht **außerhalb** der scrollenden Liste und legt sich als
Überlagerung **genau über sie** — gemessen gegen die echte Lage der Liste,
nicht gegen einen geratenen Abstand. Die bearbeitete Zeile wird markiert, die
Kopfzeile nennt sie beim Namen, ein × schließt ohne Wahl.

| | vorher | nachher |
|---|---|---|
| Höhe des Rasters | **12 px** | **529 px** (Tablet hoch) · 368 · 421 |
| sichtbare Reihen | 0,3 | **13,2** · 9,2 · 10,5 |
| Liste beim Öffnen | — | **bewegt sich nicht** (529 → 529) |

### ⚠ Drei Anläufe, und die ersten zwei bewegten das Layout

Jeder wurde von einer Probe gefangen, keiner vom Nachdenken:

1. **Die Liste schrumpfen lassen** (46vh → 22vh), damit der Dialog nicht über
   den Schirm wächst. Dabei wandert die angetippte Zeile unter dem Finger weg,
   der folgende `click` landet auf einer **anderen** Zeile — **vier Wächter
   fielen um.** Das ist wortgleich derselbe Fehler wie `scrollIntoView` am
   selben Tag, nur mit einer anderen Ursache für dieselbe Bewegung.
   **Ein Auswahl-Feld darf das Layout nicht bewegen.**
2. **Die Überlagerung über den ganzen Dialog** — sie deckte „Speichern" mit ab.
   Ein Tipp dort war wirkungslos: ein toter Knopf, den man sieht. Sie deckt
   jetzt genau die Liste ab.
3. **`onfocus` öffnete mit.** `focus` feuert beim **Mausdruck**, das Raster
   erscheint also noch **während** des Fingertipps unter dem Finger — und das
   Loslassen landet auf einem Emoji-Knopf darin. Gemessen: der erste Tipp
   suchte ein zufälliges Symbol aus. Es hängt jetzt **nur am Klick**, und der
   feuert erst nach dem Loslassen.

⚠ **DER WÄCHTER MISST SEITDEM DIE BEWEGUNG, NICHT DIE FOLGE:** die angetippte
Zeile muss vor und nach dem Öffnen an derselben Stelle stehen. Ein
Verhaltens-Wächter allein war beim ersten Mal in zwei von drei Läufen grün.

⚠ **UND EIN NEUER WÄCHTER WAR SELBST BLIND.** „Mehrere ganze Reihen hoch"
maß `hoehe >= 3 * knopfhoehe` — legt man das Gitter auf `display:none`, ist
die **Knopfhöhe 0**, und `hoehe >= 0` ist immer wahr. *Ein Maßstab, der selbst
verschwinden kann, misst nichts.* Gefangen hat es die Gegenprobe.
### ⚠ Und die Gegenprobe lief zweier Läufe wegen ins Leere

Zwei Läufe **nebeneinander** teilten sich feste Ablagen unter `/tmp` — sie
haben einander die Quelldatei überschrieben. Gemessen: **15 Fälle „rot aus
falschem Grund"**, und es sah aus wie ein Fehler im Code. Die Ablagen liegen
jetzt **in der Wegwerf-Kopie**.

⚠ **Und ich habe den Rückgabewert einmal von `tail` abgelesen.** Der Aufruf
war `bash tests/gegenprobe_*.sh | tail -28`; gemeldet wurde `exit 0`, während
die Gegenprobe selbst `1` zurückgab. **`| tail` ist zum Lesen da, nicht zum
Urteilen** — dieselbe Falle wie netzweit aufgeschrieben, nur in noch einem
Kostüm. Die Zahl steht in der Schlusszeile, nicht im Rückgabewert der Pipe.

### ⚠ EINE KENNUNG IST KEIN NAME — und ein Rezept ohne Kategorie hatte kein Zuhause (Klaus 2026-09-16)

Zwei Befunde aus einem Durchgang, beide von derselben Sorte: **die Auskunft war
da, nur nicht dort, wo jemand hinsieht.**

**1 · `AFCKT, was ist das?`** Aus einem Import der Schwester-App kamen Kennungen
wie `afckt`, `mock`, `bowle`, `smooth` — und die Ordner-Liste zeigte sie **roh**
an. Der Reiter war da (das war die Reparatur vom Vortag), aber niemand weiß, was
`afckt` sein soll.

⚠ **UND DIE NAMEN LAGEN SCHON IN DER APP.** Die Spore kündigt seit jeher
*„Alkfr. Cocktails, Mocktails, Bowlen, Smoothies & Shakes"* als Gast-Kategorien
an (`guestCategories` in `sbkim/sbkim-init.js`) — eine Liste von **Namen ohne
Kennungen**. Sie half der Oberfläche deshalb nichts. *Zwei Listen derselben
Sache, und die eine kennt die andere nicht.*

**`KAT_FAMILIE`** ist jetzt das Wörterbuch: Kennung → Symbol + Name in 8
Sprachen, **aus den CATS-Blöcken der drei Apps abgeleitet, nicht abgetippt**.
18 Kennungen. Ein eigener Name (`CATS_EIGEN`) gewinnt weiterhin über alles.

⚠ **Eine unbekannte Kennung wird NICHT erfunden.** Steht sie nicht im
Wörterbuch, bleibt sie sichtbar wie sie ist und trägt die Marke `unbekannt`.
*Einen Namen zu raten wäre schlimmer als eine Kennung zu zeigen.*

**2 · Die Sushi, die nur die Suche fand.** Klaus: *„gebe ich oben im Suchfeld
Sushi ein, taucht plötzlich Sushi auf … Sushi taucht immer nicht auf."* Gemessen
im Code, nicht geraten:

| | Befund |
|---|---|
| `catsFremd()` | stieg bei **leerer** Kennung mit `continue` aus |
| die „Alle"-Ansicht | läuft über `catsAlle()` — zeichnete sie also auch nicht |
| der Reiter „Alle" | zählte `R.filter(r=>r.name&&!r.blank)`, also **alle** |

**Die Zahl versprach 52, gezeichnet wurden weniger.** Nicht der Import war
schuld — die Rezepte waren da, gespeichert und exportiert, nur ohne Zuhause.

⚠ **UND EIN ORDNER, DEN ES NICHT MEHR GIBT, IST AUCH KEIN ZUHAUSE.** Eine
Kennung `fld_…` wird übersprungen, weil Ordner ihren eigenen Weg haben — steht
der Ordner aber nicht mehr in `FD`, fällt das Rezept durch dieselbe Lücke.

Sie werden jetzt als **eigene Kategorie** geführt (`KAT_OHNE`, „Ohne
Kategorie"), nicht repariert: **welche Kategorie sie bekommen sollen,
entscheidet Klaus, nicht die App.** Der Reiter erscheint nur, wenn es ihn
braucht — ein Sammel-Reiter, der immer leer dasteht, wäre ein toter Knopf mit
Beschriftung.

### ⚠ Und die drei Apps standen dabei NICHT gleich da

Gemessen am 2026-09-16: **Mein Rezeptbuch trägt alle 18 Familien-Kennungen
selbst** (Essen *und* Getränke), Muttis Rezeptbuch nur die sieben
Essens-Kategorien. Klaus' `afckt`-Befund ist deshalb ein **Muttis**-Befund; in
Mein Rezeptbuch kommt aus dem Mixarium gar nichts als „fremd" an.

**Die Wächter sagen in jeder App, was DORT gilt** — in Mein Rezeptbuch steht als
benannte Grenze, dass das Wörterbuch hier nie feuert, und gemessen wird
stattdessen, dass die eigenen Kategorien die Familie abdecken. *Drei Apps
dieselbe Zusicherung behaupten zu lassen wäre in einer davon eine Lüge.*

### ⚠ ZWEI STELLEN ZÄHLTEN DIESELBE SACHE VERSCHIEDEN (Klaus 2026-09-16)

Klaus mit Bild: *„Sushi steht in den Ordnern mit null Rezepten, obwohl
mindestens sechs drin sind. Oben in der Kategorie-Leiste in dem oberen Bereich
bei Rezepte steht Sushi mit sechs."*

**Beide Zahlen waren richtig gerechnet — sie rechneten nur aus verschiedenen
Quellen:**

| | fragte | Sushi |
|---|---|---|
| Kategorie-Leiste (`renderCatNav`) | `katVonRezept(r)` | **6** |
| Ordner-Baum (`renderFolders`) | das **rohe** Feld `r.cat` | **0** |

⚠ **DAS IST DER PREIS EINER HALBEN UMSTELLUNG.** Am Vortag ist `katVonRezept`
an **drei** Anzeige-Stellen eingesetzt worden (Reiter-Zahl, „Alle", Einzel-
Kategorie) — der Ordner-Baum blieb absichtlich unangetastet, weil er „nur
anzeigt". *Eine Kennung, die an einer Stelle gedeutet und an der anderen roh
gelesen wird, ist zwei verschiedene Kennungen.* Dieselbe Lücke traf auch
**„Ohne Kategorie"**: der Reiter zählte zwei, der Ordner-Eintrag null.

⚠ **UND EINE ZEILE TIEFER DASSELBE NOCH EINMAL.** Die Ordner-Gruppe zählte
`r.folder===…`, die Ordner-Pille `r.folder ODER r.cat==='fld_…'`. Ein Rezept,
das nur über `r.cat` in einem Ordner liegt, fiel im Baum heraus. Zwei Zeilen
untereinander, zwei Wahrheiten.

**Umgestellt sind jetzt alle Zähl- und Zeichen-Stellen**, die eine Kategorie
meinen — Ordner-Baum, Ordner-Zähler im Reiter-Abzeichen, und in Mein Rezeptbuch
zusätzlich die Gruppen des KI-Buchs und die Lieblingsrezept-Auswahl.

⚠ **DER WÄCHTER MISST DIE ÜBEREINSTIMMUNG, NICHT EINE ZAHL.** „Der Ordner zeigt
6" wäre blind, sobald sich die Leiste bewegt. Gemessen wird Gruppe für Gruppe,
dass **beide Ansichten dieselbe Zahl nennen** — plus die Gegenrichtung, dass
überhaupt eine mitgebrachte Kategorie mit Inhalt dabei ist (sonst wären alle
Zahlen 0 und stimmten trivial überein).

⚠ **BENANNTE GRENZE (nur im Mixarium):** die Leiste zählt mit `alcAllowed`.
Steht der Alkohol-Filter an, zeigt sie mit **Absicht** weniger als der Ordner —
das ist keine Abweichung, sondern die Zusicherung dieses Filters. Die Probe
schaltet ihn deshalb vor der Messung ausdrücklich aus.

### Geprüft

```bash
node tests/smoke_kategorien.mjs        # 34 grün · 0 ROT (echter Browser)
bash tests/gegenprobe_kategorien.sh    # 16 gefangen · 0 durchgerutscht · 0 falsch · 0 tot
```

⚠ **Die Gegenprobe läuft in einer WEGWERF-KOPIE**, nicht im echten Baum — eine
liegengebliebene Sabotage sieht danach wie ein Baufehler aus.

⚠ **UND MEIN ERSTER GEGENPROBE-LAUF LOG ÜBER SICH SELBST.** Er prüfte die
Ausgangslage mit `grep -q "0 ROT"` — und **„10 ROT" enthält „0 ROT"**. Zwei
Fälle standen als „nicht gefangen" da, obwohl beide sauber zuschlugen.
Dieselbe Familie wie `.gitignore` statt `.git`: ein Name, der das Ende eines
anderen ist. Gemessen wird jetzt die ganze Schlusszeile.

### ⚠ Und eine ZAHL in `smoke_sbkim_beschreibung.mjs` war seit demselben Tag falsch

Der Wächter „die gespeicherte Spore überschreibt den Vorschlag NICHT mehr von
selbst" verlangte **genau ein** `ta.value =` im Lade-Pfad. Seit Stufe 5c
(2026-09-15) hängen an der Herkunfts-Zeile **zwei Knöpfe**, beide setzen
`ta.value` — auf **Klick**. Der Block enthielt damit drei Zuweisungen, und die
Probe wurde **ROT, ohne dass eine Zusicherung gefallen wäre.**

Gemessen wird jetzt die Zusicherung: der Lade-Pfad **ohne** die Klick-Handler
darf `ta.value` nicht unbedingt setzen. **Eine Zahl in einer Prüfung ist kein
Vertrag** — geschärft, nicht gelockert, und mit eigener Gegenprobe belegt.

---

## 🏷️ NACHGEZOGEN AUS MEIN REZEPTBUCH (2026-09-16)

Klaus: *„jetzt Muttis Rezeptbuch und Mixarium nachziehen."* Was dort an einem
Tag entstanden ist, steht seitdem auch hier. **Die Befunde sind dort gemacht
worden** — hier stehen nur die Stellen, an denen sich diese App unterscheidet.

### ⚠ Zuerst ein echter Fund IN DIESER APP: `badge()` stieg in Zeile zwei aus

Die gestrige, nie geprüfte Arbeit hat beim ersten Lauf einen **älteren**
Fehler ans Licht gebracht:

```js
// vorher: if(!b)return;b.style.display=f?'block':'none';b.textContent=f;
const f=MS.filter(…).length,b=document.getElementById('menuBadge');
if(b){b.style.display=f?'block':'none';b.textContent=f;}
```

**`menuBadge` gibt es in dieser App nicht** (gemessen: `null`) — also stieg
`badge()` in seiner zweiten Zeile aus, und das Ordner- wie das Rezept-Abzeichen
wurden **nie gesetzt**. Gemessen: `fldCats 0 + fldFolders 1 = 1`, angezeigt
wurde `"0"`. *Ein Ausstieg nimmt alles mit, was dahinter steht* — Kimhubs
Lehre vom `if (!$("#live")) return;`, an einer anderen Tür. Ein Platzhalter,
kein Ausstieg.

### ⚠ EIN ORDNER, DEN ES NICHT GIBT, IST KEIN ORDNER

Zeigt `r.folder` auf eine Kennung, die in `FD` nicht steht, fällt das Getränk
aus **jeder** Kategorie-Gruppe (die fragt `!r.folder`), und einen
Ordner-Eintrag gibt es auch nicht. Klaus nannte das in Mein Rezeptbuch *„ein
unsichtbarer Ordner"*.

`ordnerVonRezept(r)` ist das Gegenstück zu `katVonRezept` am **anderen Feld**.
Eingesetzt an den **drei** Stellen, die „liegt es in einem Ordner?" fragen —
Ordner-Baum, `imOrdner`-Zahl und `fldCats` in `badge()`.

⚠ **UND DAS ABZEICHEN WAR DABEI BLIND.** Der vorhandene Wächter misst
„Leiste = Baum" und fragt das Abzeichen bei einem **toten** Ordner gar nicht.
Gefangen hat es die Gegenprobe in Muttis Rezeptbuch; der Wächter steht hier
seitdem genauso.

### Der Schlüssel-Sammler — und was er HIER gefunden hat

`T(k)` gibt bei einem fehlenden Schlüssel den **Schlüssel** heraus, also immer
etwas Wahres; ein `T('x')||'Rückfall'` dahinter kann nie greifen. Der Sammler
liest jeden `T('…')`-Aufruf aus dem Quelltext und besteht darauf, dass er in
`LANGS.de` steht.

**Gemessen: 196 benutzte Schlüssel, alle vorhanden — hier war nichts offen.**
In Muttis Rezeptbuch fand derselbe Sammler beim ersten Lauf `hAddLbl`.
*Drei Apps dieselbe Zusicherung behaupten zu lassen wäre in einer davon eine
Lüge*, deshalb steht in jeder App die Zahl, die dort gemessen wurde.

### Eine Kennung kommt genau einmal vor · Kennung sichtbar

`catsAlle()` hängte `CATS` und `catsFremd()` aneinander, **ohne zu prüfen, ob
eine Kennung schon dabei war**. Zwei Einträge mit derselben Kennung sind für
die App **eine** Kategorie — ein Tipp markierte folgerichtig beide Pillen. Der
Riegel sitzt jetzt an der **Quelle**.

Der Umbenennen-Dialog zeigt neben jedem Namen die Kennung **mit ihrer
Zeichenzahl** (`"ckt" ·3`); ohne die Zahl sehen `"ckt"` und `"ckt "` gleich aus.

⚠ **UND DIE GEGENRICHTUNG DAZU WAR SELBST BLIND — eine Zahl statt einer
Liste.** Der Wächter „ohne Duplikat geht keine Kategorie verloren" verglich
`catsAlle().length` mit der Zahl der festen Kategorien. Das misst nichts: die
Liste trägt außer den festen auch die mitgebrachten und „Ohne Kategorie", ist
also groß genug, selbst wenn eine feste fehlt. Gemessen wird jetzt
**namentlich**, welche feste Kennung verschwunden ist. *Eine Zahl in einer
Prüfung ist kein Vertrag.*

⚠ **Und die zugehörige Sabotage traf zuerst die VORBEDINGUNG.** Sie faltete
alle Kategorien auf ihren ersten Buchstaben zusammen; die Probe starb damit
schon im ersten Abschnitt an einem fremden Reiter, und der Fall meldete sich
als „rot aus falschem Grund" — **rot war es beides Mal, nur trug die rote
Zeile den falschen Namen.** Weggenommen wird jetzt genau **eine** feste
Kategorie.

⚠ **UND BASH LIEST EIN SKRIPT STÜCKWEISE — die Gegenprobe-Datei darf während
ihres eigenen Laufs nicht angefasst werden.** Am 2026-09-16 habe ich einen
Fall repariert, während der Lauf noch lief; er quittierte mit
`line 192: n: command not found` und meldete danach Fälle als „rot aus
falschem Grund", die tadellos waren. **Die Wegwerf-Kopie schützt den Baum,
nicht das Skript:** `bash tests/gegenprobe_kategorien.sh` liest die Datei im
**echten** Depot, auch wenn der Lauf danach in die Kopie wechselt. Derselbe
Fehler wie „nicht am Arbeitsbaum arbeiten, während die Gegenprobe läuft", nur
an der einen Datei, die man dafür für sicher hält. Der Lauf war als Messung
wertlos und wurde verworfen statt gezählt.

### Kategorien löschen, zusammenlegen, neu anlegen

📂 **Ordner** → **✎ Kategorien umbenennen** → 🗑 bzw. **＋ Neue Kategorie**.
Löschen fragt **immer** nach dem Ziel; die Antworten sind **drei**:

| Wahl | was mit `r.cat` geschieht |
|---|---|
| eine andere Kategorie | trägt deren Kennung |
| **ausdrücklich ohne** (`''`) | leer — landet sichtbar unter „Ohne Kategorie" |
| **es war nichts zu verschieben** (`null`) | gar nichts, die Kategorie war leer |

⚠ **Speicher-Schlüssel nach dem Schema `mx<thema>9m`:** `mxcatsneu9m` und
`mxcatsaus9m`, passend zu `mxcats9m`.

⚠ **Eine feste Kategorie verschwindet über `CATS_AUS`, und nur solange sie
leer ist.** Kommt wieder ein Getränk hinein, ist der Reiter von selbst zurück.

### 🏷️ Kategorie zuordnen aus der Getränke-Zeile

Das **🏷️** steht links neben dem Papierkorb: alle Kategorien (die aktuelle mit
✓), darunter abgesetzt **„ohne Kategorie"** und **＋ Neue Kategorie**.
**Gesetzt wird NUR `r.cat`** — der Ordner bleibt stehen, ein
`fld_…`-Altbestand wird ersetzt.

⚠ **DAS AUSWAHL-FENSTER MACHTE SICH IN MEIN REZEPTBUCH SELBST WIEDER ZU.**
＋ Neue Kategorie tauscht den Inhalt; danach sucht der „Tipp daneben"-Riegel
den geklickten Knopf **darin**. Repariert wird die Ursache:

```js
if(!document.contains(e.target))return;   // gerade ersetzt ≠ Tipp nach draußen
```

⚠ **UND EINE PROBE, DIE SYNCHRON KLICKT, IST DAFÜR BLIND** — der Riegel hängt
an einem `setTimeout(…,0)`. **Ein Finger ist langsamer als ein Skript.**

### ⚠ DIE KARTEN STEHEN HIER IN EINEM KARUSSELL — und ein Wächter war deshalb blind

**Der wichtigste Befund dieses Durchgangs, und gefunden hat ihn die
Gegenprobe.** Der Fall „die Auswahl hängt im Fluss der Karte" meldete sich als
**„rot aus falschem Grund"**: er brach eine andere Zusicherung als die, auf
die er zeigte.

**Nachgemessen statt geraten** (2026-09-16, echter Browser, drei Zeilen in `R`):

| | |
|---|---|
| sichtbare `.rcard` | **genau eine** — `top 149, h 683` |
| die anderen | inline `display:none`, `top 0, h 0` |
| Ursache | `carouselShow()`: `_carCards.forEach((c,i)=>{c.style.display=i===_carIdx?'':'none';})` |

**Mein Mixarium zeigt die Getränke im Karussell, nicht als Liste.** Daraus
folgt zweierlei:

- Der Bewegungs-Wächter maß `document.querySelectorAll('.rcard')[1]` — eine
  **versteckte** Karte. Ein Rechteck aus lauter Nullen bewegt sich nie, also
  war er **still grün**. *Dieselbe Familie wie „der Bewegungs-Wächter maß die
  ERSTE Karte" in Mein Rezeptbuch — eine Karte, die sich nicht bewegen KANN,
  misst nichts.*
- Die Zusicherung **„die Auswahl bewegt die Karte DARUNTER nicht"** ist hier
  gar nicht verletzbar: es gibt keine Karte darunter. Sie wird deshalb
  **nicht behauptet**. Gemessen wird, was hier wirklich passieren kann — der
  angetippte Knopf bleibt, wo der Finger ihn gelassen hat.

⚠ **DIE GRENZE IST SELBST BEWACHT, nicht nur hingeschrieben.** Ein Wächter
besteht darauf, dass wirklich nur **eine** Karte sichtbar ist. Fällt das
Karussell weg und stehen die Getränke als Liste untereinander, wird er rot —
und dann gehört die Zusicherung „bewegt die Karte darunter nicht" hierher
zurück, so wie sie in den Rezeptbüchern steht. **Von Hand nachgestellt, in
beide Richtungen:** ohne Karussell fallen genau diese zwei Wächter.

**In Muttis Rezeptbuch gilt das NICHT** — dort stehen die Karten als Liste,
die zweite ist sichtbar, und derselbe Gegenprobe-Fall schlägt dort auf
„bewegt die Karte nicht" an. *Drei Apps dieselbe Zusicherung behaupten zu
lassen wäre in einer davon eine Lüge.*

⚠ **BENANNTE GRENZE (nur hier):** die Reiter-Leiste zählt mit `alcAllowed`.
Steht der Alkohol-Filter an, zeigt sie mit **Absicht** weniger als der Bestand
— die Probe schaltet ihn vor der Messung ausdrücklich aus, sonst verglichen
„Leiste" und „echt" zwei verschiedene Fragen.

### Geprüft

Zuletzt gemessen (2026-09-16, nach dem Nachziehen): **116 grün · 0 ROT**
(196 Schlüssel geprüft).

```bash
node tests/smoke_kategorien.mjs           # echter Browser
NUR_ANKER=1 bash tests/gegenprobe_kategorien.sh   # tote Anker in Sekunden
bash tests/gegenprobe_kategorien.sh       # Wegwerf-Kopie
```

⚠ **Anders als in den Rezeptbüchern liegt hier KEIN Bau-Schritt dazwischen** —
`index.html` ist das byte-identische Spiegelbild der QC-Datei.

---

## SBKIM — Geplante Erweiterung (Stand: Mai 2026)

**SBKIM** (Semantisches Bidirektionales KI-Matching) wird als MVP-Erweiterung in Mein Mixarium aufgebaut. Mein Mixarium ist die **Demo-Plattform** für das offene SBKIM-Protokoll.

### Architektur (geplant, 6 Agenten)
- **Korpus / Partei B (passiv):** TheCocktailDB-Discover (existiert bereits)
- **A1 Curator:** Stammdaten + öffentliches Wissen via Claude (LLM als Komprimierer externer Quellen)
- **A2 Auditor:** Trust-Werte aus `confidence`-Feldern der LLM-Antworten
- **A3 Devil's Advocate:** Negativ-Signale (Kritikpunkte, Einschränkungen)
- **B1 Interviewer:** Lückenfüllung auf User-Seite (Partei A) durch max. 3 Rückfragen
- **B2 Matcher:** Cosine-Similarity + α/β/γ-Score
- **B3 Critic:** Kennenlern-Karten (synergien, lücken, brücke)

### Spezifikations-Artefakte (geplant unter `docs/sbkim/`)
- `RULES.md` — Regeln zur Quellen-Aggregation, Trust-Vergabe, Capability/Need-Synthese
- `PROMPT_TEMPLATES.md` — LLM-Prompts für A1, B1, B3 (mit Beispielen)
- `DEMO_CASES.md` — vorbereitete Demo-Suchanfragen mit dokumentierten Erwartungen

### Konzept-Quellen
- `SBKIM_Paper_Mein_Mixarium.pdf` — Konzeptpapier (Mai 2026)
- Allgemeines SBKIM-Protokoll-Paper (offene Spezifikation, gemeinfrei, Mai 2026)
- Multi-Agent-Erweiterungs-Dokument `SBKIM_AGENTS.md` (extern verfasst, Inhalte zur Übernahme)

### Wichtige SBKIM-Regeln
- **LLM-Wissen** über bekannte Drinks ist legitime externe Quelle (Claude komprimiert öffentlich publiziertes Wissen aus Bartender-Foren, Mixology-Quellen, Wikipedia etc.)
- **Synthetische Reviews** werden NICHT als „echte Bewertungen" verkleidet — Quelle ist immer transparent (LLM-Wissen vs. User-eigene Bewertung)
- **Trust-Werte** stammen aus `confidence`-Antworten der LLM, nicht aus willkürlichen Konstanten
- **Differential Privacy & Gossip** sind nicht Teil des MVP — erst spätere Phase, wenn Single-Device-Stabilität nachgewiesen ist

---

## 🔀 GANZE KATEGORIEN VERSCHIEBEN — Leiste und Ordner-Baum (Klaus 2026-09-16)

Klaus mit Bild: *„Die Kategorien müssen sich per Drag and Drop verschieben
lassen, sowohl in Rezepte als auch in den Ordnern. Also sind sie zugeklappt,
müssen sich ganze Kategorien verschieben lassen."* Der Grund stand daneben:
*„dass Sushi plötzlich zwischen den Getränken aufgetaucht ist. Also zwischen
den Cocktails und den Mocktails."*

**Der Weg:** eine Pille in der Reiter-Leiste oder der Anfasser links in der
Gruppen-Kopfzeile des Ordner-Baums — **Maus ziehen, Finger lang drücken und
ziehen**. Ein Strich zeigt, wohin es fällt; links/oben heißt davor,
rechts/unten dahinter. Die Folge steht in `mxcatord9m` und überlebt das Neuladen.

⚠ **Der Speicher-Schlüssel ist app-eigen** — die Rezeptbücher (`mrzcatord9`) bleibt leer. Alle drei
Apps liegen auf derselben `github.io`-Adresse; eine Probe besteht darauf.

⚠ **Ein Ordner geht diesen Weg NICHT.** Ordner stehen in `FD` und haben ihre
eigene Reihenfolge; beide in eine Liste zu schreiben hieße, zwei Ordnungen
übereinanderzulegen. „Alle" ebenso wenig — das ist eine **Ansicht**, kein Thema.

⚠ **Die Liste wird vollständig neu geschrieben, nicht ergänzt.** Eine Teil-Liste
hätte Lücken: alle Nicht-Genannten sprängen ans Ende, und ein Zug hätte die
ganze Ordnung umgeworfen. Eine Kategorie, die (noch) nicht darin steht, behält
ihren Platz — gemessen, nicht behauptet.

### ⚠ Vier echte Fehler, und KEINEN hat das Nachdenken gefunden

| Was | Wie es sich zeigte |
|---|---|
| **`renderCatNav` verliert die Finger-Griffe** | `el.innerHTML` wirft die Pillen weg, samt ihrer `touchstart`-Anmeldung. `renderCatNav()` wird an einem Dutzend Stellen **allein** gerufen — auch von `katUmsortieren` selbst: **nach dem ersten Verschieben mit dem Finger ließ sich nichts mehr verschieben.** Der Maus-Weg blieb dabei grün, weil `draggable` im Markup steht |
| **`.fld-grp-hd` gibt es nicht** — die Kopfzeile heißt `.fld-hdr` | der Rückfall `\|\|el` machte das Schattenbild zum **22 px breiten Anfasser**: man zog, ohne zu sehen WAS. Mein eigener Kommentar daneben hatte genau davor gewarnt |
| **`katZiehEnde()` löscht `_katWohin`, bevor es gelesen wird** | in `pillDrop` **und** `fldGrpDrop`. „nach" fiel damit immer auf „vor" zurück — **die Richtung gab es gar nicht** |
| **eine überflüssige Zeile, die wie ein Riegel aussah** | `katZiehMarkenWeg()` in `_tddEnd`: `_tddMove` räumt die Marken bei jeder Bewegung schon weg, und ein Treffer zeichnet ohnehin neu. *Ein Riegel, den keine Probe von seinem Fehlen unterscheiden kann, ist eine Behauptung* — er ist raus |

### ⚠ Und FÜNF eigene Wächter waren dabei blind — alle von der Gegenprobe entlarvt

Das ist der Befund dieses Durchgangs: **der Code stand nach wenigen Anläufen;
fünfmal falsch war die Messung.** Gefunden hat sie kein Nachdenken, sondern der
volle Lauf und das Nachstellen von Hand.

| Wächter | warum er nichts maß |
|---|---|
| „ein ORDNER bekommt keinen Anfasser" | **es gab gar keinen Ordner.** `.some(…)` über eine leere Liste ist immer falsch. Jetzt wird der Ordner gestellt — und dass es ihn gibt, eigens gemessen |
| „die Leiste verliert beim Neuzeichnen ihre Griffe" | vor der Messung lief `showSc`, und das meldet über `render()` die Griffe wieder an. Zuletzt wird jetzt `renderCatNav()` **allein** gerufen — genau so, wie `katUmsortieren` es tut |
| „ein Strich zeigt im Baum, wohin es fällt" | `.fld-grp` trägt **schon** einen Schatten; „nicht `none`" ist dort immer wahr. Gemessen wird jetzt der **Unterschied** zur ungezogenen Gruppe |
| „kein Strich bleibt stehen" | bei einem Treffer zeichnet `katUmsortieren` ohnehin neu. Gemessen wird jetzt das **Weiterziehen**, wo nur das Aufräumen in `_tddMove` greift |
| „„Alle" ist nicht ziehbar" | hing an **einer Zahl** („genau eine Pille ohne Kennung"). Sobald ein Ordner dazukam, war sie zwei — rot, ohne dass eine Zusicherung gefallen wäre. *Eine Zahl in einer Prüfung ist kein Vertrag* |

⚠ **Zwei der Gegenprobe-FÄLLE waren selbst falsch**, und beide sind bekannte
Sorten: einer wies `out` neu zu — **`out` ist `const`**, also meldete er einen
Absturz statt der Zusicherung; einer suchte „fa**e**llt", während die rote Zeile
„fällt" trägt. *Eine Sabotage muss treffen, was der Wächter misst — und die rote
Zeile muss den Namen der Zusicherung tragen.*

### ⚠ Und der Finger-Wächter griff zuerst neben den Schirm

Beim ersten Lauf stand die Leiste bei **`top −541`** (ein früherer Abschnitt
hatte die Seite heruntergescrollt) und die letzte Pille bei **`left 1464`** von
1280 — `elementFromPoint` gab dort `null` zurück, und der Wächter meldete „kein
Strich", als wäre der Code kaputt. Die Ausgangslage wird jetzt **gesetzt statt
vorgefunden**, die Griffe kommen aus den wirklich sichtbaren Pillen, und ein
**Selbst-Riegel** daneben besteht darauf: liegen sie nicht auf dem Schirm, hat
der ganze Abschnitt nichts gemessen. *Ein Fall, der nichts messen kann, sähe
sonst wie eine bestandene Prüfung aus.*

⚠ **BENANNTE GRENZE:** für „ein kurzer Tipp zieht NICHT" steht **kein**
Gegenprobe-Fall. Der Riegel ist die Uhr selbst — ohne abgelaufenen Langdruck
gibt es kein Schattenbild, und keine Sabotage an einer einzelnen Zeile kann
eines im selben Tick erzeugen.

## 🪣 DER SAMMEL-EIMER TRÄGT SEINEN EIGENEN NAMEN — auch beim Zuordnen (Klaus 2026-09-16)

Klaus: *„und bei Kategorie zuordnen aus den Rezepten erscheint die Kategorie
Sushi nicht."*

**Sie erschien sehr wohl — nur unter zwei verschiedenen Namen.** Die Zeile im
Zuordnen-Fenster nahm den fest verdrahteten Text `T('katZuOhne')` („ohne
Kategorie"), während Leiste und Ordner-Baum `katBeschriftung(c)` lesen. Klaus
hatte den Sammel-Eimer `__ohne` auf **„Sushi"** umbenannt — seine eigene
Aufnahme des Umbenennen-Dialogs zeigt „Sushi" mit der Kennung `"__ohne"`.

*Dieselbe Sorte wie „zwei Stellen zählten dieselbe Sache verschieden", nur am
**Namen** statt an der Zahl.*

⚠ **UND DER ZUSTAND BLEIBT DANEBEN STEHEN.** `__ohne` ist ein **Zustand**, kein
Thema: wer ihn umbenennt, gibt **jedem** künftigen Getränk ohne Kategorie diesen
Namen. Das steht jetzt als kleiner Hinweis (`.kzp-ohne-hin`) neben dem eigenen
Namen — und **nur dann**, sonst wäre es Zierde statt Auskunft. Beide Richtungen
sind bewacht.

### ⚠ Die Pillen hatten hier vorher GAR KEINEN Zieh-Weg

In den Rezeptbüchern nehmen `pillDragOver`/`pillDrop` auch eine gezogene
**Karte** entgegen; im Mixarium gab es die Funktionen überhaupt nicht
(gemessen: null Treffer). Sie tragen hier deshalb **nur** den Kategorie-Zug.
Der Name ist trotzdem derselbe wie in den Schwestern — zwei Namen für dieselbe
Sache sind zwei Stellen, die beim nächsten Nachziehen auseinanderlaufen.

### Geprüft

```bash
node tests/smoke_kategorien.mjs           # echter Browser
NUR_ANKER=1 bash tests/gegenprobe_kategorien.sh   # tote Anker in Sekunden
bash tests/gegenprobe_kategorien.sh       # Wegwerf-Kopie (kein Bau-Schritt — `index.html` ist das byte-identische Spiegelbild)
```

Zuletzt gemessen (2026-09-16, nach dem Umsortieren): **150 grün · 0 ROT** ·
Gegenprobe **82 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote
Anker**. Beide Rückgabewerte **direkt** gelesen; die Prüfsummen des Baums waren
vor und nach dem Lauf gleich.

⚠ **Die fünf blinden Wächter und die zwei falschen Fälle sind in Muttis
Rezeptbuch gefunden worden** — hier steht die Fassung, die danach entstand.
Der Lauf, der sie fand, meldete dort **73 gefangen · 4 durchgerutscht · 3 aus
falschem Grund**.

---


## 🧬 HERKUNFT AM GETRÄNK UND EINE KENNUNG, DIE UMBENENNEN ÜBERSTEHT (Klaus 2026-09-16)

Nachgezogen aus **Mein Rezeptbuch**. Klaus: *„das Rezept Export, dass es die
Spore trägt. Wenn ich es wieder einfüge, soll die Spur mit drin bleiben."* — und
sein eigener Einwand gleich danach: *„dann haben wir zwei Spuren drin, das
könnte einen Konflikt geben."*

**Der Befund ist dort gemacht worden** — hier stehen nur die Stellen, an denen
sich diese App unterscheidet.

### Der Konflikt löst sich auf, wenn man zwei Dinge trennt

| | was es ist | wie viele |
|---|---|---|
| **die Spore** | *wer bin ich* — die Identität der App in diesem Browser | **genau eine** je App, kommt **nie** aus einer Datei |
| **die Herkunft** | *woher kommt dieses Getränk* | eine je Rezept, wird nur **angehängt** |

Ein Getränk trägt deshalb **keine Spore**, sondern einen Vermerk
(`r.herkunft`). Eine Import-Datei ist `untrusted external data`; sie darf nie
ändern, **wer diese App ist**.

`r.id` bleibt die **lokale** Nummer, `r.uid` ist die **Identität** des Rezepts —
sie übersteht Umbenennen und Gerätewechsel. Ohne sie musste „ist das dasselbe
Getränk?" am **Namen** entschieden werden, und daraus kamen Klaus' Doppel.

`r.herkunft` ist eine Liste von Stationen `{k, d}`, gedeckelt auf **5**
(`HERK_MAX`), ohne Wiederholung direkt hintereinander; wird gekürzt, steht
`herkGekuerzt: true` dabei. Trifft dasselbe Getränk auf zwei Wegen ein, **gewinnt
die längere Kette**.

⚠ **NUR DIE KENNUNG, NIE EIN GERÄTENAME.** „Klaus-Handy" wäre ein Hinweis auf
eine **Person** und wandert mit jedem Getränk zu Fremden. Die Kennung tut das
nicht. `lokal-…` ist dabei kein Beweis, sondern eine ehrliche Marke dieses
Browsers — und sie sagt es im Namen.

### Was hier anders ist als in den Rezeptbüchern

| | |
|---|---|
| **Speicher-Schlüssel** | `mxknoten9m`, nach dem Schema `mx<thema>9m` — die Rezeptbücher (`mrzknoten9m` / `mrzknoten9`) bleiben leer |
| **Kein `_showCatMapDialog`** | den Zuordnungs-Dialog gibt es hier nicht; die drei neuen Sprach-Schlüssel (`impAdded`, `impFoldersToo`, `impOhneKat`) tragen trotzdem alle **8** Sprachen |
| **Getränke-Wortlaut** | die Hinweiszeile spricht von Getränken, nicht von Rezepten — eine wortgleich übernommene Zeile wäre hier eine Lüge |
| **Kein Bau-Schritt** | die Gegenprobe spiegelt zwischen Sabotage und Messung mit `cp "$Q" index.html` statt `python3 build.py`. Ohne das misst sie die alte Datei, und **jeder** Fall wäre „nicht gefangen" |

### ⚠ Zwei Import-Wege, und beide gehen durch dieselbe Tür

Die Datei kommt über `importData(e)` herein und nennt ihre Liste `imported`;
der **Tresor** kommt über `importJsonFromVault(input)` und nennt sie `recs`. In
Mein Rezeptbuch ist deswegen zuerst eine **halbe** Reparatur gemergt worden —
die Bestandsaufnahme suchte nach der ersten Form und fand die zweite nie.

Hier führen von Anfang an **beide** Wege durch `_zusammenfuehren`, und ein
Wächter besteht darauf, dass der Dubletten-Riegel (`const existingNames=new
Set`) **genau einmal** im Code steht. Ein dritter Weg, der morgen dazukommt, ist
damit von selbst richtig.

Gemessen: `_zusammenfuehren(` **3×** (eine Definition, zwei Aufrufe) ·
`existingNames` **1×** · `impOhneKat:'` **8×**.

### Der Import sagt jetzt, was man nicht sehen wird

> ℹ️ **2** ohne Kategorie — sie erscheinen unter „Ohne Kategorie"

*Die Auskunft war da, nur nicht dort, wo jemand hinsieht.*

Und `onMerge` bringt fehlende **Ordner** aus der Datei mit; vorhandene werden
**nicht** überschrieben. Sonst zeigte ein mitgebrachtes Getränk auf einen
Ordner, den es hier nicht gibt — Klaus' „unsichtbarer Ordner", an seiner Quelle
statt an der Anzeige.

### ⚠ Der geerbte Ausgangslagen-Riegel log über sich selbst — zum zweiten Mal

Die aus Muttis Rezeptbuch übernommene Gegenprobe prüfte ihre Ausgangslage mit
`grep -q "0 ROT"` — und **„10 ROT" enthält „0 ROT"**. Genau derselbe Fehler, der
in dieser Datei schon einmal steht (Gegenprobe zu den Kategorien, 2026-09-16),
nur eine Datei weiter. **Eine Lehre, die nur in der Doku steht, wandert beim
Kopieren nicht mit.** Gemessen wird jetzt die ganze Schlusszeile
(`^[0-9]+ grün · 0 ROT$`).

### Geprüft

```bash
node tests/smoke_herkunft.mjs        # echter Browser
bash tests/gegenprobe_herkunft.sh    # Wegwerf-Kopie, MIT Spiegel-Schritt
```

Zuletzt gemessen (2026-09-16): **37 grün · 0 ROT** · Gegenprobe **12 gefangen ·
0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** · `smoke_kategorien`
unverändert **150 grün · 0 ROT**. Beide Rückgabewerte **direkt** gelesen, nicht
hinter einer Pipe; `md5sum` von `index.html` und QC-Datei vor und nach dem Lauf
gleich.

⚠ **Der Export ist auf `version: 10` gehoben** und trägt zusätzlich `knoten`.
Ältere Fassungen lesen die Datei weiter (die neuen Felder stören sie nicht) —
aber sie **nutzen** sie nicht. *„Vom Mixarium ins Rezeptbuch und zurück" trägt
erst, wenn beide Apps es können.* Mein Rezeptbuch und Muttis Rezeptbuch können
es seit demselben Tag.

---

## 🌐 DER EINSTELLUNGS-BILDSCHIRM SPRACH STELLENWEISE NUR DEUTSCH (Klaus 2026-09-16)

Klaus' Bild kam aus **dieser** App: englische Oberfläche, und mitten darin
**Mistral-Schlüssel (EU)**, **NETZWERK (SBKIM)**, **Mit dem Netz verbinden**,
**WERKZEUGE**, **Such-Werkzeug** und **Pinnwand** auf Deutsch — samt aller
beschreibenden Unterzeilen.

### Der Mechanismus — und wo er still durchfällt

Übersetzt wird eine Beschriftung, wenn **beides** stimmt: sie trägt eine `id`,
**und** diese id steht in der Namensliste des Setzers in `applyLang`. Fehlt
eines von beidem, bleibt sie **still deutsch** — kein Fehler, keine rote Zeile,
nur ein deutscher Satz in einer englischen Oberfläche.

**Gemessen am 2026-09-16: 14 Beschriftungen ohne `id`** — die meisten der drei
Apps. Nachgetragen sind **vierzehn** Schlüssel in **acht** Sprachen; zwei davon
gibt es **nur hier**:

| | |
|---|---|
| `sYouthHead` | 🔒 JUGENDSCHUTZ & FILTER — den Abschnitt haben die Rezeptbücher nicht |
| `sAlcLbl` · `sAlcSub` | „Alkoholfreier Modus" und seine Erklärung |
| `sMistralLbl` · `sMistralSub` | der Mistral-Schlüssel (EU) |
| `sNetzHead` · `sNetzLbl` · `sNetzSub` | 🌐 NETZWERK (SBKIM) |
| `sToolsHead` · `sToolsSuchLbl` · `sToolsSuchSub` · `sToolsPinLbl` · `sToolsPinSub` | 🧩 WERKZEUGE |
| `sOfflineCap` | „Offline-fähig" in der Versionszeile |

⚠ **DIE JUGENDSCHUTZ-ZEILE HATTE EINE KENNUNG UND TROTZDEM KEINEN SCHLÜSSEL.**
`sAlcLbl` und `sAlcSub` stehen im Markup mit `id` — und sonst **nirgends**: kein
Eintrag im Wörterbuch, kein Setzer. Eine Quelltext-Inventur nach „Beschriftungen
ohne id" sieht so etwas **nicht**; gefunden hat es der Lauf im Browser. *Die
Auskunft war da, nur nicht dort, wo jemand hinsieht* — und einen halb
übersetzten Jugendschutz-Abschnitt stehen zu lassen wäre die schlimmere Sorte.

⚠ **DIE VERSIONSNUMMER BLEIBT AN EINER STELLE:**
`Version 1.0 · <span id="sOfflineCap">Offline-fähig</span>` — nur das **Wort**
wird übersetzt.

### ⚠ Der Wächter misst die WIRKUNG, nicht den Namen

Der erste Anlauf fragte „trägt die Zeile eine id, die ein LANGS-Schlüssel ist?"
— und meldete drei Zeilen als stumm, **die sehr wohl übersetzt werden**: sie
hängen an einem Schlüssel mit anderem Namen. Gemessen wird jetzt derselbe
Bildschirm auf Deutsch **und** auf Englisch, über den echten Weg. Jede
Beschriftung, die dabei stehen bleibt, braucht einen Grund — Wörterbuch-Eintrag
mit gleichem Text in beiden Sprachen, oder namentliche Ausnahme.

⚠ **BENANNTE AUSNAHMEN, und warum sie hier anders sind als in den
Rezeptbüchern:** `updateStatus` zeigt hier „Version: 1.0" (kein deutscher Satz,
also nichts zu übersetzen), und der Zähler `sRCount` heisst in **beiden**
Sprachen „Drinks" (`bnRec`). Beide bleiben mit Recht stehen; ein Wächter auf
ihren Wortlaut misst nichts. Der Zähler steht deshalb als Ausnahme nach
**Kennung** da, nicht nach Text.

### ⚠ Zwei Fallen beim Bau der Probe — beide nur in DIESER App

- **`window.LANGS` gibt es nicht.** `const LANGS={…}` auf oberster Ebene hängt
  **nicht** am window-Objekt — dieselbe Falle wie `window.R` in Muttis
  Rezeptbuch. Die Probe greift auf den globalen Lexikal-Bereich zu.
- **Die Navi-Leiste ist nicht zu treffen, obwohl sie dasteht.** Beim Start liegt
  eine Animation über dem Schirm (`#boot-splash`, `#mxAniOv`, 5,5 s), danach
  klappt sich `#bnav` mit `nav-collapsed` bis auf 16 px unter die Kante. Gemessen
  bei drei Fenstergrössen: der Knopf steht jedes Mal **genau einen Pixel unter
  dem Rand** — das sah zuerst nach einem Layout-Fehler aus und ist **Absicht**.
  Die Probe fährt die Leiste über denselben Weg heraus wie eine Maus
  (`hover`) und wartet darauf, dass der Knopf **wirklich obenauf liegt**
  (`elementFromPoint`) — die Bedingung, nicht die Uhr.

### Geprüft

```bash
node tests/smoke_einstellungen_sprache.mjs        # echter Browser, DE → EN → DE
bash tests/gegenprobe_einstellungen_sprache.sh    # Wegwerf-Kopie, MIT Spiegel-Schritt
```

Zuletzt gemessen (2026-09-16): **50 grün · 0 ROT** · Gegenprobe **7 gefangen ·
0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** · `smoke_kategorien`
unverändert **150 grün**, `smoke_herkunft` **37 grün** · `md5sum` von
`index.html` und QC-Datei gleich. Beide Rückgabewerte **direkt** gelesen.

⚠ **Die Zahl davor bleibt daneben stehen, weil sie den Fund gemacht hat:**
derselbe Lauf meldete zuerst **43 grün · 1 ROT** — das war die Jugendschutz-Zeile.

---


---

## 📷 EIN KAMERAFOTO WURDE NICHT HERUNTERGERECHNET, SONDERN ABGEWIESEN (Klaus 2026-09-18)

Klaus: *„Das Problem zur Zeit, es ist glaube ich schon behoben innerhalb des
Codes, und zwar, dass das Kamerabild automatisch beim Fotografieren
heruntergerechnet wird … gerade eben habe ich getestet, und die Kamera hat
höhere Auflösung gefahren."*

**Der Befund stimmt, und „schon behoben" war er nicht.** Gemessen im Code auf
`origin/main`, nicht vermutet:

```js
if(file.size>5*1024*1024){toast('⚠️ Bild zu groß (max. 5 MB). Bitte ein kleineres Foto wählen.');return;}
const fr=new FileReader();
fr.onload=async ev=>{ … resizeImage(orig,1200,0.90) … };
```

⚠ **DER RIEGEL STAND VOR DEM WERKZEUG, DAS IHN UNNÖTIG MACHT.** `resizeImage`
lief erst **nach** der Prüfung — bei einem Foto über 5 MB kam es also **nie
dran**. Verkleinert wurde nur, was ohnehin klein genug war. Über die ganze
Git-Historie zurückverfolgt: die Zeile steht seit der ersten Fassung dieser
Datei, **kein Commit hat sie je durch ein Verkleinern ersetzt.**

⚠ **UND „BITTE EIN KLEINERES FOTO WÄHLEN" IST AM TABLET EIN TOTER RAT.** Die
Auflösung entscheidet die **Kamera-App**; ein `<input type="file"
capture="environment">` kann sie nicht vorgeben — `capture` sagt nur, *welche
Quelle sich öffnet*, nicht *wie groß das Ergebnis wird*. Es gibt keinen Weg,
das Foto klein aufzunehmen. *Wer eine Grenze nennt, die der Nutzer nicht
einhalten KANN, hat einen toten Knopf mit Beschriftung gebaut.*

### ⚠ Und die 5 MB waren nie die Grenze dieser Schnittstelle

Gemessen an der Doku (`platform.claude.com/docs/en/build-with-claude/vision`,
geprüft 2026-09-18), nicht aus dem Gedächtnis:

| | |
|---|---|
| Claude-API, je Bild | **10 MB base64** — und ein zu großes Bild rechnet die API **selbst** herunter |
| 5 MB | gilt auf **Amazon Bedrock und Google Cloud** — Wege, die diese App nicht geht |
| Größte Kanten | 8000×8000 px |

⚠ **UND GEPRÜFT WURDE DIE FALSCHE ZAHL.** Der Riegel las `file.size`, die
Schnittstelle sieht den **base64-String** — und der ist um ein Drittel größer.
Eine 4-MB-Datei ergibt 5,3 MB Nutzlast. *Zwei Zahlen, die niemand
auseinanderhielt.*

### Was jetzt gilt

| | vorher | nachher |
|---|---|---|
| Foto über 5 MB | **abgewiesen**, Toast | **heruntergerechnet und verarbeitet** |
| gemessen wird | `file.size` der Eingabe | der **base64-String der Ausgabe** |
| Deckel | 5 MB (Eingabe) | **4 MB base64** (Ausgabe), mit Nachrechnung |
| Speicher-Riegel | — | **40 MB** Rohdatei, mit der Zahl in der Meldung |
| Weg hinein | `FileReader` → 33-MB-Text → verkleinern | **`createImageBitmap(datei)`** → verkleinern |

**Alles geht durch eine Tür:** `bildFuersNetz()` bzw. `scanBildAufbereiten()`.
Der Deckel gilt für das **Ergebnis**, also wird nachgerechnet statt gehofft —
passt die erste Stufe nicht, geht es über `BILD_NETZ_STUFEN` nach unten
(kleinere Kante **und** härtere Kompression), fail-soft bis zur kleinsten.

⚠ **DER DECKEL IST EIN ARGUMENT, NICHT NUR EINE KONSTANTE.** Bei 1200 px wiegt
die Nutzlast ein Zehntel des Deckels — die Nachrechnung springt im Normalfall
**nie** an, und keine Probe könnte sie von ihrem Fehlen unterscheiden. Mit
einem übergebenen Deckel lässt sie sich einzeln fragen und einzeln
gegenprüfen. *Eine Rechnung, die man nicht einzeln fragen kann, kann man auch
nicht einzeln gegenprüfen.*

### ⚠ Ein zweiter Fund nebenbei: `resizeImage` deckelte nur die BREITE

`Math.min(1,maxW/img.width)` — ein Hochformat-Kamerafoto mit 3000×4000 wurde zu
**1200×1600**: die lange Kante stand bei **1600**, nicht bei 1200. Bei
1000×5000 griff die Rechnung **gar nicht**. Der Nachbar `_compressImgStage1`
hat immer schon `Math.max` genommen — *zwei Funktionen nebeneinander, zwei
Regeln für dieselbe Sache.* Gedeckelt wird jetzt die lange Kante; kleiner wird
ein Bild dadurch nie falsch, nur wirklich so klein wie angegeben.
**Tafel-Evolutions-Klausel: benannt, nicht stillschweigend getauscht.**

### ⚠ Und ein dritter: der Stapel-Weg schickte das ORIGINAL an Mistral

Der **Einzel**-Weg (`triggerScan`) gab die verkleinerte Fassung an die OCR, der
**Stapel**-Weg (`runBatchScan`) das unveränderte `origData`. *Zwei Wege, ein
Dienst, zwei Nutzlasten* — und nirgends stand, warum. Angeglichen an den
Einzel-Weg, dessen Größe sich im Betrieb bewährt hat; ein PDF bleibt
unberührt, dort gibt es keine Kante zu deckeln. Der Wächter **zählt** seitdem
beide Aufruf-Stellen: ein bloßes „enthält `bildFuersNetz`" wäre noch grün,
wenn einer der zwei Anbieter wieder am Verkleinern vorbeigeht.

### ⚠ Vier eigene Fehler, alle in der MESSUNG — keiner im Code

Das ist der Befund dieses Durchgangs, und er gehört so aufgeschrieben: **der
Code stand nach dem ersten Bau; viermal falsch war die Probe.**

| Was | warum es nichts (oder das Falsche) maß |
|---|---|
| „kein Aufruf geht nach draußen" | **verbot das Richtige.** Die App liest bei Sitzungsstart den SBKIM-Briefkasten (`Sage-Protokol/…/SIGNAL.json`) — das ist ihre Aufgabe, kein Befund. Gemessen wird jetzt, dass **kein Bild** an eine KI geht |
| `window.scanData` | **gibt es nicht.** `scanData` ist ein top-level `let` und hängt **nicht** am window-Objekt; die Probe setzte und las eine ANDERE Variable und meldete „verarbeitet ein Foto über 5 MB nicht", während der Code tadellos war. Wortgleich dieselbe Falle wie `window.R` und `window.LANGS` |
| ein Deckel von **60 000 Bytes**, fest hingeschrieben | das gestellte Foto ist reines **Rauschen** — der schlimmste Fall für JPEG — und kommt selbst auf der kleinsten Stufe nicht darunter. Die Probe war ROT, obwohl die Nachrechnung lief. *Eine Zahl in einer Prüfung ist kein Vertrag*; der Deckel wird jetzt aus der Messung **abgeleitet** |
| `new Image().src=''` | **feuert kein `onload`.** Der Gegenprobe-Fall „das Rezeptbild fällt weg" ließ die Probe **hängen**, statt sie rot zu machen: sie starb an „promise was garbage collected", und die rote Zeile trug den Namen des Absturzes statt den der Zusicherung. Jetzt mit `onerror` **und** Frist |

⚠ **UND EINE ZUSICHERUNG WAR BEI NULL TRIVIAL WAHR:** „das Rezeptbild ist
kleiner als die Netz-Fassung" stimmt auch dann, wenn es **gar nicht da** ist.
Ein fehlendes Bild wäre die beste Note gewesen. Verlangt wird jetzt beides.

### ⚠ Das Rauschen im gestellten Foto ist Pflicht

Eine einfarbige Fläche komprimiert auf wenige KB — die Probe hätte den Fall
„über 5 MB" **nie erreicht** und wäre still grün geblieben, ohne etwas gemessen
zu haben. Zwei **Selbst-Riegel** bestehen deshalb darauf, dass das gestellte
Foto wirklich über 5 MB groß und wirklich Hochformat ist. *Ein Fall, der nichts
messen kann, sähe sonst wie eine bestandene Prüfung aus.*

### Benannte Grenzen

- ✅ **Der Sicht-Test IST gefahren — Klaus am 2026-09-18: „Hat
  funktioniert."** Hier stand: *„Der Sicht-Test bleibt bei Klaus. Gemessen
  ist, dass die Nutzlast klein ist und der Weg durchläuft — nicht, wie die
  Erkennung sich an seinem Tablet anfühlt."* Der Satz war richtig, **solange
  ihn niemand gefahren hatte**; das Kamerafoto geht jetzt an seinem Gerät
  durch, mit seiner Kamera.
  ⚠ **Was sein Wort NICHT belegt, bleibt daneben stehen:** wie **gut** die
  Erkennung ausfällt · ob ein Querformat-Foto anders läuft als ein Hochformat ·
  und der **Stapel**-Weg (`runBatchScan`), der an diesem Tag mit angeglichen
  wurde. Er hat gemeldet, was er gemeldet hat — *eine Bestätigung auf mehr
  auszudehnen, als sie trägt, ist dieselbe Sorte Fehler wie eine geratene
  Zahl.*
- **Ein zu großes Bild für die Leinwand des Browsers ist nicht gemessen.**
  Manche Geräte (iOS deckelt bei ~16,7 Megapixeln) geben eine überdimensionierte
  Leinwand **leer** zurück statt mit einem Fehler. Dagegen steht der Weg über
  `createImageBitmap` (die Ziel-Leinwand bleibt klein) — ein Wächter auf den
  leeren Fall steht **nicht** da, weil ein weißes Rezeptblatt von einer leeren
  Leinwand nicht sicher zu unterscheiden ist und ein geratener Schwellwert
  schlimmer wäre als keiner.
- **Für den Anthropic-Aufruf im Stapel steht kein eigener Gegenprobe-Fall** —
  sein Anker lautet je App anders, und ein Fall, der je App anders lautet, ist
  eine zweite Fassung. Gedeckt ist er durch die **Zählung** der zwei
  Aufruf-Stellen.

### Geprüft

```bash
node tests/smoke_kamera_bild.mjs                     # echter Browser, echtes Foto
NUR_ANKER=1 bash tests/gegenprobe_kamera_bild.sh     # tote Anker in Sekunden
bash tests/gegenprobe_kamera_bild.sh                 # Wegwerf-Kopie
```

## 🧽 REINIGUNG VOR DER KI · 🛡 PRÜFUNG AUF KNOPFDRUCK · BILDAUFTRAG (Klaus 2026-10-14)

Klaus: *„Mixarium nicht vergessen, da da auch viel mit KI gearbeitet wird."* Es sind dieselben Wege wie in den
Rezeptbüchern; Klaus' drei Antworten für die Rezeptbücher gelten hier mit.

Vorbild ist Workflow PDF #112/#113 („Erst wenn etwas an eine KI geht, wird gereinigt: Bild-Metadaten und versteckter
Text"). Klaus' drei Antworten für die Rezeptbücher: **„Seiten als Bild"** · **„Prüfen auf Knopfdruck"** ·
**„Bildauftrag einmal anhalten"**. Beide Rezeptbücher und Mein Mixarium tragen dieselbe Fassung.

⚠ **BIS HIERHER GING EIN PDF ROH AN DIE KI** — als `document` an Claude (AI-Scan einzeln und im Stapel, „PDF-Text
auslesen") und als ganze Datei an Mistral OCR — im Text-Import über Mistral OCR (`handleOcrTxtFile`) sogar
PDF **und** Foto als Originaldatei. Samt Text, den man auf der Seite nicht sieht.

- **Seiten als Bild:** `pdfFuersNetz` zeichnet die Seiten mit pdf.js (1400 px breit, höchstens `KI_PDF_SEITEN_MAX` = 10;
  mehr wird beim Senden gesagt), deckt versteckten Text in der Kopie zu (`WFP.Reinigung.versteckt`/`zudecken`: weiß auf weiß,
  unsichtbar gesetzt, blass, winzig, außerhalb der Seite) und nimmt Bild-Metadaten heraus. Claude bekommt Bild-Blöcke,
  Mistral OCR je Seite ein Bild. `pdfSicherSenden` ist die eine Tür für alle drei Wege.
- **Einmal anhalten** (`kiReiniger`, `[data-ki-halt]`): „Ohne ihn senden" / „Abbrechen" — einmal je Sendevorgang, beim
  Stapel einmal für den ganzen Stapel; nach „Abbrechen" geht NICHTS mehr hinaus und nichts wird vermerkt.
- **Der Vermerk** `kiEntfernt` steht am Getränk/Rezept (AI-Scan einzeln über `acceptScan`, Stapel direkt) und auf der Karte
  („🧽 Vor dem Senden an eine KI entfernt", aufklappbar, `[data-ki-entfernt]`).
- **Fotos gehen nie als Original hinaus:** `bildFuersNetz` gab bei einem Dekodier-Fehler die ORIGINALE data-URL zurück
  (samt EXIF/Ort). Jetzt `''`, und jeder Aufrufer bricht ab und sagt es.
- **🛡 Datei prüfen** (Knopf `#scanPruefBtn` im Scan-Bereich, erscheint nach dem Wählen einer Datei): prüft die
  ORIGINALDATEI mit dem Prüfkern des Auslieferungsprüfers (`assets/eingang.js`, `pruefer-anhang.js`, `pruefer-mail.js`,
  `pruefer-formate.js` — byte-1:1 aus Workflow PDF), auf dem Gerät, ohne Netz. Markiert, entfernt nichts; mit „Was jetzt tun"
  und „keine Virenprüfung". Läuft NUR auf Knopfdruck.
- **Bildauftrag:** `_dalleGenImg` fragt vorher `bildAuftragFreigabe` — steht im Auftrag (aus Rezeptname, Zutaten, Schritten)
  eine Anweisung an eine KI (`PrueferMail`, Kennung `KI-ANWEISUNG`), hält es einmal an („Trotzdem senden" / „Abbrechen").
- **pdf.js und die Texterkennung kommen von `/Workflow-PDF/vendor/`** (dieselbe Adresse, wie bei den WorkFlohs) — nicht vom
  CDN: pdf.js startet seinen Worker sonst von einer fremden Herkunft (gemessen: genau daran scheiterte die Probe zuerst).
- ⚠ **Benannte Grenzen:** nur die ersten 10 Seiten gehen an die KI · Text über einem Foto / über sichtbarer Schrift bleibt ·
  schräger Text wird nicht beurteilt · „PDF-Text auslesen" zeigt die Stellen nur im Halt (der Text landet im Eingabefeld,
  an keinem Rezept) · Texte nur Deutsch und Englisch (die übrigen sechs Sprachen zeigen Englisch) · ohne Netz zu
  `/Workflow-PDF/vendor/` geht kein PDF hinaus und die Prüfung meldet „ungeprüft" · lädt `pruefer-mail.js` nicht, hält der
  Bildauftrag nicht an (fail-soft) · der Stapel-Scan hat keinen Prüf-Knopf je Datei.
- Proben `tests/smoke_reinigung.mjs` (identisch in beiden Rezeptbüchern; erfundene PDFs, KI gestellt; braucht den
  Workflow-PDF-Klon, `WFPDF_KLON=…`) · `tests/gegenprobe_reinigung.mjs` (13 Fälle gegen die gebaute `index.html`,
  `NUR_ANKER=1`, `NUR_FALL=…`).
- ⚠ Nicht gemessen: am Tablet, mit echten Rezept-PDFs, mit echter KI.
- **Der vierte Weg — Text-Import über Mistral OCR** (`handleOcrTxtFile`): schickte PDF und Foto als ORIGINALDATEI; jetzt
  PDF als gereinigte Seitenbilder, Foto über `bildFuersNetz`.
- **Kein Bauschritt:** `index.html` ist die byte-gleiche Kopie von `QC_Mixarium_20_04_26.html` (md5 gleich).
- Nachgesehen (Code gelesen, nicht im Browser gefahren): `imgFileIn` (`handleImgSel`) rechnet Fotos über `resizeImage`
  klein und legt sie am Getränk ab — nichts geht an eine KI. `analyzeTxtImport` schickt nur Text. `startImgGenSingle` läuft
  über `_dalleGenImg` und damit über den Bildauftrag-Halt.
- Bestand grün (a5 8, b3 11, bildausschnitt 22, doppelte_namen 3, einstellungen_sprache 50, herkunft 37, kamera_bild 29,
  kategorien 150, ki_bild 64, rollout 14, sbkim_beschreibung rc 0, schluessel_loeschen 29, web_import 31, windowr 7,
  zugangscode 39). ⚠ `smoke_wortkarte` stürzt ab — auch auf dem Stand VOR dieser Änderung (gemessen).
- Gemessen 2026-10-14: `smoke_reinigung` **35 grün · 0 ROT** · Gegenprobe **14 gefangen · 0 durchgerutscht · 0 gestolpert · 0 tote Anker**. SW mixarium-sw-v118.

## 🏷️ Gerätename · netzweite Regeln

Der Gerätename gehört **ins Verbinden-Panel**, hineingehängt vom app-eigenen Glue
— **nie** in eine byte-kopierte Panel-Datei. Jedes Feld trägt
`data-sbkim-geraetename`; der Name geht **nur** an Anzeige und Anmeldung, **nie** an
`generateOwnSpore`. Er ist ein Hinweis, kein Vertrauens-Beweis: immer mit der Kennung
zusammen anzeigen.

Diese und die übrigen netzweiten Regeln — Selbst-Merge-Freibrief, frisch von
`origin/main`, Ton, kein PII, Ehrlichkeit — stehen seit 2026-08-22 **einmal** in
**[`Sage-Protokol/docs/NETZWEIT.md`](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/NETZWEIT.md)** statt wortgleich in bis zu
20 Repos. Verträge: **[`INTERFACES.md`](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/INTERFACES.md)** · die Fallen beim
Abzweigen und Veröffentlichen: **[`LEHREN.md`](https://github.com/lausiklauskn-png/Sage-Protokol/blob/main/docs/LEHREN.md)** · alte Fassung dieser
Datei: [`docs/archiv/CLAUDE-2026-08-22.md`](docs/archiv/CLAUDE-2026-08-22.md).

## 🛡 Prüfliste vor dem KI-Richter (Sage Bau 04.J, 2026-10-14)

`sbkim/04_match.js` ist neu aus dem Kanon kopiert (Sage #1082). Der KI-Richter prüft vor dem Senden die Suchfrage und jede fremde Antwort mit der Prüfliste (`assets/pruefer-mail.js`). Fehlt die Liste, läuft er nicht. Eine Antwort, in der eine Anweisung an eine KI steht, geht nicht an die KI; sie bekommt das Urteil „gefahr“ und das Feld `ausgeschlossen: "ki-anweisung"`. Damit die Liste zu jedem Zeitpunkt da ist, steht sie in der SBKIM-Kette direkt nach 04, unter derselben Adresse `?v=2` wie beim Bildauftrag. Gemessen im Browser: nach dem Laden steht `SbkimMatch._meta.prueflisteGeladen === true`. In einer Kopie ohne diese Zeile steht dort `false`. Das Tablet ist nicht gemessen.

### 📐 Seitenbilder mit 300 dpi (Klaus 2026-10-14: „Die Qualität muss 100 % stimmen")

`pdfFuersNetz` zeichnet jede Seite jetzt mit **300 dpi**, berechnet aus der echten Seitengröße (A4 → 2480 × 3508); die lange Kante ist auf 5000 px gedeckelt. Gespeichert wird als JPEG mit 92 %.
Bisher waren es 1400 px Breite bei 85 %. Gemessen in Sage mit Tesseract an 20 kleinen, blassen Zeilen: **9 falsch → 0**.
Liegt ein Seitenbild über 4 MB base64, wird es zuerst härter gepackt und erst danach kleiner gezeichnet (`_kiSeiteJpeg`).
Jedes `getDocument` läuft mit `isEvalSupported:false` (CVE-2024-4367).

⚠ Die Claude-Schnittstelle verkleinert große Bilder selbst (ab etwa 1568 px lange Kante); den vollen Gewinn hat Mistral OCR.

Proben:
- `smoke_reinigung`: 300 dpi gemessen, kein eval.
- Gegenprobe `NUR_FALL="QUALITÄT"`: 2 gefangen.

Am Tablet nicht gemessen.

## 🪪 DIE MANIFEST-`id` WIRD VON DER HAUPTADRESSE AUS GERECHNET (Klaus 2026-10-18)

Klaus: Installieren über das Chrome-Menü endet mit „App konnte nicht geöffnet werden",
der Knopf in der App klappt. Gefunden über die Test-Apps `installtest/` und
`installtest-mix/` (am 2026-10-18 nach getaner Arbeit wieder entfernt, Klaus: „Ja") und ein Bild von **chrome://webapks** vom Tablet:

| App | Manifest Id laut Chrome |
|---|---|
| Sage-Pinnwand (`"id": "./"`) | `https://lausiklauskn-png.github.io/` |
| Mini-Mixarium (`"id": "./index.html"`) | `https://lausiklauskn-png.github.io/index.html` |

⚠ **Chrome rechnet `id` vom URSPRUNG aus, nicht vom Ordner der App.** Aus `"./"` wird
für jede App auf `lausiklauskn-png.github.io` dieselbe Kennung. Chrome hält solche Apps
für **eine** App: das Menü sagt „Diese App wurde bereits installiert", und das Öffnen
scheitert.

⚠ **UND ICH HABE MIXARIUM AM SELBEN TAG IN GENAU DIESE FALLE GESETZT** (PR #259,
`"id": "./index.html"` → `/index.html`, dieselbe Kennung wie Mein Rezeptbuch und Muttis
Rezeptbuch). Meine Messung damals rechnete `new URL(id, start_url)` und war damit falsch.
Jetzt: **`"id": "/Mein-Mixarium/index.html"`** — das ist die Kennung, die Mixarium vor
#259 ohne `id` hatte, eine ältere Installation bleibt also dieselbe App.

**Regel:** `id` immer als absoluter Pfad mit dem eigenen Ordner (`/Mein-Mixarium/…`).
`node tests/smoke_manifest_id.mjs` rechnet wie Chrome und prüft jedes Manifest im Depot
(Kennung im eigenen Ordner, keine doppelt). Gegenprobe von Hand: mit `./index.html` rot.
Gegengemessen mit Chromium (`Page.getAppId`).

Gemessen 2026-10-18 in den anderen Repos (nur gelesen, dort nichts geändert):
`"./"` in Workflow-PDF, Workflow-Calculate, Workflow-Needs, Mein-In-and-Out-Book, Kimboard,
Kimseek, Family-Projekt.de-Video, Sage-Protokol/pinnwand, Sage-Protokol/such-tool,
SB-KIMTool-Point/such-tool · `"./index.html"` in Mein-Rezeptbuch und Muttis-Rezeptbuch.
Richtig: Sage-Protokol, SB-KIMTool-Point, Mein-Tresor, Jasons-Tresor.
✅ **Am Tablet bestätigt (Klaus 2026-10-18):** Installieren über das Chrome-Menü klappt
„einwandfrei“ — erst Chromes Fenster (App installieren / Verknüpfung), danach die
Installationsbitte der App. Vorher stand hier: *„Am Tablet nach der Reparatur noch nicht
gemessen."*

**Warum der Knopf in der App immer ging und das Menü nicht** (aus Klaus' Messungen
abgeleitet, nicht aus einer Chrome-Doku): der Knopf (`beforeinstallprompt`) fragt, ob für
die **Adresse** schon eine App installiert ist; das neue Menü-Fenster fragt nach der
**Kennung** — und fand unter `…github.io/` bzw. `…github.io/index.html` eine fremde App.
chrome://webapks am Tablet: 10 installierte Apps mit `…github.io/`, 2 mit `…/index.html`.
Eine schon installierte App übernimmt eine geänderte `id` nicht — einmal neu installieren.

## 📲 Installieren in den Einstellungen — wie in Mein Rezeptbuch (Klaus 2026-10-18)

Klaus: *„Den Installieren-Button überall fest einbauen … so wie bei meinem Rezeptbuch, der auch in den Einstellungen
auftaucht … Sobald die Installation stattgefunden hat … verschwindet der Installations-Button."*

Bis hierher erschien `#pwaBar` nur nach `beforeinstallprompt` (dazu einmalig ein „Anleitung"-Link auf `invite-v5.html`,
gesteuert über `mxInstGuide9`). Übernommen ist die Fassung aus Mein Rezeptbuch (`pwaLaeuftAlsApp`, `pwaRefresh`,
`triggerPWA` mit Anleitung, Schlüssel `pwaDone`/`pwaHow`/`pwaHowIos`/`pwaHowBtn`/`pwaInstalled` in allen 8 Sprachen):
die Leiste steht immer oben in den Einstellungen; als App ist der Knopf weg („✅ Läuft als installierte App"). Der
einmalige Anleitung-Link ist dafür entfallen. SW `mixarium-sw-v133`.
⚠ Die Leiste steht OBEN in den Einstellungen wie im Vorbild, nicht als letztes Element.
Gemessen (Playwright, Seite unter `/Mein-Mixarium/`): Knopf sichtbar · als App weg · Tipp ohne Angebot zeigt die
Anleitung · keine Installierbarkeits-Fehler, AppId `/Mein-Mixarium/index.html` · 360 px ohne Querlaufen.
`md5sum` von `index.html` und QC-Datei gleich. ⚠ Am Tablet nicht gemessen.

## ⬇ Installieren auch oben in der Kopfleiste (Klaus 2026-10-18)

Klaus: *„da, wo der Installationsbutton in den Einstellungen zu finden ist, vermutet keiner, dass er die App
installieren kann … setze den Installationsbutton oben in die Navi-Leiste zusätzlich."* Gleiche Fassung wie in den
Rezeptbüchern: `#pwaKopfBtn` als erster Knopf in `.hbtns` (bis 479 px nur ⬇, Name aus `T('pwaBtn')`), **immer** da,
solange die App nicht installiert läuft; weg als App (CSS `display-mode` + `pwaKopfRefresh()` in `pwaRefresh`) und nach
`appinstalled`. Tipp = `triggerPWA`; ohne Angebot steht `pwaHow`/`pwaHowIos` als `#pwaKopfHilfe` dunkel auf weiß unter
der Kopfleiste (Kontrast 17,4). Bis 359 px weicht die Versions-Pille (nur im Browser), 📬 bekommt dann 7 px Rand für
seinen Zähler. SW `mixarium-sw-v134`. `md5sum` von `index.html` und QC-Datei gleich.
Gemessen (Playwright, `/Mein-Mixarium/`): sichtbar bei 320 · 360 · 412 · 1280 px ohne Angebot · kein Querlaufen,
Kopfhöhe 30 px unverändert · standalone beide Knöpfe weg · nach `appinstalled` weg · mit Angebot `prompt()` · keine
Installierbarkeits-Fehler. ⚠ Am Tablet nicht gemessen.

## 📐 Gerade ziehen & verbessern (Klaus 2026-11-28, wie Mein Rezeptbuch 0.20.0)

„Bild bearbeiten“ → „Bild anpassen“ → **Gerade ziehen & verbessern** (`zs-blatt`), auch aus der Meldung nach „Bild gespeichert.“
Reiter **Ecken** (vier Punkte von selbst auf das Blatt, ziehen, „Ecken finden“, „Ganzes Bild“, „Drehen“) und **Ergebnis**
(gerade gezogen; Helligkeit, Kontrast, Farbe ±40, Schärfe). Ohne Modell, ohne Netz.
- Rechnung und Fenster aus dem Kern **0.34.0** (`kern/oberflaeche/blatt.mjs`, `blatt-fenster.mjs`, Pin `d60be4b`); das Fenster hat einen
  eigenen Ort (`#bt-ort`), den `zeichne()` nicht anfasst. PWA **10.0.0-vor49**.
- ⚠ **Die Meldung lag unter „Bild anpassen“** (Ebene 40/70 gegen 85) und am Handy unter der fliegenden Leiste – „Bild gespeichert.“
  war dort nie zu sehen. Gefunden von der Probe, nicht vom Hinsehen. Jetzt `.mx .mxtoast{z-index:90}`.
- Proben: `tests/smoke_neu_blatt.mjs` (25 grün; Gegenprobe von Hand: Knopf weg, Meldung darunter, Angebot weg, Rückgängig ohne altes
  Bild – jeder Fall rot) · `smoke_neu_pwa` zählt das neue Werkzeug mit (101) · `npm test` 182/0. ⚠ Am Tablet nicht gemessen.
- Die alte App (`index.html` / QC) ist nicht angefasst, `md5sum` beider gleich.
- **Nach dem Foto-Scan gleich ein KI-Bild (Klaus 28.11., vor50):** wird ein gescanntes Getränk gespeichert (`Z.fenster.ausScan`), bietet die
  Meldung „KI-Bild erzeugen“ an; ohne OpenAI-Schlüssel „Schlüssel eintragen“ → Schlüsselfenster → `bildErzeugen` macht gleich weiter
  (hier wie bisher ohne Kostenfrage). `smoke_neu_scan` 60 grün (ohne die Markierung 4 ROT). ⚠ Nebenbei: in Abschnitt 4b stand die
  Doppel-Frage offen, das Getränk wurde gar nicht gespeichert, und „kein Vermerk“ war blind grün – die Probe beantwortet sie jetzt.


## 🎙 Spracherkennung auf dem Gerät (Whisper) neben Google (Klaus 30.11.2026, wie Mein Rezeptbuch 0.21.0)

Einstellungen → **Spracherkennung** (vor „Aufräumen“): Wahl Google oder „Auf dem Gerät“ (erst wählbar, wenn eine Stufe geladen ist), Stufen
Klein/Mittel/Groß, Testfeld mit Bar-Sätzen (`art: 'bar'`), Sprachwahl, „Anderer Satz“, „Eigener Satz“; nur gemessene Werte. PWA **10.0.0-vor52**.
- Kern **0.35.0** per Pin (`eeb0a6f`), App `neu/spracherkennung.mjs` (eigener Kurzname `L` über `text`, sonst findet `tools/sprach-schluessel.mjs`
  die Texte nicht). Mikrofon-Knopf über `SR.moeglich()`, Diktat bekommt `SR.diktatWahl(code)`.
- Android: `paket/android/nachbessern.mjs` setzt RECORD_AUDIO und MODIFY_AUDIO_SETTINGS (Probe `tests/getraenke/paket-android-mikrofon.test.mjs`).
- Proben: `tests/smoke_neu_spracherkennung.mjs` (Kontrast jeder Textzeile in allen Farben × hell/dunkel × hoher Kontrast; mit echtem
  Whisper, wenn `TRANSFORMERS_NPM`, `WHISPER_ABLAGE`, `AUFNAHME` gesetzt) · Gegenprobe `tests/gegenprobe_neu_spracherkennung.py`.
- **Kontrast der Knöpfe (Klaus 30.11.: „der Kontrast muss lesbar sein“):** gefüllte Knöpfe und gedrückte Chips lagen in **Dunkelbraun** bei 4,08:1
  und in **Kräftig hell** bei 3,42:1. Beide haben seitdem einen eigenen Verlauf (`.mx[data-palette=…]` am Ende von `app.css`; `kernStil` setzt
  `data-palette`). ⚠ Nicht `data-farbe`: so heißen schon die Knöpfe der Farbwahl, und `smoke_neu_pwa` klickte dann auf den Rahmen.
  Schwächster Knopf jetzt 5,5:1; `smoke_neu_spracherkennung` ist rot, sobald ein gewöhnlicher Knopf der App unter 4,5:1 fällt.
  ⚠ Am Tablet nicht gemessen. Die alte App (`index.html` / QC) ist nicht angefasst.
- ⚠ Gefunden von der Probe: `melde()` zeichnet die ganze Seite neu – das Diktat schrieb danach in ein ersetztes Suchfeld. Der Hinweis
  „Erkenne auf dem Gerät …“ geht deshalb über `meldeLeise` (ohne Neuzeichnen).
- Gemessen 30.11.2026 (Testbrowser, wasm): Probe **31 grün · 0 ROT** mit Whisper Klein (russischer Satz 70 %, 7,5 s), ohne Modell 21 grün;
  Gegenprobe **8 gefangen · 0 durchgerutscht · 0 tote Anker**; `npm test` 184 grün; Sprach-Schlüssel 0 fehlen.

## 🗂 Gemeinsame Ablage der Sprachmodelle · Testfeld nacheinander · „Modell arbeitet“ (Klaus 01.12.2026, PWA 10.0.0-vor53, Kern 0.36.0-Vorlauf)

Nach Klaus' Messung am Tab S6 (Brief Familienakte `docs/BRIEF_SITZUNG_2026-12-01_WHISPER-ALLE-PRO-APPS.md`):
- **Testfeld misst nacheinander:** zuerst die oben gewählte Erkennung (ab Werk Google), dann die andere; denselben Satz zweimal sprechen.
  Vorher liefen Google und die Aufnahme gleichzeitig; unter Android hat das Mikrofon nur einer, Google bekam es nie.
- **Trefferquote nach Vorkommen** (Kern `trefferquote`): Klaus' Satz „Im Metten saft Sirup …“ ergibt jetzt 56 % statt 0 %.
- **Drehende Punkte mit laufender Zeit** (`denkt(anker, text)` in `neu/app.mjs`) an jedem Mikrofon-Feld, im Testfeld und bei der
  Sinn-Suche: „Modell lädt … 12 s“, „Modell erkennt …“, „Modell sucht …“. Ohne Neuzeichnen, der Takt hängt sich nach `zeichne()` wieder an.
- **Mikrofon-Erlaubnis vorab** über das Plugin; geht die App dabei zu, macht sie nach dem Start dort weiter (`mxsrweiter9m`).
- **Gemeinsame Ablage** (Kern `oberflaeche/modellablage.mjs`, Android `paket/android/ModellAblagePlugin.java.vorlage`): „Ablage wählen“
  in der Gruppe Spracherkennung (nur APK), Ordner `Whisper-Sprachmodelle/` und `Bedeutungsmodelle/` mit `LIESMICH.txt`, Prüfung vor
  jedem Download, Laden in `.laedt-<App>` und Umbenennen nach der Prüfsumme, Umzug aus dem App-Speicher, Mülleimer fragt nach anderen Apps.
  Lesen über `https://localhost/_modellablage/…` (Datenstrom, `useBrowserCache` aus), Schreiben über den WebMessageListener `MxAblageSchreiben`.
- ⚠ **Kern-Vorlauf:** `kern/oberflaeche/spracherkennung.mjs` und `modellablage.mjs` sind hier geändert (KERN-PIN.json `vorlauf`).
  Zurück in den Küchen-Kern von Mein Rezeptbuch, dann neu pinnen.
- ⚠ **Benannte Grenzen:** Windows-Ablage nicht gebaut · Modul 03 (transformers.js 2.17.2) legt das Bedeutungsmodell beim Lesen aus dem
  Ordner vermutlich zusätzlich in den Browser-Speicher (Flag dort nicht setzbar), nicht gemessen · der Weg des Bedeutungsmodells in die
  Ablage ist nicht im Browser gefahren · das Plugin ist nur von Gradle in der CI übersetzt, nicht am Tablet gemessen.
- Proben: `tests/getraenke/modellablage.test.mjs` (9, u. a. zwei Apps gleichzeitig, Umzug, falsche Prüfsumme) ·
  `tests/smoke_neu_modellablage.mjs` (35 grün, echtes Whisper Klein aus dem gestellten Ordner; `TRANSFORMERS_NPM`, `WHISPER_KLEIN`).
  Gegenproben von Hand: Wettlauf-Prüfung weg → rot (erst nach einem neuen Fall, der alte lief im Gleichschritt und war blind) ·
  App-Speicher vor der Prüfung geräumt → rot · `useBrowserCache` an → rot.
- **Nachtrag 30.11. abends (vor54–57), nach Klaus' Tests am Tab S6:**
  - Testfeld mit zwei Knöpfen „Google“ und „Whisper“; jeder hört bis „Fertig“. Google läuft über denselben Weg wie das Diktat in der Suche (`diktiere`, Dauer-Modus).
  - Ergebnisse als Karten mit voller Textbreite.
  - Trefferquote gleicht Zahlwörter und Einheiten an (de/en): Klaus' Sätze 67 % → 87 % bei Google, 73 % → 87 % bei Mittel.
  - **Whisper rechnet im Hintergrund** (Web Worker im Kern, Rückfall auf den Ablauf der Seite).
  - Die APK setzt auf der Hauptseite COOP same-origin und COEP credentialless (Plugin), damit onnxruntime mehrere Kerne nimmt.
  - Gemessen im Testbrowser mit 4 Kernen und Klein: 4,0–4,5 s → 1,5–2,3 s. Die Karte im Testfeld nennt die Kerne, die wirklich gerechnet haben.
  - ⚠ Am Tab S6 nicht gemessen: ob die WebView Isolation und Arbeiter-Abrufe nach `/_modellablage/` mitmacht. Geht der Arbeiter nicht, rechnet es wie vorher.
  - Gegenprobe: Arbeiter aus → 2 ROT. Der Zähler-Wächter maß zuerst beim Laden und war dort blind; jetzt misst er beim Rechnen.

## 🗂 Whisper und gemeinsame Ablage (Nachtsitzung 01.12.2026, PWA 10.0.0-vor60)

- Kern 0.36.0 jetzt per Pin aus Mein-Rezeptbuch@main (`3ec16d6`, `tools/kern-nachziehen.mjs`), `KERN-PIN.json` ohne `vorlauf`.
- Vor „Ablage wählen“ steht (nur solange keine Ablage gewählt ist): „Lege einen Ordner „KI-Modelle“ an und wähle ihn. Alle Apps wählen denselben.“
  Wortgleich in Mein Rezeptbuch 0.22.0, das seit derselben Nacht dieselbe Gruppe, Ablage und dasselbe Testfeld hat.
- Proben: `smoke_neu_modellablage` 53 grün (Gegenprobe ohne den Satz 1 ROT) · `npm test` 196 grün · `smoke_neu_spracherkennung` 22 grün.
  `md5sum` von `index.html` und QC-Datei gleich (alte App nicht angefasst). ⚠ Am Tablet nicht gemessen.

## 🚩 Update-Fähnchen in der Android-App (Klaus 01.12.2026, PWA 10.0.0-vor61, Kern 0.37.0)

Wie Mein Rezeptbuch 0.22.1: Kern `oberflaeche/update-fahne.mjs` in der Pro-Zeile (Schild „Update X.Y.Z“, Tipp lädt; Tipp auf die Fassung prüft laut, ohne
Plugin wie bisher die Release-Seite). Android-Teil byte-gleich mit dem Rezeptbuch: `paket/android/update/` (Pin Datei-Organizer, nur `update-nachziehen.mjs`),
`nachbessern.mjs` Schritt 7, Ziel `paket/android/update-ziel.json` (Server-Ordner `mixarium`), Job `update-server` in `veroeffentlichen.yml` (nur mit „ja“,
ohne Schlüssel übersprungen). **Wartet auf Klaus:** öffentlicher Schlüssel in `update-ziel.json`, Server-Ordner, `UPDATE_SIGNING_KEY`/`UPDATE_UPLOAD_KEY`
(Umgebung `android-production`). Proben `npm test` 198/0, Browser mit gestellter Brücke. ⚠ Gradle nicht gelaufen, am Gerät ungeprüft. Alte App (`index.html`/QC) nicht angefasst.

## 📷 Getränk per QR-Code teilen und empfangen (Klaus 07.12.2026, PWA 10.0.0-vor62, Kern 0.38.0 wie Mein Rezeptbuch 0.23.0)

Klaus' Test mit der APK: Der QR-Code trug `https://localhost/…`, das scannende Handy öffnete sich selbst, „nichts passierte“.
- Der Code trägt im Paket die öffentliche Adresse aus `ausgaben/<ausgabe>/ausgabe.json` → `teilen.webAdresse` (`teilBasis`, `ausgabeLaden()`).
- **Empfangsfenster** (`empfangen`, `#empfang`, `Z.fenster.fest`): „Ins Buch übernehmen“ / „Erst ansehen“ / „Nein, danke“. Es schließt nicht
  durch einen Tipp daneben, ×, Esc oder Zurück. **Ein leeres Gerät beginnt nur mit dem geteilten Getränk**; „Nein, danke“ gibt den gewöhnlichen Start.
- Ein Teil-Link im geteilten Text (share_target) ist ein Getränk, keine Webseite. Im Android-Browser steht „In meiner App öffnen“
  (Schema `meinmixarium`, `nachbessern.mjs` Schritt 8). Fehlt die App, gibt es den Hinweis über `?keine-app`.
- Proben:
  - `tests/smoke_neu_teilen.mjs`: 19 grün. Gegenprobe: 5 Sabotagen (localhost, Tipp daneben, Esc, Startgetränke, Teilen-Text), alle rot.
  - `tests/getraenke/paket-android-teilen.test.mjs`.
  - `smoke_neu_menue` 62 grün.
  - Die alte App ist nicht angefasst, `md5sum` von `index.html` und QC-Datei ist gleich.
- ⚠ **Benannte Grenzen:**
  - Am Gerät nicht gemessen, Gradle nicht gelaufen.
  - Voll- und Store-Fassung teilen das Schema.
  - Eine installierte APK kennt das Schema erst nach dem Neubau.

## 📱 App-Zeichen der APK: Zeichnung mittig, so groß wie die runde Maske erlaubt (Klaus 07.12.2026)

Klaus: *„Vergrößere … die Strichgrafiken. Maximum“* und *„Es darf nicht über den Rand schauen … in keiner Größe.“*
`paket/zeichen/mixarium-voll|store/icon-foreground.png` ist neu aus `icons/quelle/mixarium-pwa-transparent.png` gerechnet: mittig
auf dem kleinsten umschließenden Kreis der Zeichnung (vorher 27 px zu tief, sie stieß unten an die runde Maske), Radius 328 von 1024
(runde Maske 72 dp = 341). Gegenüber vorher etwa 4 % größer. Mehr geht ohne Anschnitt in der runden Maske nicht.
- Mein Rezeptbuch bleibt unverändert: seine Zeichnung reicht schon bis 339 px, die runde Maske schneidet bei 341 px.
- ⚠ Benannte Grenzen: wirkt erst mit der nächsten APK · am Gerät nicht gemessen · Androids garantierte Zone (66 dp = 313 px) ist
  schmaler; ein Startbildschirm, der so eng schneidet, schnitt auch vorher schon an. Die alte App (`index.html`/QC) ist nicht angefasst.

## 💾 Dateien in der APK: speichern, teilen, „Öffnen mit“ (Klaus 07.12.2026, PWA 10.0.0-vor63, Kern 0.39.0 wie Mein Rezeptbuch 0.24.0)

In der APK meldete „Sicherung gespeichert (Ordner „Downloads“)“, ohne dass eine Datei lag (die WebView lädt nichts über `<a download>`, kein
`navigator.share`); eine .json aus WhatsApp war in der Dateiwahl grau.
- Kern `oberflaeche/dateiausgabe.mjs` per Pin; Plugin **AppDatei** (`paket/android/AppDateiPlugin.java.vorlage`, `nachbessern.mjs` Schritt 9,
  beide byte-gleich mit dem Rezeptbuch): Speichern-Dialog von Android, Teilen-Menü, „Öffnen mit“/„Teilen“ für application/json.
- `dateiGeben`/`dateiTeilenGeben` in `neu/app.mjs` (Sicherung, Sicherung teilen, Getränkebuch). In der APK „Gespeichert: <Datei>“, ohne Wahl
  „Nicht gespeichert“. `#datei` ohne accept. „Öffnen mit“ → `dateiGewaehlt` (Hinzufügen/Ersetzen).
- Proben: `tests/smoke_neu_datei.mjs` 14 grün (APK nachgestellt), `tests/getraenke/paket-android-teilen.test.mjs`. Gradle: im Rezeptbuch gebaut (grün).
- ⚠ Am Gerät nicht gemessen · eine ältere APK meldet „Speichern ging nicht“ · eine Datei, die Android als octet-stream anbietet, zeigt die App unter
  „Öffnen mit“ nicht (dann „Datei einspielen“). Alte App (`index.html`/QC) nicht angefasst, md5 gleich.

## 🪟 Dateien in der Windows-Fassung (Klaus 07.12.2026, PWA 10.0.0-vor64, Kern 0.40.0 wie Mein Rezeptbuch 0.24.1)

In der Hülle meldete „Sicherung gespeichert (Ordner „Downloads“)“ auch nach „Abbrechen“ im Dialog „Speichern unter“, und eine .json ließ sich
nicht mit der App öffnen. `paket/windows/haupt.cjs`, `pfad.cjs` und `builder.vorlage.json` sind byte-gleich mit dem Rezeptbuch:
Ergebnis des Speicherns über das Ereignis `appdateigespeichert`, „Öffnen mit“ über die Befehlszeile (auch an ein offenes Fenster) unter
`app://paket/_eingang`, `fileAssociations` für .json. Weiterhin keine Brücke. Kern per Pin, in der App nichts geändert.
- Proben: `tests/getraenke/paket-windows-dateien.test.mjs` · `tests/smoke_windows_datei.mjs` (echte Hülle, `ELECTRON=<pfad> xvfb-run -a node …`,
  12 grün; Gegenprobe „Kern wartet nicht“ rot mit der alten Meldung).
- ⚠ Unter Windows nicht gemessen · erst ein neu gebauter Installer kennt die Dateizuordnung · kein Teilen unter Windows. Alte App nicht angefasst, md5 gleich.

## 🪧 Erste Schritte und „🎁 Getränke holen“ (Klaus 07.12.2026, PWA 10.0.0-vor65, wie Mein Rezeptbuch 0.25.0)

Leiste `#erste` oben auf dem Start, mit diesen Knöpfen: 🎁 Geschenk mit Bildern (13 Getränke & Fingerfood) · Beispiele behalten · Mehr Getränke holen ·
Sicherung einspielen · Leer anfangen bzw. Selbst anfangen. × blendet aus (`E.erste = 'weg'`). Zurück über Einstellungen → **Getränke holen** → „Erste
Schritte zeigen“. „Beispiele behalten“ setzt die Marke auf `beispielWar`. In APK und Windows kommt der Katalog zuerst von der öffentlichen Adresse,
ohne Netz aus dem Paket. Jedes Paket wird an seiner Prüfsumme geprüft. Probe `tests/smoke_neu_erste.mjs` (18 grün, Gegenprobe 6 Sabotagen, alle rot).
⚠ Am Gerät nicht gemessen. Die alte App ist nicht angefasst, md5 von `index.html` und QC-Datei ist gleich.

## 🎁 Erster Start mit dem Geschenk, Bilder im Leerlauf · 📦 mehrere Getränke per QR-Code (Klaus 07.12.2026, PWA 10.0.0-vor66, Kern 0.41.0)

Klaus: *„Das Starten der App darf durch die großen Bilder nicht behindert werden. Die Bilder sollen dann Stück für Stück nach hinten geladen
werden. Das Starten der App soll mit kleinen Vorschaubildern beginnen … Ganz besonders wichtig, weil wir gerade sehr gute Werte in Lighthouse hatten.“*
- **Erster Start = das Geschenk mit Bildern** (13 Getränke & Fingerfood), nicht mehr das Startpaket ohne Bilder. Geladen wird
  `neu/start-getraenke.json` (28 KB, gepackt 11 KB: Texte + 32-px-Vorschau + `bildNach`), **nie** das 2,2-MB-Paket. Die Getränke tragen die
  Marke `getraenke-und-fingerfood-aus-dem-rezeptbuch`; „🎁 Geschenk mit Bildern“ steht dann nicht mehr in „Erste Schritte“.
- **Scharfe Bilder** (`neu/start-bilder/<uid>.webp`, 1,6 MB, byte-gleich aus dem Geschenk) holt `bilderNachladen` nach dem ersten Tipp oder
  frühestens 5 s nach dem Start, je Bild erst im Leerlauf (`requestIdleCallback`), eins nach dem anderen, `priority: 'low'`. Getauscht wird
  an Ort und Stelle; die Kachel hat feste Maße (CLS 0). Bis dahin ist die Vorschau weich gezeichnet (`img.foto.vorschau`). Ohne Netz bleibt
  die Vorschau; der nächste Start macht weiter. Der Prüfwert eines unveränderten Beispiels wandert mit (sonst gälte es als „verändert“).
- **Ändert sich das Geschenk: `python3 tools/start-getraenke.py`.** `tests/getraenke/start-getraenke.test.mjs` wird sonst rot.
- ⚠ **Der frühe Abruf aus `index.html` (wie im Rezeptbuch) ist mit Absicht NICHT drin.** Gemessen: Handy-LCP +180 ms (Median 5,43 s gegen
  5,25 s), weil die Datei den Modulen im Weg stand. Das LCP-Element ist hier die Überschrift „Was mixen wir heute?“, keine Karte.
- **Mehrere Getränke per QR-Code:** Einstellungen → Sichern → „Mehrere Getränke per QR-Code“ (`paketQrFenster`), wie Mein Rezeptbuch 0.26.0
  (Kern `teilen/qr.mjs`, `#paket=`). Laufend „n Getränke · x % eines QR-Codes“; passt es nicht: kein Code, nur der Satz, Knopf aus, auch ein
  erzwungener Tipp zeigt keinen Code. Empfang `empfangenPaket` (fest, „Alle ins Buch übernehmen“ / „Nein, danke“; leeres Gerät beginnt nur mit
  dem Paket). Das Paket folgt der **angezeigten** Reihenfolge; das Fenster zeichnet sich aus `PQ` (Getter), damit ein Neuzeichnen die Haken behält.
- **Lighthouse** (family-project `tools/lh-messen.mjs`, Caddy-Nachbau mit gzip, ohne Cache-Kopfzeilen, Seite `/Mein-Mixarium/neu/index.html`, je 5 Läufe,
  Median; vorher = `origin/main` 5dcfae7, vorher und nachher nacheinander im selben Container):

  | | Leistung | LCP | CLS | TBT | Bytes |
  |---|---|---|---|---|---|
  | Handy vorher | 81 | 5273 ms | 0 | 53 ms | 535 KiB |
  | Handy nachher | 81 | 5280 ms | 0 | 55 ms | 548 KiB |
  | Computer vorher | 98 | 1085 ms | 0 | 0 ms | 535 KiB |
  | Computer nachher | 98 | 1099 ms | 0 | 0 ms | 548 KiB |

  Barrierefreiheit 99 → 100. Kein scharfes Bild und nicht das 2,2-MB-Paket im Bericht. Mit dem frühen Abruf aus `index.html` (erste Fassung)
  stand das Handy bei LCP 5429 ms (3 Läufe) – das war der Befund, behoben vor dem Merge.
- Proben: `smoke_neu_start_bilder` 21 grün · `smoke_neu_paket_qr` 26 grün · `tests/getraenke/start-getraenke.test.mjs` 4 (Gegenprobe von Hand:
  Bild fehlt, volles Bild statt Vorschau, Geschenk geändert – je rot) · `smoke_neu_erste` 19 grün (das Geschenk wird jetzt leer begonnen
  geprüft) · `smoke_neu_pwa` 101 grün (13 statt 7 Startgetränke, eine Zeile mehr unter Sichern) · Gegenprobe `tests/gegenprobe_neu_start_paket.py` (Wegwerf-Kopie) **18 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker**.
  ⚠ Auf `main` schon vorher rot und unverändert: `smoke_neu_ansicht` (2), `smoke_neu_ordner` (1), `smoke_neu_scan` (2, ohne Workflow-PDF-Klon).
- ⚠ Benannte Grenzen: am Gerät nicht gemessen · die APK trägt die Startbilder zusätzlich zum Geschenk (+1,6 MB) · Lighthouse misst den Start,
  nicht das Nachladen danach. Die alte App (`index.html` / QC) ist nicht angefasst, md5 gleich.

## 🩹 Sicherung in der APK kam mit 0 KB an (Klaus 07.12.2026, PWA 10.0.0-vor67)

Wie Mein Rezeptbuch 0.26.1: `paket/android/AppDateiPlugin.java.vorlage` byte-gleich übernommen. Die Bytes liegen vor dem Speichern-Dialog in `cache/speichern/`, `b64` verlässt den offenen Aufruf (das Sicherungs-Bundle der Activity fasst nur ~1 MB), eine leere Datei wird bei einem Fehler gelöscht. Probe `tests/getraenke/paket-android-teilen.test.mjs`. ⚠ Nicht am Gerät gemessen. Alte App nicht angefasst.

## 📱 App-Zeichen neu, mit Abstand zum Rand (Klaus 07.12.2026, PWA 10.0.0-vor68)

Klaus: „nicht ganz so groß … gefährlich nah am Rand“. Ersetzt den Abschnitt „Zeichnung mittig, so groß wie die runde Maske erlaubt“ (Radius 328): `paket/zeichen/mixarium-voll|store/` neu aus `tools/zeichen-bauen.py` (byte-gleich mit Mein Rezeptbuch). Vordergrund aus `icons/quelle/mixarium-pwa-transparent.png`, Umkreis 300 px von 341 (88 %), Hintergrund unverändert, Einzelbild abgerundet ohne Rand, Zeichnung 76 % der Kante. ⚠ Am Gerät nicht gesehen. Alte App nicht angefasst.

**Nachtrag 08.12.2026 (Klaus, Foto vom Tab S6): zu klein.** Gemessen 386×506 von 1024 (49 % der Kante). `tools/zeichen-bauen.py` (bytegleich mit
Mein Rezeptbuch) setzt jetzt nach dem **Rahmen**: längere Seite 56 % der Kante (573 px, Umkreis 340 von 341). Klaus' Wahl B aus der Vorschau
(63 % lief in der Squircle-Maske an den Rand). Nur `icon-foreground.png` in `mixarium-voll|store` neu; Hintergrund, Einzelbild und Striche
unverändert. Probe `tests/getraenke/paket-zeichen-mass.test.mjs` (56 % ± 1,5 %); Gegenprobe von Hand: altes Bild (49,4 %) rot.
⚠ Am Gerät nicht gesehen; wirkt erst mit der neuen APK bzw. dem neuen Installer. Alte App nicht angefasst.

## 🗄 Gemeinsamer Tresor-Ordner (Klaus 07.12.2026, PWA 10.0.0-vor69, Kern 0.42.0 wie Mein Rezeptbuch 0.27.0)

Klaus: *„Die Sicherungen können als JSON gemacht werden, aber das Backup der App, und das soll alles im Prinzip alles an einem Ort sein.
Auch von meinem Mixarium.“* Vorher landete jede Sicherung im Download-Ordner (Browser), in der APK fragte Android jedes Mal, unter Windows „Speichern unter“.
- Einstellungen → Sichern → **Tresor-Ordner wählen**, davor der Satz aus dem Kern (`SATZ`, wortgleich wie im Rezeptbuch): „Lege einen Ordner „Tresor“
  an und wähle ihn. Alle Apps wählen denselben.“ Darin `Mein Mixarium/Sicherungen/` und `Mein Mixarium/Getränke/`, neben `Mein Rezeptbuch/…`.
  Der Tresor im Gerät (`kern/speicher/tresor.mjs`) bleibt unverändert. Merker in `E` (`E.tresorOrdner`, `E.tresorOrdnerAuto = { tag, pruef }`).
- **Komplett-Sicherung** im Format der App (`sicherungText`, Fassung 10, ohne KI-Schlüssel): „Sicherung in den Tresor-Ordner“ (ersetzt den Download,
  sobald ein Ordner gewählt ist) und automatisch **höchstens einmal am Tag, nur nach einer Änderung**, im Leerlauf ≥ 8 s nach dem Start und beim
  Verlassen der App; die letzten **10** automatischen bleiben, von Hand gespeicherte werden nie gelöscht.
- **Einzelne Getränke** ankreuzen → je Getränk eine Datei unter seinem Namen (`einzelText`): nur seine Kategorie und sein Ordner, Marke `einzeln: true`,
  **ohne** `menu`, `anlaesse`, `einkauf`, `plan`. ⚠ `schreibeEinzeln` aus dem Kern passt hier nicht (anderes Format). ⚠ **„Ersetzen“ mit einer Einzeldatei**
  löschte sonst Getränkekarten, Anlässe und den Kategorien-Zustand (`ersetzeSammlung`); mit `einzeln` bleiben sie stehen.
- **Sicherung einspielen** zeigt mit Ordner die Dateien (neueste zuerst, Sicherungen und Getränke getrennt), der Dateiwähler bleibt.
  „Erste Schritte“: **Tresor-Ordner wählen und wiederherstellen** (nur wo es eine Tür gibt).
- Türen wie im Rezeptbuch: Android-Plugin **TresorOrdner** (`paket/android/TresorOrdnerPlugin.java.vorlage`, `nachbessern.mjs` Schritt 10) · Windows-Hülle
  `app://paket/_tresor/…` (`haupt.cjs`, `pfad.cjs`, ohne Brücke) · Browser am Computer `showDirectoryPicker` (IndexedDB-Schlüssel `AUSGABE`) · Handy-Browser:
  die Einstellungen sagen ehrlich, dass es beim Download bleibt. Alle vier Dateien byte-gleich mit dem Rezeptbuch.
- ⚠ **Eigenes Modul `neu/tresor-ordner.mjs`, erst bei Bedarf geladen.** Im ersten Bau stand der Teil in `app.mjs`: Lighthouse am Handy zweimal **82 → 81**
  (LCP +64 / +78 ms, 5 KiB mehr auf dem Startweg). Danach (Seite `/Mein-Mixarium/neu/index.html`, gzip-Server ohne Cache-Kopfzeilen, je 5 Läufe, Median,
  vorher = `origin/main` 615aea6, abwechselnd gemessen): Handy vorher **80 · 82** (LCP 4988 / 4924 ms) – nachher **81 · 81** (LCP 4978 / 4921 ms), CLS 0,
  Barrierefreiheit 100, 474 statt 473 KiB, der Baustein wird beim Start nicht geladen. Computer vorher **98** (LCP 1106 ms, FCP 367) – nachher **98** (LCP 1105 ms, FCP 366).
  Das Sprach-Werkzeug kennt dafür den hereingereichten Helfer (`export function tresorTeil(h) { const { L, … } = h;`).
- Proben: `tests/getraenke/kern-tresorordner.test.mjs` (13, aus dem Rezeptbuch) · `paket-android-teilen` (+1) · `paket-windows-dateien` (+1) ·
  `tests/smoke_neu_tresorordner.mjs` (echter OPFS-Ordner, frisches Gerät, Handy-Browser, APK gestellt; **46 grün**) · `tests/smoke_windows_tresor.mjs`
  (echte Hülle, `ELECTRON=… xvfb-run -a node …`; **18 grün**) · Gegenprobe `tests/gegenprobe_tresorordner.mjs` (19 Fälle, `NUR_ANKER=1`, `NUR_FALL=…`; Wegwerf-Kopie, mit `ELECTRON` auch die Hülle): **19 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker**.
  Benannt ersetzt: `smoke_neu_erste` erwartet fünf Wege (mit Tresor), `smoke_neu_pwa` acht Zeilen unter Sichern.
- ⚠ **Benannte Grenzen:** am Gerät und unter Windows nicht gemessen, Gradle nicht gelaufen · eine ältere APK sagt „Diese Fassung … kennt den Tresor-Ordner
  noch nicht“ · im Browser entsteht eine Datei beim Schreiben erst leer (das Wiederherstellen überspringt leere) · die alte App (`index.html` / QC) ist
  nicht angefasst, md5 beider gleich.

## 🧮 „Quanto costa?“ – Kosten je Getränk, Bons vom Scanner (Klaus 01.12./07.12.2026, PWA 10.0.0-vor70, Kern 0.43.1 wie Mein Rezeptbuch 0.28.1)

- **Knopf** am Getränk (`.rz-aktion [data-a=kosten]`, nur das Symbol `rechner`, „Quanto costa?“ nur als `title`/`aria-label`). Tipp → eigenes Fenster je
  Getränk (`neu/kosten.mjs`, erst beim Tipp geladen): Zutaten mit Mengen für die Portionen, je Zutat Packung („0,7 l“) und Preis; nur der verbrauchte
  Anteil zählt (Kern `modell/kosten.mjs`). Ohne Menge (Eiswürfel) ein geschätzter Anteil („ca.“), fehlt die Packung: „Packung?“.
- Fenster zu → Verlauf mit Datum, am Getränk nur der Wert (`.kosten-zeile`: „Kosten ca. 4,91 € · 4 Portionen · 1,23 € pro Portion · vorher … · +x % ·
  2 Zutaten ohne Preis“). Wochenplan je Getränk (für `r.servings`, der Plan hier kennt keine Portionen je Tag) und die Woche; Druck über `gm-drucken`.
  Beides im Rechner abwählbar. `r.kosten` steht in Sicherung und Tresor, **nicht** im QR-Code (gemessen).
- **Einkauf** getippt oder diktiert, **Bons** aus `<Tresor>/Bons/` (PDF mit Textebene oder .txt) oder über „Teilen“/„Öffnen mit“ (APK); „1 neuer Bon“
  im Leerlauf und beim Zurückkommen (`E.bonsGesehen`); nach dem Zuordnen nach `Bons/erledigt/`. KI nur auf Knopfdruck, nur Text, Halt bei Anweisungen.
- **Bar-Wörter in `getraenke/kosten.mjs`, NICHT im Kern** (`BAR_VERWANDT`, Bacardi → Rum, Selters → Soda …): nur Vorschläge, sicher bleibt, was der Kern sagt.
- ⚠ **Hier zeichnet jede Meldung die ganze Seite neu.** Das Fenster zeichnet sich deshalb aus dem Zustand (Getter `html`), liest vorher den getippten
  Einkauf aus dem Feld, und geschlossen wird über `zu` am Fenster: `zeichne()` ruft es, sobald ein anderes oder kein Fenster dasteht.
- ⚠ **`data-d` heißt im Mixarium „Getränk öffnen“.** Die Portionen-Knöpfe aus der Vorlage (`data-d="1"`) schlossen das Fenster; sie heißen `data-schritt`.
  Gefunden von der Probe.
- **Einzeldatei:** nicht auf den Kern umgestellt – das Mixarium nutzt `sicherung/sicherung.mjs` des Kerns nicht (eigenes Format). `einzelText` +
  `ersetzeSammlung` mit `einzeln` verhalten sich wie Kern 0.43.1.
- **Lighthouse** (lokaler gzip-Server ohne Cache-Kopfzeilen, `/Mein-Mixarium/neu/index.html`, je 5 Läufe abwechselnd, Median; vorher = `origin/main` ec0eb79):

  | | Leistung | LCP | FCP | CLS | TBT | Bytes |
  |---|---|---|---|---|---|---|
  | Handy vorher | 80 | 5369 ms | 1507 ms | 0 | 0 ms | 550 KiB |
  | Handy nachher | 80 | 5371 ms | 1401 ms | 0 | 0 ms | 554 KiB |
  | Computer vorher | 98 | 1172 ms | 366 ms | 0 | 0 ms | 550 KiB |
  | Computer nachher | 98 | 1187 ms | 366 ms | 0 | 0 ms | 554 KiB |

  Barrierefreiheit 100/100. Kein Kosten-Baustein im Bericht (beim Start nicht geladen). LCP-Unterschiede liegen in der Streuung (Computer vorher 1158–1186, nachher 1145–1195).
- Proben: `tests/getraenke/kosten.test.mjs` (5) · `tests/smoke_neu_kosten.mjs` (**75 grün · 0 ROT**, `WFPDF_KLON=…`) · Gegenprobe `tests/gegenprobe_kosten.mjs`
  (27 Fälle, `NUR_ANKER=1`, `NUR_FALL=…`): **27 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker**. `npm test` 234 grün · Nachbarn tresorordner 46,
  datei 14, erste 19, pwa 101, menue 62, sprachen 88, alle 0 ROT.
- ⚠ **Der erste volle Gegenprobe-Lauf meldete 23 gefangen · 4 durchgerutscht.** Drei waren blinde Wächter: Der QR-Wächter las, was die Gegenseite
  aus dem Link macht (sie überliest ein fremdes Feld still); jetzt wird der Link selbst entpackt. Der .json-Wächter prüfte nur `application/json`; jetzt
  prüft er eine Sicherung als `text/plain` mit `.txt`, wie WhatsApp sie weiterreicht. Für „Marke still zugeordnet“ fehlte ein Getränke-Fall aus der
  Kern-Liste (Rahm ↔ Sahne). Der vierte Fall war eine doppelte Sicherung im Code: Der getippte Einkauf wurde bei jeder Eingabe UND vor jedem Neuzeichnen
  gemerkt, und keine Sabotage an einer Stelle konnte das zeigen. Gemerkt wird jetzt nur noch vor dem Neuzeichnen (`feldMerken`).
- **Aktionszeile am Handy:** mit dem Rechner stehen fünf Dinge darin; bis 420 px ist sie enger (`gap 4px`, `.sym` 52 px, Rechner 40 px). Gemessen in einer Reihe
  bei 360, 390 und 412 px, auch mit „11 Portionen“. `smoke_neu_pwa` (R34) zählt jetzt 5 statt 4 Elemente – benannt ersetzt.
- ⚠ **Benannte Grenzen:** am Gerät, unter Windows und mit echten Bons nicht gemessen; Gradle nicht gelaufen · „6 Blatt Minze“ gegen „1 Bund“ zählt der Kern
  beide als Stück (1 Bund = 1 Blatt) · `STUECK_G` des Kerns kennt Minze, Ananas, Maracuja nicht (dann „Packung in Stück angeben“) · ohne Netz zu
  `/Workflow-PDF/vendor/` liest die App kein PDF (dann .txt) · eine ältere APK meldet „Diese Fassung … kann Bons noch nicht lesen“. Alte App (`index.html`/QC)
  nicht angefasst, md5 gleich.

## 🧹 Wochenplan ohne verwaiste Kennungen (Klaus 08.12.2026, PWA 10.0.0-vor71, Kern 0.43.2 wie Mein Rezeptbuch 0.28.2)

Ein gelöschtes Getränk blieb als unsichtbare Kennung im Wochenplan. Kern `planAufraeumen` per Pin, App `planWaisenWeg()`: beim Löschen und einmal beim
Start (nur mit gelesener Sammlung, gleich gespeichert; **nicht** in `inForm()`, das läuft auch vor dem Lesen). Löschen hat „Rückgängig“ (Getränk,
Plan-Platz, Anlässe); Doppel geben ihren Plan-Platz an das bleibende Getränk. Probe `tests/smoke_neu_plan_aufraeumen.mjs` 7 grün (Gegenprobe von Hand:
3 Sabotagen rot); `npm test` 234, Nachbarn grün (tresorordner 46, erste 19, pwa 101, menue 62, kosten 75). Alte App unangetastet (md5 gleich).
⚠ Am Gerät nicht gemessen; der Doppel-Weg ist nicht eigens geprobt.


## 🖨 Drucken in der Android-App, Getränkebuch in Teilen (Paket A, 08.12.2026, PWA 10.0.0-vor72, Kern 0.44.0 per Pin)

Klaus mit Rezeptbuch-APK 0.28.2: „Buch als PDF“ wartete über 300 s, kein Druckfenster; Drucken aus dem Rezept ging auch nicht. Das Mixarium hat
denselben Weg: in der Android-WebView ist `window.print()` stumm, `drucke()` wartete auf `afterprint` (Frist 10 min).
- **Kern 0.44.0** (Pin): `drucke()` geht in der APK ans Plugin „Drucken“, ohne Plugin sofort „Diese Fassung der App kann noch nicht drucken …“; im
  Browser frei, sobald `print()` zurück ist. `buchTeile()` mit `bereichText` („Getränke 1–25“).
- **Byte-gleich mit dem Rezeptbuch:** `paket/android/DruckenPlugin.java.vorlage`, `paket/android/nachbessern.mjs` (Schritt 11). Probe
  `tests/getraenke/paket-android-drucken.test.mjs`.
- **App:** `buchSetzen` (neu/zusatz.mjs): ein Teil → Meldung mit Größe, dann der Dialog; mehrere → Fenster „Teil 1/2 · Getränke 1–25 · … KB“ je Teil.
- Probe `tests/smoke_neu_zusatz.mjs` Teil 5 (15 grün, +2 für die Teile); Gegenprobe von Hand: ein Druck statt Teile 2 ROT, ohne `bereichText` 1 ROT.
  `npm test` 235 grün. Windows gemessen im Rezeptbuch (Electron, `print()` öffnet den Systemdialog).
- Lighthouse (nachgemessen, lokal, python http.server, je 5 Läufe abwechselnd, Median; vorher `19fd373`, nachher `b8a6916`): Handy 70/70,
  LCP 8,61/8,70 s (Spannen 8,56–8,79 und 8,61–8,72 überlappen), TBT 7/17 ms, FCP 2,89/2,90 s; Computer 94/94, LCP 1,65/1,65 s, TBT 0/0,
  FCP 0,58/0,57 s. Gleichauf innerhalb der Streuung.
- ⚠ Am Gerät nicht gemessen, Gradle nicht gelaufen. Die alte App ist nicht angefasst.

## 🖼 Bilder ohne Speicherstau (08.12.2026, PWA 10.0.0-vor73, Kern 0.44.1 wie Mein Rezeptbuch 0.29.2)

Anlass im Rezeptbuch (Klaus, APK 0.28.2): über 30 Fotos ins Kreativbuch → Absturz. Kern-Pin `d20814a`: `bildGroessen` schließt das Foto nach der größten
Kante und setzt jede Leinwand 0 × 0, `bildAusDatei` gibt seine Leinwand frei, neu `atempause()`. Die App ruft `bildGroessen` nicht auf; `bildAusDatei`
(Getränkebild, „Bilder platzsparend speichern“ über alle Getränke) profitiert ohne Änderung der App. Proben: `npm test` 238 grün, `smoke_neu_doppel` 40 grün
(Platz sparen), `smoke_neu_blatt` 25 grün. ⚠ Am Gerät nicht gemessen. Die alte App ist nicht angefasst.

## 📚 Bibliothek: Getränkebücher fest im Tresor-Ordner, aufklappbar in der Navi (Klaus 08.12.2026, Paket C, PWA 10.0.0-vor74, Kern 0.46.0)

Wie Mein Rezeptbuch 0.31.0 (dort steht die ganze Begründung). Ablage `<Tresor>/Mein Mixarium/Bibliothek/<Buch>.json` (Format `sicherungText`, ohne KI-Schlüssel);
das offene Buch wird **überschrieben**, nie „ (2)“. Kern per Pin (`da3713e`): `buchSpeichern`, `buchWechseln`, Sicherheitskopie vor der ersten Änderung und
höchstens alle 30 min (5 bleiben, über alle Bücher), **`AUTO_BEHALTEN` 10 → 5**, `inhaltPruef`, Symbol `bibliothek`. ⚠ Der Pin bringt auch Kern 0.45.0
(Kosten: Dose, Früchte, nicht mitrechnen) mit; die App-Seite davon ist nicht Teil dieses Pakets.
- App `neu/bibliothek.mjs` (angepasste Kopie: „Getränke“, Fenster über `Z.fenster`, Ersetzen über `ersetzeSammlung`, Dazunehmen über `einspielenDatei`),
  lädt erst beim Aufklappen oder wenn ein Buch offen ist (`E.buch`, `E.bibFolge`). Eintrag in `.nav` (breit; die eingeklappte Leiste geht beim Aufklappen
  auf) und in der fliegenden Leiste. Ein Tipp fragt jedes Mal: Wechseln · Dazunehmen · Abbrechen. Erste Schritte bieten ein Buch an (`h.bibAngebot`).
- ⚠ **Eigener Fund:** bei offener Leiste zeichnete der erste Tipp ins Fenster „Neues Buch“ die App neu, bevor der Knopf lief – der Name war weg. Die
  Bibliothek schließt die Leiste, wenn sie ein Fenster öffnet.
- Proben: `tests/getraenke/kern-bibliothek.test.mjs` (8, aus dem Rezeptbuch), `npm test` 246 grün, `tests/smoke_neu_bibliothek.mjs` **40 grün** (OPFS,
  frisches Gerät, Handy-Browser, Seitenleiste, APK gestellt), Gegenprobe `tests/gegenprobe_bibliothek.mjs` **21 gefangen · 0 durchgerutscht · 0 aus falschem
  Grund · 0 tote Anker**. Nachbarn grün: tresorordner 46 (auf fünf umgestellt, benannt), erste 19, menue 62. `tools/sprach-schluessel.mjs` liest jetzt
  auch `neu/bibliothek.mjs`; sechs Tabellen vollständig.
- ⚠ **Benannte Grenzen:** am Gerät und unter Windows nicht gemessen (die Windows-Hülle hier hat keinen eigenen Bibliotheks-Teil) · Lighthouse hier nicht
  gemessen · Dateien groß, solange Bilder in der JSON stecken · die alte App ist nicht angefasst.

## 🥫 „Quanto costa?“: Dose = Packung, Früchte nach Kilopreis, Bund ≠ Blatt, nicht mitrechnen (Klaus 08.12.2026, PWA 10.0.0-vor75, wie Mein Rezeptbuch 0.30.0)

Klaus: *„bei Dosen die Füllmenge oder das Abtropfgewicht und bei Früchten den Kilopreis … Minze kann man weglassen für den Preis (Garten, Tee).“*
- **Kern** (`modell/kosten.mjs`, mit dem Pin 0.46.0 schon da): „1 Dose“ gegen eine Packung in g/ml = die ganze Packung (genau); Mango, Ananas, Maracuja,
  Papaya, Kiwi, Pfirsich mit verwertbarem Gewicht (ca.); Kräuter Bund ≈ 25 g, Blatt ≈ 0,5 g – **„6 Blatt Minze“ aus „1 Bund“ wird über Gramm gerechnet**
  (die Grenze aus dem Quanto-Abschnitt oben ist damit weg); `r.kosten.stueck` (eigenes Gewicht je Stück) und `r.kosten.ohne` („nicht mitrechnen“).
- **Fenster `neu/kosten.mjs`** wie im Rezeptbuch: Feld „1 Stück ≈ ___ g“ statt „Packung in Stück angeben“, Schalter „nicht mitrechnen“ je Zutat („aus dem
  Vorrat“, nicht „ohne Preis“), Hinweis zur Füllmenge bei Dose/Glas/Flasche; ein geänderter Schalter zählt beim Schließen als neue Berechnung.
  „1 Stück ≈“ ist ein eigener Sprach-Schlüssel (der Wächter verbietet „Stück“ mit zwei englischen Fassungen). Bar-Wörter unberührt.
- Proben: `smoke_neu_kosten` **86 grün · 0 ROT** (K neu: Batida mit Dose Mango, ¼ Ananas, 6 Blatt Minze aus dem Bund, Maracuja, Granatapfel mit eigenem
  Gewicht) · Gegenprobe **32 gefangen · 0 · 0 · 0** (voller Lauf auf Kern 0.45; nach dem Wechsel auf main mit Kern 0.46 die fünf neuen Fälle einzeln
  mit `NUR_FALL` nachgefahren, alle gefangen) · `npm test` **246 · 0**.
- ⚠ Am Gerät nicht gemessen. Lighthouse nicht gemessen (die Hauptsitzung misst am Endstand). Alte App (`index.html`/QC) nicht angefasst, md5 gleich.

## 📄 Seitenaufteilung beim Drucken (Klaus 08.12.2026, Paket F, PWA 10.0.0-vor76, Kern 0.47.0 wie Mein Rezeptbuch 0.32.0)

Klaus am Tab S6 nach dem Rezeptbuch-Befund (eine Seite mit nur Schritt 1, Rest auf Seite 2): *„Das Mixarium macht dasselbe.“* Regel: passt ein Getränk auf
eine Seite, steht es auf einer, notfalls etwas kleiner; braucht es zwei, Bild und Zutaten auf Seite 1, die Zubereitung geschlossen auf Seite 2; im Buch
jedes Getränk oben auf einer neuen Seite. Ganze Begründung im Rezeptbuch (CLAUDE.md, „Seitenaufteilung beim Drucken“).
- **Kern 0.47.0** (Pin `22df99f`): `druckSetzen` misst vor dem Druck und setzt `eng1`–`eng3` (zoom .94/.88/.82) bzw. `lang`; `drucke()` ruft es auf jedem
  Weg, auch vor dem Plugin „Drucken“. Die App ist nicht geändert: `druckGetraenk` und `buchTeile` gehen schon über den Kern.
- Proben: `tests/smoke_neu_druck_seiten.mjs` **19 grün** (auf main 10 grün · 9 ROT; echtes PDF aus Chromium, pdftotext), Gegenprobe
  `tests/gegenprobe_neu_druck_seiten.mjs` **8 gefangen · 0 · 0 · 0**. Nachbarn grün: zusatz 92, menue 62, datei 14; `npm test` grün.
- ⚠ Eigener Fund: die Start-Getränke sind kurz – der Fall „Seite 1 passt erst etwas kleiner“ kam nicht vor, die Gegenprobe meldete ihn als „nicht
  gefangen“. Das Getränk dafür wird jetzt gebaut, bis ungesetzt die Zutaten auf Seite 2 rutschen (am PDF, nicht an `druckSetzen` gemessen).
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · die alte App (`index.html`/QC) ist nicht angefasst.

## 🧭 Navi: „Drucken“, Seitenleiste ziehbar, Zahlen neben dem Symbol, Erste Schritte ohne Überlauf (Klaus 08.12.2026, Paket G, PWA 10.0.0-vor77, wie Mein Rezeptbuch 0.33.0)

Klaus am Tab S6 quer (APK 10.0.75): Drucken mit einem Klick in der Navi · die Seitenleiste *„rechts und links ziehen, so weit wie man möchte“* · die
Zahl-Pillen (13 an „Getränke“, 2 an „Labor“) **verdecken das Symbol** · in Erste Schritte stand „Tresor-Ordne… wiederherstel…“ (abgeschnitten).
- **Drucken** (`druckNavi('rail'|'fl')`, gebaut wie „Bibliothek“, eigene Klassen `.druck`/`.dr-*`): „Dieses Getränk“ (`gm-drucken`, nur bei offenem
  Getränk) · „Getränkebuch als PDF“ (`buch`, `data-art=pdf`) · „Einkaufsliste“ (`ek-drucken`, neu: die offenen Posten über **`druckListe`** des Kerns,
  nach Warengruppen und Laden-Folge) · „Getränkekarte · <Titel>“ (`karte-drucken`, je Karte mit Getränken, die offene zuerst, über **`druckMenuekarte`**
  des Kerns). ⚠ Bis hier druckte die Karte nur über `print()` der Seite (Knopf „Drucken“ neben der Vorschau) – in der APK ist das stumm. Der alte
  Knopf ist nicht angefasst; der Weg in der Navi geht über das Plugin. Eine Einkaufsliste drucken gab es vorher nicht.
- **Breite ziehen** (`.nav-breite`): Griff am rechten Rand, Maus und Finger, gemerkt in `E.navBreite`; Grenzen 150 px bis die Hälfte des Fensters (JS und
  CSS `min(var(--nav-b),50vw)`), unter 120 px klappt sie ein (`E.navZu`), Doppeltipp = 212 px, Pfeiltasten ±16. ⚠ Gemessener Riegel: `preventDefault`
  beim Drücken (ohne ihn brach der Maus-Zug mitten drin ab, gemessen bei 300 statt 72 px). Eine Klick-Sperre nach dem Zug stand zuerst daneben und ist
  wieder raus: die Gegenprobe konnte sie von ihrem Fehlen nicht unterscheiden (der Fehler kam allein vom fehlenden `preventDefault`).
- **Zahl-Pillen:** offen rechts neben dem Wort (`order`, `margin-left:auto`, wie im Rezeptbuch), eingeklappt klein (14 px) in der Ecke **neben** dem Symbol,
  in der fliegenden Leiste ebenso rechts. Gemessen wird, dass sich die Rechtecke von Zahl und Symbol nicht schneiden.
- **Erste Schritte:** „Aus dem Tresor holen“ / „Tresor-Ordner wählen“ (die lange Erklärung als `title`), Text bricht um statt abgeschnitten zu werden.
  Wie im Rezeptbuch: Androids Schriftgröße vergrößert die Schrift, nicht die Kacheln; die Probe stellt 130/150 % nach.
- Proben: `tests/smoke_neu_navi.mjs` **55 grün** (auf main 8 grün · 11 ROT), Gegenprobe `tests/gegenprobe_navi.mjs` (`NUR_ANKER=1`, `NUR_FALL=…`)
  **22 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** (der Lauf davor: 22 · 1 durchgerutscht – die Klick-Sperre, jetzt raus).
  Nachbarn grün: bibliothek 40, erste 19, menue 62, zusatz 92, druck_seiten 19, tresorordner 46, `npm test` 246. Wie auf main: `smoke_neu_ansicht` 2 ROT, `smoke_neu_ordner` 1 ROT.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen; Androids Schriftgröße ist nachgestellt · Kreativbuch/Food-Zine gibt es hier nicht · der Wochenplan hat
  hier keinen Druck (nicht Teil des Auftrags) · die alte App ist nicht angefasst.

## ✎ Buch umbenennen · 📤 Teilen in der APK über Androids Teilen-Menü (Klaus 08.12.2026, Paket H, PWA 10.0.0-vor78, Kern 0.48.0 per Pin)

Klaus nach dem Test mit APK 10.0.75 am Tab S6: *„Teilen wird nur in die Zwischenablage kopiert.“* – und das Buch „Mix Rezepte mit Getränken“ ließ sich
nicht umbenennen. Wie Mein Rezeptbuch 0.34.0 (dort steht die ganze Begründung). Kern per Pin (`af43a40`).
- **Umbenennen** (`neu/bibliothek.mjs`): ein Tipp auf ein Buch → im Fenster „✎ Umbenennen“ (auch beim offenen Buch), mit der Maus auch Rechtsklick; der
  Langdruck mit dem Finger bleibt Ziehen. Kern `buchUmbenennen` verschiebt die Datei (Inhalt gleich), ein vergebener Name → nichts geändert, Folge
  (`folgeUmbenennen`) und offenes Buch ziehen mit, Sicherheitskopien unter dem alten Namen bleiben.
- **Teilen** (`neu/app.mjs`): `teilen(titel, text)` – „Teilen“ am Getränk und an der Einkaufsliste – und „Link teilen“ im QR-Fenster gehen über Kern
  `teileText`: APK → Plugin AppDatei `teileText` (ACTION_SEND text/plain), Browser → `navigator.share`, sonst Zwischenablage **mit ehrlicher Meldung**
  (ältere APK: „… Bitte die App aktualisieren.“); geht auch die nicht, steht der Text zum Markieren im Fenster. „Link teilen“ steht über
  `kannTextTeilen()` jetzt auch in der APK. „In die Zwischenablage kopiert.“ ist aus den Tabellen.
- Android: `AppDateiPlugin.java.vorlage` (+ `teileText`) und `TresorOrdnerPlugin.java.vorlage` (`verschiebe` im selben Ordner erst `renameDocument`)
  byte-gleich mit dem Rezeptbuch; `nachbessern.mjs` unverändert.
- Proben: `tests/getraenke/kern-bibliothek.test.mjs` (+5), `tests/getraenke/paket-android-teilen.test.mjs` (+2) – auf main 7 rot · `npm test` **253 · 0** ·
  `tests/smoke_neu_bibliothek.mjs` **60 grün** (F neu; auf main 16 ROT) · `tests/smoke_neu_text_teilen.mjs` **14 grün** (auf main 7 ROT) · Gegenprobe
  `tests/gegenprobe_paket_h.mjs` (App-Fälle; der Kern ist im Rezeptbuch gegengeprüft, 20 gefangen) **9 gefangen · 0 durchgerutscht · 0 aus falschem
  Grund · 0 tote Anker** · Nachbarn grün: teilen 19, datei 14, tresorordner 46, menue 62, erste 19.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen, Gradle erst im Release · eine ältere APK teilt weiter über die Zwischenablage (sagt es jetzt) · die
  Windows-Hülle kennt kein Teilen · Lighthouse misst die Hauptsitzung · alte App (`index.html`/QC) nicht angefasst, md5 gleich.

## 🛒 Einkaufsliste: Läden als eigene Listen, Ziehen über Läden und Gruppen, Mitscrollen (Klaus 21.12.2026, Paket K, PWA 10.0.0-vor79, Kern 0.52.0 per Pin)

Wie Mein Rezeptbuch 0.38.0 (dort steht die ganze Begründung). Klaus: beim Ziehen scrollte die Liste nicht mit; und *„einzelne Zutaten per Drag and Drop
herauslösen … in den neuen Laden … auch die Reihenfolge … containerübergreifend.“*
- **Vorher** war ein Laden nur eine Reihenfolge der Warengruppen (Chips oben, immer einer sichtbar). **Jetzt** gehört jeder Posten einem Laden (Vorgabe:
  der erste). Breit (`breit()`, ≥ 1000 px) stehen die Läden als Spalten nebeneinander (je ≥ 290 px, mehr → waagrecht scrollen, Spalten über volle Höhe),
  schmal untereinander. „＋ Laden“, ✎ Umbenennen/Löschen (Rückfrage, Posten gehen in den ersten Laden, „Rückgängig“).
- **Neu hier:** jede Laden-Liste hat ihr Feld „Noch etwas, z. B. Eiswürfel“ mit Mikrofon (das gab es im Mixarium vorher nicht); der Posten landet in genau
  diesem Laden, ohne „für …“ steht „selbst notiert“.
- **Kern** (Pin 0.52.0): `modell/laeden.mjs` über `ladenMit({ gruppen: G.GETRAENKE_WARENGRUPPEN })`, in `einkauf.mjs` nur `ladenListe` und
  `zuordnungAufraeumen` (Startweg). Daten in `A.einkaufLaeden`: `zuLaden`, `zuGruppe`, `reihen`, Schlüssel = `String(p.id)`. ⚠ Der Pin bringt auch die
  Kern-Teile der Rezeptbuch-Pakete L und J mit; deren App-Seite ist hier nicht nachgezogen (geprüft: nichts bricht).
- **Laden bei Bedarf:** Liste (`html(br)`), Ziehen, Mitscrollen, Laden-Fenster, Formulare, „offen je Laden“ für Teilen und Drucken stehen in
  `neu/einkauf-ziehen.mjs`, das CSS in `neu/einkauf.css`; beides lädt erst mit der Einkaufsliste oder beim ersten Gruppen-Ziehen. Lighthouse (Handy, je
  5 Läufe abwechselnd, Median): **FCP 3,04 → 3,05 s, LCP 8,86 → 8,85 s**, gleichauf.
- **Ziehen:** Maus sofort (ab 6 px), Finger nach 350 ms Langdruck; ein kurzer Tipp hakt weiter ab. Ziel: ein Posten (Strich), eine Gruppe (dort gilt die
  neue Gruppe), ein Laden (Rahmen). **Mitscrollen** (`randScroll`): 64-px-Streifen am Rand dessen, was scrollt – hier `.haupt`, das unter der Kopfleiste
  beginnt; ein Zeiger über der Kopfleiste zählt als Rand (zuerst wurde er übergangen – gefunden von der Probe). Gilt auch fürs Gruppen-Ziehen (Warengruppen,
  Kategorien); die gezogene Gruppe bleibt unter dem Zeiger.
- Teilen und Druck nach Läden gegliedert (`abschnitt`); die Sicherung trägt `einkaufLaeden` mit.
- Proben: `tests/smoke_neu_einkauf_laeden.mjs` **35 grün · 0 ROT** (A 1280 px Maus, B Mitscrollen im kurzen Fenster, C 360 px Finger über CDP; `NUR=A,B,C`),
  auf main **3 grün · 5 ROT** (u. a. „am oberen Rand scrollt die Liste mit — 2308 → 2308“) · Gegenprobe `tests/gegenprobe_einkauf_laeden.mjs` (App-Fälle; der
  Kern ist im Rezeptbuch gegengeprüft) **19 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** · `npm test` **253 · 0** ·
  `smoke_neu_kategorien` benannt nachgezogen (Laden-Wahl oben → Laden als Liste; 78 grün) · Nachbarn grün: navi 55, menue 62, doppel 40, pwa 101,
  sprachen 88, bibliothek 60, tresorordner 46, datei 14, text_teilen 14. `tools/sprach-schluessel.mjs` liest `neu/einkauf-ziehen.mjs` mit.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · kein Gericht-Kärtchen auf einen Laden (hier keine Kärtchen über der Liste) · „Bewegung vor dem Langdruck
  bricht ab“ ohne Gegenprobe-Fall (Chromium schickt beim Rollen `pointercancel`) · `smoke_neu_spracherkennung` nicht gelaufen (braucht Whisper-Ablage) ·
  die alte App (`index.html`/QC) ist nicht angefasst.

## 🎙 Spracheingabe des Geräts · 📚 Einlese-Fenster der Bibliothek (Klaus 21.12.2026, Pakete L und J, PWA 10.0.0-vor80, Kern 0.52.0 unverändert)

Wie Mein Rezeptbuch 0.35.0 (L) und 0.36.0/0.37.0 (J mit Nachtrag); die Kern-Teile kamen schon mit dem Pin 0.52.0. Abgleich Runde 29.
- **L · Android:** `paket/android/SprachePlugin.java.vorlage` und `nachbessern.mjs` byte-gleich (Schritt 12: Plugin, `registerPlugin`, `<queries>`
  RecognitionService). Probe `tests/getraenke/paket-android-sprache.test.mjs` (auf main 8 rot), Kern `tests/getraenke/kern-diktat-geraet.test.mjs`.
- **L · App** (`neu/spracherkennung.mjs`): Wege `system` (nur APK mit Plugin, Vorgabe, „Spracheingabe des Geräts (empfohlen)“), `geraet` = „Auf dem Gerät
  (Whisper)“, `google` nur im Browser. Eine alte Wahl „Google“ fällt in der APK aufs Gerät; Testfeld mit Knopf „Gerät“. ⚠ Der Hinweis „keine Spracheingabe
  eingerichtet, Whisper hört zu“ geht über `leise` (= `meldeLeise`): `melde` zeichnet hier die Seite neu, das Diktat schriebe sonst in ein ersetztes Feld.
- **J · Einlese-Fenster** (`dateiGewaehlt(datei, herkunft, alt)` in `neu/app.mjs`): Komplett-Sicherung + gewählter Tresor-Ordner → „In die Bibliothek
  übernehmen“ / „Zu „<Buch>“ dazunehmen“, „Stattdessen ersetzen …“ nur als Textlink mit Rückfrage. Gilt für Dateiwahl, „Öffnen mit“, Tresor-Liste;
  Einzeldateien, Geräte ohne Ordner und „Aus dem Tresor holen“ (`alt`) bleiben beim alten Fenster. Das neue Buch geht über `sammlungAus()` (die Rechnung
  aus `ersetzeSammlung`) und `sicherungText(S)` – im Format dieser App, nicht als rohe Datei. Nirgends steht ein Dateiname mit „.json“ (auch nicht im alten Fenster).
- **J · Bibliothek** (`neu/bibliothek.mjs`): `kopf()` einzeilig („Bibliothek · …“, bis 479 px ohne), `namensFeld()` ohne Beschriftung, aria-label „Name des
  Buches“, volle Breite, Mikrofon (`mik: mikro`) im Feld. Hilfetext „Sichern“: fünf Sicherheitskopien je Buch. Navi-Zahlen unberührt (seit Paket G richtig).
- **Neustart:** dasselbe Buch offen, dieselben Getränke, kein leeres Buch von selbst – jetzt mit Probe gesichert.
- Proben: `tests/smoke_neu_sprache_geraet.mjs` **28 grün** (auf main 9 grün · 2 ROT), Gegenprobe `tests/gegenprobe_sprache_geraet.mjs` **19 gefangen · 0 · 0 · 0** ·
  `tests/smoke_neu_einlesen.mjs` **59 grün** (auf main 2 grün · 8 ROT), Gegenprobe `tests/gegenprobe_einlesen.mjs` **27 gefangen · 0 · 0 · 0** · `npm test` **272 · 0** ·
  Sprach-Schlüssel 0 fehlen. Nachbarn grün: bibliothek 60, datei 14, erste 19, pwa 101, sprachen 88, spracherkennung 22 (ohne Modell), navi 55, menue 62,
  text_teilen 14, teilen 19, kategorien 78, einkauf_laeden 35. **Benannt ersetzt:** `smoke_neu_tresorordner` erwartete den Dateinamen mit „.json“ (jetzt 46 grün).
  `gegenprobe_bibliothek`: zwei Anker waren schon auf main tot (Paket H, Kern-Pin) und sind nachgezogen; der Fall „Rotation nimmt Handsicherungen“ ist gestrichen
  (seit `kopienWeg` je Buch ist jede Handsicherung ihre eigene Gruppe – keine Sabotage am Filter kann sie löschen).
  Volle Gegenproben danach: Bibliothek **20 gefangen · 0 · 0 · 0**, Tresor-Ordner **17 · 0 · 0 · 0** (2 ohne Electron übersprungen).
- **Lighthouse** (lokaler gzip-Server ohne Cache-Kopfzeilen, `/Mein-Mixarium/neu/index.html`, je 5 Läufe abwechselnd, Median; vorher = `origin/main` 74c7eb2):
  Handy **80 → 80**, LCP 5360 → 5363 ms (Spannen 5286–5377 und 5231–5445 überlappen), FCP 1505 → 1507 ms, TBT 71 → 60 ms, CLS 0; Computer **98 → 98**,
  LCP 1192 → 1183 ms; Barrierefreiheit 100/100; 569 → 573 KiB (Einlese-Fenster und Spracheingabe stehen in `app.mjs`/`spracherkennung.mjs` auf dem Startweg).
- Bilder: `docs/bilder/einlesen-360.png`, `einlesen-1280.png`, `neues-buch-360.png`, `neues-buch-1280.png` (`BILDER=docs/bilder node tests/smoke_neu_einlesen.mjs`).
- ⚠ **Benannte Grenzen:** am Gerät und unter Windows nicht gemessen, Gradle erst im Release · der einzeilige Kopf schneidet bei 360 px ab („„Klassiker“
  einlesen – 3 Ge…“; die Zahl steht auch im zweiten Knopf) · die APK kennt das Plugin erst nach dem Neubau (eine ältere APK:
  kein Gerät, kein Google, ohne Whisper-Stufe kein Mikrofon) · `.mikro` im Namensfeld nur, wo es einen Weg gibt (`SR.moeglich()`) · die alte App
  (`index.html`/QC) ist nicht angefasst, `md5sum` beider gleich.

## ↕ Die Seitenleiste scrollt selbst (Klaus 22.12.2026, PWA 10.0.0-vor81)

Gegenstück zu Mein Rezeptbuch 0.38.1. Klaus: die linke Navi-Leiste ließ sich nicht scrollen, „prüf bitte auch bei Mixarium“. Gemessen auf main (1280 × 560):
die breite Leiste war 567 px hoch, unten abgeschnitten, ohne eigenen Scroll. Jetzt steht der Inhalt in `.nav-mitte` (breit `overflow-y:auto`,
`overscroll-behavior:contain`, schmal `display:contents`); der Breiten-Griff bleibt außerhalb. `.nav.zu>button[data-go]` → `.nav.zu button[data-go]`.
Probe `tests/smoke_neu_leiste_scroll.mjs` 18 grün (auf main 8 grün · 10 ROT). ⚠ Am Gerät nicht gemessen; `smoke_neu_bibliothek` wackelt auch auf main.

## 🧭 Navi-Zahlen mittig · Detail-Kopf ohne Überlappen · Leiste links, rechts oder unten (Klaus 22.12.2026, PWA 10.0.0-vor82)

Klaus am Tab S6 quer (2000 × 1200, Leiste oft weit aufgezogen) und am Handy: *„die Stückzahlen sollen in der Mitte sein“* · mit „AA Schriftgröße“ 140 %
lief der Titel ins Bild, riesig und silbengetrennt · *„In meinem Mixarium braucht oben die Navi-Leiste nicht, nur unten, links und rechts.“* Gegenstück zu
Mein Rezeptbuch (dort zusätzlich oben).
- **Zahl-Pillen** (`.nzahl`): keine feste Höhe mehr, `inline-block`, `line-height:1`, Polster in em, `text-box: trim-both cap alphabetic` (wirkt nicht auf
  einen Flex-Container, deshalb nicht `inline-flex`). Eingeklappt über der rechten oberen Ecke des Symbols (wächst mit Androids Schriftgröße nach oben/rechts).
  Gemessen auf main: Tinte 3,5 px oben, 5 px unten; ×1,3 eingeklappt ragte sie aus der Pille.
- **Detail-Kopf:** Titel `clamp(20px,3.6cqi,30px)` (Container `getraenk`), `hyphens:manual`, Text **neben** dem Bild – der negative Rand vom 26.11. („Text
  beginnt im auslaufenden Bild“) ist raus, Zusicherung in `smoke_neu_ansicht` **benannt ersetzt**, `gegenprobe_neu_ansicht.py` nachgezogen. Unter 760 px
  Spaltenbreite Bild über dem Titel; die Liste daneben `min(340px,40%)`.
- **Leiste** (`E.navSeite` = `l` Vorgabe | `r` | `u`, Klasse `.mx.nav-<seite>`): Pfeile-Knopf `.nav-seite` oben in der Leiste – Tipp → Menü (`role=menu`,
  drei `menuitemradio`, Pfeiltasten, Esc), Langdruck 450 ms auf Knopf oder Leiste (Maus am Knopf sofort ab 8 px) → `#nav-ziel` zeigt das nächstgelegene
  Ziel, Loslassen rastet ein; Langdruck ohne Zug (< 24 px) lässt sie liegen und öffnet nichts (Klick-Sperre 450 ms – ohne sie öffnete der Finger den
  Navi-Punkt darunter, gemessen). Rechts gespiegelt (Breiten-Griff innen, Zug und Pfeiltasten umgekehrt), unten eine Zeile mit Symbol + Name, waagrecht
  scrollbar, Bibliothek/Drucken als feste Fenster über der Zeile, kein Breiten-Griff. Logik in **`neu/navi-seite.mjs`**, lädt erst bei Bedarf (Leerlauf
  am breiten Schirm, erster Druck, Tipp auf den Knopf); im Service-Worker vorgeladen, in `tools/sprach-schluessel.mjs` mitgelesen.
- **Handy und Tablet-Teilansicht (< 1000 px):** die fliegende Leiste (gemessen bei 412, 600, 800, 900 px). **„Drüberstreichen öffnet und auch Tippen, wie
  bisher“** (Klaus 22.12., zweimal bestätigt; wie Mein Rezeptbuch PR #598): bewegt sich der Finger auf dem Griff ≥ 10 px vor dem Langdruck, öffnet die Leiste
  (Maus zieht weiter, Langdruck verschiebt weiter; der Griff hat `touch-action:none`). Dazu ein Wisch vom Rand herein: Touch-Ereignisse, passiv, nur ein
  16-px-Streifen an der Seite der Leiste und höchstens 120 px vom Griff; öffnet bei ≥ 24 px hinein und hinein > quer × 1,5, gibt auf bei quer > 24 und
  quer > hinein (Scrollen). Das Blättern im Vollbild beginnt nicht in diesem Streifen. Ein Schutz vor dem Schließen gleich nach dem Öffnen stand zuerst
  daneben und ist wieder raus: die Gegenprobe konnte ihn von seinem Fehlen nicht unterscheiden.
- Proben: `tests/smoke_neu_navi_seiten.mjs` **294 grün · 0 ROT** (auf main 102 grün · 85 ROT; Streichen `SG` auf main 4 ROT; `NUR=Z,K,S`, S einzeln
  `SM,SF,SX,SL,SU,SG,ST`) · Gegenprobe `tests/gegenprobe_navi_seiten.mjs` **30 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** · `gegenprobe_navi` 22 · 0 · 0 · 0 (drei
  Anker waren schon auf main tot, vor81; nachgezogen) · `npm test` 272 · Nachbarn grün: navi 55, leiste_scroll 18, bibliothek 60 (3 von 4 Läufen; main am selben Tag dreimal 3 ROT – die bekannte Wackelstelle bei 420 px), pwa 101, sprachen 88,
  erste 19, menue 62, einlesen 59, text_teilen 14, einkauf_laeden 35, kategorien 78, zusatz 92, tresorordner 46, druck_seiten 19, doppel 40, teilen 19,
  datei 14, start_bilder 21; ansicht wie auf main 2 ROT. Sprach-Schlüssel 0 fehlen.
- **Lighthouse** (lokaler gzip-Server ohne Cache-Kopfzeilen, `/Mein-Mixarium/neu/index.html`, je 5 Läufe abwechselnd, Median; vorher = `origin/main` aa424aa):
  Handy **80 → 80**, LCP 5284 → 5284 ms (nach dem Streichen nachgemessen: 80 → 80, LCP 5439 → 5362 ms, 573 → 576 KiB), FCP 1508 → 1410 ms, TBT 36 → 37 ms, CLS 0, 573 → 575 KiB, `navi-seite.mjs` nicht geladen; Computer **98 → 98**,
  LCP 1172 → 1195 ms; Barrierefreiheit 100/100.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen; Androids textZoom ist nachgestellt (Schrift der Pille ×1,3) · die Finger-Gesten über CDP, nicht am
  Tab S6 · Streichen und Rand-Wisch nur über CDP-Touch, nicht am Gerät · bei 1280 px mit halber
  Leiste und 140 % brechen die Aktionen in zwei Reihen (gemessen: höchstens zwei, nichts abgeschnitten) · die alte App (`index.html`/QC) ist nicht angefasst,
  `md5sum` beider gleich.

## ✋ Griff der fliegenden Leiste wie in der Familienakte (Klaus 22.12.2026, Runde 4b, PWA 10.0.83)

Klaus (Foto vom Rezeptbuch am Handy, gilt für beide Apps): *„Die Leiste lässt sich nicht nach oben ziehen, aber es gibt dafür schon ein Vorbild, und zwar in
Familienakte. Der Button, die Navi-Leiste, die … größer wird, wenn man mit der Maus oder mit dem Finger drauf geht.“* „Drüberstreichen öffnet“ aus vor82 war
die falsch verstandene Frage: **benannt ersetzt** (Code und Probe). Vorbild `Meine-Familienakte@ca42808` `app/fliegend.tsx` (useVerschiebbar, useNahGross,
useFangzone), abgestimmt mit der Rezeptbuch-Sitzung.
- **Unter 1000 px:** Tipp öffnet. Ziehen ab 6 px verschiebt den Griff sofort am Rand entlang (unten waagrecht), Finger und Maus; gemerkt in `E.fl.oben`,
  weniger als 24 px vom Werksplatz (64 %, unten 50 %) losgelassen = angedockt. Langdruck 450 ms ohne Bewegung setzt die Leiste wie bisher frei auf eine
  andere Seite (zusätzlich zu den Pfeilen im Menü).
- **Größer:** Maus/Stift ≤ 40 px → `data-nah`, Finger → `data-fasst` (beim Loslassen/Abbruch weg); Griff 12×64 → 18×96, unten 64×12 → 96×18, über Breite
  und Höhe (nicht `scale`), `transition .12s`, reduced-motion ohne Übergang.
- **Fangzone** 44 px (wächst mit der Schrift) nur, wo nichts Bedienbares darunter liegt; `touchstart` dort nicht passiv mit `preventDefault` (kein Scrollen),
  Tipp ohne Bewegung öffnet. Der Rand-Wisch bleibt, beginnt aber weder auf dem Griff noch in der Fangzone.
- **Eingeklappte Seitenleiste (breit):** Maus nah oder Finger drauf → Symbole 1,25× (`transform` an der `.ico`, die Spalte bleibt gleich breit).
- Proben: `tests/smoke_neu_navi_seiten.mjs` **321 grün · 0 ROT** (Abschnitt `SG`; auf main vor82 rot beim ersten Zug und danach abgebrochen) · Gegenprobe
  **40 gefangen · 0 · 0 · 0** · `npm test` 276 · Nachbarn grün (navi 55, bibliothek 60, pwa 101, menue 62, leiste_scroll 18, erste 19, zusatz 92,
  sprachen 88; ansicht wie main 2 ROT) · Sprach-Schlüssel 0 fehlen.
- ⚠ **Eigener Fund in der Probe:** „nach dem Loslassen wieder klein“ ist blind, wenn die App beim Loslassen ohnehin neu zeichnet – gemessen wird mit
  `touchCancel`. Bei 412 px lag am Werksplatz neben dem Griff nur Zwischenraum; der Wächter „Knopf daneben tippbar“ sucht die Stelle über die ganze Höhe.
  Fund der Rezeptbuch-Sitzung übernommen: ein CDP-Zug, der länger als 450 ms dauert, landet im Langdruck-Weg (der rechts entlang dasselbe Ergebnis gibt) –
  gemessen wird deshalb nach drei Schritten (< 400 ms), dass der Griff schon gleitet; Gegenprobe-Fall „Griff gleitet nicht“.
- **Versionsnummer X.Y.Z (Klaus 22.12.2026 zu „Pro 10.0.0-vor82“: „So schreibt man keine Versionsnummern.“):** die Schreibweise **„10.0.0-vorNN“ ist
  ersetzt**, die Fassung heißt jetzt **10.0.83** wie Release-Tag, APK und Setup (`FASSUNG`, `neu/sw.js`, `?v=` in `neu/index.html`; die nächste heißt
  10.0.84). `paket/release-fassung.mjs` (byte-gleich mit Mein Rezeptbuch) bleibt unverändert: X.Y.Z → Release X.Y.Z, versionCode 10000083 > 10000082 –
  das Update von 10.0.82 gilt als neuer. Probe `tests/getraenke/fassung.test.mjs` (X.Y.Z, alle Stellen gleich, nirgends „-vor“, neuer als 10.0.0-vor82,
  nicht kleiner als `origin/main`); von Hand gegengeprüft mit `10.0.0-vor84`, einem `?v=…-vor83` und `10.0.81` – jedes Mal rot. In `smoke_neu_ansicht`
  erwartet die Pro-Zeile X.Y.Z (benannt ersetzt). Alte Kommentare mit „ab 10.0.0-vorNN“ bleiben als Geschichte stehen.
- **Lighthouse Handy** (gzip-Server, je 5 Läufe abwechselnd, Median, vorher `origin/main` 7d27ef8): Runde 1 **80 → 80**, LCP 5214 → 5361 ms; Runde 2 **80 → 80**,
  LCP 5425 → 5263 ms; über beide Runden gleichauf (Spannen 5211–5518 gegen 5218–5447). 576 → 578 KiB.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen (Finger über CDP) · die alte App (`index.html`/QC) ist nicht angefasst, `md5sum` beider gleich.

## 🔎 Bedeutungssuche mit Schwelle · Sinn-Suche nach Unterbrechung · Vollbild am Handy (Runde 4c, Klaus 22.12.2026, PWA 10.0.84, Kern 0.53.0)

Wie Mein Rezeptbuch 0.40.0 (#601). Klaus: „Irgendwas mit Kaffee“ ergab 12 von 13 Treffern, Melya auf Platz 4; nach kurzem Zuklappen des Handys war die
Sinn-Suche tot bis zum Neustart; im Vollbild blieb am Handy Bedienzeug stehen.
- **Kern 0.53.0** per Pin (`e4ce0d1`, `tools/kern-nachziehen.mjs`): `sucheBedeutungStufen` (oben: Kosinus ≥ 0,815 und ≥ bester − 0,012, höchstens 6;
  darunter bis 12 in Rangfolge), `frischLaden`, `mitWaechter`, `istPasstFrage`.
- **App:** oben die Auswahl, darunter eingeklappt „Weniger passend · n“ (`#sinn-weniger`, `neu/zusatz.mjs`), Statuszeile mit „· m weniger passend“; bei
  „passt zu …“ unter den Treffern der Hinweis auf „KI prüft“ (`#sinn-passt`; der Richter ist hier da). Laden mit Wächter (90 s, `__semFrist` für Proben),
  nach Rückkehr in den Vordergrund 4 s ohne Fortschritt → verworfen, Modul 03 frisch, einmal von selbst neu, sonst „Erneut versuchen“
  (`data-a="sinn-erneut"`); eingeschaltet ohne Frage: Meldung mit „Erneut versuchen“.
- **Gemessen** mit dem echten Modell (multilingual-e5-small, quantisiert, Modul 04 aus `sbkim/` in Node) an genau den Suchtexten, die das Mixarium an Modul 03
  gibt (aus dem laufenden Browser abgelesen, mit den Kategorienamen dieser App): „Irgendwas mit Kaffee“ 12 → 2 (Ingwer-Trunk 0,8452, Melya 0,8445; Ebi
  Tempura und Gyoza nicht oben) · „passendes Getränk zu Gulasch“ 9 → 3 · Erfrischendes 2 · Winter 2 · Fisch 0 · ohne Fleisch 5 · Kuchen mit Obst 2 ·
  Steuererklärung 0. Die Werte liegen in `tests/sinn_messwerte.json` (Grundlage des gestellten Modul 04 in der Probe).
- **Vollbild am Handy:** ⛶ nahm den Griff schon weg (Kopf fehlt dort ohnehin). ⚠ **Gefunden auf main:** die Zurück-Geste beendete das Vollbild, verbrauchte
  aber den Verlaufsschritt des Getränks – das nächste Zurück verließ die App; Esc tat nichts. Jetzt eigener Verlaufsschritt `{fokus:true}` (nur unter
  1000 px), der Knopf nimmt ihn mit weg (`fokusZurueck`), Esc beendet, und verlässt das System das echte Vollbild, wird der Schritt ebenfalls zurückgenommen.
- Proben: `tests/smoke_neu_sinn_vollbild.mjs` **28 grün · 0 ROT** (auf main 10 grün · 15 ROT) · Gegenprobe `tests/gegenprobe_sinn_vollbild.mjs`
  **16 gefangen · 0 · 0 · 0** · `npm test` 276 · Nachbarn grün (kategorien 78, pwa 101, zusatz 92, navi_seiten 321, navi 55, menue 62, erste 19, sprachen 88,
  leiste_scroll 18; ansicht wie main 2 ROT) · Sprach-Schlüssel 0 fehlen (die fünf neuen Texte wortgleich aus den Tabellen des Rezeptbuchs).
- **Lighthouse Handy** (gzip-Server, je 5 Läufe abwechselnd, Median, vorher `origin/main` bc2b575): **79 → 80**, LCP 5453 → 5415 ms, FCP 1509 → 1508 ms,
  CLS 0, 578 → 582 KiB, Barrierefreiheit 100.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen; das echte Modell läuft in der Probe nicht im Browser (gestellt mit gemessenen Werten) ·
  `smoke_neu_bibliothek` (Bücher ziehen in der fliegenden Leiste, 420 px) wackelt auf beiden Ständen (main 1 von 3 rot, Zweig 4 von 7) · die alte App
  (`index.html`/QC) ist nicht angefasst, `md5sum` beider gleich.

## 📖 Handbuch neu: Einleitung, Stichpunkte, Vorschaubild mit rotem Kreis, „Zeigen“ (Klaus 22.12.2026, PWA 10.0.85, Kern unverändert)

Klaus: *„Wenig Text, stichpunktartig, was kann das Mixarium und welche Funktion mit den entsprechenden Buttons dazu. Was kann man wo einstellen? Wenn es
geht, die entsprechende Seite mit aufrufen. Wenn ich mit der Maus auf den Punkt gehe, sehe ich als Vorschau ein Bild davon, und die Stelle ist rot
eingekreist.“* · *„Vorher eine Zusammenfassung in der Einleitung, was die App alles kann.“* Gleiche Bauart wie Mein Rezeptbuch (parallel gebaut).
- **`neu/handbuch.mjs`** (lädt erst beim Öffnen, nicht mehr auf dem Startweg): `einleitung(L)` (11 Stichpunkte), `handbuch(L)` = 19 Themen mit
  87 Punkten „Tipp auf X → Y“, davon **72 mit Kennung**; `ZIELE[kennung] = [weg, selektor, art]` (art `b` nur breit, `h` nur Handy, `''` beides).
- **Zeigen** (`hbZeige` in `neu/app.mjs`): schließt das Handbuch, schlägt die Seite über `HB_WEG` auf (`start`, `kopf`, `getraenk`, `werk`, `gmenue`,
  `mix`, `neu`, `navoffen`, `einkauf`, `karte`, `plan`, `labor`, `einst:<thema>`), wartet bis 2 s auf nachgeladene Seiten (die Einkaufsliste lädt ihren
  Baustein bei Bedarf – ohne Warten traf die Wache dort nichts) und legt `.hb-ring` (rot, pulsierend, bei „weniger Bewegung“ ruhig) um die Stelle; ein
  Tipp irgendwohin nimmt ihn weg. Fehlt die Stelle auf diesem Schirm: ehrliche Meldung. `navoffen` klappt die Leiste nur fürs Zeigen auf (nicht gespeichert).
- **Vorschau** (`#hb-vor`, außerhalb der App, `pointer-events:none`): Hover über den Punkt (Maus), Fokus (Tastatur) oder Tipp aufs Bild-Symbol (hält fest;
  noch ein Tipp schließt). Neben dem Fenster, sonst über/unter dem Punkt; verschiebt nichts. ⚠ Am Handy öffnet schon der Fokus des Tipps die Vorschau –
  das Bild-Symbol schaltet sie nur fest und wieder zu.
- **Bilder:** `tools/handbuch-bilder.mjs` (Playwright, derselbe Weg wie „Zeigen“, Ausschnitt 16:10 um die Stelle, roter Kreis, WebP 480 × 300, Ziel ≤ 22 KB)
  → `neu/handbuch-bilder/<kennung>.webp`, **72 Bilder, zusammen 573 KB**, größtes 22 KB. Geladen erst bei Hover/Fokus/Tipp, nicht im Start-Vorrat des SW
  (der SW legt sie beim ersten Abruf in den Cache). **Ändert sich ein Knopf oder ein Punkt: Bilder neu bauen.**
- **Sprachen:** Deutsch und Englisch im Code; es/fr/it/pt/ru/zh **maschinell** übersetzt (114 Texte je Sprache, Fachwörter wie in den bestehenden Tabellen:
  „Ajustes → Organización …“). `tools/sprach-schluessel.mjs --pruefe` 0 fehlen.
- Proben: `tests/smoke_neu_handbuch.mjs` (Teile 1–5: Aufbau und Startweg, **Wache** – jeder Selektor trifft auf seiner Seite genau ein sichtbares Element,
  1280 px 70 Punkte, 412 px 57 –, Vorschau, Zeigen, Sprachen); auf main 12 grün · 7 ROT · Absturz. Gegenprobe `tests/gegenprobe_handbuch.mjs` **20 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker**; die Probe selbst **38 grün · 0 ROT**. `npm test` 276 · Nachbarn grün (pwa 101, zusatz 92, sprachen 88, menue 62, erste 19, navi 55, navi_seiten 321, sinn_vollbild 28, leiste_scroll 18, bibliothek 60, einkauf_laeden 35; ansicht wie main 2 ROT).
  `smoke_neu_zusatz` Teil 21 **benannt ersetzt**: zählte `#handbuch p` – mit Stichpunkten wären Englisch und Spanisch bei 0 = 0 still grün gewesen; jetzt `.hb-t`.
- **Lighthouse** (lokaler gzip-Server ohne Cache-Kopfzeilen, `/Mein-Mixarium/neu/index.html`, abwechselnd, Median; vorher = `origin/main` c45dafc): Handy
  (5 Läufe) **80 → 80**, LCP 5236 → 5225 ms (Spannen 5213–5524 / 5214–5350), TBT 30 → 26 ms, CLS 0, **582 → 580 KiB** – `handbuch.mjs` lädt beim Start nicht
  mehr; Computer (5 Läufe) **98 → 98**, LCP 1190 → 1185 ms; Barrierefreiheit 100/100. FCP am Handy streut auf dem Zweig stark (906–1657 ms, main 1505–1509).
- ⚠ **Eigene Funde in der Probe:** (1) „Vorschau bleibt nach dem Schließen stehen“ rutschte zuerst durch – Esc verschiebt den Fokus, und der Fokus-Weg räumt
  eine nicht festgehaltene Vorschau ohnehin weg; gemessen wird jetzt mit festgehaltener Vorschau und ×. (2) Der Fall „Tipp aufs Bild-Symbol öffnet nichts“
  war falsch benannt (siehe oben) und heißt jetzt „schaltet nicht um“.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · Bilder zeigen die Startgetränke an 1280 bzw. 412 px, nicht Klaus' eigene Sammlung · Punkte ohne Kennung
  (15, z. B. „Weniger passend“, Ziehen im Einkauf, Bons) haben kein Bild, weil die Stelle erst mit Daten oder Netz entsteht · die Übersetzungen der sechs
  Sprachen sind maschinell · die alte App (`index.html`/QC) ist nicht angefasst, `md5sum` beider gleich.

### 🔗 Nachtrag 10.0.86: Fenster, Suche, Vorschau und Ring aus dem Kern 0.55.0 (22.12.2026)

Mit Mein Rezeptbuch #603 abgestimmt; Kern per Pin `944dac9` (`node tools/kern-nachziehen.mjs ../Mein-Rezeptbuch`). App-eigen bleiben **Inhalt**
(`neu/handbuch.mjs`, `ZIELE`), **Wege** (`HB_WEG`/`hbWeg`) und **Bilder** (`tools/handbuch-bilder.mjs`, `neu/handbuch-bilder/`).
- `hbOeffnen` baut den Inhalt in die Form des Kerns (`{ titel, einleitung, themen }`, Punkte über `punkt(text).zeig(weg, wahl, kennung)` plus `art`, das
  der Kern übergeht) und ruft `handbuchStil`, `handbuchHtml(h, { sprache, ic, esc })`, `handbuchBinden(…, { h, bildPfad, zeigen })`. Neu dadurch: **Suchfeld**
  `#hb-suche`. Punkte heißen jetzt `li[data-hb="<thema>.<punkt>"]`; die Kennung liefert `__mixarium.handbuch.kennung(s)`, umgekehrt `stelle(kennung)`.
- `hbWeg` wartet mit `warteAuf` des Kerns und meldet `{ roh, da }`: **die Wache verlangt jetzt genau ein sichtbares Element, das auch obenauf liegt**
  (`elementFromPoint`) – strenger als vorher, alle 70 bzw. 57 Punkte bestehen. `hbZeige` legt den Ring mit `zeigeRing` (rot `#e0302a`, Ellipse).
- Übernommen damit: der **400-ms-Riegel** am 🖼 (ein Tipp öffnet am Handy oft schon über Fokus oder Zeiger) und **Fokus nur bei `:focus-visible`**.
  Die eigene Vorschau `#hb-vor`, der eigene Ring und deren CSS sind raus; app-seitig bleibt nur `.mx{--line:var(--linie);--mut:var(--muted)}`.
- Sprachen: „Zeigen“, „Vorschau …“ kommen aus den Kern-Tabellen; die drei app-eigenen Fassungen sind aus `neu/sprachen/*.mjs` entfernt.
- Proben: `smoke_neu_handbuch` **40 grün · 0 ROT** (neu: Kern-Stil und Suchfeld, Suche „Laden“, Fokus per Tab statt `focus()`, Tipp-Abstand 500 ms);
  Gegenprobe neu geschnitten auf das, was die App beiträgt (Fälle zum Kern-Verhalten selbst sind im Rezeptbuch gegengeprüft).
- Gemessen: Gegenprobe **19 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker** (erster Lauf 18 · 0 · 1: der Fall „Startweg“ suchte noch
  den alten Wortlaut „lädt“, die Probe sagt jetzt „laden“, weil sie auch den Kern-Baustein prüft). Auf main (10.0.85) ist die neue Probe rot (4 grün · 2 ROT).
  `npm test` 276 · Kern-Pin geprüft · Sprach-Schlüssel 0 fehlen, 0 überzählig · Nachbarn grün (pwa 101, zusatz 92, sprachen 88, menue 62, erste 19, navi 55,
  sinn_vollbild 28, leiste_scroll 18, einkauf_laeden 35, bibliothek 60). Bilder neu gebaut (72, 573 KB; 34 Dateien geändert, u. a. die Fassung im Kopf).
- **Lighthouse** (gzip lokal, je 5 Läufe abwechselnd, Median, vorher `origin/main` b60f7c9): Handy **80 → 80**, LCP 5365 → 5367 ms, 580 → 579 KiB; Computer
  **98 → 98**, LCP 1181 → 1181 ms; Barrierefreiheit 100; kein Handbuch-Baustein beim Start. ⚠ Am Gerät nicht gemessen. Alte App nicht angefasst, md5 gleich.

## 🎙 Mikrofon bleibt nach „Stopp“ nicht an (23.12.2026, PWA 10.0.87, Kern 0.55.1 wie Mein Rezeptbuch 0.42.1)

Fund der Workflow-Hauptsitzung (im Rezeptbuch #605): Diktat „Auf dem Gerät“ (Whisper) – wer „Stopp“ tippte, bevor `getUserMedia` fertig war (Erlaubnis-Abfrage,
Sprachwechsel), bekam das Mikrofon danach trotzdem geöffnet, und es schloss nie; die Aufnahme-Zusage hing.
- **Kern 0.55.1** per Pin (`ebf8b2a`, `node tools/kern-nachziehen.mjs ../Mein-Rezeptbuch`): früher Stopp endet sofort mit `{ abgebrochen: true }`, ein spät
  aufgehendes Mikrofon wird beim Eintreffen geschlossen, nur eine Aufnahme zugleich, `beiOffen()`; `geraetErkennung` meldet die Phase `startet` bis zum
  Mikrofon; scheitert der Aufbau nach dem Öffnen, wird das Mikrofon geschlossen und der Fehler gemeldet.
- **App** (`neu/spracherkennung.mjs`): Diktat zeigt in der Phase `startet` „Mikrofon startet …“ unter dem Feld (`diktatWahl`, `phase.startet`); im Testfeld
  `T.laeuft = 'startet'` mit bedienbarem „Fertig“, `beiOffen` schaltet auf „Whisper hört zu …“, ein Ergebnis mit `abgebrochen` geht nicht an die Stufen.
  „Mikrofon startet …“ in sechs Sprachen (maschinell, wortgleich aus den Tabellen des Rezeptbuchs).
- **Keine Mikrofonwahl:** weder Kern noch App kennen `deviceId` oder `mikrofone()` – der Fall „Stopp während der Wahl“ entfällt hier.
- Proben: `tests/smoke_mikrofon_stopp.mjs` **49 grün · 0 ROT** (Teile 1–6 Kern wie im Rezeptbuch, 7 Testfeld und 8 Diktat in der App, mit gestellter
  Whisper-Stufe „Klein“ und gestelltem `getUserMedia` mit 1,5 s Verzögerung); auf main **18 grün · 23 ROT**. Gegenprobe `tests/gegenprobe_mikrofon_stopp.mjs`
  (Kern-Fälle aus dem Rezeptbuch + 6 App-Fälle, Wegwerf-Kopie, `NUR_ANKER=1`, `NUR_FALL=…`): **15 gefangen · 0 durchgerutscht · 0 aus falschem Grund · 0 tote Anker**.
  `npm test` 276 · Sprach-Schlüssel 0 fehlen · Nachbarn grün: sprache_geraet 28, spracherkennung 22 (ohne Modell), sprachen 88, pwa 101, menue 62, handbuch 40.
- ⚠ **Eigene Funde in der Probe:** (1) auf main hing das Testfeld nach dem frühen Stopp, die Probe starb an einem Zeitlimit statt an einer roten Zeile –
  Teil 7/8 steht deshalb in einem `try`, der als ROT zählt, und zwar schon ab dem App-Start; (2) die erste Gegenprobe-Kopie trug nicht alles, was `neu/`
  lädt (`getraenke`, `ausgaben`, `beispiele`) – die App startete nicht, und ein App-Fall stand als „nicht gefangen“ da. Die Gegenprobe zählt einen Lauf
  ohne Schlusszeile jetzt als „aus falschem Grund“. (3) „nichts an Whisper“ hat einen Selbst-Riegel: nach einer echten Aufnahme springt der Zähler an.
- **Lighthouse** (gzip-Server im selben Prozess, ohne Cache-Kopfzeilen, `/Mein-Mixarium/neu/index.html`, je 5 Läufe abwechselnd, Median; vorher = `origin/main`
  175f2a1): Handy drei Runden **80 → 79 · 80 → 79 · 79 → 80**, LCP 5366 → 5379 · 5357 → 5363 · 5357 → 5354 ms (Spannen überlappen jedes Mal), CLS 0,
  579 → 580 KiB; Computer **98 → 98**, LCP 1159 → 1194 ms (Spannen 1058–1185 / 1187–1202). Gleichauf; der Punkt am Handy liegt an der Rundungsgrenze.
  ⚠ Eigener Fund beim Messen: mit `execFileSync` blockierte das Messskript seinen eigenen Server – Lighthouse lief ins Leere; jetzt asynchron.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · Whisper rechnet in der Probe nicht (die Stufe ist gestellt) · die Handbuch-Bilder zeigen weiter
  „10.0.86“ im Kopf (nicht neu gebaut) · die alte App (`index.html`/QC) ist nicht angefasst, `md5sum` beider gleich.

## 🔎 Bedeutungssuche auch neben Worttreffern (Auftrag R7, Klaus 25.12.2026, PWA 10.0.88, Kern 0.56.0 wie Mein Rezeptbuch 0.43.0)

Klaus (Fund der Workflow-Hauptsitzung): *„bricht ja die Bedeutungssuche ab, weil sie schon etwas gefunden hat. Also würde sie nie die Bedeutungssuche
anspringen.“* **Ersetzt** ist die Regel vom 24.11. („zuerst Wortsuche; nach Bedeutung nur, wenn sie nichts findet“).
- **Kern 0.56.0** per `tools/kern-nachziehen.mjs` von Mein Rezeptbuch main @ 6f99d63 (#606). Neu: `sucheBedeutungStufen(…, { ohne })` – Worttreffer fallen aus oben und unten heraus, die Schwelle misst
  weiter am besten Treffer überhaupt, unten wird bis 12 aufgefüllt (hier höchstens 13 − Worttreffer − oben).
- **App:** Worttreffer sofort (`#wort-treffer`); Bedeutung nur, wenn die Sinn-Suche an ist **und** das Modell schon geladen (`sem.korpus`); mit Worttreffern
  und ohne Modell kein Laden, keine Meldung (Riegel in `semPlanen` und `semLauf`). Darunter **„Passt auch nach Bedeutung“**; mit Worttreffern wird nur
  `#sinn-teil` neu gezeichnet (die Worttreffer bleiben dieselben Elemente, der innere Scroll-Kasten bleibt stehen). Statuszeile „2 nach Wort · 2 nach
  Bedeutung · 9 weniger passend“ bzw. „… · nach Bedeutung nichts dazu“; die vier Texte wortgleich aus den Tabellen des Rezeptbuchs (dort maschinell übersetzt).
- **Gemessen** mit dem echten Modell an den Suchtexten dieser App (aus dem laufenden Browser abgelesen, wie Runde 4c): „mango“ → 2 nach Wort (Tropische
  Kokostraum-Bowle, Tropical-Sunrise-Bowle), dazu Bora Bora 0,8167 und Tropical Creamwave 0,8152; „ananas“ → 4 nach Wort, dazu Frucht-Shake 0,8416.
  Von 15 Wortfragen mit Worttreffern kam nur bei mango, ananas und süß oben etwas dazu. Werte in `tests/sinn_messwerte.json`.
- Proben: `tests/smoke_neu_sinn_wort.mjs` **21 grün · 0 ROT** (auf main 2 grün · 9 ROT) · Gegenprobe `tests/gegenprobe_sinn_wort.mjs` **8 gefangen · 0 · 0 · 0**
  (benannte Grenzen: Kern- und App-Filter oben decken einander, ebenso die Riegel in `semPlanen`/`semLauf`; je ein gemeinsamer Fall; den Kern-Riegel „Schwelle
  am besten Treffer überhaupt“ prüft der Kern-Test im Rezeptbuch). `smoke_neu_kategorien` Zusicherung „findet die Wortsuche etwas, wird nicht nach Bedeutung
  gesucht“ **benannt ersetzt** durch „steht genau einmal da, Statuszeile nennt beides“ (78 grün). `npm test` 276 · 0; `smoke_neu_sinn_vollbild` 28,
  `gegenprobe_sinn_vollbild` 16 · 0 · 0 · 0 (ein Anker nachgezogen); `smoke_neu_pwa` 101, `smoke_neu_zusatz` 92, `smoke_neu_sprachen` 88.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · das echte Modell lief nur in Node · Lighthouse (Handy, nachgemessen in der Hauptsitzung, je 5 Läufe
  abwechselnd, Median): main 69 · FCP 3,15 s · LCP 9,17 s · TBT 22 ms → 69 · 3,15 s · 9,17 s · 20 ms, gleichauf.

## 🔎 Sinn-Suche liest sichtbar und verlässlich (Auftrag R8, Klaus 26.12.2026, PWA 10.0.89, Kern 0.57.0 wie Mein Rezeptbuch 0.44.0, Draft #607)

Klaus' Befund betraf die **Rezeptbuch-APK 0.43.0**: dort war beim Einschalten kein Lesen zu sehen, und neue Rezepte fand er nur nach Wort. Im Mixarium
(APK und PWA) sah er das Lesen. Der Code hier war aber derselbe, also galt die Lücke auch hier. Gebaut wie im Rezeptbuch.
- **Ersetzt:**
  - das stille `catch { continue; }` in `korpus()` (Kern): Fehlschläge werden jetzt gezählt und mit dem ersten Grund gemeldet, der Fortschritt läuft auch beim Scheitern weiter;
  - „Sinn-Suche bereit“ nach einem leeren Korpus;
  - die Regel „gelesen wird nur beim Einschalten und bei einer Suche“;
  - `SR.bedeutungBereit` und `init` bei jeder Suche (jetzt einmal je Ladung).
- **Einige Getränke nicht lesbar:** Meldung „n von m Getränken konnten nicht gelesen werden (Grund)“ mit „Erneut versuchen“. Die nächste Suche versucht sie noch einmal.
- **Alle nicht lesbar:** ein Fehler, kein „bereit“.
- **Modell aus dem Ordner „KI-Modelle“ geht nicht:** Die App lädt es einmal ohne den Ordner frisch aus dem Netz und sagt das. Der Ordner bleibt, wie er ist. Beim Start lädt sie nie von selbst neu; dort steht „Erneut versuchen“.
- **Lesen beim Start:** Ist die Sinn-Suche an und liegt das Modell in der Ablage (`liegtDa`) oder im Cache (`modellImCache`), liest die App im Leerlauf, mit Ladebalken, danach „Sinn-Suche bereit · n Getränke gelesen“. Sonst liest sie beim Start nicht.
- **Bauart:**
  - Die Logik steht in `neu/sinn-lesen.mjs` und lädt erst, wenn die Sinn-Suche gebraucht wird. Das Modul steht auch in `tools/sprach-schluessel.mjs` und im Service Worker.
  - Für das Sprach-Werkzeug muss es `const { L, … } = c;` heißen, mit L zuerst.
  - Die sieben neuen Texte sind in sechs Sprachen maschinell übersetzt, dazu „{0} nicht lesbar“.
- **Kern-Pin:**
  - `KERN-PIN.json` zeigt auf Mein Rezeptbuch main @ `bdd7bbe` (#607, Kern 0.57.0), umgestellt vor dem Merge am 28.12.2026.
- **Proben:** `tests/smoke_neu_sinn_lesen.mjs` mit fünf Teilen, Modul 03 und 04 gestellt: **32 grün · 0 ROT**.
  - Auf main: Teil 1 1 · 8, Teil 2 0 · 7, Teil 3 2 · 3, Teil 5 3 · 1; Teil 4 ist grün, weil dort nichts geschieht.
  - Gegenprobe `tests/gegenprobe_sinn_lesen.mjs`: nur App-Fälle. Die Kern-Fälle stehen im Rezeptbuch, weil der Kern byte-gleich ist. Ergebnis **16 gefangen · 0 · 0 · 0**.
    ⚠ Der erste Lauf meldete **15 · 0 · 1**: ein Fall trug noch den Namen der roten Zeile aus dem Rezeptbuch („das neue Rezept“).
  - `npm test` 276 · 0, Kern-Pin geprüft, Sprach-Schlüssel 0 fehlen. Nachbarn grün: sinn_wort 21, sinn_vollbild 28, start_bilder 21, pwa 101, sprachen 88, zusatz 92.
  - Lighthouse (Handy-Profil, je 5 Läufe abwechselnd, Median, zwei Runden): FCP 3,15/3,15 s beide Male; LCP 9,10 → 9,25 s und 9,10 → 9,19 s, die Spannen überlappen.
    ⚠ Im Rezeptbuch ergab main gegen main 0,1 s Abstand. Der Startweg ist roh um 1,7 KB gewachsen (bedeutung.mjs +1,8, app.mjs −1,0).
- ⚠ **Nicht gemessen:**
  - am Gerät nichts;
  - die Ursache in Klaus' Rezeptbuch-APK ist nicht belegt;
  - transformers.js kann beim Lesen nach dem Start aus dem Netz kommen, das Modell nicht.

### Nachtrag R8 (Klaus 26.12.2026): leerer Index, Frist, Zahl, „Weniger passend“ bei Worttreffern

- Wie im Rezeptbuch, Kern-Pin `ae9731e`. Einzelheiten und Messwerte stehen in dessen CLAUDE.md.
- Ein leerer Index gilt nie als bereit (`sem.korpus?.length`).
- Jede Suche endet nach `SEM_SUCHFRIST` = 30 s mit einer Meldung.
- „bereit“ kommt immer mit Zahl.
- Der Hinweis auf „KI prüft“ bei „passt zu“ steht auch ohne Treffer.
- **„Weniger passend“ bei Worttreffern:** nur Einträge ab `SINN_BODEN` = 0,80, höchstens `SINN_WENIGER_WORT` = 5 (Kern). Gemessen an den 13 Getränken, vorher → jetzt: mango 9 → 2, ananas 8 → 2, heiß 11 → 4, zitrone 8 → 0, minze 12 → 1.
  - **Ersetzt** ist „füllt auf (9 = 13 − 2 − 2)“ in `smoke_neu_sinn_wort`.
- **Folge, gemessen:** Oben und unten standen schon nach Kosinus. Die Worttreffer stehen in der Folge des Bestands, etwa bei „ananas“: 0,8413 · 0,833 · 0,816 · 0,8376. Daran ist nichts geändert; die Frage liegt bei Klaus.
- **Proben:**
  - `smoke_neu_sinn_lesen` **43 grün · 0 ROT**. Die Teile 6–8 sind auf main rot: 0 · 5, 1 · 2, 1 · 2.
  - Gegenproben, voll gefahren: `sinn_lesen` 19, `sinn_wort` 7, `sinn_vollbild` 16, je gefangen · 0 · 0 · 0.
  - ⚠ Nach meinem ersten Commit hatte `gegenprobe_sinn_vollbild` **vier tote Anker**, weil Code nach `neu/sinn-lesen.mjs` gewandert war. Jetzt sind sie nachgezogen.
  - „der Kern lässt Worttreffer unten stehen“ ist seit R8 nur noch ein Fall des Kern-Tests im Rezeptbuch.
  - `npm test` 276 · 0. Nachbarn grün: sinn_wort 21, sinn_vollbild 28, pwa 101, zusatz 92.

### „Nach Passung“: Worttreffer nach Kosinus (Klaus 26.12.2026, wie Mein Rezeptbuch 15615a1)

- **Was gilt:** Ist die Sinn-Suche an und der Index gelesen, stehen die Worttreffer nach Kosinus absteigend (Kern `nachPassung`). Ein Treffer ohne Vektor kommt ans Ende. Ist die Sinn-Suche aus, bleibt die eigene Reihenfolge.
- ⚠ **Ausnahme vom „nichts springt“ aus R7:** `wortUmsortieren()` stellt dieselben Elemente um. Die Scrollposition bleibt; gemessen wird am inneren Kasten, der scrollt.
- **Gemessen** mit dem echten Modell bei „ananas“: Bora Bora vor Sunrise vor Creamwave vor Kokostraum.
- **Proben:**
  - `smoke_neu_sinn_wort` Teil 4.
  - In Teil 1 heißt die Zusicherung jetzt „dieselben Elemente“ statt „erstes Element“.
  - Gegenprobe `sinn_wort` mit **9 gefangen · 0 · 0 · 0**. Benannte Grenze: `E.sinn` in `wortFolge` und das Zurücksetzen von `sem.fuer` decken einander.
- **Nicht gebaut:** „Aus und An verwerfen den Index“. Der Grund ist derselbe wie im Rezeptbuch: Die Probe kann ihn nicht unterscheiden. Hier war er schon gebaut und ist wieder entfernt.

## 💾 Vektoren der Sinn-Suche überleben den Neustart (Klaus 26.12.2026: „Es muss funktionieren.“, wie Mein Rezeptbuch c04ffd0)

Bauregel für alle Apps: Sage [`docs/BAUREGEL_BEDEUTUNGSSUCHE.md` @ `77bce5d3`](https://github.com/lausiklauskn-png/Sage-Protokol/blob/77bce5d360a0dee95245acdb76709a285a3b55b3/docs/BAUREGEL_BEDEUTUNGSSUCHE.md) (einzige Quelle seit 28.12.2026).
- **Kern `kern/suche/vektorspeicher.mjs`** (Pin `c04ffd0`): IndexedDB `KuechenKern-vektoren-mixarium`, Fingerabdruck SHA-256, `MODELL_KENNUNG`, Abgleich nur des Unterschieds, blockweise gespeichert.
- **App:** `sinn-lesen.mjs` bekommt `vektorDb`, `semLauf` ruft `semBereit({ suche: true })` auf.
  - Ist alles aktuell, lädt kein Modell und es gibt keinen Ladebalken, nur „Sinn-Suche bereit · 13 Getränke gelesen“.
  - Gibt es einen Unterschied, steht dort „n neue/geänderte Getränke werden gelesen“.
  - Bei neuer Kennung: „Neues Sprachmodell – alle Getränke werden einmal neu gelesen“.
  - Bei vollem Speicher sagt die App es einmal.
- **Sicherung und Tresor tragen die Vektoren nicht.**
- **Proben:**
  - `tests/smoke_neu_vektoren.mjs` **39 grün · 0 ROT**. Der Abgleich von 2800 gestellten Einträgen dauerte **253 ms**.
  - Teil K (Abbruch mitten im Lesen) läuft hier nicht: 13 Getränke sind weniger als ein Block von 25. Gedeckt ist er im Rezeptbuch.
  - Gegenprobe `tests/gegenprobe_vektoren.mjs` (nur App-Fälle): **9 gefangen · 0 · 0 · 0**.
    ⚠ Der erste Lauf meldete 8 · 1 durchgerutscht. Die älteren Proben schalten die Sinn-Suche über den Schalter ein; das füllt jetzt schon den Vektorspeicher, und der Start hatte nichts mehr zu lesen. `smoke_neu_sinn_lesen` leert den Speicher deshalb vor dem Neustart.
  - Voll gefahren: `gegenprobe_sinn_lesen` 19, `sinn_wort` 9, `sinn_vollbild` 16, je gefangen · 0 · 0 · 0.
  - `npm test` 276 · 0. Nachbarn grün: sinn_lesen 43, sinn_wort 31, sinn_vollbild 28, pwa 101, zusatz 92.
- ⚠ **Grenze:** Am Gerät ist nichts gemessen.

## ⏳ Frist je Einbettung in Wachzeit · vom Gerät neu laden · Netz nur nach Frage (Klaus 26.12.2026, wie Mein Rezeptbuch 2f82164)

Bauregel: Sage [`docs/BAUREGEL_BEDEUTUNGSSUCHE.md` @ `77bce5d3`](https://github.com/lausiklauskn-png/Sage-Protokol/blob/77bce5d360a0dee95245acdb76709a285a3b55b3/docs/BAUREGEL_BEDEUTUNGSSUCHE.md) (Kennung, Fristen, Funde; einzige Quelle).
- Jede Einbettung hat 20 s Frist, gezählt nur, solange die Seite sichtbar ist; das Lesen des Bestands hat keine Gesamtfrist. Die Suchfrist 30 s gilt nur für eine Suche, auch in Wachzeit.
- Hängt es: alter Worker beendet, Modul 03 vom Gerät neu. Hängt es wieder und kam das Modell aus dem Ordner „KI-Modelle“: Frage „Neu aus dem Netz laden (ca. 120 MB)?“. Nie ungefragt, nie beim Start.
  ⚠ **Ersetzt** die Selbstheilung „einmal ohne den Ordner aus dem Netz“ vom selben Tag.
- Kennung `…|dim384|q8|praefix-e5-1|transformers-2.17.2`; ein Eintrag ohne Kennung gilt als heutiges Modell (e5-small 761b726d). Ohne Ablage lädt Modul 03 „main“ von Hugging Face (benannte Grenze).
- Modul 03 aus Sage (#1226) wird erst nachgezogen, wenn es auf Sage main ist.
- Proben: `smoke_neu_sinn_lesen` (Teile 2, 9, 10), `smoke_neu_vektoren` (M), Gegenproben `gegenprobe_sinn_lesen`, `gegenprobe_vektoren`. ⚠ Am Gerät nicht gemessen.

## 🧩 Sage-Module nachgezogen: 03 eigener Vorrat · 04 Maske · 23 nur Eigenes (Auftrag R9, 28.12.2026, PWA 10.0.90, Kern 0.57.0 wie Mein Rezeptbuch #608)

Byte-gleich aus Sage `src/modules/` @ `77bce5d3`, sha256 geprüft: `03_embedding.js` `1293977f…2078` · `04_match.js` `53086b41e9a3…` ·
`23_rendezvous.js` `494e2542ab08…` · `23_rendezvous_ui.js` `4220e1650e1c…`. Nicht mitgenommen: Sage-Entwürfe #1222–#1224.
- **04:** `window.SAGE_KI_MASKE_AUS = true` in `neu/app.mjs` (beim Start) und im Kopf der alten App (QC und `index.html`, byte-gleich). Ohne ihn sperrt 04 den
  KI-Richter. „KI prüft“ der neuen App läuft über `kern/suche/richter.mjs`, nur auf Knopfdruck.
- **23:** Kopf der alten App `window.SBKIM_VORRAT_PRAEFIX = ["precache-mixarium-sw-", "runtime-mixarium-sw-"]` (die Vorräte fangen nicht mit dem App-Namen an);
  `localStorage.clear()` in `helpAction('reset')` → die drei eigenen Schlüssel wie `clearAll()` (`mix9m`, `mxms9m`, `mxfd9m`). `app-sw.js` v135 → v136.
- **03:** eine vollständige Kopie im „transformers-cache“ geht vor, wenn die Wurzel nicht antwortet; beim Rückfall wird nur die eigene gelöscht. Modellkennung unverändert.
- **Texte geprüft:** „Netz nur auf Knopfdruck“ steht hier nur bei TheCocktailDB, Beispielpaketen und KI, das stimmt. ⚠ Modul 23 sagt „Verbunden wird erst auf deinen
  Knopfdruck“, `sbkim/sbkim-init.js` lauscht in der alten App beim Öffnen am Relais (`listenNostr`): Sage-Code, an die Hauptsitzung gemeldet.
- Proben: `tests/smoke_r9_sage_module.mjs` **33 grün · 0 ROT** (auf main 13 ROT), Gegenprobe `tests/gegenprobe_r9_sage_module.mjs` **10 gefangen · 0 · 0 · 0**.
  `npm test` 276 · 0. Nachbarn grün: zusatz 92, sinn_lesen 61, vektoren 43, sinn_wort 31, sinn_vollbild 28, a5_suchfeld 8, rollout_a1a4 14.
- Lighthouse (Handy, Median, main/Zweig): neue App (5 abwechselnd) 69/69 · FCP 3,15/3,15 s · LCP 9,31/9,24 s · TBT 17/14 ms.
  ⚠ **Alte App (15 Läufe, drei Runden, Reihenfolge getauscht): 56/55 · FCP 6,67/6,77 s · LCP 9,23/9,46 s · TBT 185/228 ms – knapp schlechter.**
  Die Module sind zusammen +31 KB größer und laden nach dem Laden der Seite; im Rezeptbuch ergab dieselbe Änderung über 10 Läufe 55/55 und TBT 170/166 ms.
- Kern-Pin auf den Merge-Commit `daa1dab` von Rezeptbuch #608.
- ⚠ **Benannte Grenzen:** am Gerät nicht gemessen · transformers.js in der Probe gestellt.

## 🔄 Abgleich zwischen Geräten · Einkaufsliste per Sprache · Neues in Rot (Klaus 29.12.2026, PWA 10.0.91, Kern 0.58.0 wie Mein Rezeptbuch #609)

- **Klaus:** „die Rezepte … über Tablet und Handy abgleichen … genauso wie das Portemonnaie“ · „Das, was dann noch zusätzlich kommt, wird rot markiert“ · „füge 10 Eier hinzu“.
- **Ab Werk aus.** Einstellungen › Sichern › „Mit anderen Geräten abgleichen“ (auch „Abgleichen“ an der Einkaufsliste). Erstes Gerät mit dem Zugangscode, jedes weitere mit vier Ziffern und Prüfzahl;
  „Einkaufsliste und Getränke“ oder „Nur die Einkaufsliste“. Verschlüsselt über den eigenen Server (Repo Datei-Post, `briefkasten.mjs`; `tests/briefkasten/` ist die Kopie), jeder Teil liegt dort höchstens sieben Tage.
- **Aufteilung:** Ablauf und Mischen im Kern (`kern/abgleich/`, nur per Pin), Übersetzer `getraenke/abgleich.mjs` (rein), Fenster und Takt `neu/abgleich.mjs` (lädt nur, wenn er an ist). Die Regeln des Kerns stehen in der
  `CLAUDE.md` von Mein Rezeptbuch (Abschnitt „Abgleich zwischen Geräten“) und gelten hier genauso.
- **⛔ Hier anders:** (1) Auf der Liste stehen fertige Posten mit Mengen. Die Menge ist die Summe der Beiträge je Gerät (`von` am Posten); so geht nichts verloren, wenn zwei Leute zum selben Posten dazutun.
  (2) Die App ändert Getränke und Posten an Ort und Stelle. Darum behält ein geändertes Getränk sein Objekt (`anOrt`), und „Rückgängig“ vergleicht mit Abschriften. (3) `alcohol: false` ist eine Angabe und reist als Wort
  „nein“. Entferntes lebt mit genau dem wieder auf, was jemand ungesehen dazugetan hat. (4) Eigenes Kennwort `mixarium-abgleich-1`, nie ändern: ein Rezeptbuch kann sich nicht versehentlich verbinden. (5) Das Siegel liegt als `abgSiegel` nur auf der Platte, nie in einer Sicherung.
- **⛔ Regeln für Neues:** Geschrieben wird nur über `gespeichert()`. Wer den ganzen Stand austauscht, geht durch `ersetzeSammlung(s, buch)`. „Rückgängig“ immer als `melde(…, L('Rückgängig', 'Undo'), …)`. Ein Formular merkt sich,
  wovon es ausging (`Z.fenster.von`, `anfang`), nur Angefasstes gilt; haben beide denselben Text geändert, bleiben beide Fassungen.
- Rot (`E.ekNeu`, nur auf diesem Gerät), bis abgehakt oder × getippt; war etwas abgehakt und wird mehr gebraucht, ist es wieder offen. Am Handy stehen die Knöpfe über der Liste in je einer Zeile.
- Proben: `tests/smoke_neu_abgleich.mjs` 77 (A Sprache, B Liste und Rot, C nur Liste, Löschen, Beenden, D nichts geht verloren; E „Rückgängig“ bei Liste und Karte), `tests/getraenke/geraete-abgleich.test.mjs` 12, der Kern in Mein Rezeptbuch.
- Unabhängig geprüft 29.12.2026: neun Funde, alle behoben und als Probe festgehalten (sechs davon im Kern).
- ⚠ **Benannte Grenzen:** am Gerät und über den echten Server nicht gemessen · bei geschlossener App läuft nichts · Titel, Datum und Gästezahl einer Getränkekarte: speichern zwei zugleich, gilt das spätere Formular ganz ·
  zweimal dasselbe von Hand notiert steht zweimal da. Die Datenschutzseite nennt den Abgleich (Abschnitt 3a, acht Sprachen, von Klaus freigegeben 29.12.2026).

## 🍹 Verbinden mit QR-Code (Klaus 01.01.2027: „den leichten Weg mit dem Scan machen … auch bei mein Rezeptbuch und Mixarium“, PWA 10.0.94, Kern 0.69.0 wie Mein Rezeptbuch 0.62.0)

- `neu/verbinden-qr.mjs`: ein Gerät zeigt, das andere scannt, egal welches; wer schon verbunden ist, gibt. Zwei getrennte Wege: eigene Geräte („Mit anderen Geräten abgleichen“) und Freunde („Vom Server“, nur der Einladungslink). Ein Bild der einen Sorte öffnet nie ein Treffen der anderen.
- ⛔ Übergeben wird erst, nachdem am gebenden Gerät die Zahl des anderen abgetippt ist (ein Versuch) und gewählt ist, was es bekommt; am nehmenden wird dieselbe Zahl bestätigt. Treffpunkt: `kern/abgleich/verbinden-qr.mjs` (aus der Familienakte, nie von Hand ändern).
- ⚠ `zeichne()` schreibt die ganze Seite neu. Der Inhalt dieses Fensters ist darum EIN Element, das danach wieder eingehängt wird (`einhaengen`); sonst wären Kamera und halb getippte Zahl bei jeder Meldung weg.
- Android: Kamera-Erlaubnis (nicht verpflichtend) und `KameraReste` (alte Fotos aus „Foto machen“ gehen beim Start). Der QR-Leser jsQR liegt mit Lizenz im Paket und lädt erst beim Scannen.
- Proben `tests/smoke_neu_qr_verbinden.mjs` (GEGEN=1 bis 5), `tests/getraenke/verbinden-qr.test.mjs`. Kamera nur gestellt, nicht am Gerät.

## 🍹 Ein einzelnes Getränk in die gemeinsame Bibliothek (Klaus 01.01.2027, PWA 10.0.93, Kern 0.68.0 wie Mein Rezeptbuch 0.61.0)

- **Klaus:** „ich kann ein Rezept in meine Bibliothek legen und es wird dann mit einem Klick auf den Server gelegt … andere … abholen oder können es bearbeiten als eigene Version“.
- **Bedienung:** Getränk › Winkel › Zeichen „Bibliothek“ (auch unter „⋯“, dort schon vor dem Einrichten). Ein Buch: gleich hinauf mit „Rückgängig“; mehrere: kurz fragen; steht es dort mit anderem Text: zweite Fassung oder für alle ersetzen.
- **Ändern:** ein Getränk, das allen gehört, ändert niemand still. Die Änderung steht sofort in „… (eigene Fassung)“ (`eigen: 1`, geht nie hinaus), ein Tipp macht sie „Für alle“. ⛔ **Jeder Weg, der Text oder Bild eines Getränks ändert, ruft
  vorher `gemVorher(r)` und danach `geteiltesGeaendert(gem)`** (`neu/app.mjs`): Getränke ändern sich hier an Ort und Stelle, ohne Abschrift von vorher gäbe es nichts zu vergleichen. Die eigene Fassung ist dasselbe Objekt wie das geänderte.
- Der Ablauf steht im Kern (`rezeptDazu`, `rezeptZurueck`, `geteilt`), nie hier ändern. Sterne sind persönlich und fragen nicht. „Für alle“ gilt nur, solange das Getränk offen ist (`zeichne` setzt `RG.fuerAlle` zurück); hat inzwischen jemand anderes geändert, wird nichts überschrieben.
- Proben `tests/smoke_neu_getraenk_server.mjs` 31 (GEGEN=1–4 rot).
- ⚠ **Benannte Grenzen:** nicht am Gerät und nicht über den echten Server gemessen · „Bilder löschen“ in der Bilderverwaltung fragt nicht, mit „Aktualisieren“ geht es hinaus · mit dem Code statt des Links verbinden (Rezeptbuch) gibt es hier noch nicht, das kommt mit dem QR-Code.

## 👥 Gemeinsame Bücher auf dem Server (Klaus 29.12.2026, PWA 10.0.92, Kern 0.59.0 wie Mein Rezeptbuch 0.47.1)

- **Klaus:** „Rezeptbuch und Mixarium, da kann ich auf eine Bibliothek zugreifen … aus sonst woher holen, von meinem Rechner oder vom Server … ein geteilter, jeder hat Zugang“. Gebaut von HS-NEU.
- **Bedienung:** Bibliothek › „Vom Server“ oder ＋ › „Vom Server holen“ (`neu/regal.mjs`). **Derselbe Einladungslink gilt im Rezeptbuch und im Mixarium**, jede App sieht darin nur ihre Bücher (`sorte: 'mx'`). Hinaus geht nur auf
  „Aktualisieren“ (oben oder im Fenster des Buchs), beim Öffnen kommt nur Neues herein.
- **Ablauf und Regeln stehen im Kern** (`kern/abgleich/regal.mjs`, nie hier ändern) und in der CLAUDE.md des Rezeptbuchs. Hier wichtig: die Marke steht IM Buch (`A.regal`, in der Datei `regal`). **Wer den ganzen Stand austauscht, setzt
  `A.regal.s = ''`**; eine Abschrift verliert die Marke. `zustand()` in `neu/regal.mjs` gibt dasselbe Objekt zurück, solange sich nichts geändert hat: daran erkennt der Kern, ob inzwischen jemand anderes geschrieben hat.
- Auf dem Gerät bleiben Sterne, Kosten, Wochenplan, Getränkekarten, Einkaufsliste und die Reihenfolge von Ordnern und Kategorien.
- Proben `tests/smoke_neu_regal.mjs` 31 (zwei gestellte Geräte, echter Briefkasten aus Datei-Post), Gegenprobe `tests/gegenprobe_regal.mjs` 5; der Kern hat eigene im Rezeptbuch.
- ⚠ **Benannte Grenzen:** nicht am Gerät und nicht über den echten Server gemessen · ändern zwei zugleich das Bild desselben Getränks, gilt das spätere · einen Freund ausschließen geht nur mit einer neuen Bibliothek.
