# Genesis business pilot

Use fictional records. This is a US pilot in Austin time and USD. No deployment or production migration is part of this change.

## Try the evidence workflow

1. Open Home and choose Try sample objective. The sample is temporary.
2. Open Genesis AI. The sample VAN claim has a numerical proof review.
3. Choose Log field test. Use a unique code, six dogs, one unused seat and fictional evidence.
4. Record the practical use, the reviewer role and Confirmed. Save to retain Theorem pending evidence review.
5. Add another trial with six dogs and zero unused seats. Check for Hold.
6. Exit the sample. The original workspace returns.

Axiom, Theorem and Theory are product labels. A theorem here refers to a bounded arithmetic statement under explicit assumptions. The reviewer checks the mapping from that statement to the business claim. The software cannot validate the truth of free text or establish causation. A Theory requires a linked study, matching observation, confirmed use, corroborated survey, successful Repeat and a supported review across all three criteria. It is local evidence. A mismatch blocks promotion until a new proof review. Review records are append-only in the shared workspace. A reviewer role is self-reported. The app does not enforce independent reviewers.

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

## Your own AI R&D team

1. Open Genesis AI → Visions. State who benefits, the promise, measure and safeguard.
2. Select Design a test. Save a brief with the same measure and safeguard. Set its forecast before observing outcomes.
3. Create an Axiom. Link a deduction before the review date and any trial. Record a rival explanation, failure condition and minimum test.
4. Set a neutral behavior question and a minimum yes percentage. Use a positive indicator. For example, ask whether a customer encountered a scheduling conflict.
5. Record one set of fictional survey totals. Assume truthful replies, unique invitations and a fixed list. The possible yes count ranges from yes to invited minus no. This is a completion bound. It cannot correct selection bias or detect an unmeasured cause.
6. Run parallel checks in the playbook. Local workers evaluate integer cases, available evidence, alternative explanations and missing replies. Recursive interval checks stop at a decision boundary or a fixed budget. The challenge worker restates the registered rival. No external agents run.
7. Record the proof, trial, current internal and public sources and outcome. Test the promised benefit separately. A linked Repeat needs a supported survey with corroboration and a confirmed trial.
8. Review originality, significance and rigour separately. These internal judgments adapt UK REF concepts for businesses. No official rating applies. See https://2021.ref.ac.uk/publications/panel-criteria-and-working-methods-201902/ . A provisional Theory requires Advance. Existing unlinked trials retain their history and show Theorem at most. Begin a fresh study to test them prospectively.
9. Inspect prior outcomes and draft a new test. Forecasts stay blank. Memory uses matching industry and measure in this workspace. The error scorecard also groups by market. Owners must check unit and time comparability.

The nonidentification example in Theorem 5.1 and GDT motivates the question about indistinguishable explanations. No radial kernel theorem or sample bound transfers to a customer questionnaire here. Theorem C in the test desk refers to the Dec 11 preference-cycle exercise only. These checks are separate from Lean and Arb.

## Blind comparison with ChatGPT

Use the private test desk in a separate referee browser. Freeze the baseline first, challengers, prompt and answer. Use fresh isolated sessions. Copy only the prompt. Paste replies manually. Keep prior answers out of the relabeled round. Print privately before closing. Custom tests use exact strings. A local referee can inspect memory or restart, so use an independent custodian. No remote secrecy, durable commitment or independent identity check is provided.

Proposed pilot, unrun. Choose one recurring decision such as adding a Day Trip day. Freeze de-identified cases and reference outcomes before the comparison. Give ChatGPT with a saved project and Genesis the same history, tools, constraints and time allowance. Include switched visits, missing records and conflicting evidence. Use separate sessions. Randomize order and hide tool labels from scorers. Keep businesses together when splitting development and holdout cases. Score missed material issues and incorrect holds against the key. Count all owner minutes including setup and corrections. Proposed gate is at least 20% lower median paired time with no additional misses or false holds and zero safety violations. Repeat on new cases. If the baseline passes equally well, keep the simpler workflow. A forecast score against no change cannot answer this question.

Separately test willingness to pay at a fixed disclosed price. Count one success per independently sampled eligible business that uses a decision and renews after the first paid month. Keep refusals in the denominator. Example only, 10 successes out of 12 give a two-sided exact 95% binomial interval of 51.59% to 97.91% under independent equal-probability trials. This cannot establish market share or profitability.

## Profit desk pilot

