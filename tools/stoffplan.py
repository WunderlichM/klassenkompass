#!/usr/bin/env python3
"""Stoffverteilungspläne aus Excel einmalig nach KlassenKompass übernehmen (seit 2.69.0).

Aufruf:  python3 tools/stoffplan.py <Stoffverteilungsplan.xlsx> [weitere .xlsx] [--fach Technik] > Stoffplan.kk.json
Braucht openpyxl (pip install openpyxl). Fach ohne --fach aus dem Ordnernamen („2. Technik“ …) bzw. dem Blattnamen.

Seit 12.12.2026 ist KlassenKompass führend (Lehrkraft): Dieses Werkzeug dient der einmaligen Übernahme der bisherigen
Excel-Dateien (KWS: <Fach>/1. <Fach> Allgemein/01 Planung/Stoffverteilungsplan.xlsx). Danach wird in der App bearbeitet;
Änderungen von außen als { "stoffplan": [ { "title": …, "update": true, "rows": [ … ] } ] } (nur die genannten Termine).

Je Tabellenblatt mit der Spalte „Thema der Stunde“ entsteht ein Plan: Termin bzw. Projektwoche, Stunde, Überthema
(verbundene Zellen werden auf jede Zeile verteilt), Thema, Hinweise bzw. „Grobe Planung / Lernziel“, Medien, Entfallgrund,
Gruppierung (Sport). Zeilen unter der Tabelle (Grundlage, Zeitplanung, Legende …) werden Notizen des Plans.
Die Blätter „Unterrichtsstand“ (Technik) und „Gruppenrotation …“ (Sport) kommen als Notizen zu den passenden Plänen.
Ausgabe: JSON zum Import (Mehr → Stoffverteilungsplan → Importieren oder über den Eingang, tools/eingang.mjs).
"""
import datetime, json, re, sys
from pathlib import Path

try:
    import openpyxl
except ImportError:
    sys.exit('openpyxl fehlt: pip install openpyxl')

COLS = {  # Spaltenkopf (klein, ohne Leerzeichen am Rand) → Feld
    'termin': 'd', 'projektwoche': 'w', 'stunde': 'n', 'gruppierung': 'grp', 'überthema': 'topic', 'thema der stunde': 'theme',
    'hinweise': 'notes', 'grobe planung / lernziel': 'notes', 'medien werkzeuge': 'media', 'medien / werkzeuge': 'media', 'entfallgrund': 'off'}
SUBJECTS = ['Technik', 'Sport', 'Informatik']

def clean(v):
    if v is None: return ''
    if isinstance(v, (datetime.datetime, datetime.date)): return v.strftime('%d.%m.%Y')
    if isinstance(v, float) and v.is_integer(): v = int(v)
    return re.sub(r'[ \t]+\n', '\n', str(v)).strip()

def title_of(sheet, subject):
    """„Technik 6 – Jahresplan“ → „Technik 6“, „Sport 6er zwei Stunden 2“ → „Sport 6“, „Informatik 8 – 45 Minuten“ → „Informatik 8b“."""
    t = sheet.strip()
    if re.search(r'padel|projekt', t, re.I): return re.sub(r'\s+[–-]\s+', ' · ', t)
    m = re.match(r'([A-Za-zÄÖÜäöü]+)\s*(\d+)', t)
    if not m: return t[:60]
    num = m.group(2)
    if m.group(1).lower().startswith('informatik'): num += 'b'   # Informatik nur 8b (KWS-Index)
    return f'{m.group(1)} {num}'

def merged_fill(ws):
    """Werte verbundener Zellen auf alle Zellen des Bereichs verteilen (nur Spalten-Bereiche über mehrere Zeilen)."""
    fill = {}
    for rng in ws.merged_cells.ranges:
        v = ws.cell(rng.min_row, rng.min_col).value
        for r in range(rng.min_row, rng.max_row + 1):
            for c in range(rng.min_col, rng.max_col + 1):
                fill[(r, c)] = v
    return fill

