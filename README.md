# website-ui-fixes-1 screenshots

UI-FIXES-1 (Navaneeth's local review, 10 Dec 2026), code on `website/ui-fixes-1` at `476ea61` (`website/online-book` at `fc40452` for the Online card).
Report: `docs/reports/UI_FIXES_1_REPORT.md` on `website/ui-fixes-1`.

- Build: all four preview switches ON (`dist-all-four`: uiPolish, homeInteractive, cardDepth, pageGradient). The Online card change (fix A) is in every build, switches or not.
- Light mode, Chromium (Playwright). Made-up content only (the chat names and messages are the site's sample chats).
- `1440-light/` (1440x900, mouse), `390-light/` (390x812, touch, dpr 2): the tap-only walk — the home page is the only typed address. Each folder's `steps.txt` says how each picture was reached.
- `1366-light/`: report R1 only (the chat row at a laptop size).
- `key/`: close-ups for each fix (A, B1, B2, B3 before/after, B3 edges) and R1 / R2. See `key/steps.txt`.
- External links were never opened: the walk aborted every request to another host (the Book tap's wa.me request is logged, not sent).

Local branch only — not pushed.
