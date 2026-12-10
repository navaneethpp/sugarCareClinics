# UI-POLISH — 9 visual edits behind the preview-only switch `uiPolish` (OFF)

Navaneeth's brief of 10 Dec 2026. Branch `website/ui-polish`, from `origin/website/card-depth` @ `1f202de`.

## Summary
- **Switch:** `uiPolish` in `src/data/flags.ts`, committed **OFF**. `PREVIEW_UI_POLISH=1` turns it ON for a preview build only, with the same guards as cardDepth / pageGradient. A live build, a Vercel production build and any Vercel build that is not a Preview all refuse it. The local output folder is `dist-ui-polish/`, never `dist/`.
- **OFF:** every `dist/` file is byte-identical to the build at `1f202de` (`tests/expected/dist-1f202de.sha256`, 121 files, footer year aside). The homeInteractive-only build is also byte-identical to the same build at `1f202de`.
- **Items 2 and 6** apply only when uiPolish **and** homeInteractive are ON. The other seven apply with uiPolish alone.
- **Full `npm test` at the final code sha `80ca20d`:** **exit 0, 0 failures in every stage** (12:08:52 → 12:50:00, 41 min 8 s). The first full run at the same sha failed one test, once, in a stage that does not contain this work; details under Tests.
- **Live-build dry run (all switches OFF):** exit 0, "go-live check passed", **0 blocking**.
- **Review:** an independent sub-agent reviewed the code. It found 4 "should fix" items and no critical ones; all 4 are fixed in `80ca20d`, with tests that failed first.
- **Screenshots:** branch `shots/website-ui-polish` @ `570143a` (orphan branch; never on the feature branch or under `docs/`).
- **Not changed:** `PUBLIC_SITE_LIVE` is still false and every switch is still OFF. `CLAUDE.md` and `tokens.css` are not edited.
- **Not done:** merge, PR, deploy, vercel commands and DNS.

**Two things Jithin must decide before this can ever go live:**
1. **The AI-made man on the body map** breaks CLAUDE.md "Images: no AI faces". The user (Navaneeth) chose, in this session, to use it behind the switch only, and a live build is blocked until `decision-ui-polish` is approved.
2. **The clinic photos:** every card shows a drawn placeholder. A live build with the switch ON fails until all 9 real photos are in place.

**Skills:**
- **Loaded as full skills:** incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety (sections 5–6), requesting-code-review, frontend-ui-engineering, sugarcare-design, sugarcare-ux-checks, accessibility-review, ux-copy, design-critique, playwright-cli, planning-and-task-breakdown, sugarcare-marketing-compliance.
- **Missing:** none.

## Environment checks
- `git fetch`: `origin/website/card-depth` = `1f202de` ✔. `git status` was clean. `website/ui-polish` was branched from it.
- Ports 4321 / 4322 were free at the start and before every full run. Node is `v24.22.3` (= `.nvmrc`).
- **Body image:** `~/Downloads/home-interactive/body-figure.png` was **missing**, so I stopped and asked.
  - Answer: "Use the attached image" (a 1024 × 1536 image attached in the chat).
  - Second question: the image is an AI-made face, which CLAUDE.md forbids. Answer: "Yes, behind the switch".
- **My own servers:** 4397, 4398 and 4399 are scratch static servers that I started and stopped myself; the reviewer used 4398 for its own. No other session's port was touched.

