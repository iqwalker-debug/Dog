# WWW ops tools

Four Python files. Standard library only (Python 3.9+). Each reads local CSV files and sends nothing.
They use the same `bookings.csv` as the payment reconciler (`www_reconcile.py`), plus a `dog` column.

| Tool | What it does | Exit code 1 means |
|---|---|---|
| `www_seats.py` | Seats Day Trip dogs in the 7-seat van with no incompatible pair. Exact search. Marks runs over 4 dogs: second handler required. | A date has NO SAFE PLAN |
| `www_meet_greet.py` | Flags dogs with no passed Meet & Greet before their first service. | A dog is BLOCK or CHECK |
| `www_boarding.py` | Flags nights over 4 dogs per handler (`--handlers N`; 8 max on normal nights, 12 max on 18 Dec 2026–3 Jan 2027) or with an incompatible pair. | A night is over its cap or unsafe |
| `www_money_week.py` | Stripe + Venmo money in for one week, by service, with reconcile gaps. | Gaps or a missing file |

Exit code 0 = clean, 1 = items to review, 2 = an input file is wrong (nothing is guessed).

## Run them

```
./check.sh                       # every self-test, plus the unsafe-set refusal test
python3 www_seats.py --bookings examples/bookings.csv --conflicts examples/conflicts.csv [--date 2026-12-26] [--runs 2] [--hold 1]
python3 www_meet_greet.py --bookings examples/bookings.csv --meet-greets examples/meet_greets.csv
python3 www_boarding.py --bookings examples/bookings.csv --conflicts examples/conflicts.csv [--handlers 2]
python3 www_reconcile.py --bookings examples/bookings.csv --venmo examples/venmo.csv --stripe examples/stripe.csv --out report
python3 www_money_week.py --week-start 2026-12-07 --venmo examples/venmo.csv --stripe examples/stripe.csv --bookings examples/bookings.csv --flags report/flags.csv
```

`www_reconcile.py` is in the zip next to these files. In the Dog repo it is `genesis/reconcile/www_reconcile.py` (PR 18).
Each tool takes `--out file.md` to save its report, and `--self-test`.
Suggested order each week: reconcile, add any missing bookings, Meet & Greet gate, seats, boarding, money.

## Input files

| File | Columns | Notes |
|---|---|---|
| bookings.csv | `id,date,service,status,dog` | Same as the reconciler, plus `dog` (name or initials). Optional `end_date` (check-out day) for boarding; no `end_date` = 1 night. `cancelled` rows are skipped. Service with "trip" = Day Trip, "board" = boarding, "meet & greet" = M&G. |
| conflicts.csv | `dog_a,dog_b` | One incompatible pair per line. Extra columns are ignored. If no dog has a conflict, keep the header line only. |
| meet_greets.csv | `dog,date,result` | `result` is `pass`, `fail` or blank. The latest record wins; a fail wins a same-day tie. |
| venmo.csv, stripe.csv | Venmo statement and Stripe Payments exports | Same rules as `www_reconcile.py`. Do not re-save them in a spreadsheet. |

Dates are YYYY-MM-DD. A dog is matched by name or initials, not case-sensitive. Use one unique name per dog
(for example "Max B." and "Max T."). Two dogs with the same name look like one dog.

## Safety rules in the code

1. The seat planner never puts an incompatible pair in one run. A separate `verify()` check runs on every plan before it prints.
2. If no safe plan seats every booked dog, it prints NO SAFE PLAN and exits 1. It shows the largest safe group as an option only. You decide who waits.
3. The search is exact (backtracking over every grouping). The self-test compares it with brute force on 400 random cases.
4. `--seats` cannot go above 7. One handler takes up to 4 van dogs. Boarding cap = 4 x handlers on duty (`--handlers`, default 1), at most 8 on a normal night. Holiday ceiling 12 (assumes 3 handlers).
5. Every count says that Venmo-paid Day Trips can be missing from app bookings. Run the reconciler first. Use `--hold N` to keep seats for them.

## Privacy

- The tools read dog names or initials only. They never read Venmo `From`/`To` or Stripe email/name columns.
- Payment notes are read to find booking IDs but are not copied into any output.
- Do not add client names, addresses or phone numbers to any file.

## Limits

- A pair that is not in `conflicts.csv` is treated as compatible. The list must be complete.
- The seat planner does not model crates or seat positions. Incompatible means "not in the same run".
- The Meet & Greet gate trusts the records. A booked M&G with no result is CHECK, not clear.
- The money summary uses payment date, not service date. No cash, other apps or Stripe fees. Stripe dates are UTC.
- Tested only on synthetic files.

Version 1.0, 2026-12-13.
