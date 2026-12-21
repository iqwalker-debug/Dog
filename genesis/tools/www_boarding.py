#!/usr/bin/env python3
"""WWW boarding capacity check: flags nights over capacity or with an incompatible pair.

Capacity grows with handlers (Ian, 13 Dec 2026: "Second handler add more boarding ability"):
  night cap = dogs per handler x handlers on duty (--handlers, default 1).
Dogs per handler: 4 (Ian confirmed "4", 13 Dec 2026). The crew's 5-per-handler figure is not used.
Holiday ceiling (crew records, 2026-12-18 through 2027-01-03): never more than 12 dogs a night.
  12 assumes 3 handlers on duty (3 x 4 = 12).
Dog safety is a hard rule: two incompatible dogs on the same night is always a flag, in both modes.

Standard library only. Reads local CSV files. Sends nothing over the network.
Reads dog names or initials only. Keeps no client names, addresses or phone numbers.

Run:
  python3 www_boarding.py --bookings bookings.csv --conflicts conflicts.csv [--handlers 1]
  python3 www_boarding.py --self-test
"""
import argparse, csv, io, itertools, re, sys
from datetime import date, timedelta

VERSION = '1.2 (2026-12-13)'
PER_HANDLER = 4  # dogs per handler: Ian confirmed 4 (13 Dec 2026)
HOLIDAY_START = '2026-12-18'
HOLIDAY_END = '2027-01-03'
HOLIDAY_CAP = 12
NIGHT_MAX = 12  # outside the holiday window too: 12 max = 3 handlers (Ian, Jadyn, Leah); Ian's card 21 Dec 2026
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


def is_holiday(night):
    return HOLIDAY_START <= night <= HOLIDAY_END


def night_cap(night, handlers=1):
    cap = PER_HANDLER * handlers
    return min(cap, HOLIDAY_CAP) if is_holiday(night) else min(cap, NIGHT_MAX)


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


