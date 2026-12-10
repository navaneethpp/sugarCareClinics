# website-ui-polish screenshots

The `uiPolish` switch (9 visual edits, preview builds only) on branch `website/ui-polish`, code at `80ca20d`.

- `-off.png` = homeInteractive ON, uiPolish OFF. This is the preview as it looks without this work (the homeInteractive build is byte-for-byte the one at `1f202de`).
- `-on.png` = uiPolish + homeInteractive ON (`PREVIEW_UI_POLISH=1 PREVIEW_HOME_INTERACTIVE=1`). Items 2 and 6 exist only with homeInteractive.
- Sizes: `1440-light/` (1440×900; the hero at 1440×768 to check the fold) and `390-light/` (390×844, phone). Light mode, Chromium (Playwright), reduced motion, so no picture is caught mid-animation.
- `itemN-…` = one pair per item:

  | item | shot |
  |---|---|
  | 1 | WhatsApp button at the end of a page and mid-page |
  | 2 | body map |
  | 3 | chat cards |
  | 4 | a clinic card hovered (1440; phones have no hover) |
  | 5 | clinic cards |
  | 6 | plate on load |
  | 7 | hero |
  | 8 | news "Read the article" hovered (1440) / keyboard-focused (390) |
  | 9 | footer |

- `key/` = close-ups at scale 2 (uiPolish ON):
  - body map, and the body map with the Heart dot tapped at 390
  - each chat card at 1440 and 390
  - the plate
  - the hero call block at 1440 and 390
  - a clinic card hovered
  - a news link hovered
  - the footer logo
- `steps.txt` in each folder says how each picture was taken.
- Made-up and sample content only; no patient data.
- The body-map man is AI-generated (chosen by Navaneeth, preview only, for Jithin's decision).
- The clinic picture is a drawn placeholder, not a real clinic.
