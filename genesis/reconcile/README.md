# WWW payment reconciler (www_reconcile.py)

One Python file. Standard library only (Python 3.9+). Reads local CSV files and sends nothing.
It finds Venmo-paid Day Trips that are missing from bookings, payments with no booking,
booked Day Trips with no payment, and dates over the 7-seat van limit.

## Run it

```
python3 www_reconcile.py --self-test
python3 www_reconcile.py --bookings bookings.csv --venmo venmo.csv --stripe stripe.csv --out report
```

- `--stripe` is optional. `--window 3` sets how many days around a trip a Venmo payment can match.
- Exit code: 0 = no differences, 1 = items to review, 2 = an input file is wrong (nothing written).
- Output in `report/`: `summary.md` (one page), `flags.csv`, `venmo_linked.csv`, `stripe_linked.csv`.
  The two `*_linked.csv` files use `id,transaction,amount`, the format of the Genesis audit page.
- Try it on the synthetic files in `examples/` first.

## Input files

| File | Columns it needs | Notes |
|---|---|---|
| bookings.csv | `id,date,service,status` | Extra columns are ignored. Optional `amount` (USD) enables amount checks. `date` is YYYY-MM-DD. `status` `cancelled` is skipped for seats. A service that contains "trip" counts as a Day Trip. |
| venmo.csv | Venmo statement export, unchanged | Needs `ID, Datetime, Type, Status, Note, Amount (total)`. Lines before the header are skipped. Only `Complete` incoming `Payment`, `Charge` or `Merchant Transaction` rows count. |
| stripe.csv | Stripe Dashboard Payments export | Needs `id`, `Created date (UTC)` (or `Created`), `Amount`, `Status`. Uses `Amount Refunded`, `Description` and any `metadata` or `booking` column to find the booking ID. Only `Paid`/`succeeded` rows count. |

Do not open and re-save the Venmo file in a spreadsheet. A spreadsheet can split "$1,020.50" into two cells; the tool then refuses the file.

## How it links a payment

1. If the note (Venmo) or description/metadata (Stripe) contains a booking ID, it links to that booking.
2. Else, if a Venmo note says "trip" or "day trip", and exactly one open Day Trip is within 3 days, it links by date and asks you to confirm.
3. Else it flags the payment. A Venmo trip payment with no Day Trip nearby is a **Venmo-paid Day Trip missing from bookings**, and it counts as one more dog on that date for the van check.

Tip: ask clients to put the booking ID in the Venmo note. Then step 1 links it with no guess.

## Privacy

- The tool never reads the Venmo `From`/`To` columns or Stripe email/name columns.
- Notes are read to find IDs but are not copied into any output.
- Output names bookings by ID only. Do not add client names, addresses or phone numbers.

## Limits

- It covers only the rows in the files. It cannot see cash, other apps, or an export that stops early.
- A date-only link is a guess. Confirm each one.
- A payment that covers 2 dogs on one trip links to one booking only; the amount check then shows the difference.
- Tested only on synthetic files. Column names come from the Venmo statement CSV and the Stripe Payments export; if a real export differs, the tool stops with the column list it found.

Version 1.0, 2026-12-13. Source: Dog repo, `genesis/reconcile/`.
