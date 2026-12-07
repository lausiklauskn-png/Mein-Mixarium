# Gegenprobe zu tests/smoke_neu_start_bilder.mjs und tests/smoke_neu_paket_qr.mjs (Mixarium, 07.12.2026, PWA 10.0.0-vor66):
# je Fall eine Sabotage in einer Wegwerf-Kopie; die Probe muss ROT werden, und die rote Zeile muss den Namen der Zusicherung tragen.
# Aufruf: python3 -u tests/gegenprobe_neu_start_paket.py   (NUR_FALL=<name>, NUR_ANKER=1 prüft nur, ob jeder Anker genau einmal trifft)
import subprocess, shutil, os, tempfile, sys
SB, PQ = 'tests/smoke_neu_start_bilder.mjs', 'tests/smoke_neu_paket_qr.mjs'
A = 'neu/app.mjs'
F = [
  # ── Erster Start mit dem Geschenk, Vorschau, Nachladen im Leerlauf ──
  ('paket-auf-startweg', SB, [(A, "const ant = await fetch('./start-getraenke.json');", "const ant = await fetch('../beispiele/getraenke-und-fingerfood-aus-dem-rezeptbuch.json');")], '2,2-MB-Paket wird beim Start gar nicht geholt'),
  ('altes-startpaket', SB, [(A, "G.beispielPaketEinspielen(A, await ant.text(), GESCHENK,", "G.beispielPaketEinspielen(A, await ant.text(), 'getraenke-ohne-alkohol-start',")], 'aus dem Geschenk, als Beispiele markiert'),
  ('vorschau-nicht-weich', SB, [('neu/app.css', ".mx img.foto.vorschau{filter:blur(6px)}", "")], 'und weich gezeichnet'),
  ('sofort-scharf', SB, [(A, "addEventListener(e, start, { capture: true, passive: true })); setTimeout(start, 5000);", "addEventListener(e, start, { capture: true, passive: true })); setTimeout(start, 0);")], 'in den ersten 3,5 s kommt kein scharfes Bild'),
  ('alle-zugleich', SB, [(A, "if (bilderNachladen.laeuft) return; bilderNachladen.laeuft = true; let neu = 0;", "let neu = 0;"),
                         (A, "removeEventListener(e, start, true)); bilderNachladen(); };", "removeEventListener(e, start, true)); for (let i = 0; i < 13; i++) bilderNachladen(); };"),
                         (A, "      await leerlauf();\n", "")], 'eins nach dem anderen'),
  ('tausch-ohne-dom', SB, [(A, "document.querySelectorAll('img').forEach((im) => { if (im.getAttribute('src') === alt) { im.src = url; im.classList.remove('vorschau'); } });", "")], 'an Ort und Stelle getauscht'),
  ('pruefwert-bleibt-alt', SB, [(A, " if (unveraendert) n.beispielPruef = G.inhaltsPruefwert(n);", "")], 'ein unverändertes Beispiel bleibt unverändert'),
  ('kein-nachladen', SB, [(A, "  bilderNachladenPlanen();\n  appLinksHoeren();", "  appLinksHoeren();")], 'alle 13 tragen danach das scharfe Bild'),
  ('leer-holt-doch', SB, [(A, "if (!A.getraenke.some(G.istSichtbar) && !geteilt.has('leer')) {", "if (!A.getraenke.some(G.istSichtbar)) {")], 'beginnt leer und holt nichts'),
  # ── Mehrere Getränke per QR-Code ──
  ('knopf-immer-an', PQ, [(A, "if (k) k.disabled = !(p && p.passt);", "if (k) k.disabled = !p;")], 'der Knopf bleibt aus'),
  ('erzwungen-doch-code', PQ, [(A, "if (!p || !p.passt) return melde(L('Das passt nicht in einen QR-Code'", "if (!p) return melde(L('Das passt nicht in einen QR-Code'")], 'auch ein erzwungener Tipp zeigt keinen Code'),
  ('haken-verloren', PQ, [(A, "get html() { return pqHtml(); } };", "html: pqHtml() };")], 'ein Neuzeichnen der App behält Haken'),
  ('reihenfolge-speicher', PQ, [(A, "rz = PQ.liste.filter((r) => PQ.wahl.has(r.uid)).map(zeig);", "rz = A.getraenke.filter((r) => PQ.wahl.has(r.uid)).map(zeig);")], 'in dieser Reihenfolge'),
  ('paket-wegklickbar', PQ, [(A, "Z.fenster = { titel, fest: true, kopfHtml", "Z.fenster = { titel, kopfHtml")], 'ein Tipp daneben und Esc schließen NICHT'),
  ('start-kennt-paket-nicht', PQ, [(A, "const teilAdresse = /^#(?:share|paket)=/.test(location.hash)", "const teilAdresse = /^#share=/.test(location.hash)")], 'das Fenster nennt alle drei Namen'),
  ('nur-eines-uebernommen', PQ, [(A, "const neu = (e.rs || [e.r]).map(", "const neu = [e.r || e.rs[0]].map(")], 'in der Sammlung stehen genau diese drei'),
  ('leer-mit-startgetraenken', PQ, [(A, "if (teilAdresse) leerFuerTeil = true; else await startGetraenke();", "await startGetraenke(); if (teilAdresse) leerFuerTeil = true;")], 'in der Sammlung stehen genau diese drei'),
  ('app-link-share', PQ, [(A, "empfangAppKnopf(adresse, '#paket=', keineApp)", "empfangAppKnopf(adresse, '#share=', keineApp)")], 'trägt paket='),
]
nur = os.environ.get('NUR_FALL'); gefangen = durch = falsch = tot = 0
for name, probe, eingriffe, erwartet in F:
    if nur and nur != name: continue
    W = tempfile.mkdtemp(prefix='mx-sp-')
    for d in ['neu', 'kern', 'getraenke', 'beispiele', 'icons', 'ausgaben', 'sbkim', 'assets']: shutil.copytree(d, W + '/' + d)
    anker_ok = True
    for f, a, b in eingriffe:
        s = open(W + '/' + f, encoding='utf-8').read(); n = s.count(a)
        if n != 1: print('==', name, 'TOTER ANKER', n, '|', a[:70]); anker_ok = False; break
        open(W + '/' + f, 'w', encoding='utf-8').write(s.replace(a, b))
    if not anker_ok: tot += 1; shutil.rmtree(W); continue
    if os.environ.get('NUR_ANKER'): print('==', name, 'Anker ok'); shutil.rmtree(W); continue
    try: aus = subprocess.run(['node', probe], env={**os.environ, 'WURZEL': W}, capture_output=True, text=True, timeout=600).stdout
    except subprocess.TimeoutExpired as e: aus = (e.stdout.decode() if isinstance(e.stdout, bytes) else (e.stdout or '')) + '\n  ✗ ROT: GESTOLPERT (Zeit)'
    rote = [l.strip() for l in aus.splitlines() if 'ROT:' in l]
    if any(erwartet in l for l in rote): gefangen += 1; urteil = 'GEFANGEN'
    elif rote: falsch += 1; urteil = 'ROT AUS FALSCHEM GRUND'
    else: durch += 1; urteil = 'NICHT GEFANGEN'
    print('==', name, urteil, '|', (rote[0][:150] if rote else aus.strip().splitlines()[-1] if aus.strip() else ''))
    shutil.rmtree(W)
print('\n%d gefangen · %d durchgerutscht · %d aus falschem Grund · %d tote Anker' % (gefangen, durch, falsch, tot))
sys.exit(1 if durch or falsch or tot else 0)