## Commits (`website/ui-polish`)
| sha | message |
|---|---|
| `10b3cea` | docs: UI-POLISH plan (switch, 9 items, risk order, tests) |
| `3bb9bc6` | feat(ui-polish): preview-only switch uiPolish (OFF), decision row, clinic-photo go-live check, golden at 1f202de |
| `5e45bec` | feat(ui-polish): item 2 — body map as a photo (uiPolish + homeInteractive) |
| `cfedb84` | feat(ui-polish): item 3 — WhatsApp-look chat cards |
| `822b523` | feat(ui-polish): item 5 — a 16:9 photo on top of each clinic card |
| `4c1f388` | feat(ui-polish): item 1 — the WhatsApp button is always visible |
| `5efdc42` | feat(ui-polish): item 6 — plate without the cloth, vegetables open on load |
| `69d87bd` | feat(ui-polish): items 4, 7, 8 — card hover, stronger hero call block, arrow-link underline |
| `5aae70c` | feat(ui-polish): item 9 — white footer logo; test:ui-polish in npm test; 3 real-build tests |
| `80ca20d` | fix(ui-polish): review findings — Tab focus clear of the button, no test file in public/, cookie gap measured |
| (this file's commit) | docs: UI-POLISH report |

No tag. Order: the risky items (2, 3, 5) came first, as the brief asked.

## Files
- **Switch:**
  - `src/data/flags.ts` (`uiPolish: false`)
  - `src/lib/switches.ts` (`uiPolishSwitch`, `uiPolishOutDir`, `uiPolishOn`)
  - `src/data/ui-polish-decision.ts` (`decision-ui-polish`, owner Jithin)
  - `src/lib/go-live.ts`, which adds three lines:
    - the preview variable
    - the decision
    - `clinic photo missing: <slug>`

    It also adds `SC_TEST_CLINIC_PHOTOS`, which is refused by a live build.
  - `src/lib/clinic-photos.ts`
- **Build wiring:**
  - `astro.config.mjs`:
    - the defines `__UI_POLISH__` and `__UI_POLISH_PHOTOS__`, so the OFF code folds away
    - the `sugarcare-ui-polish-prune` integration: OFF ships no `images/`; ON copies test photos
  - `src/env.d.ts`
  - `src/layouts/BaseLayout.astro` links `ui-polish.css` only when ON
- **Look:** `src/styles/ui-polish.css`, the only stylesheet; it is linked only when ON.
- **Markup** (each change sits behind `__UI_POLISH__`; OFF output is byte-identical):
  - `src/components/ChatStories.astro`
  - `src/components/home/VoiceNote.astro`
  - `src/components/home/BodyMap.astro`
  - `src/components/home/PlatePhoto.astro`
  - `src/components/ClinicCard.astro`
  - `src/components/Footer.astro`
  - `src/components/NewsCard.astro`, `PostCard.astro`, `DoctorCard.astro` (the `ul-t` span)
  - `src/data/copy.ts` (`photoAlt`)
- **Assets:**

  | file | size |
  |---|---|
  | `src/assets/home/body-figure-220.webp` | 22,462 B |
  | `src/assets/home/body-figure-440.webp` | 48,222 B |
  | `src/assets/home/smarter-plate-cut.webp` | 380,262 B, 1254 × 1254 |
  | `src/assets/clinics/placeholder.webp` | 2,504 B, 800 × 450 |
  | `src/assets/clinics/CREDITS.md` | — |
  | `src/assets/chat-pattern.svg` | our own dots and crosses |
  | `public/images/sugarcare-logo-reversed.svg` | 13,485 B |

- **Tests:**
  - `tests/ui-polish.test.ts` (12 unit tests)
  - `tests/ui-polish.spec.ts` (Playwright)
  - `tests/go-live-build.test.mjs` (+3 real builds)
  - `tests/expected/dist-1f202de.sha256` (new golden)
- **Other:**
  - `package.json`: `test:ui-polish`, added at the end of `npm test`
  - `.gitignore`: the 4 new `dist-*` folders
  - `tasks/ui-polish-plan.md`

## How to turn it ON for a Vercel preview (Jithin)
1. In Vercel, go to Project → Settings → Environment Variables and add `PREVIEW_UI_POLISH` = `1`.
   - Tick **Preview** only.
   - Limit it to the branch `website/ui-polish`.
2. For items 2 and 6, also add `PREVIEW_HOME_INTERACTIVE` = `1` the same way.
3. Redeploy that preview.

If the variable reaches Production by mistake, that build stops with `PREVIEW_UI_POLISH=1 on a Vercel production build`.

A live build stops with three kinds of line:
- `PREVIEW_UI_POLISH=1 turns the uiPolish switch on — preview builds only, never live`
- `uiPolish: Jithin's decision not recorded — decision-ui-polish …`
- one `clinic photo missing: <slug>` per clinic

**Local:**
```
PREVIEW_UI_POLISH=1 PREVIEW_HOME_INTERACTIVE=1 SC_OUT_DIR=./dist-ui-polish-hi npx astro build && npx astro preview --port 4322 --ignore-lock --outDir dist-ui-polish-hi
```

## The 9 items — what changed, exact values, screenshots
All values below apply only while the switch is ON. Screenshot names refer to `shots/website-ui-polish`, in `1440-light/` and `390-light/` (`itemN-…-off.png` / `-on.png`) and in `key/` (close-ups at scale 2).

### Item 1 — the "Chat on WhatsApp" button is always visible (`item1-whatsapp-page-end-*`, `item1-whatsapp-mid-page-*`)
**What used to hide it** (the component itself is unchanged; the overrides are CSS only):
- `.wa-away`, which faded it out (opacity 0, no pointer events) while it sat over text or the footer
- `display: none` on phones ≤ 768 px

**Now:**
- **Stacking:** `.wa-float` gets z-index 70, up from 60 (header 40, action bar 60), so it sits on top of all page content. Only the user-opened phone menu, a `<dialog>` in the top layer, covers it.
- **Phones:** the button is shown 12 px above the action bar: bottom `calc(var(--ab-h) + env(safe-area-inset-bottom) + 12px)`, right `12px + safe area`.
- **Cookie banner:** it moves to 12 px above the button (`ab-h + safe + 12 + 60 + 12`). The gap is measured, not read from the CSS: exactly 12 px at 390 and 1440 in a tracking build.
- **Room at the end of each page:**
  - desktop footer padding `max(120px, 18 + 60 + 12 + 12 px + safe area)`
  - phone footer padding `40 + ab-h + 12 + 60 + 12 + safe area`
- **Tab-scroll room** (`scroll-padding-bottom`), so a link reached with Tab scrolls clear of the button:
  - phones: `ab-h + safe + 12 + 60 + 12`
  - above 768 px: `18 + 60 + 12 + safe`

  This uses `html:root`, because base.css sets the same property later. It was the review's finding 1.
- **Print:** hidden.
- **Unchanged:** text, link, aria-label, the 60 px size and the focus ring.

**Note for Jithin:**
- On phones the floating button repeats the action bar's WhatsApp button.
- On a landscape phone (844 × 390) it covers about 15 % of the screen. That is what the brief asked for, but worth a look on a real phone.

### Item 2 — the body map as a photo (homeInteractive; `item2-body-map-*`, `key/body-map-1440.png`, `key/body-map-heart-390.png`)
- **The image:** AI-generated, chosen by Navaneeth and attached in the chat.
  - The white background was cut out once, on this laptop, with a small `sharp` script outside the repo (sharp is already in `node_modules` through Astro). Nothing was added to `package.json`, no online service was used, and the image was not downloaded.
  - It ships as webp with alpha: 220 px (22 KB) and 440 px for 2x (48 KB), with width and height set (220 × 567).
  - Since the review it is lazy-loaded; it is below the fold.
- **Alt text:** "Illustration of a man showing where diabetes affects the body". **The image is AI-generated.** The alt says "Illustration" because the brief gave that exact wording, although the image is photorealistic.
- **Kept:** the 6 dots, labels, pop-ups, both dashed links, keyboard use, aria-live, the hint and the white panel.
- **Dots,** placed in % of the photo so they scale (each checked on its body part in screenshots at 1440 and 390):

  | dot | x | y | sits on |
  |---|---|---|---|
  | Sugar | 26.06 % | 42.21 % | the side (left flank) |
  | BP | 87.15 % | 29.92 % | the upper arm |
  | Cholesterol | 47.54 % | 18.31 % | the neck, near the heart |
  | Weight | 50.18 % | 48.36 % | the belly |
  | Heart | 57.75 % | 28.89 % | the left chest |
  | Kidneys | 73.94 % | 39.82 % | the waist side, kidney level |

- **Dots are 44 px targets at 390.** At 320 px the Sugar and Weight dots are about 43 px apart centre to centre, so their targets just touch.
- **Glow:** only behind the **active** dot, `radial-gradient(closest-side, #4a2fa06b, #4a2fa02e 55%, #4a2fa000)`. This is the only gradient the switch adds. No organs are drawn.
- **Labels:** a solid white pill with ink text, 17.18:1. The pill is opaque, so the photo under it does not change the ratio.

### Item 3 — WhatsApp-look chat cards (all 5 cards with homeInteractive, 3 without; `item3-chat-cards-*`, `key/chat-card-N-1440|390.png`)
- **Header:**
  - colour `#008069`, white text, a round "SC" avatar (`#3b4a54` on `#dfe5e7`)
  - "Anjali · your coordinator", then "online" on the second line
  - the back arrow, video and call icons are inline SVGs, `aria-hidden`, not focusable, not clickable
- **Chat area:** `#efeae2` with `src/assets/chat-pattern.svg`, our own dots and small crosses at 6 % opacity. No WhatsApp artwork or logo is used.
- **Bubbles:**
  - received: white; sent: `#d9fdd3`
  - both have a `::before` corner tail
  - the time sits bottom-right inside the bubble, in `#54656f`
  - sent bubbles get double ticks in `#53bdeb`
  - a "Today" chip sits at the top
- **Voice notes:** WhatsApp style, with a play button, waveform, duration and a mic dot on the avatar. They play the same short sample as before; no new audio was added.
- **Bottom:** a typing bar ("Message", emoji, attach, mic), `aria-hidden`, not focusable.
- **Unchanged:** text sizes, Malayalam in Noto Sans Malayalam at line-height 1.7, the captions and the swipe row. With cardDepth ON, chat cards still get the shadow only.

### Item 4 — hover on every card (`item4-card-hover-clinic-*`, `key/clinic-card-hovered-1440.png`)
- **The effect:** every IN card in `tests/helpers/card-inventory.ts` lifts with `translateY(-3px)` and gets the shadow `0 2px 4px rgb(26 14 80 / .08), 0 16px 32px -12px rgb(26 14 80 / .22)`. It eases out over 180 ms and goes back on leave.
- **Mouse devices only:** the rule sits inside `@media (hover: hover) and (pointer: fine)`, so it never sticks on a phone.
- **Keyboard:** the same effect on `:has(a:focus-visible)` for link cards and on `a.tile:focus-visible`.

  I used this rather than `:focus-within`, which would also light up a card after a mouse click.
- **Chat cards:** the lift is on the figure and the shadow on the bar and body, as cardDepth does.
- **Reduced motion:** the shadow only. **Print:** none.
- **Removed on hover:** the old border-colour hovers (news, post, tile link) and the tile-link title underline, so that only transform and shadow change.

### Item 5 — clinic photo on each clinic card (`item5-clinic-cards-*`)
- **No stock photo was downloaded.** Downloading a file needs the user's OK under my working rules, so I took the brief's fallback instead of stopping.
  - `placeholder.webp` is drawn locally: lavender `#F3F0FA` with a 1.5 px line building in `#4A2FA0`.
  - 800 × 450, 2.5 KB, no person, logo or text.
  - Recorded in `src/assets/clinics/CREDITS.md`.
- **Layout:** 16:9, edge to edge (margin −18 px), radius 21 px on the top corners, `loading="lazy"`, width and height set.
- **Online card:** no photo; a 72 px line video icon on the lavender top, `aria-hidden`. The 1.5 px line is now drawn at 1.5 px: `vector-effect` is set on each shape (a review finding).
- **Alt text:**
  - placeholder: `alt=""` (it never claims to be the clinic)
  - real file: `alt="SugarCARE <Clinic> clinic"`
  - a file that is byte-for-byte the placeholder counts as **no** photo (a review finding)
- **Grid:** card tops and heights line up in each row, tested at 1440 and 390.
- **Swap without code:** put the photo at `public/images/clinics/<slug>.webp` (webp, 16:9, about 800 × 450, ≤ 40 KB). The file names:

  ```
  public/images/clinics/areekode.webp
  public/images/clinics/calicut.webp
  public/images/clinics/chemmad.webp
  public/images/clinics/edappal.webp
  public/images/clinics/kanjirathani.webp
  public/images/clinics/kondotty.webp
  public/images/clinics/padinjarangadi.webp
  public/images/clinics/punnayurkulam.webp
  public/images/clinics/tirur.webp
  ```

  The 10th slug, `online-consultation`, takes no photo; it shows the video icon. Size, format and 16:9 are **not** checked by code yet (see NOT done).
- **Go-live:** with the switch ON, a live build fails with `clinic photo missing: <slug>` for each of the 9 that is missing. This is tested.

### Item 6 — the plate without the cloth (homeInteractive; `item6-plate-on-load-*`, `key/plate-1440.png`)
- **The cut-out:** `smarter-plate-cut.webp` is the **same 1254 × 1254 canvas** as before, with the plate in the same place, so the three hotspot shapes are unchanged.
  - The outside of the rim is transparent. The rim is an ellipse fitted to the photo (centre 620.6, 605.3 px; radii 589.2 × 581.2 px), checked at 16 angles.
  - The circle in the brief clipped the left rim and kept some cloth at the bottom, so I fitted the ellipse instead.
  - The edge is softened with a smoothstep over −0.5 to +1.5 px.
- **CSS:**
  - the dim and rim layers are clipped to `ellipse(46.99% 46.35% at 49.49% 48.27%)`
  - a soft shadow under the plate: `drop-shadow(0 6px 14px rgb(26 14 80 / .12))`, removed in print
- **Each hotspot over its food:** checked in screenshots and in the tap walk.
- **On load:** the vegetables part is open with its nutrition box (`data-open="veg"`). It takes no focus, does not scroll the page and fires no aria-live announcement (all tested).
- **Behaviour:**
  - a hover or tap on another part takes over
  - Escape or a tap outside closes the box
  - review note: any tap on the page closes the on-load box, including a tap on the box itself, as the old "held" state did
- **Numbers:** unchanged; still pending Anjana's sign-off.
- **Note:** the ON build also writes PNG fallbacks of 0.5–3.4 MB. Browsers that read webp never fetch them, so this is deploy size only.

### Item 7 — the hero call block (`item7-hero-*`, `key/hero-call-block-1440|390.png`)
| text | size | weight | colour |
|---|---|---|---|
| phone number | 28 px (24 px on phone) | 800 | ink |
| "Call us to book. Call line: 8 am – 8 pm, all 7 days" | 15 px (`text-wrap: balance` on phone) | 600 | secondary grey |
| 3 trust points | 17 px (15 px on phone) | 700 | ink, icons 20 px brand purple |

- **Text:** unchanged; 60,000+ is still the unconfirmed Task 17 fact.
- **Fit:** at 1440 × 768 the trust row ends at y = 700 px, above the fold. At 390 nothing wraps badly.

### Item 8 — text links with an arrow (`item8-news-link-hover-*`, `key/news-link-hovered-1440.png`)
- **Links that got it:**
  - news "Read the article" (`/in-the-news.html`, `/our-story.html`)
  - blog "Read article" (`/blog.html`, home)
  - doctor card "View profile" (`DoctorCard`)
- **On hover and focus-visible:**
  - an underline grows from left to right under the text: `.ul-t::after`, 2 px, `var(--brand-fg)`, `scaleX(0 → 1)` from the left, 200 ms ease-out
  - the arrow moves 2 px up and right (hover on mouse devices only)
- **Reduced motion:** the underline appears without moving, and the arrow does not move. The focus ring is unchanged.
- **Left out on purpose:**
  - `ExternalLink` row links on contact, our-story and about (socials, LinkedIn, backers): they are already underlined at rest, so a growing line would double it
  - the logo link `.bk-link`
  - the VideoStrip play button
  - tile chevrons: these are whole-card links, so they get item 4's lift instead
  - header menu chevrons

### Item 9 — the white footer logo (`item9-footer-*`, `key/footer-logo-1440.png`)
- `public/images/sugarcare-logo-reversed.svg` is `public/sugarcare-logo.svg` with exactly 5 fills changed from `#512480` to `#FFFFFF`. Orange `#F36F21` is kept, nothing is redrawn, and a test checks it byte by byte.
- The footer uses it with no white tile, at the same 44 px height and the same alt. The header logo is unchanged.
- OFF builds do not ship the file (the prune integration).

## Contrast (measured in the browser on the ON builds and logged by the tests; ≥ 4.5:1 everywhere)
| text | on | ratio |
|---|---|---|
| ink `#1A0E50` (message text) | white bubble | 17.18 |
| ink | sent `#D9FDD3` | 15.49 |
| time grey `#54656F` | white | 6.06 |
| time grey `#54656F` | sent `#D9FDD3` | 5.46 |
| time grey `#54656F` | chat beige `#EFEAE2` ("Today" chip area) | 5.06 |
| white (name, "online") | header `#008069` | 4.89 |
| "SC" `#3B4A54` | avatar `#DFE5E7` | 7.19 |
| purple `#4A2FA0` (reply chips "Yes, deliver" / "I'll collect at the clinic", voice-note "SC") | white | 9.52 |
| ink (body-map labels) | white pill (opaque, over the photo) | 17.18 |
| hero phone number, ink | white | 17.18 |
| hero "Call us to book…", secondary grey | white | 7.01 |
| hero trust points, ink | white | 17.18 |

WhatsApp's own grey `#667781` measures **4.19** on `#D9FDD3`, which fails, so `#54656F` is used instead.

## Gradients
Only one: item 2's active-dot glow, `radial-gradient(closest-side, #4a2fa06b, #4a2fa02e 55%, #4a2fa000)`.

The plate's drop-shadow and the hover shadow are shadows, not gradients.

## Tests — `npm test` at `80ca20d` vs the card-depth report (`4420d79`)
`npm test` at **`80ca20d`**: **exit 0**, 12:08:52 → 12:50:00 (41 min 8 s). **0 failures in every stage.**

| stage | card-depth (`4420d79`) | `80ca20d` | why it changed |
|---|---|---|---|
| unit | 410 / 0 fail | **425** / 0 fail | +15: `tests/ui-polish.test.ts` 12 + 3 real builds in `tests/go-live-build.test.mjs` |
| Playwright default (both sizes) | 842 passed, 731 skipped | **846** passed, **811** skipped | +4: the 2 OFF tests × 2 sizes; +80 skipped: the ON tests of `ui-polish.spec.ts`, skipped in the normal build |
| link check / noindex (dist) | 0 broken (1925) / 38 | 0 broken (1925) / 38 | same |
| gallery | 38 | 38 | same |
| people preview | 150 / 90 | 150 / 90 | same |
| tracking | 39 (21 skipped) | 39 (21) | same |
| switches | 267 (145 skipped) | 267 (145) | same |
| csp-all | 140 | 140 | same |
| walks-all | 4 | 4 | same |
| switches-all | 20 / 18 | 20 / 18 | same |
| draft | 189 (41 skipped) | 189 (41) | same |
| home-interactive | 157 / 19 + 0 broken (1965) / 38 | 157 / 19 + 0 broken (1965) / 38 | same |
| card-depth | 122 / 4 + 0 broken (1963) / 38 | 122 / 4 + 0 broken (1963) / 38 | same |
| page-gradient | 260 / 4 + 0 broken (1963) / 38 | 260 / 4 + 0 broken (1963) / 38 | same |
| page-gradient, all three switches | 260 / 4 + 0 broken (2041) / 38 | 260 / 4 + 0 broken (2041) / 38 | same |
| page-gradient + people preview | 82 | 82 | same |
| **ui-polish (new)**, uiPolish alone → `dist-ui-polish/` | — | **153 passed, 19 skipped** (+ CSP) + 0 broken (1981 links) / 38 noindex | the homeInteractive-only tests (items 2, 6) are skipped here |
| ui-polish + homeInteractive → `dist-ui-polish-hi/` | — | **167 passed, 5 skipped** + 0 broken (2024) / 38 | |
| ui-polish, all four switches → `dist-all-four/` | — | **167 passed, 5 skipped** + 0 broken (2100) / 38 | |
| ui-polish + `TEST_TRACKING=1` → `dist-ui-polish-tracking/` (cookie banner) | — | **2 passed** | the 12 px banner gap, measured |

**The first full run at the same sha (11:11:18 → 11:49:58) exited 1.**
- **What failed:** exactly one test in the `home-interactive` stage: `home-interactive.spec.ts:230` "tap Sugar …" at 390. The box under the body map was still `hidden` after the tap. Every stage before it matched the table above; the run stops at the first failing stage.
- **Why it is not this work:** that stage builds with uiPolish **OFF**, and that build is byte-identical to the build at `1f202de` (checked after `80ca20d`).
- **It did not come back:**
  - the test alone: 15 of 15 passed (`--repeat-each=15`)
  - the whole stage: 3 runs, each 157 passed / 19 skipped
  - this second full run: passed
- **The cause is not found.** It looks like a timing race in the homeInteractive body-map script (open → fade → hide), on a busy machine. My tap walk saw something similar once: an empty box during the fade at 1440, which did not repeat. This is homeInteractive's code, outside this brief, so I did not change it. It is a follow-up (question 5).

**`tests/ui-polish.spec.ts`** runs on four builds in `test:ui-polish`:
- uiPolish alone → `dist-ui-polish/`
- + homeInteractive → `dist-ui-polish-hi/`
- all four switches → `dist-all-four/`
- uiPolish + `TEST_TRACKING=1` → `dist-ui-polish-tracking/` (the cookie banner only)

Each of the first three also runs `csp.spec.ts` and the link check. The spec covers:
- **OFF:** golden equality; no trace of the switch.
- **ON, pages:** the stylesheet linked once, after the other switch sheets.
- **Per item, at 1440 and 390:**
  - **Item 1:** every page (38) at top, middle and bottom: the button is the topmost thing at its centre, opaque and ≥ 44 px; at the end of the page it covers no link, button or text. Also: Tab through 6 pages at 390, 1440 and 844 × 390 — no focused element half or more under the button; the gap to the action bar; the menu covers it; the cookie gap of 12 px; print.
  - **Item 2:** dot positions, 44 px, pill contrast; glow on the active dot only; keyboard and tap reach every dot; alt text.
  - **Item 3:** header, decorative icons not focusable; bubble colours, tails, ticks, the chip; voice notes; contrast on every bubble.
  - **Item 4:** each IN card per page lifts with the shadow on mouse hover only; keyboard; reduced motion; print; inventory coverage.
  - **Item 5:** placeholder `alt=""`, lazy, width and height, 16:9; the online icon drawn at 1.5 px; rows line up; file ≤ 40 KB.
  - **Item 6:** canvas size, transparency, shapes unchanged; open on load with no focus, scroll or announcement; Escape, a tap outside, take-over, keyboard and tap.
  - **Item 7:** sizes, weights and colours; the same words.
  - **Item 8:** the underline grows from the left, the arrow moves, the same on focus, reduced motion.
  - **Item 9:** fills only, no tile, 44 px, alt; header unchanged.

**Unit / real builds:**
- `tests/ui-polish.test.ts`, 12 tests: committed OFF; values; Vercel production and non-Preview refused; folder never `dist/`; photo lookup; a placeholder copy is not a photo; `SC_TEST_CLINIC_PHOTOS`; live refuses the variable; the decision blocks; a missing photo blocks.
- `tests/go-live-build.test.mjs`, +3 real builds:
  - live + the variable fails and names the variable, the decision and all 9 clinics, writing no pages
  - Vercel production is refused
  - a Vercel-Preview build with a real photo from a temp folder gets the right alt. A placeholder copy gives no photo and the other 8 keep the placeholder. `public/` is unchanged, and the OFF build has no `images/`.

## Break-once (each new rule broken on purpose once, the right test failed, the file put back from a copy)
| # | rule broken | test that failed |
|---|---|---|
| B1 | switch committed ON (`uiPolish: true`) | unit "committed OFF" (+ 2 others) |
| B2 | Vercel production accepted | unit "Vercel PRODUCTION … refused" |
| B3 | non-Preview Vercel accepted | the same unit test |
| B4 | output folder may be `dist/` | unit "output folder" |
| B5 | live accepts `PREVIEW_UI_POLISH=1` | unit "never allowed in a live build" |
| B6 | the decision does not block live | unit "blocks a live build until Jithin's decision" |
| B7 | the missing-photo check removed | unit "every physical clinic still on the placeholder" |
| B8 | item 1: `.wa-away` override removed | "every page, top / middle / bottom …" |
| B9 | item 2: heart dot moved to 50 % | "each dot sits on its body part …" |
| B10 | item 3: time grey `#667781` | "contrast: every text colour … ≥ 4.5:1" |
| B11 | item 4: hover not limited to mouse devices | "each IN card lifts … (mouse only)" on 10 pages |
| B12 | item 5: placeholder alt names the clinic | "physical clinics get the 16:9 placeholder … alt=""" (+ the file test) |
| B13 | item 6: nothing open on load | "on load the vegetables are open …" and the take-over test |
| B14 | item 7: trust points 16 px | "number 28 / 24 px …" |
| B15 | item 8: arrow does not move on focus | the 3 arrow-link tests |
| B16 | item 9: CARE orange changed by one digit | "the file is the logo with only #512480 → #FFFFFF …" |
| B17 | OFF: one attribute added to the footer | "every built file is byte-identical to the build at 1f202de" |
| B18 | OFF: the prune integration skipped | golden + "no trace of the switch" |
| B19 | Tab scroll room back to plain `html` (loses to base.css) | "keyboard: every link … scrolls clear" at 390 (it had found 16 covered links before the fix) |
| B20 | no Tab scroll room above 768 px | the same test at 1440 / 844 × 390 |
| B21 | the phone cookie-banner rule removed | "the cookie banner … 12 px above" in the tracking build (got −60 px) |
| B22 | a placeholder copy counts as a photo | unit "byte-for-byte the shared placeholder is NOT a photo" |
| B23 | live accepts `SC_TEST_CLINIC_PHOTOS` | unit "SC_TEST_CLINIC_PHOTOS (test builds only)" |

B8–B16 were applied together in one build, each in its own place: 34 tests failed and 43 passed, and every failure was in the section of its own item.

The icon-stroke test and the Tab test were also seen failing before their fixes, on the code at `5aae70c`.

`git status` was clean after each restore. The one restore I first tried with `git checkout` was blocked by the session's safety check, because it would have dropped my uncommitted fix; every restore was then done from a copy.

## Review — independent sub-agent (read-only; did not write the code), on `1f202de..5aae70c`
- **Verdict:** "Ready with fixes". 0 critical findings.
- **Confirmed by the reviewer:**
  - OFF is 121/121 identical to the golden
  - the guards and the live blocks
  - the logo is a fill-only change
  - no inline style or script in any ON build
  - the glow stacks correctly
  - no layout shift from the open-on-load plate box

| finding | fix |
|---|---|
| **1. Tab focus hidden under the button** (WCAG 2.4.11): the scroll room rule lost to base.css; none above 768 px. Measured 17 at 390 and 26 at 844 × 390. | `html:root` + a rule above 768 px; a new Tab test (B19, B20) |
| **2. The real-build test wrote `public/images/clinics/tirur.webp`**: a killed run would leave it, and it would satisfy the live check | `SC_TEST_CLINIC_PHOTOS` (a temp folder; refused live); a placeholder copy no longer counts; the test asserts `public/` is unchanged (B22, B23) |
| **3. The cookie-banner test always passed** (it matched the old desktop rule; the banner was never rendered) | measured in a `TEST_TRACKING=1` build (B21) |
| **4. `dist-ui-polish-hi/` was left from the break-once run** | rebuilt by the full `npm test` at `80ca20d`; screenshots from fresh scratch builds |
| Minor: the online icon drawn at 4.5 px | `vector-effect` on each shape; test added |
| Minor: the body map is not lazy-loaded | `loading="lazy"` |
| Minor, not changed (listed here) | real photos' size and format not checked; plate PNG fallbacks; the float script still walks text on scroll; a tap on the open plate box closes it; 320 px dot spacing; a test asserts after reading files; the decision row cited this report before it existed |
| Scope notes | the ExternalLink exclusion (item 8 above); the landscape coverage (item 1 above); one decision row covers the AI face and 8 cosmetic items (question 2 below); "Illustration" alt; uiPolish + cardDepth alone and uiPolish + pageGradient alone are not tested |

The fixes were not given to a second review agent. They are covered by the tests, the break-once checks B19–B23 and the final full run.

`/security-review`: skipped. There is no backend, secret or form: the change is CSS, markup behind a build switch, and build-time checks.

## Live-build dry run (all switches OFF) — scratch worktree at `5aae70c`, removed after
1. The facts sheet was filled with made-up answers by the `allOk` rule of `tests/facts.test.ts`:
   - 60 OK
   - 16 CHANGE: site facts, the Calicut and Tirur addresses, the Kanjirathani map
2. `node scripts/facts-apply.ts <filled.csv> --write`, in the worktree only.
3. `PUBLIC_SITE_LIVE=true` build:
```
60 confirmed, 16 changed, 0 removed, 0 still not confirmed — live build will PASS
  the live build still has 0 problem(s): 0 on this sheet, 0 draft claims (own approval), 0 legal pages (lawyer's review), 0 patient count (a claim)
[sugarcare-data-check] data check passed: clinics 10, doctors 11, dietitians 12, programmes 4, packages 1, news 11, team 2, backers 5, posts 4
[sugarcare-data-check] go-live check passed
[sugarcare-offlive-prune] live build: left out the pages that have no live version: cookies.html, refunds.html, shipping.html, disclaimer.html, ai-use.html, grievance.html, accessibility.html
[build] 38 page(s) built
```
Exit 0.
- No page carries `noindex`, and `robots.txt` = `Allow: /` + the sitemap.
- No `images/` folder; no ui-polish, placeholder, body-figure or plate-cut file.
- The footer keeps its logo tile.

My first fills were wrong (OK on rows with no value yet), so `facts:apply` refused the whole file. That is correct behaviour, and nothing was applied.

`80ca20d` changes nothing an OFF build ships: the OFF and homeInteractive-only builds were checked byte-identical again after it.

## Tap-only walk — home page, all four switches ON (`dist-all-four`), 390 and 1440
Only the first page was typed; every other step was a tap (390) or a click (1440). External links were answered with 204 by the test, so wa.me and the phone dialler were never opened.

| step | 390 | 1440 |
|---|---|---|
| 6 body-map dots: tap → pressed + its box; tap again → closed | ok ×6 | ok ×6 |
| plate on load | veg open | veg open |
| plate: tap rice → veg → fish | rice, veg, fish | rice, veg, fish |
| tap outside the plate | closed | closed |
| voice note play | "Pause sample voice note" | same |
| the WhatsApp button | topmost, tapped (wa.me) | same |
| Book a visit → `/clinics.html` → Chemmad → Call (`tel:+917994884799`) → logo → `/` | ok | ok |
| was anything tapped under the WhatsApp button? | no | no |

One box read at 1440 came back empty during the box's fade. Two re-runs showed "BP" both straight away and after 400 ms.

## Performance — `scripts/fps-scroll.mjs`, home at 390 (mobile, dpr 3), 4× CPU throttle, 5 s scroll, median of 3 runs
| build | rAF frames/s (main thread) | dropped frames | gaps > 33 ms | p95 frame gap | presented frames/s | scrolled in 5 s | flag |
|---|---|---|---|---|---|---|---|
| all four ON | 58.6 | 12 | 2 | 16.8 ms | 60.0 | 5951 px | ok |
| three ON (uiPolish OFF) | 58.8 | 6 | 3 | 16.8 ms | 60.0 | 5950 px | ok |

- **Not below 45 fps.** The main-thread rate drops 0.2 fps.
- **Dropped frames:** 6 more. Likely causes are the extra composited layers (the always-visible button, the plate shadow). The floating-button script still runs its text walk on scroll; CSS just ignores the result.
- **Measured at `5aae70c`.** `80ca20d` adds no animation or script.
- **Caveats:** headless Chromium composites in software, so this is not a phone GPU number.

## Screenshots — `shots/website-ui-polish` @ `570143a` (orphan branch, 62 files, 7.1 MB)
- **`1440-light/`, `390-light/`:** one `itemN-<name>-off.png` / `-on.png` pair per item.
  - `-off` = homeInteractive only (uiPolish OFF), the preview as it is today.
  - `-on` = uiPolish + homeInteractive.
  - The hero pair at 1440 is taken at 1440 × 768, to check the fold.
  - Hover shots at 390 show keyboard focus instead, since phones have no hover.
- **`key/`:** close-ups at scale 2 with uiPolish ON:
  - the body map, and the body map with the Heart dot tapped at 390
  - each of the 5 chat cards at 1440 and at 390
  - the plate
  - the hero call block at 1440 and 390
  - a clinic card hovered
  - a news link hovered
  - the footer logo
- `steps.txt` in each folder, and a `README.md`.
- **Taken from fresh scratch builds of `80ca20d`** (not the stale `dist-ui-polish-hi/` the review flagged). Light mode, reduced motion, so no frame is caught mid-animation.
- **Looked at before committing:** the page end at 390, the body map (1440 and the Heart tap at 390), a hovered clinic card and a hovered news link.

## For Jithin — the brand rules this breaks, and the lines you would add if you approve
All of these exist only while the switch is ON.
1. **CLAUDE.md → Images: "no AI faces"** (and the brand skill: "No AI-generated faces, ever"): the body-map man is AI-generated.
2. **CLAUDE.md → Brand: "Use tokens by ROLE"**, and the brand skill's colours: the chat cards use WhatsApp `#008069`, `#EFEAE2`, `#D9FDD3`, `#53BDEB` and `#54656F`, which are not tokens.
3. **CLAUDE.md → Brand: "Logo `public/sugarcare-logo.svg` as-is"**: the footer uses a reversed (white "Sugar") copy.
4. **CLAUDE.md → Brand: "No gradients, no heavy shadows."**
   - the active-dot glow is a radial gradient
   - the hover shadow `0 16px 32px -12px` is deeper than `--sh-1/2/3`
   - the plate drop-shadow is a shadow
5. **Not a written rule, but a change in behaviour:** the WhatsApp button now sits over page content and never steps aside (item 1).

If you approve, add under the Brand bullet (like the banner.jpg exception) and record `decision-ui-polish` in `src/data/ui-polish-decision.ts`:
> - Exception (Jithin, <date>): the `uiPolish` look —
>   - the body-map figure may be the AI-generated man (`src/assets/home/body-figure-*.webp`), on the home body map only;
>   - the chat-card pictures may use WhatsApp's look (`#008069`, `#EFEAE2`, `#D9FDD3`, `#53BDEB`, grey `#54656F`) with our own pattern;
>   - the footer may use `public/images/sugarcare-logo-reversed.svg` (the logo with only the "Sugar" fills white);
>   - cards may lift 3 px with the shadow `0 2px 4px rgb(26 14 80 / .08), 0 16px 32px -12px rgb(26 14 80 / .22)` on mouse hover;
>   - the plate photo may have a soft drop shadow;
>   - the active body-map dot may have a see-through purple radial glow.
>
>   Orange stays wordmark / rule only.

Then the switch goes on in its own change, and the tests move with it:
- the OFF golden becomes the ON build
- `tests/brand.spec.ts` must allow exactly these
- the unit test "committed OFF" goes
- the brand skill needs the same lines

## Assumptions
1. "Exactly the same pixel size and plate position" = the same 1254 × 1254 canvas, with the plate where it was. The rim mask is an ellipse fitted to the photo rather than the brief's circle, because the circle cut the rim.
2. "Cut out with a local tool (e.g. rembg)": I used a small `sharp` script, colour key for the body and a fitted ellipse for the plate. It ran outside the repo, offline, and nothing was added to `package.json`.
3. "All 4 cards": the base build has 3 chat cards and homeInteractive makes it 5. All of them get the look.
4. "Clickable cards … :focus-within": I used `:has(a:focus-visible)`, so a mouse click does not leave the card lifted.
5. `online-consultation` is the 10th slug. It takes no photo (the brief: an icon instead), so 9 file names are needed.
6. The phone action bar's WhatsApp button stays, so phones show two WhatsApp buttons.
7. The 60,000+ trust point stays as the unconfirmed Task 17 fact.

## NOT done
- **Safari / iOS and real phones:** this repo tests Chromium only. That covers the landscape coverage, safe areas, the GPU and fps.
- **Real clinic photos:** all 9 cards show the placeholder, and a live build with the switch ON fails until they exist. Size, format and 16:9 checks on those files are not coded yet.
- **The AI-person approval** (`decision-ui-polish`) and the CLAUDE.md / brand-skill exception lines: Jithin's call; not edited.
- **A stock clinic photo:** none was downloaded (a placeholder was drawn instead).
- **Untested combinations:**
  - uiPolish + cardDepth only, and uiPolish + pageGradient only (alone, + homeInteractive, and all four are tested)
  - Malayalam, GLP-1, people-preview, draft or gallery builds with uiPolish
- **A second review** of the fixes.
- **Merge, PR, deploy, Vercel variables, DNS:** Jithin.

## Questions for Jithin
1. Keep the uiPolish look for the live site? If yes, the exception lines above, and 9 real clinic photos.
2. The AI-made man: is the one decision row enough, or should the face get its own decision (it breaks a harder rule than the 8 cosmetic items)? If Dr. Rakesh should see it too, say so.
3. On phones the floating WhatsApp button repeats the action bar's WhatsApp button. Keep both, or hide the floating one on phones?
4. Should the arrow links that are already underlined (contact, our-story LinkedIn, about backers) also get the growing underline?
5. The homeInteractive "tap Sugar" test failed once in 5 full or stage runs (not this work: that build is the base build). Shall someone look into a timing race in the body-map script?
