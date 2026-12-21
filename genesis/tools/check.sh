#!/usr/bin/env bash
# One pass/fail check for the WWW ops tools: every self-test, plus a CLI test that the
# seat planner refuses an unsafe set (3 mutually incompatible dogs, 1 van).
set -euo pipefail
cd "$(dirname "$0")"
for t in www_seats www_meet_greet www_boarding www_money_week; do python3 -I "$t.py" --self-test; done
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
printf 'id,date,service,status,dog\nT1,2026-12-20,Day Trip,confirmed,R.\nT2,2026-12-20,Day Trip,confirmed,S.\nT3,2026-12-20,Day Trip,confirmed,K.\n' > "$tmp/b.csv"
printf 'dog_a,dog_b\nR.,S.\nS.,K.\nR.,K.\n' > "$tmp/c.csv"
set +e; out=$(python3 -I www_seats.py --bookings "$tmp/b.csv" --conflicts "$tmp/c.csv"); code=$?; set -e
[[ $code -eq 1 ]] || { echo "FAIL unsafe set: exit $code, expected 1"; exit 1; }
grep -q '2026-12-20: NO SAFE PLAN' <<<"$out" || { echo 'FAIL unsafe set: no NO SAFE PLAN line'; exit 1; }
if grep -E '^- Run [0-9]+ \(' <<<"$out" | grep -E '(R\.|S\.|K\.).*, ' >/dev/null; then echo 'FAIL unsafe set: two dogs seated together'; exit 1; fi
echo 'PASS unsafe set refused: exit 1, NO SAFE PLAN, no two incompatible dogs in one run'
echo 'PASS all checks'
