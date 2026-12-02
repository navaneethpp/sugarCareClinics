# Phase 1 — demo inventory (checklist, B26 "same as the demo")

Source: `design-source/demo-v16/index.html` (v16, 30 Nov 2026). Read 2 Dec 2026.
Each item: what the demo does → what Phase 1 builds. Status is filled in at the end of Phase 1
(✅ same · ≠ different, with why).

## Global look
| # | Demo | Phase 1 |
|---|---|---|
| G1 | Body 17px/1.6 Plus Jakarta Sans, ink #1A0E50, white background | same, via tokens (`--sc-ink`, `--font`) |
| G2 | h1 clamp(42px, 6.6vw, 72px) 800; h2 clamp(32px, 4.4vw, 52px) 800; h3 20px 700; letter-spacing -.025em, line-height 1.06, `text-wrap: balance` | same sizes; letter-spacing -0.015em (brand rule overrides demo -.025em) |
| G3 | `.muted` #5C5478, `.fine` #6E668C 14px, `.big` 20px lead | same, via `--sc-muted` / `--sc-faint` |
| G4 | `.wrap` max 1200px, 20px side padding | same |
| G5 | Sections `section.blk` 88px (64px ≤600px) padding; alternate `.lavb` lavender #F5F2FC | same padding; lavender from `--tint-brand` (no lavender token exists) |
| G6 | Signature rule `hr.rule-s`: 2.5px orange, 44px wide, 18px below, above every h2 | same |
| G7 | Icons: inline SVG line icons, stroke currentColor, 1.6 stroke, 20px | same icons; stroke 1.5 (brand rule) |
| G8 | Focus: 2px solid brand, offset 3px | 2px solid `--brand-fg`, offset 2px (brand rule) |
| G9 | Light + dark theme, EN/ML toggle | light only; EN/ML toggle behind `malayalam` flag (OFF) |

## Header (sticky)
| # | Demo | Phase 1 |
|---|---|---|
| H1 | Sticky, 64px tall, white 92% + blur, 1px bottom border | same |
| H2 | Logo image 38px tall (32px ≤420px, 28px ≤420px phone rule), links to home, alt "SugarCARE Clinics" | same file; min 44px tall (brand rule) |
| H3 | Nav (≥1040px only): What we treat · Weight care · Programmes · Clinics · Check your report; 15px/600, pill hover | same labels; "Check your report" behind `reportCheck` flag (OFF) |
| H4 | EN / മല toggle (pill group) | behind `malayalam` flag (OFF) — not rendered |
| H5 | Call link: phone icon + "799 4884 799"; 601–1039px icon-only round 44px; ≤600px orange pill "Call" | same, but the phone pill is purple (orange is never a fill) |
| H6 | "Book a visit" orange pill button → clinic list; hidden ≤600px | purple fill; → WhatsApp 92920 25379 with booking text (prompt); hidden ≤600px |
| H7 | No menu button below 1040px: nav simply disappears | NEW (prompt): 44px menu button opens the nav as a panel |

## Footer (dark ink band)
| # | Demo | Phase 1 |
|---|---|---|
| F1 | Background #1A0E50, text #E9E6F5, 56px top / 120px bottom padding (room for floating WhatsApp) | same, via `--sc-ink` / `--toast-fg` |
| F2 | Brand column: logo on white tile, line "Doctor-led diabetes and metabolic care in your own town." | same |
| F3 | "799 4884 799" (tel link, 800, 18px) / "WhatsApp 92920 25379" / "marketing@sugarcareclinics.com" (plain text) | same text; WhatsApp and email become links (44px rule) |
| F4 | Social: YouTube, Instagram, LinkedIn, Facebook, WhatsApp — 44px round outline icons | same |
| F5 | Column "Care": Our doctors · Our dietitians · Metabolic Health Check · What we treat · Weight care · GLP-1 care · Programmes · Pricing · Clinics · Check your report · Blog | same; GLP-1 care behind `glp1` flag, Check your report behind `reportCheck` flag |
| F6 | Column "Company": About us · Our story · In the news · Contact us · Grievance officer | same |
| F7 | Column "Legal": Terms of use · Privacy policy · Cookie policy · Cancellation and refunds · Shipping and delivery · Medical disclaimer · Online consultation terms · How we use AI · Accessibility · Sitemap · Cookie settings | same |
| F8 | Legal line 1: "© 2026 HomoRx Healthtech Private Limited. All rights reserved. SugarCARE is a brand of HomoRx Healthtech Private Limited." | same |
| F9 | Legal line 2: CIN / GSTIN / Registered office ("to add") | rendered only for filled fields — all empty → not rendered |
| F10 | Legal line 3: Pharmacy drug licence ("to add") · "This website gives general information and is not a substitute for a doctor's advice." | licence only when filled (empty → omitted); disclaimer sentence kept |
| F11 | "Design demo with sample content…" line | NOT on the real site |
| F12 | Grid: 2 columns phone (brand column full width), 4 columns ≥900px (1.4fr 1fr 1fr 1.2fr) | same |

## Floating WhatsApp
| # | Demo | Phase 1 |
|---|---|---|
| W1 | Fixed bottom-right 18px, 60px tall green #25D366 pill, ink #073B1E, logo + "Chat on WhatsApp"; ≤600px round 60px, label visually hidden | same |
| W2 | Plain `https://wa.me/919292025379` (no prefilled text) | same |
| W3 | Phone-only call FAB (purple, 52px) above it | not built (prompt asks only for FloatingWhatsApp; header has Call) |

