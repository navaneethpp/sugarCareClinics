---
name: "dmpro-build-safety"
description: "Checklist for any DM Pro Claude Code build that touches the database, roles, clinic access, money or stock, or runs parallel sessions. Use in every Build and Verify prompt and report review."
---

# DM Pro build safety (checklist)

Learned the hard way in Oct 2026 (pharmacy Wave 1–2, phone login, doctor timings). DM Pro = Hono + React + Drizzle on Neon Postgres 17; deploys via AgentQ (QwikBuild), timing is Jithin's call (no fixed deploy hour); migrations applied by hand in Neon. Tick every box that applies; say which you skipped and why.

## 1. Before starting (and for parallel sessions)
- [ ] Own git worktree and branch per session; never work in `~/DMPro-prod` itself; never commit to the branch you were started on unless told.
- [ ] Own local Postgres port; check the server is YOURS before every DB command. Never touch another session's port or DB.
- [ ] Migration number: check `origin/qwikbuild-prod` AND every local/remote branch AND numbers claimed by other running sessions. Pick a free one; say it in the report.
- [ ] Parallel parts: write the shared contract (types in `shared/types/...`) FIRST and commit it. Each session/sub-agent owns named files; no two edit the same file. One mount line / one route line per shared file.
- [ ] Handoffs between parallel parts have an owner: the contract lists every status change that crosses from one session's screens to another's (e.g. "Picked" on My work → Pack page) and names the session that builds the button for it (added 9 Nov 2026 — central desk "Picked" had no Pack button).
- [ ] Base branch: note its sha; if prod moves, rebase before deploy.

## 2. Database changes
- [ ] Migration file in `backend/migrations/`, added with `git add -f` (folder is gitignored).
- [ ] Wrapped in `BEGIN; SET LOCAL lock_timeout = '5s'; … COMMIT;`; every statement `IF NOT EXISTS` / `CREATE OR REPLACE`; applied twice locally without error.
- [ ] Rollback block written and tested: drops in reverse order AND deletes the file's `_migrations` row.
- [ ] Read-only check query with expected counts measured on a fresh DB.
- [ ] Prefer new tables over new columns on hot tables (`select()` of all columns breaks if code ships before the migration; wide selects leak new columns to every role).
- [ ] FK `ON DELETE` effects on `users`, `centers`, `medicine_catalog`, patients checked; hard deletes guarded.
- [ ] Code tolerates the migration not being run yet (missing table → empty, not 500) where possible.
- [ ] Neon blocks are printed FROM THE FILES AT THE DEPLOY COMMIT — never retyped.

## 3. Writes that must not double or drift
- [ ] Multi-step writes use `dbTx.transaction` (neon-serverless), all-or-nothing, set-based.
- [ ] Idempotency keys derived on the server (e.g. UUID v5 of record + line id); never trust client keys; a retry applies nothing twice.
- [ ] Counters (bill numbers etc.) via one `INSERT … ON CONFLICT DO UPDATE … RETURNING` inside the same transaction. Never `MAX()+1`. Test 20 parallel calls: contiguous, no repeats.
- [ ] Locks never hold a pool connection while waiting.
- [ ] Stock or money changes go through ONE journal/helper; an integrity check (cached qty = journal sum) returns [] after every test.
- [ ] Stale-write guard (version / linesHash) on anything two people can edit; the second save gets a clear 409.

