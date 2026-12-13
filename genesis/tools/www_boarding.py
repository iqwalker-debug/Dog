#!/usr/bin/env python3
"""WWW boarding capacity check: flags any night with more than 4 dogs or an incompatible pair.

Home boarding holds 4 dogs. Dog safety is a hard rule: two incompatible dogs on the same
night is a flag, whatever the count.

Standard library only. Reads local CSV files. Sends nothing over the network.
Reads dog names or initials only. Keeps no client names, addresses or phone numbers.

Run:
  python3 www_boarding.py --bookings bookings.csv --conflicts conflicts.csv
  python3 www_boarding.py --self-test
"""
import argparse, csv, io, itertools, re, sys
from datetime import date, timedelta

VERSION = '1.0 (2026-12-13)'
BOARDING_SPOTS = 4
BOARD = re.compile(r'board', re.I)
VENMO_NOTE = ('Counts use app bookings only. A stay paid by Venmo and not booked in the app is not counted. '
              'Run www_reconcile.py and add any missing stay first.')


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


def read_nights(text):
    """{night (YYYY-MM-DD): [(dog, booking_id), ...]}. A stay from date to end_date covers the nights date .. end_date-1."""
    rows = read_rows(text)
    if not rows:
        raise InputError('Bookings: file is empty.')
    h = rows[0]
    i = {k: col(h, k, 'Bookings') for k in ('id', 'date', 'service', 'status', 'dog')}
    end = col(h, 'end_date', 'Bookings', required=False)
    nights, seen = {}, set()
    for n, r in enumerate(rows[1:], 2):
        if len(r) != len(h):
            raise InputError(f'Bookings line {n}: {len(r)} columns, header has {len(h)}.')
        bid = r[i['id']].strip()
        if not bid or bid in seen:
            raise InputError(f'Bookings line {n}: empty or duplicate id.')
        seen.add(bid)
        if not BOARD.search(r[i['service']]) or r[i['status']].strip().lower() == 'cancelled':
            continue
        dog = r[i['dog']].strip()
        if not dog:
            raise InputError(f'Bookings line {n} ({bid}): boarding with no dog. Add the dog name or initials.')
        start = date.fromisoformat(iso_day(r[i['date']], f'Bookings line {n}'))
        stop = (date.fromisoformat(iso_day(r[end], f'Bookings line {n} end_date'))
                if end is not None and r[end].strip() else start + timedelta(days=1))
        if stop <= start:
            raise InputError(f'Bookings line {n} ({bid}): end_date must be after date (it is the check-out day).')
        if (stop - start).days > 60:
            raise InputError(f'Bookings line {n} ({bid}): stay longer than 60 nights. Check the dates.')
        d = start
        while d < stop:
            night = nights.setdefault(d.isoformat(), [])
            if any(key(x) == key(dog) for x, _ in night):
                raise InputError(f'Bookings line {n} ({bid}): {dog} is booked twice on the night of {d}.')
            night.append((dog, bid))
            d += timedelta(days=1)
    return nights


def read_conflicts(text):
    rows = read_rows(text)
    if not rows:
        raise InputError('Conflicts: file is empty. If no dog has a conflict, keep the header line dog_a,dog_b.')
    h = rows[0]
    a, b = col(h, 'dog_a', 'Conflicts'), col(h, 'dog_b', 'Conflicts')
    pairs = set()
    for n, r in enumerate(rows[1:], 2):
        if len(r) <= max(a, b) or not r[a].strip() or not r[b].strip():
            raise InputError(f'Conflicts line {n}: needs two dogs.')
        if key(r[a]) == key(r[b]):
            raise InputError(f'Conflicts line {n}: a dog cannot conflict with itself.')
        pairs.add(frozenset((key(r[a]), key(r[b]))))
    return pairs


def check(nights, pairs, spots=BOARDING_SPOTS):
    """Flags: (kind, night, message). Kinds: incompatible, over, full."""
    flags = []
    for night, dogs in sorted(nights.items()):
        for (x, bx), (y, by) in itertools.combinations(dogs, 2):
            if frozenset((key(x), key(y))) in pairs:
                flags.append(('incompatible', night, f'{x} ({bx}) and {y} ({by}) are incompatible and both board this night.'))
        if len(dogs) > spots:
            flags.append(('over', night, f'{len(dogs)} dogs, over the limit of {spots}: ' + ', '.join(d for d, _ in dogs)))
        elif len(dogs) == spots:
            flags.append(('full', night, f'Full ({spots}/{spots}). Accept no more stays for this night.'))
    order = ['incompatible', 'over', 'full']
    return sorted(flags, key=lambda f: (order.index(f[0]), f[1]))


