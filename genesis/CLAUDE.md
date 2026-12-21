# Genesis workspace: map

A business operating system pilot (static pages + one Vercel function). Separate from the dog game.

Done means: `bash genesis/test.sh` passes, the root `npm run build` and `python3 tools/proof_check.py` pass,
PROGRESS.md has a dated line, and CI (not a person) deployed any staging change.

## Read first
- RULES.md: standing rules. Loaded at session start by `.claude/hooks/session-start.sh`.
- PROGRESS.md: what is done, what is open. Loaded at session start. Add a dated line after each change.
- SPEC.md: goal, scope and design notes. Owned by Ian. Agents cannot edit it.
- AUDIT.md: architecture and standards findings, open risks.
- OPERATIONS.md: owner workflows, math checks, pilot limits.

## Where things are
- public/: pages and browser code (index.html, app.js, team.js, desk.js, motion.js, fx.js, research.js).
- vercel/api/workspace.mjs: the API. vercel/identity.mjs: passkeys, codes, sessions.
- vercel/database.mjs: Blob or Postgres store. vercel/services.mjs: provider summaries.
- vercel/build.mjs: builds /tmp/genesis-deployment. vercel/verify*.mjs: tests.
- math/: Lean and Arb bound checks. bridge/: read-only WWW summary connector.
- .github/workflows/genesis.yml: test, game build, staging deploy.

## Harness (repo root .claude/)
- hooks/stop-gate.sh: runs test.sh when Claude tries to finish with unpushed Genesis changes.
  A failure sends the output back (exit 2). After 3 failed rounds it stops so a human decides.
- hooks/guard.sh: blocks Edit/Write to genesis/SPEC.md, .env files and secrets/.
- hooks/session-start.sh: loads RULES.md and PROGRESS.md.
- settings.json: deny list for env files and secrets, ask before `git push`.
- agents/verifier.md: read-only checker that answers PASS or FAIL.
- AGENTS.md here and at the root point ChatGPT/Codex to the same files.
