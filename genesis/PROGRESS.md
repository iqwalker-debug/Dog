# Genesis progress log

Newest first. One dated line per change. Evidence lives in proofs/ and genesis/AUDIT.md.

## Open
- Owner key rotation: Ian to confirm the key pasted in chat opens nothing.
- Old production deploy dpl_8uVghig4pRBieazYVYohUk32jW6m: Ian decides.
- Passkey sign-in on a real iPhone: not tested.
- No general rate limit on the API.
- Own repo, real multi-tenant storage: Ian decides.
- Harness hooks do not run in cloud sessions (no workspace trust). Live test on Ian's Mac CLI is open.
- Sentry: off until Ian sets SENTRY_DSN in Vercel staging. Renovate: needs the Renovate GitHub App, and renovate.json on main.
- Venmo reconciler: tested on synthetic files only. Needs one real Venmo statement export to confirm the column names.

## Log
- 2026-12-21: Merged main (PR 21 + WWW ops tools) into PR 18; PR 18 now targets main. Review fixes on ChatGPT commits: research evidence fields escaped (research.js:52), header CSP frame-ancestors 'self'. test.sh 84 PASS. proof: proofs/genesis-tools.md
- 2026-12-13: Sound cut from /map/ (Ian): no mp3 cues deployed, Listen buttons and the Listen tour step removed. /map/ 1,567,048 -> 435,384 bytes; site 1,878,041 -> 711,191 bytes. Cues stay in reference/ for ChatGPT's pilot checks. proof: proofs/genesis-tools.md
- 2026-12-13: Cleanup: removed a committed .pyc (30.7 KB) and one unused variable; .gitignore __pycache__. genesis/ 406,231 -> 375,521 bytes. Open: /map/ is 1.57 MB of the 1.88 MB deploy (a second copy of the app code plus 1.3 MB of audio cues). proof: proofs/genesis-tools.md
- 2026-12-13: Payment reconciler: stand-alone reconcile.html + portable www_reconcile.py (same rules, parity test), market check in reconcile/MARKET.md. proof: proofs/genesis-tools.md
- 2026-12-13: gitleaks (CI job + pre-commit), optional Sentry reports, Venmo statement reconciler in the audit page, Renovate config; audit page HOLD box no longer fills the screen. proof: proofs/genesis-tools.md
- 2026-12-13: Business map, status legend, 24 px targets, owner map at /map/ from reference/genesis-pilot. proof: proofs/genesis-top.md
- 2026-12-12: Live harness test: verifier PASS; project hooks not loaded in the cloud container. proof: proofs/genesis-harness.md
- 2026-12-12: Agent harness added (stop gate, rules and memory, fence, verifier). proof: proofs/genesis-harness.md
- 2026-12-12: Standards audit fixes S1-S6 (zod override, security log, 30-day key expiry, phone animation cost, theme name). proof: proofs/genesis-fixes.md
- 2026-12-12: Passkeys, business desk, research briefs and owner journeys merged from genesis/audit-pilot work (ChatGPT).
- 2026-12-12: CI staging deploys (genesis.yml) and test.sh; revoke-at-capacity fix. proof: proofs/genesis-ci.md
