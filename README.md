# website-card-depth screenshots

The `cardDepth` switch (soft top tint + soft shadow on cards), a design experiment for Jithin, on branch `website/card-depth` (code at `040c1a3`).

- `-on.png` = switch ON: the preview build `PREVIEW_CARD_DEPTH=1` (`dist-card-depth/`).
- `-off.png` = switch OFF: the normal build (`dist/`). It is byte-for-byte the base build at `deead17`, so it shows the site as it looks today.
- Sizes: `1440-light/` (1440×900) and `390-light/` (390×844, phone). Light mode, Chromium (Playwright).
- `01`–`04`: whole pages (home, clinics, programmes, blog list), scale 1.
- `05`–`08`: close-ups at scale 2 (the tint is only 6 %, so it is easier to judge up close).
- `steps.txt` in each folder says how each picture was taken.
- For the capture only, the sticky header and the fixed buttons are turned off, because a full-page capture is stitched from several screens. The site itself is not changed.

What to look for:
- **White cards:** a faint purple tint at the top that fades out by a quarter of the card's height, plus a soft shadow. These are the clinic cards, condition tiles, step cards, programme cards, the metabolic-check tests box, blog and news cards, weight-care points, clinic-page facts, our-story cards and the doctors/dietitians contact box.
- **Shadow only, no tint:**
  - the lavender cards: the metabolic-check price box and the online-consultation clinic card;
  - the WhatsApp chat cards: the shadow is on the purple header and the chat body, not around the caption.

  On these cards the tint would take a grey text under 4.5:1.
- **Nothing else changes.** Buttons, chips, banners, header, footer, photos and videos are the same in `-on` and `-off`.
