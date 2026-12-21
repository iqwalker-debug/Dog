#!/usr/bin/env python3
"""WWW Day Trip seat planner: puts booked dogs in the van with no incompatible pair.

Dog safety is a hard rule. The planner uses an exact search (backtracking over every
assignment), not a greedy guess. If no safe plan seats every booked dog, it says
NO SAFE PLAN and stops. It never seats an incompatible pair to make the numbers work.
It then shows the largest safe group as an option only. You decide who waits.

Standard library only. Reads local CSV files. Sends nothing over the network.
Reads dog names or initials only. Keeps no client names, addresses or phone numbers.

Run:
  python3 www_seats.py --bookings bookings.csv --conflicts conflicts.csv [--date 2026-12-19] [--runs 1] [--hold 0]
  python3 www_seats.py --self-test
"""
import argparse, csv, io, itertools, os, random, re, sys
from datetime import date

VERSION = '1.2 (2026-12-13)'
VAN_SEATS = 7
SOLO_HANDLER_MAX = 4  # 1 handler up to 4 dogs; 5-7 need a 2nd handler (Ian confirmed 4, 13 Dec 2026)
NODE_LIMIT = 2_000_000  # stop and say so; never fall back to a guess
TRIP = re.compile(r'day\s*-?\s*trip|\btrip\b', re.I)
VENMO_NOTE = ('Venmo-paid Day Trips can be missing from app bookings. '
              'Run www_reconcile.py first, and add any missing dog before you trust this count.')


class InputError(Exception):
    pass


class TooLarge(Exception):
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


def read_trips(text):
    """Day Trip bookings that are not cancelled: {date: [dog, ...]} in file order."""
    rows = read_rows(text)
    if not rows:
        raise InputError('Bookings: file is empty.')
    h = rows[0]
    i = {k: col(h, k, 'Bookings') for k in ('id', 'date', 'service', 'status', 'dog')}
    out, seen_ids, seen_dog_day = {}, set(), set()
    for n, r in enumerate(rows[1:], 2):
        if len(r) != len(h):
            raise InputError(f'Bookings line {n}: {len(r)} columns, header has {len(h)}.')
        bid = r[i['id']].strip()
        if not bid or bid in seen_ids:
            raise InputError(f'Bookings line {n}: empty or duplicate id.')
        seen_ids.add(bid)
        if not TRIP.search(r[i['service']]) or r[i['status']].strip().lower() == 'cancelled':
            continue
        dog = r[i['dog']].strip()
        if not dog:
            raise InputError(f'Bookings line {n} ({bid}): Day Trip with no dog. Add the dog name or initials.')
        d = iso_day(r[i['date']], f'Bookings line {n}')
        if (d, key(dog)) in seen_dog_day:
            raise InputError(f'Bookings line {n} ({bid}): {dog} is booked twice on {d}. Fix the duplicate first.')
        seen_dog_day.add((d, key(dog)))
        out.setdefault(d, []).append(dog)
    return out


def read_conflicts(text):
    """Pairs of dogs that must never ride or stay together. Columns: dog_a,dog_b (extra columns ignored)."""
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


def clash(x, y, pairs):
    return frozenset((key(x), key(y))) in pairs


def solve(dogs, pairs, runs, cap, budget=None):
    """Exact search. Returns groups that seat ALL dogs safely, or None if no such plan exists.

    Backtracking over every assignment of each dog to a van run. It tries dogs with the
    most conflicts first and skips symmetric empty runs; both cuts keep it exact.
    """
    order = sorted(range(len(dogs)), key=lambda k: -sum(clash(dogs[k], o, pairs) for o in dogs))
    groups = [[] for _ in range(runs)]
    nodes = budget if budget is not None else [0]

    def place(k):
        nodes[0] += 1
        if nodes[0] > NODE_LIMIT:
            raise TooLarge
        if k == len(order):
            return True
        dog = dogs[order[k]]
        tried_empty = False
        for g in groups:
            if len(g) >= cap or any(clash(dog, o, pairs) for o in g):
                continue
            if not g:
                if tried_empty:
                    continue
                tried_empty = True
            g.append(dog)
            if place(k + 1):
                return True
            g.pop()
        return False

    return [sorted(g, key=dogs.index) for g in groups] if place(0) else None


