# BODYMAP-FLAKE: the body-map box that sometimes stayed hidden (10 Dec 2026)

Branch `website/bodymap-flake`, from `website/ui-polish` @ `a04d63c`. Follows up question 5 in `docs/reports/UI_POLISH_REPORT.md`.
Only the homeInteractive switch's own files changed. The OFF build is byte-identical to `tests/expected/dist-1f202de.sha256`.

Skills (first part): none loaded with the Skill tool. I followed systematic-debugging and test-driven-development by hand.
Skills (follow-up 1, all loaded with the Skill tool, none missing): incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety (sections 5–6), requesting-code-review, frontend-ui-engineering, sugarcare-ux-checks, accessibility-review, playwright-cli.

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

In the first part the full `npm test` was not re-run; follow-up 1 below ran it (exit 0).

## Questions from the first part: answered (Navaneeth, 10 Dec 2026)

1. Closing: **keep the text until the fade ends.** Done in follow-up 1.
2. Photo variant height check: **add a test.** Done in follow-up 1.

## Follow-up 1 (Navaneeth's decisions, 10 Dec 2026)

### Commits (branch `website/bodymap-flake`, not pushed)

| sha | message |
|---|---|
| `df4f2eb` | fix(home-interactive): body-map box keeps its line until the close fade ends; no fade with reduced motion |
| `b5caefb` | test(ui-polish): photo body map — box keeps one height; a still mouse opens each dot once |
| `84dcc2e` | fix(home-interactive): review — empty the box only once it is really hidden; looser fade-end bound |
| `0d5b2b1` | test(home-interactive): axe after the voice-note tap waits for the body map to finish closing |
| (this note) | docs: BODYMAP-FLAKE follow-up 1 |

### What changed

- **1. Closing keeps the line.**
  - `src/components/home/BodyMap.astro`: on close, the box loses `is-on` (fade starts) and keeps its text. It is emptied on the box's own `visibility` `transitionend`, but only once its computed visibility is `hidden`.
  - A 500 ms timer is the fallback for a fade that never reports its end (hidden tab, `display: none`).
  - Opening any dot cancels a pending empty, and the empty itself checks the box is still closed.
  - Reduced motion: `src/styles/home-interactive.css` sets `transition: none` on the box. The script empties it at once (same media query).
- **2. Photo body map.** Two tests in `tests/ui-polish.spec.ts` (item 2 block, homeInteractive builds):
  - the box keeps one height, closed and with each of the 6 lines (390 + 1440)
  - a still mouse on each dot, put 150 px from the top and mid-screen, opens the box exactly once and the page does not move (390 + 1440)
- **3. The hidden copies.** No code change; three tests prove it (below).
- **Found by the full run:** the axe test in `home-interactive.spec.ts` taps a voice note right after a dot is open. That tap closes the dot, and axe then measured the box's half-faded text (2.26:1 and 2.78:1 mid-fade; the nodes were emptied before axe finished, so it named them `:root`).
  - Failed 8 of 8 alone.
  - The test now waits until the box is hidden and emptied, the same settled state it checked before. 8 of 8 pass.
  - On the real page this is a 0.2 s fade, not a resting state.

### New tests

