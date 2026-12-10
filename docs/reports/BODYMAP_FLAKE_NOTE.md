# BODYMAP-FLAKE: the body-map box that sometimes stayed hidden (10 Dec 2026)

Branch `website/bodymap-flake`, from `website/ui-polish` @ `a04d63c`. Follows up question 5 in `docs/reports/UI_POLISH_REPORT.md`.
Only the homeInteractive switch's own files changed. The OFF build is byte-identical to `tests/expected/dist-1f202de.sha256`.

Skills: none loaded with the Skill tool in this session. I followed systematic-debugging and test-driven-development by hand (reproduce, find the cause, failing test, fix). Say if you want them loaded and the check re-run.

## Root cause

When the box under the figure got a dot's line, it **grew**: 92 px empty, 102.4 px with Sugar's line. When it was emptied on close, it **shrank** back.

Chrome's *scroll anchoring* keeps the content below in place when something above it changes height. So when the box grew, the page scrolled by about 5 px, and the dot slid out from under a mouse that had not moved. Then this repeated every frame:

1. The mouse is off the dot, so `pointerleave` fires and the box closes and shrinks.
2. The page scrolls back and the dot is under the mouse again.
3. `pointerenter` fires and the box opens again.

A test that read the box mid-loop got the wrong half: hidden, empty, or no lit links. A tap made during the loop can also miss its dot: the press lands on the dot, then the page moves before the release, so the click goes to the area around the dot.

## Evidence (probes run in this session)

| check | result |
|---|---|
| mouse held still on Sugar, 1440, 1.5 s | the page scroll went 2120 ↔ 2125 every frame; the box opened or closed **25 times** |
| same, with scroll anchoring turned off (`html { overflow-anchor: none }`, probe only) | the box opened **once**; the page did not move |
| Sugar dot at each height of the screen, 1440 (80–820 px, every 20 px) | flicker whenever the dot is in the **top ~330 px** of the screen; none lower down |
| same scan at 390 | **no flicker** at any height |
| whole stage, 4 repeats, 7 workers (before the fix) | the 1440 hover test failed in every repeat: links read 0 → 2 → 0 with the mouse still |
| the 1440 tap walk's "empty box during the fade" | the same loop: the walk read the box during a "closed" frame |

**What is not proven:** the single 390 failure (`:230`, tap Sugar) did not come back:
- 60 runs at 6 workers
- 75 runs at 2× CPU slowdown with 8 workers
- 25 repeats of Task B on mobile with 4 busy CPU cores
- a full-stage run

At 390 I found no height where the loop starts. It is the same box and the same kind of tap, but I cannot show that this loop caused that one failure. What the fix does guarantee: the box can no longer change height, so it can no longer move the page, at any size.

## Fix (the smallest change for the cause)

- `src/components/home/BodyMap.astro`: the box now sits in a one-cell grid (`.hi-body-say`) with an invisible copy of all six lines (`.hi-body-size`, `aria-hidden="true"`). The box is always as tall as the longest line. The script is unchanged.
- `src/styles/home-interactive.css`: the grid, the copies (`visibility: hidden`), and the shared padding, border and text rules. The box's look is unchanged: width, margin, padding, border, shadow and fades are the same.
- The six lines now appear twice in the page's HTML: in the `<template>`s, as before, and as hidden copies. Screen readers, find-in-page and the text checks skip the copies. Worth knowing before go-live.

## Tests: failing first, then passing

Two new tests in `tests/home-interactive.spec.ts` ("review fixes" block, switch ON only):

| test | before the fix (break-once) | after |
|---|---|---|
| box: one height, closed and with each dot's line (390 + 1440) | **failed** at both sizes: "sugar: closed 92 px, open 102.375 px" | passed |
| 1440: a still mouse on Sugar 200 px from the top opens the box once | **failed**: "times the box opened or closed under a still mouse: expected 1, received 9" | passed |

## Runs after the fix

| check | result |
|---|---|
| `npm run test:home-interactive`, 3 runs | each 160 passed, 20 skipped, 0 broken links (1965), 38/38 noindex |
| Task B + the 2 new tests, `--repeat-each=20 --workers=4`, with 4 busy CPU cores | 440 passed, 0 failed |
| `npm run test:ui-polish` (the photo body map uses the same box) | exit 0: 167 passed / 5 skipped on each homeInteractive build, 0 broken links |
| photo variant by hand (`dist-ui-polish-hi`) | box 102.4 px closed and for every dot at 390 and 1440; still mouse at 120/200/300/450 px: 1 open each |
| OFF build: `ui-polish.spec` "byte-identical to 1f202de" + `home-interactive.spec` OFF checks | 6 passed |
| independent review (a separate agent that did not write the code) | no significant defects. Notes: (1) this note was missing, now added; (2) paste the break-once output, done above; (3) the photo variant has no automatic height test, checked by hand above; (4) the duplicate hidden text |

The full `npm test` was not re-run. Only the stages this change touches were run.

## Not done / questions for Jithin

1. **Closing still empties the box at once**, then the empty box fades out (0.2 s). This was already the behaviour; I left it to keep the change small. Keep it, or keep the text until the fade ends?
2. **Photo variant height check:** it was checked by hand, not by a test in `ui-polish.spec.ts`. Add one?
3. Nothing merged, pushed or deployed.