def largest_safe(dogs, pairs, runs, cap, budget):
    """Exact maximum: the most dogs that can ride safely (branch and bound).

    Dogs are taken in booking-file order and "seat" is tried before "leave out", and only a
    strictly larger plan replaces the best one, so ties keep earlier bookings.
    """
    groups = [[] for _ in range(runs)]
    best = [[[] for _ in range(runs)], 0]

    def step(k, seated):
        budget[0] += 1
        if budget[0] > NODE_LIMIT:
            raise TooLarge
        if seated + (len(dogs) - k) <= best[1]:
            return  # cannot beat the best plan found so far
        if k == len(dogs):
            best[0], best[1] = [list(g) for g in groups], seated
            return
        dog, tried_empty = dogs[k], False
        for g in groups:
            if len(g) >= cap or any(clash(dog, o, pairs) for o in g):
                continue
            if not g:
                if tried_empty:
                    continue
                tried_empty = True
            g.append(dog)
            step(k + 1, seated + 1)
            g.pop()
        step(k + 1, seated)  # leave this dog out

    step(0, 0)
    return best[0]


def verify(plan, pairs, cap):
    """Independent final check before anything is printed. Raises if a plan is unsafe."""
    for g in plan:
        if len(g) > cap:
            raise AssertionError(f'over capacity: {g}')
        for x, y in itertools.combinations(g, 2):
            if clash(x, y, pairs):
                raise AssertionError(f'incompatible pair in one run: {x} + {y}')


def plan_day(dogs, pairs, runs=1, seats=VAN_SEATS, hold=0):
    cap = seats - hold
    blockers = sorted({' + '.join(sorted((x, y))) for x, y in itertools.combinations(dogs, 2) if clash(x, y, pairs)})
    budget = [0]  # one step budget per date, shared by both searches
    try:
        plan = solve(dogs, pairs, runs, cap, budget) if len(dogs) <= runs * cap else None
        if plan:
            verify(plan, pairs, cap)
            return dict(status='SAFE PLAN', plan=plan, left=[], blockers=blockers)
        best = largest_safe(dogs, pairs, runs, cap, budget)
    except TooLarge:
        return dict(status='NOT SOLVED', plan=None, left=dogs, blockers=blockers,
                    why=f'Search passed {NODE_LIMIT:,} steps. Split the date into smaller lists. No plan was guessed.')
    verify(best, pairs, cap)
    seated = {key(d) for g in best for d in g}
    why = (f'{len(dogs)} dogs for {runs * cap} seats' if len(dogs) > runs * cap
           else 'the incompatible pairs leave no safe grouping for every dog')
    return dict(status='NO SAFE PLAN', plan=None, option=best, left=[d for d in dogs if key(d) not in seated],
                blockers=blockers, why=why)


def report(day, dogs, r, runs, seats, hold, solo=SOLO_HANDLER_MAX):
    out = [f'## {day}: {r["status"]}',
           f'Booked Day Trip dogs in the app: {len(dogs)}. Seats: {runs} run(s) x {seats - hold}'
           + (f' ({hold} held for Venmo-only trips)' if hold else '') + '.']
    if r['status'] == 'SAFE PLAN':
        for n, g in enumerate(r['plan'], 1):
            if g:
                note = f' [SECOND HANDLER REQUIRED: >{solo} dogs]' if len(g) > solo else ''
                out.append(f'- Run {n} ({len(g)}/{seats - hold}){note}: ' + ', '.join(g))
    else:
        out.append(f'Why: {r["why"]}. No dog was seated with an incompatible dog.')
        if r.get('option') is not None:
            out.append('Largest safe option (option only, you decide who waits):')
            for n, g in enumerate(r['option'], 1):
                if g:
                    out.append(f'- Run {n} ({len(g)}): ' + ', '.join(g))
            out.append('- Not seated in this option: ' + (', '.join(r['left']) or 'none'))
    if r['blockers']:
        out.append('Incompatible pairs booked this day: ' + '; '.join(r['blockers']))
    out.append(f'Flag: {VENMO_NOTE}')
    return '\n'.join(out)


