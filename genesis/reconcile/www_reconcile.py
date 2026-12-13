#!/usr/bin/env python3
"""WWW payment reconciler: bookings vs Venmo vs Stripe.

Finds Venmo-paid Day Trips that are missing from bookings, payments that link to no
booking, booked Day Trips with no payment, and dates over the 7-seat van limit.

Standard library only. Reads local CSV files. Sends nothing over the network.
Keeps no payer names, emails or phone numbers: it reads only IDs, dates, amounts,
status and the payment note. Notes are not copied into the output.

Run:
  python3 www_reconcile.py --bookings bookings.csv --venmo venmo.csv [--stripe stripe.csv] [--out report]
  python3 www_reconcile.py --self-test
"""
import argparse, csv, io, json, os, re, sys
from collections import Counter
from datetime import date

VERSION = '1.0 (2026-12-13)'
VAN_SEATS = 7
WINDOW_DAYS = 3
TRIP = re.compile(r'day\s*-?\s*trip|\btrip\b', re.I)


class InputError(Exception):
    pass


def read_rows(text):
    return [r for r in csv.reader(io.StringIO(text)) if any(c.strip() for c in r)]


def cents(s, what):
    m = re.fullmatch(r'([+-])?\$?(\d{1,8})(?:\.(\d{1,2}))?', re.sub(r'[\s,]', '', str(s)))
    if not m:
        raise InputError(f'{what}: amount not readable: {str(s)[:20]!r}')
    n = int(m.group(2)) * 100 + int((m.group(3) or '0').ljust(2, '0'))
    return -n if m.group(1) == '-' else n


def iso_day(s, what):
    d = str(s).strip()[:10]
    try:
        date.fromisoformat(d)
    except ValueError:
        # Stripe exports can use "2026-12-12 14:03" (fine) or "12/12/2026 14:03".
        m = re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', str(s).strip())
        if not m:
            raise InputError(f'{what}: date not readable: {str(s)[:20]!r}')
        d = f'{m.group(3)}-{int(m.group(1)):02d}-{int(m.group(2)):02d}'
    return d


def header_index(header, *names, required=True, what=''):
    low = [h.strip().lower() for h in header]
    for n in names:
        if n.lower() in low:
            return low.index(n.lower())
    if required:
        raise InputError(f'{what}: missing column {names[0]!r}. Found: {", ".join(header)}')
    return None


def read_bookings(text):
    rows = read_rows(text)
    if not rows:
        raise InputError('Bookings: file is empty.')
    h = rows[0]
    i = {k: header_index(h, k, what='Bookings') for k in ('id', 'date', 'service', 'status')}
    amt = header_index(h, 'amount', 'due', 'expected', required=False)
    out, seen = [], set()
    for n, r in enumerate(rows[1:], 2):
        if len(r) != len(h):
            raise InputError(f'Bookings line {n}: {len(r)} columns, header has {len(h)}.')
        bid = r[i['id']].strip()
        if not bid or bid in seen:
            raise InputError(f'Bookings line {n}: empty or duplicate id.')
        seen.add(bid)
        out.append(dict(id=bid, date=iso_day(r[i['date']], f'Bookings line {n}'), service=r[i['service']].strip(),
                        status=r[i['status']].strip().lower(),
                        due=cents(r[amt], f'Bookings line {n}') if amt is not None and r[amt].strip() else None))
    return out


