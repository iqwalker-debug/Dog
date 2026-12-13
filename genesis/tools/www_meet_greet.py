#!/usr/bin/env python3
"""WWW Meet & Greet gate: flags any booking for a dog with no Meet & Greet before its first service.

Rule: each new dog needs a Meet & Greet (M&G) before its first service. A dog is clear only
when the M&G record has result "pass" and a date before the dog's first service.

Standard library only. Reads local CSV files. Sends nothing over the network.
Reads dog names or initials only. Keeps no client names, addresses or phone numbers.

Run:
  python3 www_meet_greet.py --bookings bookings.csv [--meet-greets meet_greets.csv]
  python3 www_meet_greet.py --self-test
"""
import argparse, csv, io, re, sys
from datetime import date

VERSION = '1.0 (2026-12-13)'
MEET = re.compile(r'meet\s*(&|and|n)?\s*greet|\bm\s*&\s*g\b', re.I)
VENMO_NOTE = ('Venmo-paid Day Trips can be missing from app bookings, so a dog on such a trip is not '
              'checked here. Run www_reconcile.py and add the missing bookings first.')


class InputError(Exception):
    pass


def read_rows(text):
    return [r for r in csv.reader(io.StringIO(text)) if any(c.strip() for c in r)]


def col(header, name, what, required=True):
    low = [h.strip().lower() for h in header]
    if name in low:
        return low.index(name)
    if required:
        raise InputError(f'{what}: missing column {name!r}. Found: {", ".join(header)}')
    return None


def iso_day(s, what):
    d = str(s).strip()[:10]
    try:
        date.fromisoformat(d)
    except ValueError:
        raise InputError(f'{what}: date not readable (use YYYY-MM-DD): {str(s)[:20]!r}')
    return d


def key(dog):
    return re.sub(r'\s+', ' ', dog.strip()).lower()


def read_bookings(text):
    """Returns (services, mg_bookings). Each item: dict(id, date, service, dog)."""
    rows = read_rows(text)
    if not rows:
        raise InputError('Bookings: file is empty.')
    h = rows[0]
    i = {k: col(h, k, 'Bookings') for k in ('id', 'date', 'service', 'status', 'dog')}
    services, mgs, seen = [], [], set()
    for n, r in enumerate(rows[1:], 2):
        if len(r) != len(h):
            raise InputError(f'Bookings line {n}: {len(r)} columns, header has {len(h)}.')
        bid = r[i['id']].strip()
        if not bid or bid in seen:
            raise InputError(f'Bookings line {n}: empty or duplicate id.')
        seen.add(bid)
        if r[i['status']].strip().lower() == 'cancelled':
            continue
        dog = r[i['dog']].strip()
        if not dog:
            raise InputError(f'Bookings line {n} ({bid}): no dog. Add the dog name or initials.')
        item = dict(id=bid, date=iso_day(r[i['date']], f'Bookings line {n}'), service=r[i['service']].strip(), dog=dog)
        (mgs if MEET.search(item['service']) else services).append(item)
    return services, mgs


def read_meet_greets(text):
    """M&G results: {dog_key: [(date, result), ...]}. Columns: dog,date,result (pass / fail / blank)."""
    rows = read_rows(text)
    if not rows:
        raise InputError('Meet & Greets: file is empty. Keep the header line dog,date,result.')
    h = rows[0]
    i = {k: col(h, k, 'Meet & Greets') for k in ('dog', 'date', 'result')}
    out = {}
    for n, r in enumerate(rows[1:], 2):
        if len(r) != len(h):
            raise InputError(f'Meet & Greets line {n}: {len(r)} columns, header has {len(h)}.')
        if not r[i['dog']].strip():
            raise InputError(f'Meet & Greets line {n}: no dog.')
        res = r[i['result']].strip().lower()
        if res not in ('pass', 'fail', ''):
            raise InputError(f'Meet & Greets line {n}: result must be pass, fail or blank, not {res!r}.')
        out.setdefault(key(r[i['dog']]), []).append((iso_day(r[i['date']], f'Meet & Greets line {n}'), res))
    return out