def run(bookings_text, conflicts_text, only=None, runs=1, seats=VAN_SEATS, hold=0):
    solo = SOLO_HANDLER_MAX
    if not 1 <= seats <= VAN_SEATS:
        raise InputError(f'--seats must be 1 to {VAN_SEATS}. The van holds {VAN_SEATS} dogs.')
    if not 0 <= hold < seats:
        raise InputError('--hold must be 0 or more and less than --seats.')
    if runs < 1:
        raise InputError('--runs must be 1 or more.')
    trips, pairs = read_trips(bookings_text), read_conflicts(conflicts_text)
    days = [only] if only else sorted(trips)
    results = {d: plan_day(trips.get(d, []), pairs, runs, seats, hold) for d in days}
    text = [f'# WWW Day Trip seat plan ({VERSION})', '',
            'Method: exact search over every grouping. An incompatible pair is never seated together.',
            'Limits: uses only the conflicts file. A pair that is not in the file is treated as compatible.',
            'Every dog also needs a Meet & Greet before its first service: run www_meet_greet.py.',
            f'Handler rule: 1 handler up to {solo} dogs per run; more needs a second handler.', '']
    text += [report(d, trips.get(d, []), results[d], runs, seats, hold, solo) + '\n' for d in days]
    return results, '\n'.join(text)


# ---------- self-test on synthetic data (dog initials only) ----------
def _brute(dogs, pairs, runs, cap):
    """Slow reference: try every assignment of dogs to runs."""
    for combo in itertools.product(range(runs), repeat=len(dogs)):
        groups = [[d for d, g in zip(dogs, combo) if g == k] for k in range(runs)]
        if all(len(g) <= cap and not any(clash(x, y, pairs) for x, y in itertools.combinations(g, 2)) for g in groups):
            return True
    return False