## 4. Roles and clinic access
- [ ] New restricted role = default-deny guard (like `caller-guard`) with an explicit allow-list, mounted before routers.
- [ ] `requireRole` lets admin and superadmin through everything — every handler checks the clinic itself.
- [ ] Clinic and role read from the DB per request, never only from the 24 h token; fail CLOSED if the lookup fails.
- [ ] Another clinic's id → 404, identical to "doesn't exist".
- [ ] Restricted roles can't use `?as_role` / extra roles; superadmin can't assign them extra roles.
- [ ] Shared master data (used by every clinic) is superadmin-only.
- [ ] Ids compared case-insensitively (uuid upper/lower).
- [ ] New feature behind a per-clinic switch, OFF by default.
- [ ] Rollback plan suspends restricted-role users and switches the feature off BEFORE reverting code (old code may not filter unknown roles).
- [ ] Patient data exposed to the new role is the minimum the task needs (e.g. name, age).
- [ ] Locked-out check (added 24 Nov 2026 — HOTFIX-NOV23 locked every pharmacist out; same bug class as the NOV21 caller Inbox bug): a change to AppShell / layout / a global hook / any component mounted for every role, or any NEW API call made from one, is a cross-role change. Every role signs in and its home page opens with 0 ROLE_BLOCKED (403) answers: superadmin, admin, coordinator, doctor, caller, calling_manager, pharmacist, central_packer, central_manager, phlebotomist, accounts, front_desk. Default-deny roles (caller, calling_manager, pharmacist, central_*, phlebotomist, accounts, front_desk) answer 403 to anything not on their allow-list.
- [ ] A background read (polling, "who am I", feature checks, badges) never opens the full blocked page: gate it by role BEFORE any hook runs (outer component returns null first), or call it with quietRoleBlocked. Only page loads and taps may open the blocked page.

## 5. Tests and verification
- [ ] Throwaway local Postgres, made-up data only; never Neon or any live DB.
- [ ] Dates in tests relative to today (no hard-coded "2026-10-27"); pin the clock where needed.
- [ ] Break each rule once on purpose and confirm a test fails.
- [ ] Compare the full suite with the base branch at the same time; only NEW failures matter.
- [ ] Screens tested against the REAL backend (mock off), not only mocks; whole-day click-through at 390 + 1440, light + dark; 14px text, 44px taps.
- [ ] Click-through moves by TAPPING only: the first page is the only typed URL. A step reached only by typing a URL (`page.goto('/…/pick/4')`) is a failure, not a pass.
- [ ] After merging parallel parts: one walk of a record from its first status to its last on the merged tree, plus the status × role "next step" table (sugarcare-ux-checks B28).
- [ ] Screenshots saved on their OWN branch `shots/<build-name>` in the same repo (orphan branch, shots only — e.g. `git worktree add --orphan -b shots/<build-name> ../shots-<build-name>`): `key/` (the 6 key screens), one folder per size/theme (`1440-light/`, `1440-dark/`, `390-light/`, `390-dark/`) each with a `steps.txt`, and a short `README.md` (made-up data only). NEVER on the feature branch, NEVER under `docs/shots/`, NEVER merged into `rel/*` or `qwikbuild-prod` (2 Dec 2026: docs/shots reached 1.4 GB → 1.3 GB deploy upload → frontend 504s). Push `shots/<build-name>` when the prompt allows a push — otherwise commit it and list it for Jithin's OK — so Claude in chat can fetch it and review the design.
- [ ] One independent review sub-agent that didn't write the code (money, isolation, patient data) + `/security-review` on the branch diff. Both look for data leaks; neither looks for a role being LOCKED OUT — that is the every-role smoke test below, not the review.
- [ ] Every-role smoke test (automated): mount the app shell / home page for each of the 12 roles against the real guards and fail on any 403 ROLE_BLOCKED or on the blocked page. Run it on every build that touches frontend layout, hooks used in the shell, or the guards' allow-lists.
- [ ] Report review (Claude in chat): for every new request in the diff, ask "which roles make this call, and is it on each restricted role's allow-list?" Unanswered = not ready to push.

## 6. Report must include
`Skills:` line · branch + shas per slice · files · test table (new vs base failures) · click-through table (tap-only: was every step reached by tapping?) · every-role smoke table (12 roles: home opens, 403 count) · status × role next-step table for any flow with statuses · review findings and fixes · every assumption · Neon blocks + check query + rollback · expected merge conflicts · the `shots/<build-name>` branch and its sha · what is NOT done.

Never: push to `qwikbuild-prod`, force-push, deploy, run migrations on Neon, print secrets or patient data.