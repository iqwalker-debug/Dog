#!/usr/bin/env bash
# Runs every Genesis check. Installs test-only packages in /tmp, never in the game package.
set -euo pipefail
cd "$(dirname "$0")/.."
node genesis/check.mjs
node genesis/vercel/build.mjs
(cd /tmp/genesis-deployment && npm install --no-audit --no-fund --silent)
(cd /tmp/genesis-deployment && npm audit --omit=dev --audit-level=high)
node genesis/vercel/verify.mjs
node genesis/vercel/verify-identity.mjs
rm -rf /tmp/genesis-pglite && mkdir -p /tmp/genesis-pglite
(cd /tmp/genesis-pglite && npm init -y >/dev/null && npm install --no-audit --no-fund --silent @electric-sql/pglite@0.6.3)
cp genesis/bridge/summary.mjs genesis/bridge/summary.test.mjs /tmp/genesis-pglite/
node /tmp/genesis-pglite/summary.test.mjs
node genesis/vercel/verify-desk.mjs
cp genesis/vercel/verify-db.mjs /tmp/genesis-pglite/
node /tmp/genesis-pglite/verify-db.mjs
node genesis/vercel/verify-research.mjs
node genesis/vercel/verify-sentry.mjs 2>&1 | grep -v 'not a valid https DSN'
node genesis/vercel/verify-reconcile.mjs
python3 -I genesis/reconcile/www_reconcile.py --self-test
# Owner map from ChatGPT's reference pilot: its own checks, then the built page under strict CSP.
for c in engine entries-test playbooks globe pilot; do node reference/genesis-pilot/checks/$c.cjs; done
node -e "const h=require('fs').readFileSync('/tmp/genesis-deployment/map/index.html','utf8');if(/<script>/.test(h)||!h.includes(\"script-src 'self';\"))process.exit(1)"

# Use the existing browser test dependency only in CI or on explicit local runs.
if [[ "${GITHUB_ACTIONS:-}" == true || "${GENESIS_OWNER_CHECKS:-}" == 1 ]]; then
  if [[ "${GITHUB_ACTIONS:-}" == true ]]; then
    python -m pip install --disable-pip-version-check playwright==1.62.0
    if ! command -v google-chrome >/dev/null && ! command -v chromium >/dev/null; then
      python -m playwright install chromium
    fi
  fi
  python genesis/owner_checks.py
  python genesis/map_check.py
  python genesis/venmo_check.py
fi
