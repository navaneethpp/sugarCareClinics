# website-ui-fixes-1 screenshots

UI-FIXES-1 (Navaneeth's local review, 10 Dec 2026), code on `website/ui-fixes-1` at `476ea61` (`website/online-book` at `fc40452` for the Online card).
Report: `docs/reports/UI_FIXES_1_REPORT.md` on `website/ui-fixes-1`.

- Build: all four preview switches ON (`dist-all-four`: uiPolish, homeInteractive, cardDepth, pageGradient). The Online card change (fix A) is in every build, switches or not.
- Light mode, Chromium (Playwright). Made-up content only (the chat names and messages are the site's sample chats).
- `1440-light/` (1440x900, mouse), `390-light/` (390x812, touch, dpr 2): the tap-only walk — the home page is the only typed address. Each folder's `steps.txt` says how each picture was reached.
- `1366-light/`: report R1 only (the chat row at a laptop size).
- `key/`: close-ups for each fix (A, B1, B2, B3 before/after, B3 edges) and R1 / R2. See `key/steps.txt`.
- Follow-up 1 (11 Dec 2026, `29fefb7`): the 1 px defringe is reverted (photos = 920be49). Retaken: `key/b3-body-map-after-1440.png`, `key/b3-edges-before-after.png` (left 920be49, right now: identical). New: `key/b3-gradient-only-panel-1440.png` (pageGradient ON, uiPolish OFF: the white panel stays). The size folders were not retaken: the walk's pictures at 476ea61 show the same layout; only the photo's edge pixels differ.
- External links were never opened: the walk aborted every request to another host (the Book tap's wa.me request is logged, not sent).

Local branch only — not pushed.
