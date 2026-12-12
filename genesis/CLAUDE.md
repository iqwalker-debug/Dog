# Genesis workspace
Keep this independent of the game. The deployment root is genesis/public, static files only. No game bundle, API keys, private exports, or fallback to production. Use a separate browser profile for the pilot. The two queues are filters, not access controls. Never use real personnel or customer records. No public production launch.

## Verify
Run node genesis/check.mjs, serve genesis/public on localhost and test overview, queue isolation, case closure, JSON import/export, pilot metrics and CSV holds. Recheck the root build and tools/proof_check.py. Keep evidence with the branch.

## WWW boundary
The optional offline Node adapter accepts a minimized JSON snapshot. Run node genesis/reconcile.mjs private.json outside the public directory. Use check.mjs for a fictional example. Map appointments.id, stripe_payment_id, status, payment_status and paw_points_paid_service_cents from the separate WWW schema. Replace IDs with consistent anonymous codes. Map off_app_booking_logs.appointment_id to offApp. For charges supply one consolidated record per referenced Stripe payment with verified status, amount_received and amount_refunded in cents, disputed and currency. Never map by amount alone. Unknown fields, tips and refunds need review. Never add posted ledger records as a second receipt.

## Next authorized development session
Validate schema against a read-only staging snapshot. Add tenant and role isolation before storing any sensitive records. Keep HR and service review access separate. No automatic action on people, no payment writes and no approval inferred from a matching amount. Record evidence for all unresolved objections. The ChatGPT daily task runs separately. No production connection is configured.

## Local encryption revision
The original filter-only queues are superseded by three distinct encrypted browser workspaces. No central identity, recovery, secure deletion, or multi-device sync. Exported JSON is plaintext. Existing legacy records are not deleted or migrated. Keep the preview fictional. Use HTTPS or localhost. No Vercel environment variables or database credentials belong in public/.

bridge/summary.mjs is an optional manual connector for the WWW runtime with its existing pg package. Run on an authorized staging host with a separate limited PostgreSQL account and GENESIS_READONLY_URL. Supply an ISO start and exclusive end (up to 31 days). It prints only aggregate counts by service start date, not attendance or payment totals. The role needs column-level SELECT only for the two tables referenced in the query. Use a TLS URL without query parameters. A business workspace can inspect the resulting JSON in memory. No automatic network path to Replit is configured.