def read_venmo(text):
    """Incoming, completed Venmo payments. From/To columns are never read."""
    rows = read_rows(text)
    hi = next((k for k, r in enumerate(rows) if 'ID' in [c.strip() for c in r] and 'Datetime' in [c.strip() for c in r]), None)
    if hi is None:
        raise InputError('Venmo: not a Venmo statement export. In Venmo, open Statements and download the CSV.')
    h = [c.strip() for c in rows[hi]]
    i = {k: header_index(h, k, what='Venmo') for k in ('ID', 'Datetime', 'Type', 'Status', 'Note', 'Amount (total)')}
    out, seen = [], set()
    for n, r in enumerate(rows[hi + 1:], hi + 2):
        if len(r) <= max(i.values()) or not r[i['ID']].strip() or not r[i['Amount (total)']].strip():
            continue  # preamble, totals and disclaimer lines
        if len(r) != len(h):
            raise InputError(f'Venmo line {n}: wrong column count. Export the CSV again; do not edit it in a spreadsheet.')
        if r[i['Status']].strip().lower() != 'complete':
            continue
        if r[i['Type']].strip().lower() not in ('payment', 'charge', 'merchant transaction'):
            continue
        n_cents = cents(r[i['Amount (total)']], f'Venmo line {n}')
        if n_cents <= 0:
            continue
        tx = r[i['ID']].strip()
        if tx in seen:
            raise InputError(f'Venmo: duplicate transaction {tx}. Export once, with no overlap.')
        seen.add(tx)
        out.append(dict(tx=tx, date=iso_day(r[i['Datetime']], f'Venmo line {n}'), cents=n_cents, note=r[i['Note']]))
    return out


def read_stripe(text):
    """Succeeded Stripe payments from a Dashboard Payments export. Email/name columns are never read."""
    rows = read_rows(text)
    if not rows:
        raise InputError('Stripe: file is empty.')
    h = [c.strip() for c in rows[0]]
    i = dict(id=header_index(h, 'id', what='Stripe'),
             date=header_index(h, 'Created date (UTC)', 'Created (UTC)', 'Created', 'created', what='Stripe'),
             amount=header_index(h, 'Amount', 'amount', what='Stripe'),
             refunded=header_index(h, 'Amount Refunded', 'amount_refunded', required=False),
             status=header_index(h, 'Status', 'status', what='Stripe'),
             desc=header_index(h, 'Description', 'description', required=False))
    meta = [k for k, c in enumerate(h) if 'metadata' in c.lower() or 'booking' in c.lower()]
    out, seen = [], set()
    for n, r in enumerate(rows[1:], 2):
        if len(r) != len(h):
            raise InputError(f'Stripe line {n}: wrong column count.')
        if r[i['status']].strip().lower() not in ('paid', 'succeeded'):
            continue
        tx = r[i['id']].strip()
        if tx in seen:
            raise InputError(f'Stripe: duplicate payment {tx}.')
        seen.add(tx)
        gross = cents(r[i['amount']], f'Stripe line {n}')
        back = cents(r[i['refunded']], f'Stripe line {n}') if i['refunded'] is not None and r[i['refunded']].strip() else 0
        text_ref = ' '.join([r[i['desc']] if i['desc'] is not None else ''] + [r[k] for k in meta])
        out.append(dict(tx=tx, date=iso_day(r[i['date']], f'Stripe line {n}'), cents=gross - back, note=text_ref))
    return out


def is_trip(s):
    return bool(TRIP.search(s or ''))


def days_between(a, b):
    return (date.fromisoformat(b) - date.fromisoformat(a)).days


def usd(n):
    return f'${n / 100:,.2f}'


