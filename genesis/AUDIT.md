# Genesis architecture audit (12 Dec 2026)

Scope: branch `genesis/audit-pilot` at f6c7a24 and Vercel project `genesis-business-pilot`.
Method: gstack `plan-eng-review` and `review` checklist, pstack `blast-radius` (prove the key
fact by running code). Goal from Ian: a business operating system to sell to other small businesses.

## What it is now
- Static pages (`genesis/public`) and one function (`/api/workspace`) on Vercel.
- Auth: each user holds a random 64-hex key. The server stores only SHA-256 digests.
  The owner digest is the `GENESIS_OWNER_DEVICE` environment variable.
- Storage: one private Vercel Blob file (`genesis/pilot-v1.json`), written with an ETag
  check. One organization, 1.5 MB cap, three workspaces.
- Deploys: made by hand from a `/tmp` build. No Git link and no CI before this change.

## Findings
| ID | Finding | State |
|---|---|---|
| C1 | Ian pasted a team private key in chat. If it is the owner key, the chat holds admin access. | Open: Ian must rotate |
| C2 | At the 1.5 MB cap, the owner could not revoke a user (413). Proved by test. | Fixed |
| C3 | A production deployment exists (dpl_8uVghig4pRBieazYVYohUk32jW6m, older 4-file build). | Open: Ian decides |
| H1 | Deploys had no record of the source commit. | Fixed: CI adds `gitSha` |
| H2 | Tests were manual. The PostgreSQL test needed an undeclared package. | Fixed: `genesis/test.sh` and CI |
| H3 | The product lives in the game repo. A sellable product needs its own repo. | Open: Ian decides |
| H4 | Keys have no recovery, identity, MFA or rate limit. One organization only. | Open: needs auth choice |
| H5 | One JSON file holds all state. It cannot hold many customers. | Open: needs database choice |
| M1 | A user with a lane can edit any field of old rows. Only grants go to history. | Open |
| M2 | I could not read the project's environment variables (Vercel 403). | Not verified |

C3 detail: SSO protection is `all_except_custom_domains`, so `*.vercel.app` should need
Vercel sign-in. I could not test this, because this session's network blocks the host.

## Standards audit fixes (12 Dec 2026, Ian: "Fix them")
| ID | Finding (WCAG 2.2 AA, OWASP ASVS L1, Core Web Vitals) | State |
|---|---|---|
| S1 | zod <4.6.6 (GHSA-mrhx-c7xc-m3w5) via @vercel/blob 2.9.0, the latest blob release | Fixed: npm `overrides` zod 4.6.7; `test.sh` fails on any high advisory |
| S2 | No security event log | Fixed: one JSON line per 4xx/5xx, grant, save and auth call; actor is `owner`, `anonymous` or a 12-hex key prefix |
| S3 | Employee device keys never expired | Fixed: 30 days (`GENESIS_DEVICE_DAYS`, 1-90). A grant without a date counts as expired: re-grant old devices |
| S4 | Orbit animation blocked phones (Lighthouse TBT 2,270 ms) | Fixed: smaller detail on phones, auto-halving on slow frames, start after load |
| S5 | `#lane` contrast | Not a defect: axe measured during the 0.38 s entry fade. The test now waits for animations |
| S6 | `#theme` name did not contain its visible word | Fixed: "Switch to light/dark theme" |
Still open from the audit: no general rate limit; keys still travel in a header each request (expiry limits the damage).

## Checked and cleared
- Latest staging (dpl_6mEwX2eZu1aJrJwjxb6v67Q4ui9q) is f6c7a24: all 9 file SHA-1s match the build.
- Stale writes give 409, and Blob writes use `ifMatch`.
- A non-owner cannot grant access (403).
- Cross-site forms cannot call the API: it needs a JSON content type and a custom header.
- Row text in the UI goes through `esc()`. This is a spot check, not a full XSS review.
- Security headers are set (`vercel.json`): no framing, no sniffing, no referrer, no index.

## Path to a product others can buy (needs Ian's go, new dependencies)
1. Move Genesis to its own repo, so the game and the product ship apart.
2. Replace device keys with a managed sign-in that has recovery and MFA.
3. Move state to PostgreSQL with a `tenant_id` on every row and row-level security.
4. Keep CI: tests on every push, auto deploy to staging only, production by hand.