def self_test():
    head = 'id,date,service,status,dog\n'
    conf = 'dog_a,dog_b\n'
    # 1. Seven compatible dogs: one safe run.
    b = head + ''.join(f'T{k},2026-12-19,Day Trip,confirmed,D{k}\n' for k in range(7))
    r, text7 = run(b, conf)
    assert r['2026-12-19']['status'] == 'SAFE PLAN' and len(r['2026-12-19']['plan'][0]) == 7
    assert 'SECOND HANDLER REQUIRED' in text7, text7
    # Handler rule: 4 dogs per handler.
    b4 = head + ''.join(f'T{k},2026-12-18,Day Trip,confirmed,D{k}\n' for k in range(4))
    assert 'SECOND HANDLER REQUIRED' not in run(b4, conf)[1]
    b5 = head + ''.join(f'T{k},2026-12-18,Day Trip,confirmed,D{k}\n' for k in range(5))
    assert 'SECOND HANDLER REQUIRED: >4' in run(b5, conf)[1]
    # 2. Unsafe set: three dogs that all clash, one van. Must refuse, never force.
    b = head + 'T1,2026-12-20,Day Trip,confirmed,R.\nT2,2026-12-20,Day Trip,confirmed,S.\nT3,2026-12-20,Day Trip,confirmed,K.\n'
    c = conf + 'R.,S.\nS.,K.\nR.,K.\n'
    r, text = run(b, c)
    x = r['2026-12-20']
    assert x['status'] == 'NO SAFE PLAN' and x['plan'] is None, x
    assert [len(g) for g in x['option']] == [1] and len(x['left']) == 2, x
    assert 'NO SAFE PLAN' in text and 'Venmo-paid Day Trips' in text
    # Same dogs with 3 runs: safe, one dog per run.
    r, _ = run(b, c, runs=3)
    assert r['2026-12-20']['status'] == 'SAFE PLAN'
    # 3. Eight dogs for one 7-seat van: refuse; 7 seats is a hard limit.
    b = head + ''.join(f'T{k},2026-12-21,Day Trip,confirmed,D{k}\n' for k in range(8))
    r, _ = run(b, conf)
    assert r['2026-12-21']['status'] == 'NO SAFE PLAN' and r['2026-12-21']['left'] == ['D7']
    # --hold reduces seats.
    b7 = head + ''.join(f'T{k},2026-12-22,Day Trip,confirmed,D{k}\n' for k in range(7))
    r, _ = run(b7, conf, hold=1)
    assert r['2026-12-22']['status'] == 'NO SAFE PLAN'
    # 4. Exactness: the search agrees with brute force on 400 random cases, and every plan passes verify().
    rng = random.Random(13)
    for _ in range(400):
        n, runs, cap = rng.randint(2, 8), rng.randint(1, 3), rng.randint(2, 4)
        dogs = [f'D{k}' for k in range(n)]
        pairs = {frozenset((key(x), key(y))) for x, y in itertools.combinations(dogs, 2) if rng.random() < 0.4}
        plan = solve(dogs, pairs, runs, cap) if n <= runs * cap else None
        assert (plan is not None) == _brute(dogs, pairs, runs, cap), (dogs, pairs, runs, cap)
        if plan:
            verify(plan, pairs, cap)
            assert sorted(d for g in plan for d in g) == sorted(dogs)
        elif n <= 6:  # the 'largest safe option' is a true maximum
            best = largest_safe(dogs, pairs, runs, cap, [0])
            verify(best, pairs, cap)
            top = max(s for s in range(n + 1) for keep in itertools.combinations(dogs, s) if _brute(list(keep), pairs, runs, cap))
            assert sum(map(len, best)) == top, (dogs, pairs, runs, cap)
    # 5. verify() catches an unsafe plan even if the solver had a bug.
    try:
        verify([['R.', 'S.']], {frozenset(('r.', 's.'))}, 7)
        raise AssertionError('unsafe plan passed verify')
    except AssertionError as e:
        assert 'incompatible' in str(e)
    # 6. Bad input is refused, not guessed.
    for bad_b, bad_c, msg in ((head + 'T1,2026-12-19,Day Trip,confirmed,\n', conf, 'no dog'),
                              (head + 'T1,2026-12-19,Day Trip,confirmed,R.\nT2,2026-12-19,Day Trip,confirmed,r.\n', conf, 'booked twice'),
                              ('id,date,service,status\nT1,2026-12-19,Day Trip,confirmed\n', conf, "missing column 'dog'"),
                              (head, 'dog_a,dog_b\nR.,\n', 'needs two dogs')):
        try:
            run(bad_b, bad_c)
            raise AssertionError('accepted bad input: ' + msg)
        except InputError as e:
            assert msg in str(e), (msg, e)
    try:
        run(head, conf, seats=8)
        raise AssertionError('accepted 8 seats')
    except InputError:
        pass
    print('PASS self-test: safe plan, unsafe set refused, 7-seat limit, hold, exact vs brute force (400 cases, incl. largest option), bad-input refusals')


def main(argv=None):
    ap = argparse.ArgumentParser(description='Plan Day Trip van seats with no incompatible pair. Local files only.')
    ap.add_argument('--bookings')
    ap.add_argument('--conflicts')
    ap.add_argument('--date', help='plan one date (YYYY-MM-DD); default: every Day Trip date in the file')
    ap.add_argument('--runs', type=int, default=1, help='van runs that day (default 1)')
    ap.add_argument('--seats', type=int, default=VAN_SEATS, help=f'seats per run, at most {VAN_SEATS}')
    ap.add_argument('--hold', type=int, default=0, help='seats to keep free for Venmo-paid trips not in the app')
    ap.add_argument('--out', help='also write the plan to this Markdown file')
    ap.add_argument('--self-test', action='store_true')
    a = ap.parse_args(argv)
    if a.self_test:
        return self_test()
    if not (a.bookings and a.conflicts):
        ap.error('--bookings and --conflicts are required')
    try:
        read = lambda p: open(p, encoding='utf-8-sig').read()
        only = iso_day(a.date, '--date') if a.date else None
        results, text = run(read(a.bookings), read(a.conflicts), only, a.runs, a.seats, a.hold)
    except (InputError, OSError) as e:
        print('HOLD - input problem:', e, file=sys.stderr)
        return 2
    print(text)
    if a.out:
        with open(a.out, 'w') as fh:
            fh.write(text)
    return 0 if all(r['status'] == 'SAFE PLAN' for r in results.values()) else 1


if __name__ == '__main__':
    sys.exit(main())