def reconcile(bookings, venmo, stripe=None, window=WINDOW_DAYS, van=VAN_SEATS):
    flags, links = [], []  # flag: (kind, ref, date, amount_cents, message)
    taken = Counter()
    ids = sorted((b['id'] for b in bookings), key=len, reverse=True)
    by_id = {b['id']: b for b in bookings}
    trips = [b for b in bookings if is_trip(b['service']) and b['status'] != 'cancelled']

    def named(note):
        for bid in ids:
            if re.search(r'(?<![A-Za-z0-9])' + re.escape(bid) + r'(?![A-Za-z0-9])', note or '', re.I):
                return by_id[bid]
        return None

    for src, pays in (('Stripe', stripe or []), ('Venmo', venmo)):
        for p in pays:
            b = named(p['note'])
            if b:
                links.append((b['id'], src, p['tx'], p['cents']))
                taken[b['id']] += 1
                if b['status'] == 'cancelled':
                    flags.append(('cancelled-paid', b['id'], p['date'], p['cents'], f'{src} payment {p["tx"]} is for a cancelled booking. Check for a refund or credit.'))
                continue
            if src == 'Stripe':
                flags.append(('unlinked', 'Unallocated', p['date'], p['cents'], f'Stripe payment {p["tx"]} names no booking ID. Link it by hand.'))
                continue
            near = [t for t in trips if -window <= days_between(t['date'], p['date']) <= window and not taken[t['id']]]
            if is_trip(p['note']) and len(near) == 1:
                t = near[0]
                links.append((t['id'], src, p['tx'], p['cents']))
                taken[t['id']] += 1
                flags.append(('date-link', t['id'], p['date'], p['cents'], f'Venmo {p["tx"]} linked by date only. Confirm it pays for this Day Trip.'))
            elif is_trip(p['note']) and near:
                flags.append(('ambiguous', 'Unallocated', p['date'], p['cents'], f'Venmo {p["tx"]}: {len(near)} Day Trips within {window} days. Link it by hand.'))
            elif is_trip(p['note']):
                flags.append(('missing-trip', 'Unallocated', p['date'], p['cents'], f'Venmo-paid Day Trip with no booking (Venmo {p["tx"]}). Add it to the app, and check the dog had a Meet & Greet.'))
            else:
                flags.append(('unlinked', 'Unallocated', p['date'], p['cents'], f'Venmo payment {p["tx"]} names no booking ID. Check if it is a Day Trip.'))

    paid = Counter()
    for bid, _, _, n in links:
        paid[bid] += n
    for t in trips:
        if not taken[t['id']]:
            flags.append(('unpaid-trip', t['id'], t['date'], 0, 'Booked Day Trip with no Stripe or Venmo payment in these files.'))
    for b in bookings:
        if b['due'] is not None and taken[b['id']] and paid[b['id']] != b['due']:
            flags.append(('amount', b['id'], b['date'], paid[b['id']] - b['due'], f'Paid {usd(paid[b["id"]])}, expected {usd(b["due"])}. Check tips, credits and refunds. A difference is not a debt.'))

    seats = Counter(t['date'] for t in trips)
    for f in flags:
        if f[0] == 'missing-trip':
            seats[f[2]] += 1
    for d, n in sorted(seats.items()):
        if n > van:
            flags.append(('over-van', d, d, 0, f'{n} Day Trip dogs on {d}, over the van limit of {van}. Check before you confirm anyone.'))

    order = ['over-van', 'missing-trip', 'ambiguous', 'cancelled-paid', 'unpaid-trip', 'amount', 'date-link', 'unlinked']
    flags.sort(key=lambda f: (order.index(f[0]), f[2], f[1]))
    return dict(links=links, flags=flags, seats=dict(sorted(seats.items())),
                counts=dict(bookings=len(bookings), trips=len(trips), venmo=len(venmo), stripe=len(stripe or []), linked=len(links)))


TITLES = {'over-van': 'Over the van limit', 'missing-trip': 'Venmo-paid Day Trips missing from bookings',
          'ambiguous': 'Venmo trip payments to link by hand', 'cancelled-paid': 'Payments on cancelled bookings',
          'unpaid-trip': 'Booked Day Trips with no payment found', 'amount': 'Amount differences',
          'date-link': 'Linked by date only (confirm)', 'unlinked': 'Payments with no booking ID'}


def summary(r):
    c, f = r['counts'], r['flags']
    k = Counter(x[0] for x in f)
    lines = [f'# WWW payment reconcile ({VERSION})', '',
             f'Status: {"HOLD - review the items below" if f else "No differences in these files"}',
             f'Files: {c["bookings"]} bookings ({c["trips"]} Day Trips), {c["venmo"]} Venmo payments in, {c["stripe"]} Stripe payments. Linked: {c["linked"]}.',
             f'Venmo-paid Day Trips missing from bookings: {k["missing-trip"]}. Dates over the {VAN_SEATS}-seat van: {k["over-van"]}.',
             '', 'Limits: covers only the rows in these files. It cannot see cash, other apps or exports that stop early.',
             'Venmo links without a booking ID in the note are guesses by date; confirm them.', '']
    for kind in TITLES:
        rows = [x for x in f if x[0] == kind]
        if rows:
            lines.append(f'## {TITLES[kind]} ({len(rows)})')
            lines += [f'- {x[2]} | {x[1]} | {usd(x[3]) if x[3] else "-"} | {x[4]}' for x in rows]
            lines.append('')
    lines.append('## Day Trip dogs per date (bookings + Venmo-only trips)')
    lines += [f'- {d}: {n}' for d, n in r['seats'].items()] or ['- none']
    return '\n'.join(lines) + '\n'