def read_sheet(ws, subject, src):
    fill = merged_fill(ws)
    val = lambda r, c: fill.get((r, c), ws.cell(r, c).value)
    head_row, cols = None, {}
    for r in range(1, min(ws.max_row, 10) + 1):
        names = {c: clean(ws.cell(r, c).value).lower() for c in range(1, ws.max_column + 1)}
        if 'thema der stunde' in names.values():
            head_row = r; cols = {c: COLS[n] for c, n in names.items() if n in COLS}; break
    if not head_row: return None
    first = min(cols)
    notes, rows, last_date = [], [], ''
    for r in range(1, head_row):   # Titelzeilen über der Tabelle
        t = ' · '.join(x for x in (clean(ws.cell(r, c).value) for c in range(1, ws.max_column + 1)) if x)
        if t: notes.append({'k': 'Kopf', 't': t})
    merged_d = {(rng.min_row, rng.min_col): rng for rng in ws.merged_cells.ranges}
    for r in range(head_row + 1, ws.max_row + 1):
        raw = {f: ws.cell(r, c).value for c, f in cols.items()}
        vals = {f: (val(r, c) if f == 'topic' else ws.cell(r, c).value) for c, f in cols.items()}
        if not any(v not in (None, '') for v in raw.values()): continue
        d0, n0 = raw.get('d', raw.get('w')), raw.get('n')
        is_date = isinstance(d0, (datetime.datetime, datetime.date))
        n_ok = isinstance(n0, (int, float)) or (isinstance(n0, str) and n0.strip().isdigit())
        label = clean(d0)
        # Notizzeile: kein Datum, keine Stundenzahl (Grundlage, Zeitplanung, Legende, Hinweise unter der Tabelle)
        if not is_date and not n_ok and not (label.lower().startswith('woche') or label.lower() == 'datum offen'):
            text = ' · '.join(x for x in (clean(ws.cell(r, c).value) for c in range(1, ws.max_column + 1)) if x and x != label)
            notes.append({'k': label if text else '', 't': text or label}); continue
        o = {}
        if is_date: last_date = d0.strftime('%Y-%m-%d'); o['d'] = last_date
        elif 'w' in cols.values() and label.lower().startswith('woche'): last_date = ''; o['w'] = label; o['_w'] = True
        elif label.lower() == 'datum offen': last_date = ''; o['_open'] = True
        elif d0 in (None, '') and last_date: o['d'] = last_date
        elif d0 in (None, '') and rows and rows[-1].get('w'): o['w'] = rows[-1]['w']
        if n_ok: o['n'] = int(float(n0))
        for f in ('topic', 'theme', 'notes', 'media', 'off', 'grp'):
            t = clean(vals.get(f))
            if t: o[f] = re.sub(r'-\n(?=[a-zäöü])', '', t).replace('\n', ' ') if f in ('topic', 'theme', 'off') else t
        o.pop('_w', None); o.pop('_open', None)
        rows.append(o)
    return {'title': title_of(ws.title, subject), 'subject': subject, 'sheet': ws.title, 'src': src, 'at': datetime.date.today().isoformat(), 'rows': rows, 'notes': notes}

def table_text(ws):
    """Ein Blatt als Text: je Zeile die Zellen mit „ · “ verbunden."""
    lines = []
    for row in ws.iter_rows(values_only=True):
        cells = [clean(v) for v in row]
        if any(cells): lines.append(' · '.join(c for c in cells if c))
    return '\n'.join(lines)

def unterrichtsstand(ws, plans):
    """Technik: Übersicht je Gruppe und dated Rückmeldungen → Notizen der Pläne mit passendem Titel."""
    head, log_head = None, None
    for row in ws.iter_rows(values_only=True):
        cells = [clean(v) for v in row]
        if not any(cells): continue
        if cells[0] == 'Gruppe': head = cells; continue
        if cells[0] == 'Datum': log_head = cells; continue
        if log_head:
            grp = cells[1]
            p = match(plans, grp)
            if p and len(cells) > 2:
                p.setdefault('_log', []).append(cells[0] + ': ' + ' · '.join(f'{h}: {c}' for h, c in zip(log_head[2:], cells[2:]) if c))
            elif not p and cells[0]:
                for q in plans: q.setdefault('_extra', []).append(' · '.join(c for c in cells if c))
        elif head and cells[0]:
            p = match(plans, cells[0])
            text = '\n'.join(f'{h}: {c}' for h, c in zip(head[1:], cells[1:]) if c)
            if p: p['notes'].append({'k': 'Unterrichtsstand', 't': text})
            else:
                for q in plans: q['notes'].append({'k': cells[0], 't': text})
    for p in plans:
        if p.get('_log'): p['notes'].append({'k': 'Rückmeldungen (bisheriges Protokoll)', 't': '\n'.join(p.pop('_log'))})
        if p.get('_extra'): p['notes'].append({'k': 'Hinweise zum Unterrichtsstand', 't': '\n'.join(p.pop('_extra'))})

def match(plans, grp):
    g = grp.lower()
    proj = 'projekt' in g
    num = re.search(r'\d+', g)
    for p in plans:
        t = p['title'].lower()
        if num and re.search(rf'(^|\D){num.group()}(\D|$)', t) and (('padel' in t or 'projekt' in t) == proj): return p
    return None

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    fach = sys.argv[sys.argv.index('--fach') + 1] if '--fach' in sys.argv else ''
    if fach in args: args.remove(fach)
    if not args: sys.exit(__doc__)
    out = []
    for f in args:
        path = Path(f)
        wb = openpyxl.load_workbook(path, data_only=True)
        subject = fach or next((s for s in SUBJECTS if s.lower() in str(path).lower()), '')
        src = '/'.join(path.parts[-4:])
        plans, extra = [], []
        for ws in wb.worksheets:
            subj = subject or next((s for s in SUBJECTS if ws.title.lower().startswith(s.lower())), '')
            p = read_sheet(ws, subj, src)
            if p: plans.append(p)
            else: extra.append(ws)
        for ws in extra:
            if ws.title.lower().startswith('unterrichtsstand'): unterrichtsstand(ws, plans)
            else:
                num = re.search(r'\d+', ws.title)
                targets = [p for p in plans if num and re.search(rf'(^|\D){num.group()}(\D|$)', p['title'])] or plans
                for p in targets: p['notes'].append({'k': ws.title, 't': table_text(ws)})
        for p in plans: print(f"{p['title']}: {len(p['rows'])} Zeilen, {sum(1 for r in p['rows'] if r.get('d'))} mit Datum, {len(p['notes'])} Notizen", file=sys.stderr)
        out += plans
    json.dump({'app': 'KlassenKompass', 'kind': 'bundle', 'v': 1, 'stoffplan': out}, sys.stdout, ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main()
