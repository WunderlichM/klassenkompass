#!/usr/bin/env python3
"""Import-Link für den Bereich Stunden (KlassenKompass 2.44.0) – seit 2.77.1 auch für den Arbeitsstand
({ "arbeitsstand": [ … ] } → #/arbeitsstand?import=…).

Aufruf:  python3 tools/stunden-link.py stunde.json [--base https://wunderlichm.github.io/klassenkompass/]
stunde.json enthält { "lessons": [ … ] } im Format von docs/IMPORT.md. Ausgabe: ein Link
#/stunden?import=… – ein Klick öffnet in KlassenKompass den Import mit Vorschau; übernommen wird erst mit „Importieren“.

Bilder (data:-URLs in „imgs“) passen nicht in einen Link: Sie werden hier entfernt (Hinweis auf stderr).
Stunden mit Bildern als Datei importieren (Stunden → Importieren → Datei wählen).
"""
import base64, json, sys, zlib

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    base = 'https://wunderlichm.github.io/klassenkompass/'
    if '--base' in sys.argv: base = sys.argv[sys.argv.index('--base') + 1]
    if not args: sys.exit(__doc__)
    data = json.load(open(args[0], encoding='utf-8'))
    if isinstance(data, list): data = {'lessons': data}
    dropped = 0
    for l in data.get('lessons', []):
        for p in l.get('phases', []):
            for k in ('imgs', 'img'):
                if k in p: dropped += 1; p.pop(k)
    if dropped: print(f'Hinweis: Bilder in {dropped} Phase(n) entfernt – mit Bildern als Datei importieren.', file=sys.stderr)
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    c = zlib.compressobj(9, zlib.DEFLATED, -15); packed = c.compress(raw) + c.flush()
    b64 = base64.urlsafe_b64encode(packed).decode().rstrip('=')
    route = 'arbeitsstand' if data.get('arbeitsstand') and not data.get('lessons') else 'stunden'
    url = f'{base.rstrip("/")}/#/{route}?import={b64}'
    if len(url) > 2000: print(f'Hinweis: Link hat {len(url)} Zeichen – für PowerPoint zu lang (max. etwa 2000); im Browser oder in Word geht er.', file=sys.stderr)
    print(url)

if __name__ == '__main__': main()