def write_outputs(r, out):
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, 'summary.md'), 'w') as fh:
        fh.write(summary(r))
    with open(os.path.join(out, 'flags.csv'), 'w', newline='') as fh:
        w = csv.writer(fh)
        w.writerow(['kind', 'booking_or_date', 'date', 'amount', 'message'])
        w.writerows([x[0], x[1], x[2], f'{x[3] / 100:.2f}', x[4]] for x in r['flags'])
    # Same format as the Genesis audit page: id,transaction,amount (one file per channel).
    for src in ('Venmo', 'Stripe'):
        with open(os.path.join(out, f'{src.lower()}_linked.csv'), 'w', newline='') as fh:
            w = csv.writer(fh)
            w.writerow(['id', 'transaction', 'amount'])
            w.writerows([bid, tx, f'{n / 100:.2f}'] for bid, s, tx, n in r['links'] if s == src)


# ---------- self-test on synthetic data (no real clients, payers or amounts) ----------
def _fixture():
    venmo_head = 'Account Statement - (@synthetic-test)\n,ID,Datetime,Type,Status,Note,From,To,Amount (total),Amount (fee),Funding Source,Destination\n'
    def v(tx, at, note, amt, status='Complete', kind='Payment'):
        return f',{tx},{at},{kind},{status},"{note}",Payer 01,Business,"{amt}",0,Venmo balance,\n'
    venmo = (venmo_head + v('9001', '2026-12-12T07:00:00', 'T01 day trip for B.', '+ $45.00')
             + v('9002', '2026-12-18T19:00:00', 'Day trip Saturday', '+ $45.00')
             + v('9003', '2026-12-05T09:00:00', 'day-trip M.', '+ $45.00')
             + v('9004', '2026-12-10T09:00:00', 'thanks!', '+ $1,020.50')
             + v('9005', '2026-12-10T09:00:00', 'T03', '+ $45.00', status='Pending')
             + v('9006', '2026-12-10T09:00:00', 'refund', '- $10.00')
             + ',,,,,,,,,,,\n,,,,,,,In Venmo,,,,\n')
    bookings = ('id,date,time,service,status,amount\nT01,2026-12-12,08:00,Day Trip,confirmed,45\n'
                'T02,2026-12-19,08:00,Day Trip,confirmed,45\nT03,2026-12-26,08:00,Day Trip,confirmed,45\n'
                'W01,2026-12-12,10:00,Walk,confirmed,25\nT04,2026-12-27,08:00,Day Trip,cancelled,45\n')
    stripe = ('id,Created date (UTC),Amount,Amount Refunded,Currency,Status,Description,Customer Email,booking_id (metadata)\n'
              'ch_1,2026-12-11 14:00,25.00,0.00,usd,Paid,Walk,x@example.invalid,W01\n'
              'ch_2,2026-12-20 14:00,45.00,0.00,usd,Paid,Booking T04,x@example.invalid,\n'
              'ch_3,2026-12-21 14:00,30.00,0.00,usd,Paid,Gift card,x@example.invalid,\n'
              'ch_4,2026-12-21 14:00,99.00,0.00,usd,Failed,T03,x@example.invalid,\n')
    return bookings, venmo, stripe