def summary(nights, flags, spots=BOARDING_SPOTS):
    bad = [f for f in flags if f[0] != 'full']
    out = [f'# WWW boarding capacity check ({VERSION})', '',
           f'Status: {"HOLD - fix the nights below before you confirm anyone" if bad else "No night over the limit or with an incompatible pair"}',
           f'Nights with boarding: {len(nights)}. Limit: {spots} dogs per night.',
           f'Flag: {VENMO_NOTE}',
           'Limits: uses only the conflicts file. A pair that is not in the file is treated as compatible.', '']
    for kind, title in (('incompatible', 'Incompatible dogs on the same night'), ('over', f'Over {spots} dogs'), ('full', 'Full nights')):
        sel = [f for f in flags if f[0] == kind]
        if sel:
            out.append(f'## {title} ({len(sel)})')
            out += [f'- {f[1]} | {f[2]}' for f in sel]
            out.append('')
    out.append('## Dogs per night')
    out += [f'- {n}: {len(d)}/{spots}' for n, d in sorted(nights.items())] or ['- none']
    return '\n'.join(out) + '\n'


# ---------- self-test on synthetic data (dog initials only) ----------
def self_test():
    b = ('id,date,end_date,service,status,dog\n'
         'B1,2026-12-23,2026-12-27,Boarding,confirmed,A.\n'   # nights 23,24,25,26
         'B2,2026-12-24,2026-12-26,Home boarding,confirmed,B.\n'  # 24,25
         'B3,2026-12-24,,Boarding,confirmed,C.\n'             # 24 only
         'B4,2026-12-25,2026-12-26,Boarding,confirmed,D.\n'   # 25
         'B5,2026-12-25,2026-12-27,Boarding,confirmed,E.\n'   # 25,26
         'B6,2026-12-25,2026-12-26,Boarding,cancelled,F.\n'   # ignored
         'W1,2026-12-25,,Walk,confirmed,G.\n')                # not boarding
    c = 'dog_a,dog_b\nA.,E.\nB.,Z.\n'
    nights = read_nights(b)
    assert {n: len(d) for n, d in nights.items()} == {'2026-12-23': 1, '2026-12-24': 3, '2026-12-25': 4, '2026-12-26': 2}, nights
    flags = check(nights, read_conflicts(c))
    assert [(f[0], f[1]) for f in flags] == [('incompatible', '2026-12-25'), ('incompatible', '2026-12-26'), ('full', '2026-12-25')], flags
    # Five dogs on one night: over the limit.
    b5 = 'id,date,service,status,dog\n' + ''.join(f'B{k},2026-12-31,Boarding,confirmed,D{k}\n' for k in range(5))
    flags = check(read_nights(b5), read_conflicts('dog_a,dog_b\n'))
    assert [f[0] for f in flags] == ['over'], flags
    text = summary(read_nights(b5), flags)
    assert 'HOLD' in text and 'Venmo' in text and '5/4' in text
    # Bad input is refused.
    for bad, msg in (('id,date,end_date,service,status,dog\nB1,2026-12-23,2026-12-23,Boarding,confirmed,A.\n', 'end_date must be after'),
                     ('id,date,service,status,dog\nB1,2026-12-23,Boarding,confirmed,A.\nB2,2026-12-23,Boarding,confirmed,a.\n', 'booked twice'),
                     ('id,date,service,status\nB1,2026-12-23,Boarding,confirmed\n', "missing column 'dog'")):
        try:
            read_nights(bad)
            raise AssertionError('accepted bad input: ' + msg)
        except InputError as e:
            assert msg in str(e), (msg, e)
    print('PASS self-test: nights from stays, 4-dog limit, incompatible pairs per night, cancelled ignored, bad-input refusals')


def main(argv=None):
    ap = argparse.ArgumentParser(description='Check home boarding nights: at most 4 dogs and no incompatible pair. Local files only.')
    ap.add_argument('--bookings')
    ap.add_argument('--conflicts')
    ap.add_argument('--out', help='also write the report to this Markdown file')
    ap.add_argument('--self-test', action='store_true')
    a = ap.parse_args(argv)
    if a.self_test:
        return self_test()
    if not (a.bookings and a.conflicts):
        ap.error('--bookings and --conflicts are required')
    try:
        read = lambda p: open(p, encoding='utf-8-sig').read()
        nights = read_nights(read(a.bookings))
        flags = check(nights, read_conflicts(read(a.conflicts)))
    except (InputError, OSError) as e:
        print('HOLD - input problem:', e, file=sys.stderr)
        return 2
    text = summary(nights, flags)
    print(text)
    if a.out:
        with open(a.out, 'w') as fh:
            fh.write(text)
    return 1 if any(f[0] != 'full' for f in flags) else 0


if __name__ == '__main__':
    sys.exit(main())
