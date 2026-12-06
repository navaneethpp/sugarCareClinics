# Phase 4 FIX-1 — progress

Branch `claude/happy-thompson-0pw2bo` (fast-forwarded to Phase 4 tip e25f62b before any change). Node v24.22.3, `CHROME_PATH=/usr/bin/google-chrome`, ports 4321/4322 free. Site stays hidden; no switch changed.

## Task 0 — base run on e25f62b (no code change)
`npm test`, exit 0, 16 m 23 s on this machine.
| Check | Expected | Actual |
|---|---|---|
| Unit (`node --test`) | 212 pass / 0 fail | **212 / 0** |
| Playwright, normal build | 513 passed / 0 failed | **513 passed** (7.4 m) |
| Link check | 0 broken, 36 pages, pending 0 | **0 broken**; noindex on all 36 pages |
| Gallery | 38 | **38** |
| People preview | 92 | **92** |
| Tracking-ON build | 36 | **36** |
| Switch build | 257 | **257** |
Base = expected. Nothing to stop on.