def self_test():
    b, v, s = _fixture()
    r = reconcile(read_bookings(b), read_venmo(v), read_stripe(s))
    kinds = [(x[0], x[1]) for x in r['flags']]
    assert r['counts'] == dict(bookings=5, trips=3, venmo=4, stripe=3, linked=4), r['counts']
    assert kinds == [('missing-trip', 'Unallocated'), ('cancelled-paid', 'T04'), ('unpaid-trip', 'T03'),
                     ('date-link', 'T02'), ('unlinked', 'Unallocated'), ('unlinked', 'Unallocated')], kinds
    text = summary(r)
    for bad in ('Payer 01', 'example.invalid', 'thanks!', 'Gift card'):
        assert bad not in text and bad not in str(r['flags']), bad
    # Van limit: 7 booked + 1 Venmo-only trip on the same date = 8.
    many = 'id,date,time,service,status\n' + ''.join(f'S{k},2026-11-20,08:00,Day Trip,confirmed\n' for k in range(7))
    venmo_head = v.split('\n')[0] + '\n' + v.split('\n')[1] + '\n'
    r2 = reconcile(read_bookings(many), read_venmo(venmo_head + ',9100,2026-11-20T06:00:00,Payment,Complete,day trip,P,B,"+ $45.00",0,x,\n'))
    assert not any(f[0] == 'over-van' for f in r2['flags']), 'ambiguous payment is not counted as a new dog'
    r3 = reconcile(read_bookings(many), read_venmo(venmo_head + ',9101,2026-12-01T06:00:00,Payment,Complete,day trip,P,B,"+ $45.00",0,x,\n'), window=3)
    assert not any(f[0] == 'over-van' for f in r3['flags'])
    many8 = many + 'S7,2026-11-20,08:00,Day Trip,confirmed\n'
    r4 = reconcile(read_bookings(many8), read_venmo(venmo_head))
    assert [f[1] for f in r4['flags'] if f[0] == 'over-van'] == ['2026-11-20']
    # Bad files are refused, not guessed.
    for bad_v, msg in ((venmo_head + ',9200,2026-12-12T07:00:00,Payment,Complete,x,P,B,+ $1,020.50,0,x,\n', 'column count'),
                       ('id,transaction,amount\nT01,x,1\n', 'not a Venmo statement'),
                       (venmo_head + ',9,2026-12-12,Payment,Complete,a,P,B,"+ $1",0,x,\n' * 2, 'duplicate')):
        try:
            read_venmo(bad_v)
            raise AssertionError('accepted bad file: ' + msg)
        except InputError as e:
            assert msg in str(e), (msg, e)
    try:
        read_bookings('id,date\nT01,2026-12-12\n')
        raise AssertionError('accepted bookings without service/status')
    except InputError:
        pass
    print('PASS self-test: 6 flag kinds, van limit, privacy, bad-file refusals')


def main(argv=None):
    ap = argparse.ArgumentParser(description='Reconcile WWW bookings with Venmo and Stripe exports. Local files only.')
    ap.add_argument('--bookings')
    ap.add_argument('--venmo')
    ap.add_argument('--stripe')
    ap.add_argument('--out', default='reconcile-report')
    ap.add_argument('--window', type=int, default=WINDOW_DAYS, help='days around a trip to match a Venmo payment (default 3)')
    ap.add_argument('--self-test', action='store_true')
    ap.add_argument('--json', action='store_true', help='print flags and counts as JSON; write no files')
    a = ap.parse_args(argv)
    if a.self_test:
        return self_test()
    if not (a.bookings and a.venmo):
        ap.error('--bookings and --venmo are required')
    try:
        read = lambda p: open(p, encoding='utf-8-sig').read()
        r = reconcile(read_bookings(read(a.bookings)), read_venmo(read(a.venmo)),
                      read_stripe(read(a.stripe)) if a.stripe else None, window=a.window)
    except (InputError, OSError) as e:
        print('HOLD - input problem:', e, file=sys.stderr)
        return 2
    if a.json:
        print(json.dumps(dict(counts=r['counts'], seats=r['seats'], links=r['links'], flags=r['flags'])))
        return 1 if r['flags'] else 0
    write_outputs(r, a.out)
    print(summary(r))
    print(f'Wrote {a.out}/summary.md, flags.csv, venmo_linked.csv, stripe_linked.csv')
    return 1 if r['flags'] else 0


if __name__ == '__main__':
    sys.exit(main())