def check(nights, pairs, handlers=1):
    """Flags: (kind, night, message). Kinds: incompatible, over, full."""
    if handlers < 1:
        raise InputError('--handlers must be 1 or more.')
    flags = []
    for night, dogs in sorted(nights.items()):
        cap = night_cap(night, handlers)
        for (x, bx), (y, by) in itertools.combinations(dogs, 2):
            if frozenset((key(x), key(y))) in pairs:
                flags.append(('incompatible', night, f'{x} ({bx}) and {y} ({by}) are incompatible and both board this night.'))
        if len(dogs) > cap:
            label = f'limit for {handlers} handler(s)' + (f' (holiday ceiling {HOLIDAY_CAP})' if is_holiday(night) else f' (normal-night ceiling {NIGHT_MAX})')
            need = -(-len(dogs) // PER_HANDLER)
            ceiling = HOLIDAY_CAP if is_holiday(night) else NIGHT_MAX
            fix = (f' Needs {need} handlers at {PER_HANDLER} each.' if len(dogs) <= ceiling
                   else ' Over the night ceiling: no handler count makes this safe.')
            flags.append(('over', night, f'{len(dogs)} dogs, over the {label} of {cap}: ' + ', '.join(d for d, _ in dogs) + '.' + fix))
        elif len(dogs) == cap:
            flags.append(('full', night, f'Full ({cap}/{cap}). Accept no more stays for this night.'))
    order = ['incompatible', 'over', 'full']
    return sorted(flags, key=lambda f: (order.index(f[0]), f[1]))


def summary(nights, flags, handlers=1):
    bad = [f for f in flags if f[0] not in ('full',)]
    out = [f'# WWW boarding capacity check ({VERSION})', '',
           f'Status: {"HOLD - review the nights below before you confirm anyone" if bad else "No night over the limit or with an incompatible pair"}',
           f'Nights with boarding: {len(nights)}. Handlers on duty: {handlers}. Dogs per handler: {PER_HANDLER}'
           + f'. Cap: {PER_HANDLER * handlers} a night; most {NIGHT_MAX} on a normal night; holiday ceiling {HOLIDAY_CAP} ({HOLIDAY_START} to {HOLIDAY_END}; 12 assumes 3 handlers).',
           f'Flag: {VENMO_NOTE}',
           'Limits: uses only the conflicts file. A pair that is not in the file is treated as compatible.', '']
    for kind, title in (
        ('incompatible', 'Incompatible dogs on the same night'),
        ('over', 'Over capacity'),
        ('full', 'Full nights'),
    ):
        sel = [f for f in flags if f[0] == kind]
        if sel:
            out.append(f'## {title} ({len(sel)})')
            out += [f'- {f[1]} | {f[2]}' for f in sel]
            out.append('')
    out.append('## Dogs per night')
    out += [f'- {n}: {len(d)}/{night_cap(n, handlers)}' + (' (holiday)' if is_holiday(n) else '') + ' (app bookings only; Venmo-paid stays may be missing)' for n, d in sorted(nights.items())] or ['- none']
    return '\n'.join(out) + '\n'


# ---------- self-test on synthetic data (dog initials only) ----------
def self_test():
    none = read_conflicts('dog_a,dog_b\n')
    def nb(n, day):
        return read_nights('id,date,service,status,dog\n' + ''.join(f'B{k},{day},Boarding,confirmed,D{k}\n' for k in range(n)))
    kinds = lambda fl: [f[0] for f in fl]
    # 0. 4 per handler: 1 handler 4 = full, 5 = over; 2 handlers 8 = full, 9 = over.
    assert kinds(check(nb(4, '2026-12-10'), none)) == ['full']
    f5 = check(nb(5, '2026-12-10'), none)
    assert kinds(f5) == ['over'] and 'Needs 2 handlers at 4' in f5[0][2], f5
    t5 = summary(nb(5, '2026-12-10'), f5)
    assert 'HOLD' in t5 and '5/4' in t5 and 'Venmo' in t5
    assert kinds(check(nb(8, '2026-12-10'), none, handlers=2)) == ['full']
    assert kinds(check(nb(9, '2026-12-10'), none, handlers=2)) == ['over']
    # 2. Holiday ceiling 12 (3 handlers): 2 handlers allow 8; 13 is over even with 4 handlers.
    assert kinds(check(nb(12, '2026-12-25'), none, handlers=3)) == ['full']
    assert kinds(check(nb(9, '2026-12-25'), none, handlers=2)) == ['over']
    assert kinds(check(nb(13, '2026-12-25'), none, handlers=4)) == ['over']
    # Outside the holiday: 3 handlers allow 12; 13 is over even with 4 handlers.
    assert kinds(check(nb(12, '2026-12-10'), none, handlers=3)) == ['full']
    f13 = check(nb(13, '2026-12-10'), none, handlers=4)
    assert kinds(f13) == ['over'] and 'no handler count' in f13[0][2], f13

    # 3. Incompatible pair still flagged regardless of cap; cancelled & non-boarding ignored.
    b = ('id,date,end_date,service,status,dog\n'
         'B1,2026-12-23,2026-12-27,Boarding,confirmed,A.\n'
         'B2,2026-12-25,2026-12-27,Boarding,confirmed,E.\n'
         'B3,2026-12-25,2026-12-26,Boarding,cancelled,F.\n'
         'W1,2026-12-25,,Walk,confirmed,G.\n')
    c = 'dog_a,dog_b\nA.,E.\n'
    nights = read_nights(b)
    assert {n: len(d) for n, d in nights.items()} == {'2026-12-23': 1, '2026-12-24': 1, '2026-12-25': 2, '2026-12-26': 2}, nights
    flags = check(nights, read_conflicts(c))
    assert [(f[0], f[1]) for f in flags] == [('incompatible', '2026-12-25'), ('incompatible', '2026-12-26')], flags

    # 4. Bad input refused.
    for bad, msg in (('id,date,end_date,service,status,dog\nB1,2026-12-23,2026-12-23,Boarding,confirmed,A.\n', 'end_date must be after'),
                     ('id,date,service,status,dog\nB1,2026-12-23,Boarding,confirmed,A.\nB2,2026-12-23,Boarding,confirmed,a.\n', 'booked twice'),
                     ('id,date,service,status\nB1,2026-12-23,Boarding,confirmed\n', "missing column 'dog'")):
        try:
            read_nights(bad)
            raise AssertionError('accepted bad input: ' + msg)
        except InputError as e:
            assert msg in str(e), (msg, e)
    print('PASS self-test: cap = per-handler x handlers (4 per handler), night ceiling 12 (normal and holiday), incompatible pairs, cancelled ignored, bad-input refusals')


def main(argv=None):
    ap = argparse.ArgumentParser(description='Check home boarding nights: cap = 4 dogs per handler x handlers (12 max on holiday nights), no incompatible pair.')
    ap.add_argument('--bookings')
    ap.add_argument('--conflicts')
    ap.add_argument('--handlers', type=int, default=1, help='handlers on duty that night (default 1); each adds one handler\'s dogs')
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
        flags = check(nights, read_conflicts(read(a.conflicts)), handlers=a.handlers)
    except (InputError, OSError) as e:
        print('HOLD - input problem:', e, file=sys.stderr)
        return 2
    text = summary(nights, flags, handlers=a.handlers)
    print(text)
    if a.out:
        with open(a.out, 'w') as fh:
            fh.write(text)
    return 1 if any(f[0] != 'full' for f in flags) else 0


if __name__ == '__main__':
    sys.exit(main())