## Shared parts
| # | Demo | Phase 1 component |
|---|---|---|
| C1 | Buttons `.btn`: pill, 52px, 16px/700; `.btn-book` orange fill + ink text; `.btn-pri` purple fill + white; `.btn-line` outline 1.5px currentColor | Button: primary (purple fill), secondary (outline), link-style; sizes 44 / 48px (prompt). No orange button |
| C2 | Section heading: `hr.rule-s` + h2 + `p.muted.big` lead | SectionHeading (+ optional eyebrow) |
| C3 | Cards `.tile` / `.post` / `.plan`: white, 1px #E8E5F1 border, radius 20–28px, 22–26px padding; hover border brand | Card |
| C4 | Chips `.chip.ok/.bad` 13px/700 pill; `.tag` lavender 13px pill | Chip (14px text; status from tokens, with icon/word so colour is never alone) |
| C5 | FAQ: `details` + bold 18px `summary`, "+"/"–" in brand colour, bottom border, muted answer | Faq |
| C6 | News card `.nw`: whole card is a link (new tab, rel=noopener): outlet 18px/800 · date + type 14px muted · one-line summary 15px · "Read the article" + external icon + sr "(opens on <outlet>, new tab)" | NewsCard |
| C7 | Clinic card `.cc`: pin icon + name (h3 19px), address (muted 15px), doctor line, three 44px actions: **Call** (purple fill) · **WhatsApp** · **Directions** (maps search, new tab); online card lavender with video icon | ClinicCard; labels per prompt: Call · Chat on WhatsApp · Get directions; adds today's hours |
| C8 | Doctor card `.dcard`: square photo radius 28px or lavender tile with initials (34–44px, brand); name h3 18px; role · degree; clinics (fine) | DoctorCard + "View profile" |
| C9 | Breadcrumb `.crumb`: 14px muted, "Home › Section › Page" | Breadcrumbs |
| C10 | DRAFT label `.draft` amber pill; `.warnbox` amber box with info icon | Notice (amber) |
| C11 | CTA rows `.cta` (button group) and `.callline` (phone icon + number + small note) | CtaStrip |
| C12 | WhatsApp texts: "Hi, I want to book a visit at SugarCARE <town>." · "Hi, I want to book an online consultation." · "Hi, I want to book a visit with <doctor> at SugarCARE." | same texts |

## Result at the end of Phase 1 (B26, item by item)

**Same as the demo (✅):** G1, G3, G4, G5 (lavender from the brand tint), G6, H1, H2 (same logo file), H3 labels, H5
(number + icon; icon-only round button 601–1039px), F1, F2, F3 text, F4, F5–F7 labels and order, F8, F10 disclaimer sentence,
F12, W1, W2, C2, C3, C5, C6, C8, C9, C11, C12.

**Different (≠) and why:**
| # | Difference | Why |
|---|---|---|
| G2 | heading letter-spacing −0.015em (demo −0.025em) | brand rule in the Phase 1 prompt / sugarcare-design skill |
| G7 | icon stroke 1.5px (demo 1.6px) | brand rule |
| G8 | focus offset 2px (demo 3px) | brand rule |
| G9 | no dark theme; EN/മല toggle not rendered | light only; `malayalam` flag OFF |
| H2 | logo 44px tall (demo 38/32/28px) | brand minimum 44px |
| H3 | "Check your report" not rendered | `reportCheck` flag OFF |
| H5 | phone "Call" pill is purple (demo orange) | orange is never a fill |
| H6 | "Book a visit" purple (demo orange); goes to WhatsApp with "Hi, I want to book a visit at SugarCARE." (demo: clinic list); WhatsApp icon added | brand rule; prompt; UX pass B1 (label must show it opens WhatsApp) |
| H7 | NEW 44px menu button + full-screen menu panel below 1040px (demo has no phone nav) | prompt |
| F3 | WhatsApp number and email are links (demo plain text) | tap targets; useful on phones |
| F5 | "GLP-1 care" and "Check your report" not rendered | `glp1` / `reportCheck` flags OFF |
| F5–F7 | footer links 44px tall (demo ~24px rows) → footer is longer on phones | 44px tap rule |
| F7 | "Cookie settings" not rendered (demo opens a cookie dialog) | no cookies beyond the needed ones yet — hidden behind `flags.cookieSettings` (Jithin, 2 Dec 2026) |
| F9 | CIN / GSTIN / registered office line not shown | all empty — never "to add" |
| F10 | pharmacy licence part not shown | empty |
| F11 | "Design demo with sample content…" line removed | not for the real site |
| W3 | phone-only call FAB not built | not asked for; header has Call on every page |
| C1 | buttons 48 / 44px (demo 52px); no orange "Book" button | prompt sizes; brand rule |
| C4 | chip text 14px (demo 13px), icon + word on status chips | 14px rule; colour never alone |
| C7 | clinic card actions labelled "Call · Chat on WhatsApp · Get directions" (demo "Call · WhatsApp · Directions"), wrap to two rows on phones; adds "Open today …"/"Closed today" and "See all opening hours"; online card has no third "Video" button (it duplicated WhatsApp) | prompt wording; prompt asks for today's hours |
| C8 | adds "View profile"; card shown only when consent is true | prompt |
| C10 | Notice is a box with icon and optional label (demo had a pill + a box) | one component for both uses |
| — | heading/eyebrow: SectionHeading has an optional eyebrow (demo headings have none) | prompt |