| file | test | sizes |
|---|---|---|
| `home-interactive.spec.ts` | close: every frame from the tap to 600 ms after it: the box is never visible and empty; the fade still runs (≥ 3 frames mid-fade); the box shows this dot's line while visible; hidden + empty at the end; emptied < 250 ms after it is hidden (the 500 ms timer alone would be ≥ 300 ms) | 390 + 1440, all 6 dots |
| `home-interactive.spec.ts` | close, then a new dot 80 ms into the fade: the new line stays | 390 + 1440 |
| `home-interactive.spec.ts` | a stray `visibility` `transitionend` during the fade (the opening fade's, queued) does not empty the visible box | 390 + 1440 |
| `home-interactive.spec.ts` | reduced motion: hidden, opacity 0 and empty straight after the tap; no fade frame after it | 390 + 1440, all 6 dots |
| `home-interactive.spec.ts` | hidden copies: 6 of them; each `aria-hidden="true"`, `visibility: hidden` with opacity 1 (hidden by visibility, not opacity), `tabIndex` −1, nothing focusable inside, `.focus()` does nothing, 12 Tabs from the first dot never land in them | 390 + 1440 |
| `home-interactive.spec.ts` | find-in-page (`window.find`): closed, no line is found; open, the line is found only in the box (3 searches with wrap, all in the box); the other 5 lines are not found | 390 + 1440 |
| `home-interactive.spec.ts` | screen-reader tree (Playwright `ariaSnapshot` of the section): closed, no line; open, the line exactly once and no other line | 390 + 1440 |
| `ui-polish.spec.ts` | photo box: one height closed, with each line, closed again | 390 + 1440 |
| `ui-polish.spec.ts` | photo: still mouse on each dot at 150 px and mid-screen opens it once, the page does not move | 390 + 1440 |

### Break-once (each rule broken on purpose, the file put back from a copy and compared byte for byte)

| # | rule broken | result |
|---|---|---|
| B1 | close empties at once (the old way) | "close" fade test fails at 390 + 1440: "frames where the box was visible and empty"; stray-event test fails too |
| B2 | the old fade's empty is not cancelled when a new dot opens (cancel + is-on check removed) | "close then a new dot" fails at both sizes |
| B3 | no `transitionend`: emptied only by the 500 ms timer | fade test fails: "emptied as the fade ends (ms after it is hidden)" |
| B4 | reduced motion keeps the CSS fade | reduced-motion test fails: "straight after the tap" |
| B5 | reduced motion: the script waits for a fade | reduced-motion test fails: "straight after the tap" |
| B6 | copies taken out of layout (`display: none`): the box changes height again | photo height test fails at 390 + 1440 ("sugar: closed 92 px"); photo still-mouse test fails at 1440 |
| B7 | copies without `aria-hidden` | copies test fails at both sizes |
| B8 | copies hidden with `opacity: 0` instead of `visibility: hidden` | copies test and find-in-page test fail at both sizes ("sugar closed": the invisible line was found) |
| B9 | copies focusable (`tabindex="0"`) | copies test fails at both sizes |
| B10 | copies without `aria-hidden` AND with `opacity: 0` | screen-reader tree test fails at both sizes ("sugar closed": the line is in the tree) |
| B11 | `transitionend` handler without the "really hidden" check | stray-event test fails at both sizes: "frames visible and empty" |

What a single break does **not** catch, and why:
- **Dropping `aria-hidden` alone (B7):** the screen-reader tree test still passes, because `visibility: hidden` already keeps the copies out of the tree. The attribute is checked directly by the copies test.
- **Removing only one of the two "new dot during the fade" guards:** the other one still protects the line. B2 removes both.
- **The still-mouse test at 390** cannot fail for the original cause: no flicker was ever found at 390 (B6 made it fail only at 1440). It still guards a still mouse opening the box once there.

### Independent review (a sub-agent that did not write the code; read-only)

Verdict: approve. Nothing critical or important.

| finding | fix |
|---|---|
| Minor 1: a quick close just as the opening fade ends could get the opening fade's queued `transitionend` and empty the box while it is still fading out | fixed in `84dcc2e`: the handler also needs the box's computed visibility to be `hidden`; new test sends a stray event mid-fade (B11) |
| Minor 3: the 50 ms bound for "emptied when the fade ends" could fail on one slow CI frame | fixed: now < 250 ms; the timer-only path (≥ 300 ms) still fails it (B3) |
| Minor 5: the test comment said dropping `aria-hidden` makes a screen reader read every line twice; `visibility: hidden` already hides them | comment corrected; B10 shows when the tree does list them twice |
| Minor 4, 6: one "new dot" guard alone is not caught; the 390 still-mouse run cannot fail for the original cause | written down above, no change |
| Minor 2: turning on reduced motion during a fade leaves the text until the 500 ms timer (box already hidden) | no change: harmless |
| aria-live: keeping the text, then emptying it, adds no announcement (removals are not announced; the text is hidden first) | — |

The review was of `df4f2eb` + `b5caefb`. The review fixes (`84dcc2e`) and the axe test fix (`0d5b2b1`) were not reviewed again.

### Full `npm test` at `0d5b2b1` vs the UI-POLISH report (`80ca20d`)

`npm test` at **`0d5b2b1`**: **exit 0**, 14:36:59 → 15:11:07 (34 min 8 s), 0 failures in every stage.

An earlier full run at `84dcc2e` (14:09 → 14:32) exited 1. Every stage before home-interactive matched. Home-interactive had 2 failed (the axe test at 390 + 1440, explained above), 172 passed and 20 skipped, and the run stopped there.

| stage | UI-POLISH (`80ca20d`) | `0d5b2b1` | why it changed |
|---|---|---|---|
| unit | 425 / 0 fail | 425 / 0 fail | same |
| Playwright default (both sizes) | 846 passed, 811 skipped | 846 passed, **833** skipped | +22 skipped: the new switch-ON tests (home-interactive 2 + 7, ui-polish 2, × 2 sizes) are skipped in the normal build |
| link check / noindex (dist) | 0 broken (1925) / 38 | 0 broken (1925) / 38 | same |
| gallery | 38 | 38 | same |
| people preview | 150 / 90 | 150 / 90 | same |
| tracking | 39 (21 skipped) | 39 (21) | same |
| switches | 267 (145 skipped) | 267 (145) | same |
| csp-all | 140 | 140 | same |
| walks-all | 4 | 4 | same |
| switches-all | 20 / 18 | 20 / 18 | same |
| draft | 189 (41 skipped) | 189 (41) | same |
| home-interactive | 157 / 19 + 0 broken (1965) / 38 | **174 / 20** + 0 broken (1965) / 38 | +17 passed, +1 skipped: first part 2 tests (one-height × 2; still mouse at 1440 only, skipped at 390) + follow-up 7 tests × 2 |
| card-depth | 122 / 4 + 0 broken (1963) / 38 | 122 / 4 + 0 broken (1963) / 38 | same |
| page-gradient | 260 / 4 + 0 broken (1963) / 38 | 260 / 4 + 0 broken (1963) / 38 | same |
| page-gradient, all three switches | 260 / 4 + 0 broken (2041) / 38 | 260 / 4 + 0 broken (2041) / 38 | same |
| page-gradient + people preview | 82 | 82 | same |
| ui-polish alone → `dist-ui-polish/` | 153 / 19 + 0 broken (1981) / 38 | 153 / **23** + 0 broken (1981) / 38 | +4 skipped: the 2 new photo tests need homeInteractive |
| ui-polish + homeInteractive → `dist-ui-polish-hi/` | 167 / 5 + 0 broken (2024) / 38 | **171** / 5 + 0 broken (2024) / 38 | +4: the 2 new photo tests × 2 sizes |
| ui-polish, all four switches → `dist-all-four/` | 167 / 5 + 0 broken (2100) / 38 | **171** / 5 + 0 broken (2100) / 38 | +4: same |
| ui-polish + tracking (cookie banner) | 2 | 2 | same |

**OFF build:** every "byte-identical" check passed at both sizes in this run:
- `ui-polish.spec` "every built file is byte-identical to the build at 1f202de" (`tests/expected/dist-1f202de.sha256`)
- home-interactive's check against main @ c7e4d88
- card-depth's and page-gradient's checks against deead17

The changed files only ship with the homeInteractive switch ON.

### Assumptions

- "Visible" in decision 1 means computed `visibility: visible`; during the fade the box is visible with opacity between 1 and 0. The test samples on every animation frame from the tap on.
- "Screen-reader tree" is Playwright's `ariaSnapshot` (Playwright's own model of the accessibility tree, not Chrome's CDP tree). No real screen reader (NVDA, VoiceOver, TalkBack) was used.
- Find-in-page is tested with Chrome's `window.find`, the same engine as Ctrl+F. Safari and Firefox were not tested.

### Not done

- Nothing pushed, merged or deployed (Navaneeth merges into `website/ui-polish`).
- No new screenshots: the box looks the same at rest. The change is only during the 0.2 s close.
- The review fixes and the axe test fix were not reviewed again by a second agent.
- No real phones, Safari/iOS or real screen readers.
- The original single 390 failure (UI-POLISH question 5) still has no proven link to the scroll-anchoring loop (see "What is not proven").
- This session worked in the first-part session's worktree (`.claude/worktrees/competent-euclid-6a2d06`); the main checkout stays on `website/ui-polish`.
