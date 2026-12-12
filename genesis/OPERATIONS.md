# Genesis business pilot

Use fictional records. This is a US pilot in Austin time and USD. No deployment or production migration is part of this change.

## Try the evidence workflow

1. Open Home and choose Try sample objective. The sample is temporary.
2. Open Genesis AI. The sample VAN claim has a numerical proof review.
3. Choose Log field test. Use a unique code, six dogs, one unused seat and fictional evidence.
4. Record the practical use, the reviewer role and Confirmed. Save to see Theory.
5. Add another trial with six dogs and zero unused seats. Check for Hold.
6. Exit the sample. The original workspace returns.

Axiom, Theorem and Theory are product labels. A theorem here refers to a bounded arithmetic statement under explicit assumptions. The reviewer checks the mapping from that statement to the business claim. The software cannot validate the truth of free text or establish causation. A Theory needs at least one matching field observation and a confirmed use. It is local evidence. A mismatch blocks promotion until a new proof review. Review records are append-only in the shared workspace. A reviewer role is self-reported. The app does not enforce independent reviewers.

## Verify the math

Use Lean 4.12.0 on PATH and python-flint 0.9.0. Run these commands at the repository root.

    python genesis/math/verify.py
    python genesis/math/pilot.py
    bash genesis/test.sh

For a candidate, use Download model and run `python genesis/math/verify.py bound.json`. Only bounded numeric fields are compiled. To approve a new formula for the registry, review the six numeric and comparison fields, add them to certified in public/app.js, and add the corresponding theorem in math/Bounds.lean. CI compares generated Lean source with the checked file and runs Lean and Arb. Manual changes to the source registry require review. The browser verifies the exact model against that registry. It does not run Lean or Arb.

The model is y = slope × x + base on up to 10,001 nonnegative integer inputs. Coefficients use integer thousandths. The endpoint test and enumeration must agree. The initial templates encode handler, van and boarding limits. Their mathematical validity says nothing about staffing quality, dog compatibility, safety or the adequacy of a limit. Verify all of those separately.

For paired data, export Business and run `python genesis/math/pilot.py export.json 0.1` locally. The last argument is an absolute error bound in minutes for EACH measured duration. Replace 0.1 with a justified measurement limit. Do not upload the export. Use one comparison per day, the same work in each pair and include setup, review and correction time. Log missed issues and false alerts. The app compares the exact median of paired savings rates to 20%. The independent Arb check also encloses measurement error. Fewer than 10 days is insufficient. Any confirmed miss puts the test on hold. A range that crosses 20% is uncertain. This does not measure selection bias or guarantee future savings.

## Pilot limits

- Enter staff and dog codes. Each boarding row represents one dog-night, with the staff interval entered for that date. Record each night. Roster checks compare overlapping intervals on the same date. Enter the same crew and time for a group trip. Identify Leah as LEAH. Verify actual availability, qualifications, group compatibility and Meet & Greet evidence separately. The system checks entered attestations and does not dispatch.
- Money uses receipts less refunds and cash expenses. Record a campaign expense separately in Ledger if it was paid. Transfers are excluded. Forecasts vary receipts by ±20% with cash costs fixed. The chart uses the last four weeks. Calculations reflect entered coverage only.
- Growth compares distinct coded households with completed visits over two adjacent 30-day periods. Prior households are the denominator. This is repeat use, not a subscription survival estimate.
- Review deadlines are manual. Verify the actual US requirements for the applicable jurisdiction. Do not put personnel files in the Business pipeline.
- A ten-minute browser cookie is opt-in for passkeys and one-time codes on private devices. Lock ends the session. Only the owner can open source summaries or request a model draft. Business members can submit records. Recent history lists edit counts and row indices, not full revisions.
- The original browser-only workspace stays separate. The audit runs in a same-origin dialog. Closing it clears the temporary audit. Save any needed report first.

## Configuration for isolated deployments

Use CI for staging. Never put credentials into source, browser scripts or logs. Missing provider settings leave the corresponding action offline. Use test accounts only in this pilot.

| Capability | Server configuration | Scope |
| --- | --- | --- |
| Email recovery | RESEND_API_KEY, GENESIS_FROM, GENESIS_OWNER_EMAIL | Fixed owner address, one-time code, ten-minute validity, two-minute cooldown |
| Google | GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN | Gmail read-only and Calendar events read-only. Seven-day candidate and event counts only |
| Stripe | STRIPE_READ_KEY | Restricted charges read permission. Paid captured count only, including later refunds |
| Venmo Business | Audit CSV | Manual visit and transaction mapping. No bank login or direct sync |
| Optional AI | OPENAI_API_KEY, GENESIS_MODEL | Owner tap sends three counts to Responses. No record text or automated actions |

The source check is on demand. Pages beyond the first 100 are flagged as partial. Counts do not reconcile records. Match visits and receipts in Audit. Missing connections, duplicates and refunds require human review.

For a new company, provision a separate Vercel project, database, role and owner. Set GENESIS_ORIGIN to its exact HTTPS origin without trailing slash. Set GENESIS_INSTANCE to its unique lower-case slug and GENESIS_DATABASE_URL to a dedicated encrypted PostgreSQL connection. Apply vercel/init.sql once with a provisioning role. Restrict runtime grants to SELECT, INSERT and UPDATE on the document table. Set the approved owner digest separately. A shared database prefix alone is insufficient tenant isolation. Set the matching public canonical address in the UI for a new Vercel alias. Existing Blob storage remains the default. PostgreSQL starts empty. Do not switch an existing pilot without a separate migration, backup, restore and isolation test. Both stores use version checks and retain the pilot size limit.

## Genesis Axiom AI • focused research

Use Home → Research or Genesis AI → Research. This workflow is for the fictional Business pilot. The seven-day brief is calculated when opened. It highlights the first due question and compares two seven-day windows of entered net cash. It does not schedule messages or run background searches.

1. Select New brief. Choose pet care, restaurants, home services, retail, professional services or Other. Review the suggested question, market, metric and safeguard. Use one comparable unit across baseline, forecast, target and result.
2. Record the status quo and assign a reviewer. Set a later review date. Saved forecasts and evidence are read-only. To revise a plan, use a new code and reference the prior brief.
3. Add dated internal and external evidence. Enter an internal record code or an HTTPS source and a finding. Use the source date and the last date the evidence is applicable. The app does not independently validate a source or customer claim. Check the author and evidence before treating a source as support.
4. Record results on or after the review date. Compare the observed metric with the target, baseline and original forecast. The error is observed minus forecast, in the same units. Positive does not necessarily mean better.
5. Record a next step. Repeat requires current internal and public sources, supporting evidence, no active challenge, the target met and the safeguard confirmed. A conflict requires a new brief or reevaluation at expiry. Decisions are records only. A match does not establish causation or trigger a Theory promotion.
6. Print a single brief from its card. Use fictional data in printouts, imports and exports.

Use the Home sample for an Austin Day Trip question with hypothetical data. Public sources still need review. A public source can help describe the market but cannot establish that a day change caused an additional booking.

### Optional owner search

Manual source review works without an API key. For an approved isolated test, configure OPENAI_API_KEY, a web-search-compatible GENESIS_MODEL and GENESIS_WEB_RESEARCH set to enabled on the server. Only the Business owner can request it. Research sources prepares a draft query. Remove sensitive details before approving. Only the edited query and fixed instructions are sent to the Responses API with web search and store disabled. Provider charges can apply. Completed searches require HTTPS citation annotations. Model output is a draft. The owner must inspect the original before recording a finding. Tests use a simulated transport. No live provider or production data is necessary to run them.
