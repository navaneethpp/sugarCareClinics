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

## Task 1 — email breaks inside a word at 320 px — DONE
- Test first (failed on e25f62b): `tests/fix1.spec.ts › task 1` — `/contact.html at 320` failed with a line starting "nics.c|om" (the address broke after "…clinics.c").
- Fix: ONE helper `emailBreaks()` in `src/lib/format.ts` writes every visible email as one wrapper span with `<wbr>` before "@" and before each "." (the `href` is untouched); used in Contact, Footer, In the news, Our story investor link. `base.css`: `a[href^='mailto:'] { overflow-wrap: normal }`; each part `.em { overflow-wrap: break-word }` as the last fallback.
- Deviation, measured: the brief says keep `anywhere` as the fallback. Tried it first: Chrome then shrinks the link's minimum width to one letter in the flex row and breaks "arketi|ng@sug…". `break-word` does the same job (breaks a part only if it alone is wider than its column) without that side effect. Also found: the links are flex rows, so the helper must return ONE wrapper (separate spans would be separate flex items).
- Unit test `tests/email.test.ts` (4). After: contact 320 → "marketing@sugarcareclinics" / ".com"; In the news 320 → "Write to marketing" / "@sugarcareclinics.com"; footer 320 → one line. 20 e2e checks (3 pages × 3 widths + 1) pass; neighbouring suites pass.