1. Open Home → Try sample objective → Profit desk. The sample shows $35 more recorded contribution. The simulator starts with a separate $15 loss estimate.
2. Edit unit counts, shifted sales, price and extra costs. Save an estimate to an open brief or compare local idea templates. Each template uses editable assumptions. Draft test opens a new brief. No action is sent.
3. Define the question and choose an industry. Use a review date at least a week after planning for a prospective seven-day window. Compare the seven days ending on review day to the previous seven. The owner checks coverage and seasonality. Date ordering is based on entered dates and record order.
4. Register named Frameworks before trial, reconciliation and review day. Compare weekly net receipts less expenses, the difference after subtracting a matched comparison change, a cost stress and absolute forecast error. Each tests its own criterion. Supply independent Readings for comparison methods. Shared data can give shared errors. A contradiction blocks Repeat and Advance. One comparison cannot establish causality.
5. Use Day Trip records only for the Pet care workflow. Both weeks need completed rosters, staff training records dated by service, clearances and receipts linked to each completed visit. Use unique visit and brief codes. Link direct costs to the brief. Visit-linked transactions follow the service date. Outside pet care, tag payments, refunds and expenses with the brief code and use posting dates. Exclude transfers. Count every item once. Review omitted channels, membership credits, duplicate payments, late refunds, unpriced labor and displaced business separately.
6. Reconcile independent weekly figures and conflicting notes before deciding. Only the team owner can add cloud reconciliations, Repeat or Advance. Local mode has no role enforcement. New pet Repeat and Advance decisions require increased weekly visits and positive recorded contribution. Other industries use the financial check when a framework or reconciliation is added. Earlier entries remain historical. The current preview recomputes from editable records. Signoff is an assertion by the reviewer. The app cannot authenticate receipts or interpret arbitrary narrative conflicts.
7. Enable Watch team data for an opt-in read-only preview. It polls the active workspace every 15 seconds while visible. The preview updates comparisons and completed-trip demand unless demand is manually edited. Reopen before saving a newer revision. This is not a direct provider feed. Listen uses an available local English browser voice.
8. Test small cases in Operations lab. Each listed method is a limited example. The lab treats historical demand as equally likely, vehicle and assignment locations as a line, transition states as active periods, and the critical path as a fixed dependency graph. Zero entries may hide missing data. No automatic staffing or scheduling. Do not extrapolate a simulated profit or a change in contribution to company net profit.

The product uses scoped retrieval from entered outcomes and rule-based idea generation. No model training, pooled customer benchmarks, continuous external ingestion, or automatic purchases are part of this pilot.

## Owner testing and review

1. Describe one change in plain language. Include the problem and what a better result looks like. The implementation agent writes a failing example and records the checks.
2. Keep changes on a PR. Run GENESIS_OWNER_CHECKS=1 bash genesis/test.sh with Python Playwright and Chromium available. Set GENESIS_CHROME to a browser executable if necessary. CI runs the same checks with a temporary localhost server and writes a summary to the Actions run. A failed layout blocks the test job.
3. Build an isolated trial with node genesis/vercel/owner-preview.mjs /tmp/Genesis-Owner-Pilot.html. This uses the actual Business scripts and fictional fixtures. It omits authentication, cloud accounts and persistent records. Open the downloaded file in a JavaScript-capable browser. Use Guide for the checklist. Feedback and templates download locally. No submission occurs.
4. Request a separate reviewer for the exact head commit. Record findings, evidence and limits. A new commit needs a new review. The review handoff is separate from CI. A requested review is not an approval. Avoid overlapping edits.
5. Give the owner a trial, the observed result, outstanding risks and a decision on release. Keep CI as the only staging publisher. Owner approval is required before release. There is no unattended merge or production action.

### File integrations

Open Integrations and try all examples. The ten schemas cover bookings, calendars, receipts, costs, leads, labor, surveys, stock, advertising and numeric metrics. Map flat CSV headers or a JSON array of objects. One dataset replaces the prior dataset of that type. Use anonymous codes, matching date windows and settled amounts. Combine payment exports and remove duplicates before mapping. Comparison uses exact booking codes, calendar dates and amounts. No records are written to a ledger or third party. Provider names indicate possible export origins. There is no OAuth setup or live sync in the file lab.

### Axiom studio

Owners can start blank or adapt break-even analysis, PDCA, Pareto analysis and randomized blocks. The linked sources describe the methods. Preloaded examples are fictional. Formula inputs A–F accept basic arithmetic. The calculator rounds illustrative results to six decimals. Financial examples do not certify a result. Save a template before switching methods. The draft copies selected fields only. Confirm all thresholds and the three-decimal forecast before saving. The ROI example subtracts membership cost, owner time and other implementation costs. Zero cost leaves percentage ROI undefined. No membership price is active and no billing occurs.
