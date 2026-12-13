#!/usr/bin/env python3
"""WWW weekly money summary: Stripe + Venmo money in for one week, by service, plus reconcile gaps.

Stripe shows only part of WWW revenue. Venmo has the rest. This tool joins both exports.
It reads CSV exports only; it never calls Stripe or Venmo.

Standard library only. Reads local CSV files. Sends nothing over the network.
Keeps no payer names, emails or phone numbers: it reads only IDs, dates, amounts, status
and the payment note. Notes are not copied into the output.

Run:
  python3 www_money_week.py --week-start 2026-12-07 --venmo venmo.csv --stripe stripe.csv [--bookings bookings.csv] [--flags report/flags.csv]
  python3 www_money_week.py --self-test
"""
import argparse, csv, io, re, sys
from collections import defaultdict
from datetime import date, timedelta

VERSION = '1.0 (2026-12-13)'
TRIP = re.compile(r'day\s*-?\s*trip|\btrip\b', re.I)
VENMO_NOTE = ('The app misses Venmo-paid Day Trips. Venmo trip payments with no booking ID are shown as '
              '"Day Trip (not in bookings)". Add those bookings to the app.')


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
    i = {k: header_index(h, k, what='Bookings') for k in ('id', 'service')}
    out = {}
    for n, r in enumerate(rows[1:], 2):
        if len(r) != len(h):
            raise InputError(f'Bookings line {n}: {len(r)} columns, header has {len(h)}.')
        bid = r[i['id']].strip()
        if not bid or bid in out:
            raise InputError(f'Bookings line {n}: empty or duplicate id.')
        out[bid] = r[i['service']].strip()
    return out


def read_venmo(text):
    """(money_in, money_out). Same rules as www_reconcile.py. From/To columns are never read."""
    rows = read_rows(text)
    hi = next((k for k, r in enumerate(rows) if 'ID' in [c.strip() for c in r] and 'Datetime' in [c.strip() for c in r]), None)
    if hi is None:
        raise InputError('Venmo: not a Venmo statement export. In Venmo, open Statements and download the CSV.')
    h = [c.strip() for c in rows[hi]]
    i = {k: header_index(h, k, what='Venmo') for k in ('ID', 'Datetime', 'Type', 'Status', 'Note', 'Amount (total)')}
    pay_in, pay_out, seen = [], [], set()
    for n, r in enumerate(rows[hi + 1:], hi + 2):
        if len(r) <= max(i.values()) or not r[i['ID']].strip() or not r[i['Amount (total)']].strip():
            continue
        if len(r) != len(h):
            raise InputError(f'Venmo line {n}: wrong column count. Export the CSV again; do not edit it in a spreadsheet.')
        if r[i['Status']].strip().lower() != 'complete':
            continue
        if r[i['Type']].strip().lower() not in ('payment', 'charge', 'merchant transaction'):
            continue
        tx = r[i['ID']].strip()
        if tx in seen:
            raise InputError(f'Venmo: duplicate transaction {tx}. Export once, with no overlap.')
        seen.add(tx)
        item = dict(tx=tx, date=iso_day(r[i['Datetime']], f'Venmo line {n}'), cents=cents(r[i['Amount (total)']], f'Venmo line {n}'), note=r[i['Note']])
        (pay_in if item['cents'] > 0 else pay_out).append(item)
    return pay_in, pay_out


def read_stripe(text):
    """Succeeded Stripe payments, net of refunds. Email/name columns are never read."""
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
        note = ' '.join([r[i['desc']] if i['desc'] is not None else ''] + [r[k] for k in meta])
        out.append(dict(tx=tx, date=iso_day(r[i['date']], f'Stripe line {n}'), cents=gross - back, refund=back, note=note))
    return out


def read_flags(text):
    rows = read_rows(text)
    if not rows or [c.strip() for c in rows[0]][:5] != ['kind', 'booking_or_date', 'date', 'amount', 'message']:
        raise InputError('Flags: not a www_reconcile.py flags.csv (header kind,booking_or_date,date,amount,message).')
    return [dict(kind=r[0], ref=r[1], date=r[2], message=r[4]) for r in rows[1:] if len(r) >= 5]


def bucket(service):
    s = service.lower()
    if TRIP.search(s):
        return 'Day Trip'
    if 'board' in s:
        return 'Boarding'
    if re.search(r'meet\s*(&|and|n)?\s*greet', s):
        return 'Meet & Greet'
    if 'walk' in s:
        return 'Walk'
    return service or 'Other'


