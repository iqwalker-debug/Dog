# Genesis standing rules (Ian, 12 Dec 2026)

1. CI is the only staging deployer. Deploy with the genesis workflow, never by hand or with a pasted token.
2. No production publish, promote or alias change without Ian's explicit yes.
3. No secrets in Git, notes or logs. No .env files. Secrets live in Vercel or GitHub secret stores.
4. Never use a key or token that someone pasted into a chat. Treat it as leaked.
5. Keep the dog game and the WWW production app (Replit) untouched.
6. Fictional records only. No client names, addresses or phone numbers. Use dog names or initials.
7. No merge into genesis/audit-pilot or main without Ian's yes.
8. No new dependencies without asking. Do not run gstack ./setup or /gstack-upgrade.
9. Keep the revoke-at-capacity fix and its test in vercel/verify.mjs.
10. Report evidence. A tool's success message is not proof. Read the end state back.