def gate(services, mg_bookings, records):
    """One row per dog with a service: (level, dog, first_date, first_id, message). Level: BLOCK, CHECK or OK."""
    first, names = {}, {}
    for s in sorted(services, key=lambda s: (s['date'], s['id'])):
        first.setdefault(key(s['dog']), s)
        names.setdefault(key(s['dog']), s['dog'])
    rows = []
    for k, s in first.items():
        recs = records.get(k, [])
        before = [r for r in recs if r[0] < s['date']]
        booked = [m for m in mg_bookings if key(m['dog']) == k and m['date'] < s['date']]
        same_day = [r for r in recs if r[0] == s['date']] + [m for m in mg_bookings if key(m['dog']) == k and m['date'] == s['date']]
        latest = max(recs, key=lambda r: (r[0], r[1] == 'fail')) if recs else None  # a fail wins a same-day tie
        if latest and latest[1] == 'fail':
            lvl, msg = 'BLOCK', f'Latest Meet & Greet ({latest[0]}) is fail. Do not serve this dog unless a new M&G passes.'
        elif any(res == 'pass' for _, res in before):
            lvl, msg = 'OK', f'M&G passed on {max(d for d, res in before if res == "pass")}.'
        elif before:
            lvl, msg = 'CHECK', 'M&G on record before the first service, but no result. Record pass or fail.'
        elif booked:
            lvl, msg = 'CHECK', f'M&G booked for {booked[0]["date"]} ({booked[0]["id"]}), no result on record. Confirm it happened and passed.'
        elif same_day:
            lvl, msg = 'CHECK', 'M&G is on the same day as the first service. Confirm it came first and passed.'
        else:
            lvl, msg = 'BLOCK', 'No Meet & Greet before the first service. Book an M&G first.'
        rows.append((lvl, names[k], s['date'], s['id'], msg))
    rows.sort(key=lambda r: (['BLOCK', 'CHECK', 'OK'].index(r[0]), r[2], r[1].lower()))
    return rows


def summary(rows):
    n = {lvl: sum(r[0] == lvl for r in rows) for lvl in ('BLOCK', 'CHECK', 'OK')}
    out = [f'# WWW Meet & Greet gate ({VERSION})', '',
           f'Status: {"HOLD - review the dogs below" if n["BLOCK"] or n["CHECK"] else "All dogs clear"}',
           f'Dogs with a service: {len(rows)}. Block: {n["BLOCK"]}. Check: {n["CHECK"]}. Clear: {n["OK"]}.',
           f'Flag: {VENMO_NOTE}',
           'Limits: a dog is matched by the exact name or initials in both files. Two dogs with the same name look like one dog.', '']
    for lvl, title in (('BLOCK', 'Block: no valid Meet & Greet'), ('CHECK', 'Check by hand'), ('OK', 'Clear')):
        sel = [r for r in rows if r[0] == lvl]
        if sel:
            out.append(f'## {title} ({len(sel)})')
            out += [f'- {r[1]} | first service {r[2]} ({r[3]}) | {r[4]}' for r in sel]
            out.append('')
    return '\n'.join(out)