def summarize(week_start, venmo=None, stripe=None, bookings=None, flags=None):
    start = date.fromisoformat(week_start)
    end = start + timedelta(days=7)
    in_week = lambda d: start <= date.fromisoformat(d) < end
    ids = sorted(bookings or {}, key=len, reverse=True)

    def service_of(p, src):
        for bid in ids:
            if re.search(r'(?<![A-Za-z0-9])' + re.escape(bid) + r'(?![A-Za-z0-9])', p['note'] or '', re.I):
                return bucket(bookings[bid])
        if src == 'Venmo' and TRIP.search(p['note'] or ''):
            return 'Day Trip (not in bookings)'
        return 'Unassigned (no booking ID)'

    rows = defaultdict(lambda: {'Stripe': 0, 'Venmo': 0, 'n': 0})
    v_in, v_out = venmo if venmo else ([], [])
    for src, pays in (('Stripe', stripe or []), ('Venmo', v_in)):
        for p in pays:
            if in_week(p['date']):
                row = rows[service_of(p, src)]
                row[src] += p['cents']
                row['n'] += 1
    out_week = [p for p in v_out if in_week(p['date'])]
    refunds = sum(p['refund'] for p in stripe or [] if in_week(p['date']))
    gaps = [f for f in flags or [] if f['date'][:10] and _safe_in(f['date'], in_week)]
    return dict(start=start.isoformat(), end=(end - timedelta(days=1)).isoformat(), rows=dict(rows),
                venmo_out=(len(out_week), -sum(p['cents'] for p in out_week)), stripe_refunds=refunds,
                have=dict(venmo=venmo is not None, stripe=stripe is not None, bookings=bookings is not None, flags=flags is not None),
                gaps=gaps, other_gaps=len(flags or []) - len(gaps))


def _safe_in(d, in_week):
    try:
        return in_week(d[:10])
    except ValueError:
        return False


def usd(n):
    return f'${n / 100:,.2f}'


def summary(s):
    tot = {k: sum(r[k] for r in s['rows'].values()) for k in ('Stripe', 'Venmo', 'n')}
    missing = [k for k in ('stripe', 'venmo') if not s['have'][k]]
    out = [f'# WWW weekly money summary ({VERSION})', '',
           f'Week: {s["start"]} to {s["end"]} (by payment date, not service date).',
           f'Status: {"PARTIAL - no " + " or ".join(m.title() for m in missing) + " file, so the total is low" if missing else "Stripe and Venmo both read"}',
           f'Money in: {usd(tot["Stripe"] + tot["Venmo"])} from {tot["n"]} payments (Stripe {usd(tot["Stripe"])} net of refunds, Venmo {usd(tot["Venmo"])}).',
           f'Flag: {VENMO_NOTE}',
           'Limits: covers only rows in these files. No cash, other apps or Stripe fees. Stripe dates are UTC.', '',
           '## By service']
    for name, r in sorted(s['rows'].items(), key=lambda x: -(x[1]['Stripe'] + x[1]['Venmo'])):
        out.append(f'- {name}: {usd(r["Stripe"] + r["Venmo"])} ({r["n"]} payments; Stripe {usd(r["Stripe"])}, Venmo {usd(r["Venmo"])})')
    if not s['rows']:
        out.append('- no payments in this week')
    if not s['have']['bookings']:
        out.append('- No bookings file: every payment is "Unassigned" unless the note says trip.')
    out += ['', '## Refunds and money out',
            f'- Stripe refunds this week: {usd(s["stripe_refunds"])} (already netted in the Stripe totals)',
            f'- Venmo money out: {s["venmo_out"][0]} payments, {usd(s["venmo_out"][1])}. Some may be personal. Check them.', '',
            '## Gaps from the reconciler (www_reconcile.py flags.csv)']
    if not s['have']['flags']:
        out.append('- Not given. Run www_reconcile.py and pass --flags report/flags.csv.')
    else:
        out += [f'- {g["date"][:10]} | {g["kind"]} | {g["ref"]} | {g["message"]}' for g in s['gaps']] or ['- none in this week']
        if s['other_gaps']:
            out.append(f'- {s["other_gaps"]} more flags fall outside this week.')
    return '\n'.join(out) + '\n'


