# Genesis spec (owned by Ian)

Agents may read this file but not edit it. `.claude/hooks/guard.sh` blocks edits. Propose changes in PROGRESS.md.

## Goal
A business operating system for small businesses, first proven on Walker WanderWoofs (WWW), later sold to other small businesses (Ian, 12 Dec 2026).

## Scope now
- One pilot organization. Fictional records only. Staging only.
- Team sign-in (passkeys, email codes, device keys), three workspaces (Business, HR, Customer service), audit and reconciliation, business desk, research briefs.
- Not in scope without Ian: production, real staff or client records, payment writes, a second tenant.

## Design notes (moved from the earlier genesis/CLAUDE.md on 12 Dec 2026, text unchanged)

Keep this independent of the game. The deployment root is genesis/public, static files only. No game bundle, API keys, private exports, or fallback to production. Use a separate browser profile for the pilot. The two queues are filters, not access controls. Never use real personnel or customer records. No public production launch.

### Verify
Run node genesis/check.mjs, serve genesis/public on localhost and test overview, queue isolation, case closure, JSON import/export, pilot metrics and CSV holds. Recheck the root build and tools/proof_check.py. Keep evidence with the branch.

### WWW boundary
The optional offline Node adapter accepts a minimized JSON snapshot. Run node genesis/reconcile.mjs private.json outside the public directory. Use check.mjs for a fictional example. Map appointments.id, stripe_payment_id, status, payment_status and paw_points_paid_service_cents from the separate WWW schema. Replace IDs with consistent anonymous codes. Map off_app_booking_logs.appointment_id to offApp. For charges supply one consolidated record per referenced Stripe payment with verified status, amount_received and amount_refunded in cents, disputed and currency. Never map by amount alone. Unknown fields, tips and refunds need review. Never add posted ledger records as a second receipt.

### Next authorized development session
Validate schema against a read-only staging snapshot. Add tenant and role isolation before storing any sensitive records. Keep HR and service review access separate. No automatic action on people, no payment writes and no approval inferred from a matching amount. Record evidence for all unresolved objections. The ChatGPT daily task runs separately. No production connection is configured.

### Local encryption revision
The original filter-only queues are superseded by three distinct encrypted browser workspaces. No central identity, recovery, secure deletion, or multi-device sync. Exported JSON is plaintext. Existing legacy records are not deleted or migrated. Keep the preview fictional. Use HTTPS or localhost. No Vercel environment variables or database credentials belong in public/.

bridge/summary.mjs is an optional manual connector for the WWW runtime with its existing pg package. Run on an authorized staging host with a separate limited PostgreSQL account and GENESIS_READONLY_URL. Supply an ISO start and exclusive end (up to 31 days). It prints only aggregate counts by service start date, not attendance or payment totals. The role needs column-level SELECT only for the two tables referenced in the query. Use a TLS URL without query parameters. A business workspace can inspect the resulting JSON in memory. No automatic network path to Replit is configured.

### Vercel team pilot
Build the isolated staging artifact with node genesis/vercel/build.mjs. Its output is /tmp/genesis-deployment. Install that artifact's dependencies in isolation, then run node genesis/vercel/verify.mjs. This uses a simulated private store. Do not install Vercel dependencies in the game package. Use a staging target only, protected by Vercel sign-in.

The team workflow uses a random per-user key. The owner must supply only the public Access ID over an authenticated channel. Set GENESIS_OWNER_DEVICE to that approved SHA-256 digest in the preview environment only. Never store the private key in source, environment variables, notes or logs. First visitors cannot claim the owner role. Revoke an employee's key by removing all scopes, then verify denial. Keys identify a credential, not legal identity. Local browser workspaces and their encrypted records are separate. They cannot grant team access. Previously downloaded records cannot be recalled. The private store holds the pilot state and access history, with conditional writes to reject stale edits. One pilot organization only. The application does not copy live WWW data. Replit exports are a separate, manual channel. Do not use real employee/customer records before independent review.

### Tests and staging CI
Run genesis/test.sh for every Genesis check. `.github/workflows/genesis.yml` runs it and the game build on each push and PR. A push to genesis/audit-pilot, or a manual run of the workflow, then deploys to the Vercel `staging` environment only, with the commit SHA as `gitSha` metadata. It needs a `VERCEL_TOKEN` secret in the GitHub environment `genesis-staging`. Production stays manual and needs Ian's approval. Audit and open risks: genesis/AUDIT.md.

### Team sign-in revision
Team is the default. Keep generation separate from returning users. Never log a credential. Owner rotation uses a fresh private record path (pilot-v2) so the old deployment cannot read new records through its previous API. Old deployments can retain the older owner setting and previous data. No migration or deletion was performed. Treat retirement of legacy deployments separately.