# ---------- self-test on synthetic data (dog initials only) ----------
def self_test():
    b = ('id,date,service,status,dog\n'
         'W1,2026-12-15,Walk,confirmed,A.\n'          # M&G passed before: OK
         'T1,2026-12-19,Day Trip,confirmed,B.\n'      # no M&G: BLOCK
         'M1,2026-12-10,Meet & Greet,confirmed,C.\n'  # M&G booked, no result: CHECK
         'B1,2026-12-20,Boarding,confirmed,C.\n'
         'W2,2026-12-15,Walk,confirmed,D.\n'          # M&G after first service: BLOCK
         'W3,2026-12-16,Walk,confirmed,E.\n'          # failed M&G: BLOCK
         'T2,2026-12-19,Day Trip,confirmed,F.\n'      # same-day M&G: CHECK
         'W4,2026-12-01,Walk,cancelled,G.\n'          # cancelled: ignored
         'W5,2026-12-14,Walk,confirmed,a.\n')          # same dog as A., earlier first service still after M&G
    m = 'dog,date,result\nA.,2026-11-20,fail\nA.,2026-12-01,pass\nD.,2026-12-18,pass\nE.,2026-12-02,fail\nF.,2026-12-19,pass\n'
    rows = gate(*read_bookings(b), read_meet_greets(m))
    got = [(r[0], r[1], r[2]) for r in rows]
    assert got == [('BLOCK', 'D.', '2026-12-15'), ('BLOCK', 'E.', '2026-12-16'), ('BLOCK', 'B.', '2026-12-19'),
                   ('CHECK', 'F.', '2026-12-19'), ('CHECK', 'C.', '2026-12-20'), ('OK', 'a.', '2026-12-14')], got
    text = summary(rows)
    assert 'HOLD' in text and 'Venmo-paid Day Trips' in text and 'G.' not in text
    # A clean file passes.
    rows = gate(*read_bookings('id,date,service,status,dog\nW1,2026-12-15,Walk,confirmed,A.\n'), read_meet_greets('dog,date,result\nA.,2026-12-01,pass\n'))
    assert [r[0] for r in rows] == ['OK'] and 'All dogs clear' in summary(rows)
    # No M&G file at all: every dog is blocked.
    rows = gate(*read_bookings('id,date,service,status,dog\nW1,2026-12-15,Walk,confirmed,A.\n'), {})
    assert rows[0][0] == 'BLOCK'
    # Bad input is refused.
    for bad_b, bad_m, msg in (('id,date,service,status\nW1,2026-12-15,Walk,confirmed\n', 'dog,date,result\n', "missing column 'dog'"),
                              ('id,date,service,status,dog\nW1,2026-12-15,Walk,confirmed,A.\n', 'dog,date,result\nA.,2026-12-01,ok\n', 'pass, fail or blank'),
                              ('id,date,service,status,dog\nW1,15/12/2026,Walk,confirmed,A.\n', 'dog,date,result\n', 'date not readable')):
        try:
            gate(*read_bookings(bad_b), read_meet_greets(bad_m))
            raise AssertionError('accepted bad input: ' + msg)
        except InputError as e:
            assert msg in str(e), (msg, e)
    print('PASS self-test: pass/fail/missing/booked/same-day/after-service cases, cancelled ignored, bad-input refusals')


def main(argv=None):
    ap = argparse.ArgumentParser(description='Flag bookings for dogs with no Meet & Greet before the first service. Local files only.')
    ap.add_argument('--bookings')
    ap.add_argument('--meet-greets', help='CSV with dog,date,result. Without it, only M&G bookings count (as CHECK).')
    ap.add_argument('--out', help='also write the report to this Markdown file')
    ap.add_argument('--self-test', action='store_true')
    a = ap.parse_args(argv)
    if a.self_test:
        return self_test()
    if not a.bookings:
        ap.error('--bookings is required')
    try:
        read = lambda p: open(p, encoding='utf-8-sig').read()
        rows = gate(*read_bookings(read(a.bookings)), read_meet_greets(read(a.meet_greets)) if a.meet_greets else {})
    except (InputError, OSError) as e:
        print('HOLD - input problem:', e, file=sys.stderr)
        return 2
    text = summary(rows)
    print(text)
    if a.out:
        with open(a.out, 'w') as fh:
            fh.write(text)
    return 1 if any(r[0] != 'OK' for r in rows) else 0


if __name__ == '__main__':
    sys.exit(main())