# ---------- self-test on synthetic data (no real clients, payers or amounts) ----------
def self_test():
    head = 'Account Statement - (@synthetic-test)\n,ID,Datetime,Type,Status,Note,From,To,Amount (total),Amount (fee),Funding Source,Destination\n'
    v = (head + ',1,2026-12-07T07:00:00,Payment,Complete,"T01 trip",Payer 01,Business,"+ $45.00",0,x,\n'
         ',2,2026-12-08T07:00:00,Payment,Complete,"day trip sat",Payer 01,Business,"+ $45.00",0,x,\n'
         ',3,2026-12-09T07:00:00,Payment,Complete,"thanks!",Payer 01,Business,"+ $1,020.50",0,x,\n'
         ',4,2026-12-10T07:00:00,Payment,Complete,"refund",Business,Payer 01,"- $10.00",0,x,\n'
         ',5,2026-12-10T07:00:00,Payment,Pending,"B01",Payer 01,Business,"+ $99.00",0,x,\n'
         ',6,2026-12-14T07:00:00,Payment,Complete,"B01",Payer 01,Business,"+ $80.00",0,x,\n'   # next week
         ',,,,,,,,,,,\n')
    s = ('id,Created date (UTC),Amount,Amount Refunded,Currency,Status,Description,Customer Email,booking_id (metadata)\n'
         'ch_1,2026-12-07 14:00,25.00,0.00,usd,Paid,Walk,x@example.invalid,W01\n'
         'ch_2,2026-12-11 14:00,120.00,20.00,usd,Paid,Stay,x@example.invalid,B01\n'
         'ch_3,2026-12-12 14:00,30.00,0.00,usd,Paid,Gift card,x@example.invalid,\n'
         'ch_4,2026-12-12 14:00,99.00,0.00,usd,Failed,W01,x@example.invalid,\n')
    b = 'id,date,service,status,dog\nT01,2026-12-07,Day Trip,confirmed,A.\nW01,2026-12-07,Walk,confirmed,B.\nB01,2026-12-11,Boarding,confirmed,C.\n'
    f = ('kind,booking_or_date,date,amount,message\nmissing-trip,Unallocated,2026-12-08,45.00,Venmo-paid Day Trip with no booking (Venmo 2).\n'
         'unpaid-trip,T09,2026-11-01,0.00,Booked Day Trip with no payment.\n')
    r = summarize('2026-12-07', read_venmo(v), read_stripe(s), read_bookings(b), read_flags(f))
    got = {k: (x['Stripe'], x['Venmo'], x['n']) for k, x in r['rows'].items()}
    assert got == {'Walk': (2500, 0, 1), 'Boarding': (10000, 0, 1), 'Unassigned (no booking ID)': (3000, 102050, 2),
                   'Day Trip': (0, 4500, 1), 'Day Trip (not in bookings)': (0, 4500, 1)}, got
    assert r['venmo_out'] == (1, 1000) and r['stripe_refunds'] == 2000
    assert [g['kind'] for g in r['gaps']] == ['missing-trip'] and r['other_gaps'] == 1
    text = summary(r)
    assert 'Money in: $1,265.50 from 6 payments (Stripe $155.00 net of refunds, Venmo $1,110.50)' in text, text
    for bad in ('Payer 01', 'example.invalid', 'thanks!', 'Gift card', 'day trip sat'):
        assert bad not in text, bad
    # Missing Venmo file is reported as partial, not as a full week.
    assert 'PARTIAL - no Venmo' in summary(summarize('2026-12-07', None, read_stripe(s), read_bookings(b)))
    # Bad files are refused.
    for fn, bad, msg in ((read_venmo, 'id,transaction,amount\n1,x,1\n', 'not a Venmo statement'),
                         (read_flags, 'a,b\n', 'not a www_reconcile.py flags.csv'),
                         (read_stripe, 'id,Amount,Status\nch,1,Paid\n', "missing column 'Created date (UTC)'")):
        try:
            fn(bad)
            raise AssertionError('accepted bad file: ' + msg)
        except InputError as e:
            assert msg in str(e), (msg, e)
    print('PASS self-test: by-service join, week window, refunds and money out, reconcile gaps, privacy, partial status, bad-file refusals')


def main(argv=None):
    ap = argparse.ArgumentParser(description='Weekly Stripe + Venmo money summary by service. Local CSV exports only.')
    ap.add_argument('--week-start', help='first day of the week, YYYY-MM-DD')
    ap.add_argument('--venmo')
    ap.add_argument('--stripe')
    ap.add_argument('--bookings')
    ap.add_argument('--flags', help='flags.csv from www_reconcile.py')
    ap.add_argument('--out', help='also write the summary to this Markdown file')
    ap.add_argument('--self-test', action='store_true')
    a = ap.parse_args(argv)
    if a.self_test:
        return self_test()
    if not a.week_start or not (a.venmo or a.stripe):
        ap.error('--week-start and at least one of --venmo / --stripe are required')
    try:
        read = lambda p: open(p, encoding='utf-8-sig').read()
        week = iso_day(a.week_start, '--week-start')
        r = summarize(week, read_venmo(read(a.venmo)) if a.venmo else None, read_stripe(read(a.stripe)) if a.stripe else None,
                      read_bookings(read(a.bookings)) if a.bookings else None, read_flags(read(a.flags)) if a.flags else None)
    except (InputError, OSError) as e:
        print('HOLD - input problem:', e, file=sys.stderr)
        return 2
    text = summary(r)
    print(text)
    if a.out:
        with open(a.out, 'w') as fh:
            fh.write(text)
    partial = not (a.venmo and a.stripe)
    return 1 if partial or r['gaps'] or any(k.startswith(('Unassigned', 'Day Trip (not')) for k in r['rows']) else 0


if __name__ == '__main__':
    sys.exit(main())
