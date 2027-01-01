# Mitgelieferte und nachgeladene Bibliotheken

Fremde Bestandteile behalten ihre eigenen Lizenzen. Die hier genannten erlauben
die Nutzung **auch kommerziell**, ohne Gebühr; Bedingung ist, dass der
Lizenz-Hinweis beim Weitergeben erhalten bleibt.

| Wo | Bibliothek | Lizenz | Wie eingebunden |
|---|---|---|---|
| QR-Codes in der App | qrcode-generator, Kazuhiko Arase | MIT | eingebettet in `index.html`, Lizenz-Kopf erhalten |
| QR-Code lesen (Geräte verbinden) | jsQR, Cosmo Wolfe | Apache License 2.0 | im Depot unter `kern/teilen/jsqr/`, mit Lizenz, erst beim Scannen geladen |
| Fehlersuche (nur auf Wunsch) | Eruda 3, liriliri | MIT | beim Gebrauch von jsDelivr geladen |
| Symbole der neuen Fassung (`neu/`) | Phosphor Icons 2.1.1 (Duotone), Phosphor Icons | MIT | nur die genutzten Symbole, eingebettet in `neu/vorlaeufig/symbole.mjs` |

**PDF erzeugen und drucken** (Karten, Menüplan, Einkaufsliste) läuft über die
Druckfunktion des Browsers („Als PDF speichern"). Dafür wird keine fremde
Bibliothek mitgeliefert, und es braucht keine Lizenz: das PDF-Format ist eine
offene Norm (ISO 32000). Der EPUB-Export ist eigener Code.

Lizenztext: <https://opensource.org/license/mit/>
