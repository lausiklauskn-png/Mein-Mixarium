# Gegenprobe zu tests/smoke_neu_spracherkennung.mjs (Mixarium): je Fall eine Sabotage in einer Wegwerf-Kopie; die Probe muss ROT werden,
# und die rote Zeile muss den Namen der Zusicherung tragen. Aufruf: python3 -u tests/gegenprobe_neu_spracherkennung.py   (NUR_FALL=<name>)
# Die Fälle mit Whisper (Diktat über die Stufe) brauchen dieselben Angaben wie die Probe (TRANSFORMERS_NPM, WHISPER_ABLAGE, AUFNAHME);
# ohne sie werden sie übersprungen und als übersprungen gezählt. Die Fälle zum Kern selbst stehen in Mein Rezeptbuch.
import subprocess, shutil, os, tempfile, sys
MIT = all(os.environ.get(k) for k in ('TRANSFORMERS_NPM', 'WHISPER_ABLAGE', 'AUFNAHME'))
F=[('gruppe-fehlt', "return ['spracherkennung', 'mikro', farbe,", "return ['anderes', 'mikro', farbe,", 'neu/spracherkennung.mjs', 'klappt auf', False),
   ('kueche-statt-bar', "W, art: 'bar' });", "W, art: 'kueche' });", 'neu/app.mjs', 'Beispielsatz aus der Bar', False),
   ('i-statt-fragezeichen', "${auf && hilfe ? (eigeneFrag || frag)(hilfe) : ''}", "${auf && hilfe ? frag(hilfe) : ''}", 'neu/app.mjs', 'Erklärung hinter dem „i“', False),
   ('tabelle-laeuft-quer', ".mx .sr-tab{overflow-x:auto}", ".mx .sr-tab{}", 'neu/app.css', 'bleiben im Bild', False),   # die Seite schneidet ab (scrollWidth sieht es nicht); gemessen wird die Lage der Knöpfe
   ('blasser-hinweis', ".mx .sr-leer{color:var(--muted)}", ".mx .sr-leer{color:color-mix(in srgb,var(--muted) 45%,var(--fl2))}", 'neu/app.css', 'erreicht 4,5:1', False),
   ('knopf-dunkelbraun', ".mx[data-palette=dunkel]{--kn1:color-mix(in srgb,var(--pa) 50%,#0a0e17)}", "", 'neu/app.css', 'Knöpfe und gedrückten Chips der App', False),
   ('knopf-kraeftig', ".mx[data-palette=kraeftig]:not(.dunkel){--kn1:color-mix(in srgb,var(--k1) 92%,#fff);--kn2:var(--k2)}", "", 'neu/app.css', 'Knöpfe und gedrückten Chips der App', False),
   ('farbe-nicht-am-rahmen', "el.dataset.palette = FARBEN[E.farbe] ? E.farbe : 'blau';", "", 'neu/app.mjs', 'Knöpfe und gedrückten Chips der App', False),
   ('google-gesperrt-trotz-stufe', "data-weg=\"geraet\" ${irgendeine() ? '' : 'disabled'}", "data-weg=\"geraet\" disabled", 'neu/spracherkennung.mjs', 'jetzt wählbar', True),
   ('diktat-zeichnet-neu', "const SR = spracherkennung({ leise: meldeLeise,", "const SR = spracherkennung({ leise: (t) => melde(t),", 'neu/app.mjs', 'im Suchfeld steht Text von Whisper', True),
   ('diktat-ohne-stufe', ", ...SR.diktatWahl(code) });", " });", 'neu/app.mjs', 'im Suchfeld steht Text von Whisper', True)]
nur=os.environ.get('NUR_FALL'); gefangen=0; durch=0; tot=0; ueber=0
for name,a,b,f,erwartet,modell in F:
    if nur and nur!=name: continue
    if modell and not MIT: print('==',name,'ÜBERSPRUNGEN (ohne Whisper)'); ueber+=1; continue
    W=tempfile.mkdtemp(prefix='mx-sr-')
    for d in ['neu','kern','getraenke','beispiele','icons','ausgaben','sbkim','assets']: shutil.copytree(d,W+'/'+d)
    s=open(W+'/'+f,encoding='utf-8').read(); n=s.count(a)
    if n!=1: print('==',name,'TOTER ANKER',n); tot+=1; shutil.rmtree(W); continue
    if os.environ.get('NUR_ANKER'): print('==',name,'Anker ok'); shutil.rmtree(W); continue
    open(W+'/'+f,'w',encoding='utf-8').write(s.replace(a,b))
    try: r=subprocess.run(['node','tests/smoke_neu_spracherkennung.mjs'],env={**os.environ,'WURZEL':W},capture_output=True,text=True,timeout=600); aus=r.stdout
    except subprocess.TimeoutExpired as e: aus=(e.stdout or b'').decode() if isinstance(e.stdout,bytes) else (e.stdout or ''); aus+='\n  ✗ ROT: GESTOLPERT (Zeit)'
    rote=[l.strip() for l in aus.splitlines() if 'ROT:' in l]
    treffer=any(erwartet in l for l in rote)
    if treffer: gefangen+=1
    else: durch+=1
    print('==',name,'GEFANGEN' if treffer else ('NICHT GEFANGEN' if not rote else 'ROT AUS ANDEREM GRUND'), '|', (rote[0][:150] if rote else ''))
    shutil.rmtree(W)
print('\n%d gefangen · %d nicht · %d tote Anker · %d übersprungen' % (gefangen,durch,tot,ueber)); sys.exit(1 if durch or tot else 0)
