# Demo parity — demo v16 vs the built site

Source: `design-source/demo-v16/index.html` (v16, 30 Nov 2026), read in full on 6 Dec 2026. Built site: branch `website/demo-parity` on top of Phase 5 (`a318ad3`), default build (all switches OFF) plus a test build with every switch ON (`PREVIEW_ALL_PEOPLE=1 TEST_TRACKING=1 TEST_SWITCHES=malayalam,glp1`) for the pages that are OFF by default.

Status words: **Same** · **Missing** (the site does not show it and no decision is needed — Part B builds it) · **Different on purpose (DD#)** (a deliberate difference from the brief, or a house rule such as the blank rule: a "to add" blank is never shown) · **Different, not decided** (the site differs, and a person has to choose; nothing was changed). "Missing → added" is a Missing row that Part B built; its commit is in the last column.

## Row counts

| Status | Rows |
|---|---|
| Same | 83 |
| Missing | 0 |
| Missing → added | 19 |
| Different on purpose | 68 |
| Different, not decided | 0 |
| **Total** | 170 |

## Decisions of 6 Dec 2026 (DD14, Jithin)

DD14 covers the 22 rows that were "Different, not decided". Built: rows 19, 41, 115 (with the exact-string exceptions described on rows 41 and 115) and the care-team rule on rows 63 and 64. Accepted as on purpose: 8, 9, 18, 73, 143, 144. Kept off until consent or sign-off: 66, 67, 99, 100, 109, 125, 128. Kept out, lawyer pack: 139, 152, 161, 163. Kept out until the photo is cleared: 43, 113. The "Remission and Early Management Programme" name stays as the demo has it and stays on the lawyer / Dr. Rakesh list (docs/claims-to-review.md). The visit-confirm chat (row 48) comes when the Malayalam switch goes ON.

## Header and site-wide

| # | Demo (page › section › item) | Site now (page + what shows) | Status | Fix commit |
|---|---|---|---|---|
| 1 | Header › logo, links home | Every page: logo (≥44 px), links to / | Same | — |
| 2 | Header › nav What we treat · Weight care · Programmes · Clinics | Same four labels, to /what-we-treat.html, /weight-care.html, /programmes.html, /clinics.html (DD8); phone menu panel under 1040 px | Same | — |
| 3 | Header › nav "Check your report" | Not built | Different on purpose (DD3) | — |
| 4 | Header › EN / മല toggle | Not in the HTML while the Malayalam switch is OFF; with it ON the header shows EN \| മലയാളം | Different on purpose (DD5) | — |
| 5 | Header › 799 4884 799 call link, a "Call" button on phone | tel link with number; round icon button 601–1039 px; labelled "Call" on phone | Same | — |
| 6 | Header › Book a visit → clinics | → /clinics.html (hidden on phone, where the menu and action bar carry it) | Same | — |
| 7 | Floating WhatsApp button (92920 25379), desktop | Pill bottom-right on >768 px; steps aside when it would cover a link or text (Jithin, 4 Dec) | Same | — |
| 8 | Round call button on phone (≤600 px), and WhatsApp on phone | Not built. Phones get a bottom action bar (Call + WhatsApp) instead of two floating buttons (src/components/ActionBar.astro; Jithin, 4 Dec per code comments) — Accepted as on purpose (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 9 | Floating buttons move up while the cookie banner is open | The banner (only when the tracking switch is ON) sits above the action bar / float; nothing overlaps (tests/float.spec.ts). The buttons do not move. — Accepted as on purpose (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 10 | Home › page title and description | Identical to the demo (src/data/site.ts homeTitle / homeDescription) | Same | — |
| 11 | Home › MedicalOrganization JSON-LD, alternateName Preventify, 4 social links | Present with alternateName ["Preventify","SugarCARE Clinics by Preventify"], the 4 social links, legalName, logo, telephone; no medicalSpecialty (not given in data) | Same | — |
| 12 | Home › Physician / Person JSON-LD (13 people) | Only for people whose consent is ON; none today | Different on purpose (DD7) | — |
| 13 | All pages › Google Fonts, dark theme | Fonts self-hosted; light only; no theme switch | Different on purpose (DD1, DD2) | — |

## Home (/)

| # | Demo (page › section › item) | Site now (page + what shows) | Status | Fix commit |
|---|---|---|---|---|
| 14 | Hero › heading "Diabetes, BP and weight, cared for together." | Same | Same | — |
| 15 | Hero › lead with "from ₹300 a month" | Same; the ₹300 is read from the programmes data | Same | — |
| 16 | Hero › Book a visit button | → /clinics.html | Same | — |
| 17 | Hero › "Check your report free" button | Not built | Different on purpose (DD3) | — |
| 18 | Hero › call line "Call us to book — 9 am to 6:30 pm" | "Call us to book. Call line: 8 am – 8 pm, all 7 days" — Jithin set 8 am–8 pm, 7 days on 3 Dec (src/data/site.ts callHours, verified) — Accepted as on purpose (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 19 | Hero › trust row "60,000+ patients in Kerala" | Built: first item of the hero trust row, "60,000+ patients in Kerala", in the demo order; the number is read from src/data/site.ts (verified: false). Claims row: unsubstantiated, needs a record from Nirmal (approved: false) | Missing → added | e49613e |
| 20 | Hero › trust "Doctor-led", "Evidence-based modern medicine" | Same | Same | — |
| 21 | Hero › banner photo | No photo: demo banner.jpg has AI faces and is banned (CLAUDE.md). A marked slot waits for a real, consented clinic photo | Different on purpose (CLAUDE.md image rule; needs a photo from Jithin) | — |
| 22 | Find your nearest clinic › heading and lead | Same | Same | — |
| 23 | Find your nearest clinic › 10 cards (Online + 9 towns) | 10 cards, same order, each linking to its town page | Same | — |
| 24 | Find your nearest clinic › address on each card | Same where the demo has one; Calicut and Tirur have none (demo showed "Address to add", the blank rule hides it) | Same | — |
| 25 | Find your nearest clinic › doctor names + "timings from DM Pro" | "Timings and doctor days: call 799 4884 799"; no doctor named (consent OFF) | Different on purpose (DD7) | — |
| 26 | Find your nearest clinic › Call / WhatsApp (prefilled with the town) | Same texts, e.g. "Hi, I want to book a visit at SugarCARE Calicut." | Same | — |
| 27 | Find your nearest clinic › Directions (9 towns) | Real map links for 8 towns. Kanjirathani has only the demo’s Google search link, and the card shows Directions only for a real place link (src/components/ClinicCard.astro, Phase 2), so none | Different on purpose (house rule: place links only) | — |
| 28 | Find your nearest clinic › Online card has Video instead of Directions | Same (Call, WhatsApp, Video) | Same | — |
| 29 | What we treat › heading and CKM text | Same | Same | — |
| 30 | What we treat › 3-circle diagram (Heart · Kidneys · Sugar & weight, "One plan") | Same picture (3 circles, Heart · Kidneys · Sugar & weight, "One plan"), labelled for screen readers, no inline style | Missing → added | e76ed48 |
| 31 | What we treat › 8 tiles | 8 tiles, same words | Same | — |
| 32 | What we treat › Weight tile links to Weight care | Same (→ /weight-care.html) | Same | — |
| 33 | What we treat › specialist referral line | Same | Same | — |
| 34 | Metabolic Health Check box › heading, lead, 5 sample tests, 3 clinic checks | Same | Same | — |
| 35 | Metabolic Health Check box › ₹1,799, "₹3,999 if booked test by test", 3 ticks | Same (prices from src/content/packages) | Same | — |
| 36 | Metabolic Health Check box › Book on WhatsApp (prefilled), Call, See how it works | Same; "See how it works" → /metabolic-check.html (DD8) | Same | — |
| 37 | Metabolic Health Check box › "Next step for some people" → GLP-1 | Not shown | Different on purpose (DD6) | — |
| 38 | Not one visit › 4-step timeline | Same | Same | — |
| 39 | Modern medicine, backed by evidence › heading and lead | Built (#home-evidence), between "Not one visit" and the chats | Missing → added | 9e11855 |
| 40 | Modern medicine, backed by evidence › 3 tiles (Tested in research · Registered doctors · Measured, not guessed) | Built, same three tiles and words | Missing → added | 9e11855 |
| 41 | Modern medicine, backed by evidence › amber warning "Be careful of any product that promises to cure diabetes…" | Built: amber note after the 3 tiles, the demo words character for character, role "note", icon hidden from readers, 14px+. The word "cure" is allowed in that one exact sentence only (tests/helpers/allow-list.ts, CLAUDE.md "Never"). Claims row: Dr. Rakesh AND the lawyer sign off before go-live; fallback wording is in the row | Missing → added | e1ffa8a |
| 42 | Your care team in your WhatsApp › heading, lead, "Example chats with made-up names." | Same | Same | — |
| 43 | WhatsApp chats › 1 "Send a meal photo" (appam photo, Reshma) | Not shown: the demo photo is under food/*, banned; the chat cannot be built without a picture — Kept out until the photo is cleared (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 44 | WhatsApp chats › 2 "Share your readings" | Same, but "Dr. Ajay" is "Your doctor" | Different on purpose (DD7) | — |
| 45 | WhatsApp chats › 3 "Send your reports" (PDF) | Same, but "Dr. Rakesh" is "Your doctor" | Different on purpose (DD7) | — |
| 46 | WhatsApp chats › 4 "Tests without leaving home" (reply buttons) | Same | Same | — |
| 47 | WhatsApp chats › 5 "Medicines at your door" (reply buttons) | Same | Same | — |
| 48 | WhatsApp chats › 6 "Confirm your visit" (Malayalam reply buttons, Dr. Ajay at Tirur) | Not shown: Malayalam text only behind the switch; a doctor named only with consent — The visit-confirm chat comes when the Malayalam switch goes ON | Different on purpose (DD5, DD7) | — |
| 49 | WhatsApp chats › ‹ › buttons | Previous chat / Next chat (shown only when script runs; off at the ends; keyboard and swipe work without it) | Missing → added | 4679cd3 |
| 50 | WhatsApp chats › arrow keys | The row is a focusable region; arrow keys scroll it | Same | — |
| 51 | Tests, treatment and medicines › 4 tiles | Same | Same | — |
| 52 | Tests, treatment and medicines › "In selected areas." under home sample pickup | Same | Same | — |
| 53 | Weight care › heading, text, Book a weight check (prefilled), Start with the metabolic check | Same; second button → /metabolic-check.html (DD8) | Same | — |
| 54 | Weight care › call line "Call to book a weight check", results-vary line, 5-point list | Same | Same | — |
| 55 | Weight care › "Price: to add" | Not shown (blank rule); row in docs/data-to-confirm.md | Different on purpose (blank rule) | — |
| 56 | Weight care › "GLP-1 care, for those who qualify" box | Not shown | Different on purpose (DD6) | — |
| 57 | Kerala plate › drawing (half vegetables, quarter rice, quarter fish) | Built (#home-plate), demo drawing as inline SVG, labelled | Missing → added | 41fd3d8 |
| 58 | Kerala plate › heading, lead, 3-colour legend, "General guide. Your dietitian adjusts it for you." | Built, same words and the three-colour legend | Missing → added | 41fd3d8 |
| 59 | Programmes › heading, "No contract. Cancel any month. Pay at the clinic." | Same | Same | — |
| 60 | Programmes › 4 cards ₹300 / ₹700 / ₹1,200 / ₹1,800 with recommended length, "Most chosen" | Same | Same | — |
| 61 | Programmes › Book this programme, "Not sure which programme? Call us" | Same (→ /clinics.html; call line) | Same | — |
| 62 | Programmes › GLP-1 box "₹19,999 for one year" | Not shown | Different on purpose (DD6) | — |
| 63 | Meet your care team › Doctors heading, row, See all doctors | Built (#home-team): heading, "Doctors", See all doctors → /doctors.html. No cards while no doctor has consent: the "profiles are coming soon" line shows instead (DD7) — The whole section is absent while nobody has consent (no heading, buttons or "coming soon" line); built as before once someone has consent (same check as /doctors.html and /dietitians.html) | Missing → added | 45b3f75, 4df96eb |
| 64 | Meet your care team › Our dietitians heading, row, See all dietitians | Built: "Our dietitians", See all dietitians → /dietitians.html; same empty-state line while no dietitian has consent — The whole section is absent while nobody has consent (no heading, buttons or "coming soon" line); built as before once someone has consent (same check as /doctors.html and /dietitians.html) | Missing → added | 45b3f75, 4df96eb |
| 65 | Got a sugar report? › teaser with sample report | Not built | Different on purpose (DD3) | — |
| 66 | Patient quote › "HbA1c from 11 to 6 in one year." / "A patient from Vadakara, shared with consent." | Not on the page (Phase 2: a patient story needs proof of consent; an HbA1c outcome is a claim) — Kept off until consent or sign-off (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 67 | Patient quote › "Individual results may vary." | Not on the page (belongs to the quote) — Kept off until consent or sign-off (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 68 | Why we started SugarCARE › heading and text | Built (#home-why), demo words; the patient quote beside it is not built (see its row) | Missing → added | 45b3f75 |
| 69 | Why we started SugarCARE › Read our story | Built → /our-story.html | Missing → added | 45b3f75 |
| 70 | In the news › heading, Preventify note | Same | Same | — |
| 71 | In the news › 6 cards, links, dates, outlet names | 6 cards, same order and links | Same | — |
| 72 | In the news › 6 cards on a phone | All 6 are in the page; a phone shows the first 3 (Phase 3 design review) | Different on purpose (Phase 3 design review) | — |
| 73 | In the news › card summaries naming a person | "co-founder Nirmal N R" and "including Viren Shetty" are shortened to "co-founder" and "angel investors" (a named person needs consent) — Accepted as on purpose (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 74 | In the news › old-numbers note | "Each article shows us as we were on its date. February 2026 numbers (three clinics, 40,000 patients) were correct then." (claims-to-review row 57) | Different on purpose (DD13) | — |
| 75 | In the news › See all news coverage | Same (→ /in-the-news.html) | Same | — |
| 76 | From our doctors and dietitians › heading | "From the SugarCARE care team" (the posts carry no named author) — heading switches to the demo words by itself when every article is signed off by Dr. Rakesh and its reviewer has consented (src/lib/blog.ts) | Different on purpose (Phase 3 decision, 4 Dec) | — |
| 77 | From our doctors and dietitians › 4 article cards | 4 cards in the demo order (CKM, matta rice, HbA1c, Gulf parents) | Missing → added | 93e480f |
| 78 | From our doctors and dietitians › See all articles | Same | Same | — |
| 79 | Videos › heading and lead | Same | Same | — |
| 80 | Videos › podcast (wide), caption, "Malayalam · 28 min" | Same, but "— Dr. Rakesh K.R, CMO" is left out of the caption | Different on purpose (DD7) | — |
| 81 | Videos › 7 shorts | 7 shorts, same titles and order; each plays after a tap | Same | — |
| 82 | Videos › play in page vs "open in a new tab" | Plays in the page (youtube-nocookie) after a tap, "Open on YouTube" link under it | Different on purpose (DD10) | — |
| 83 | Videos › ‹ › buttons | Previous videos / Next videos under the row (script; off at the ends; arrow keys too) | Missing → added | 4679cd3 |
| 84 | Videos › arrow keys on the row | Focusable region; arrow keys scroll it | Same | — |
| 85 | Videos › More videos on YouTube; "Videos play from YouTube only when you tap them." | Same | Same | — |
| 86 | Questions › 11 FAQs, same words and order | Same (11); also in FAQPage JSON-LD | Same | — |

## Metabolic Health Check (/metabolic-check.html)

| # | Demo (page › section › item) | Site now (page + what shows) | Status | Fix commit |
|---|---|---|---|---|
| 87 | Heading, lead, box (tests, ₹1,799, ₹3,999, 3 ticks, Book on WhatsApp, Call) | Same | Same | — |
| 88 | "Next step for some people" → GLP-1 | Not shown | Different on purpose (DD6) | — |
| 89 | How it works (4 steps) | Same | Same | — |
| 90 | Why these tests matter (3 videos) | Same 3 videos, play after a tap | Same | — |
| 91 | Why these tests matter › ‹ › buttons | Previous videos / Next videos under the row | Missing → added | 6901554 |
| 92 | Questions (3 FAQs) | Same | Same | — |
| 93 | "Prices as on 28 November 2026." and Back to home | Same | Same | — |

## Our story (/our-story.html)

| # | Demo (page › section › item) | Site now (page + what shows) | Status | Fix commit |
|---|---|---|---|---|
| 94 | Heading and lead | Same | Same | — |
| 95 | 4 cards (Clinic-in-Clinic, Care between visits, DM Pro, 60,000+) | Same, under a "How we work" heading (claims rows 50–53) | Same | — |
| 96 | Follow our company on LinkedIn | Same | Same | — |
| 97 | Backed by › PedalStart logo link | Same (pedalstart.png, link, "pedalstart.com") | Same | — |
| 98 | Backed by › lead sentence | Demo: "People and partners who believe small-town Kerala deserves better diabetes care." Site: "Partners who believe…" (people only with consent) | Different on purpose (DD7) | — |
| 99 | Backed by › Viren Shetty card | Not shown: src/content/backers consent is OFF — Kept off until consent or sign-off (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 100 | Backed by › 3 founder cards (Supertails, Agrizy, Cautio — "names to add") | Not shown: consent OFF and the names are blank — Kept off until consent or sign-off (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 101 | Backed by › "Our backers are investors and advisers. They do not endorse any treatment." | Same | Same | — |
| 102 | In the news strip (6 cards, note, See all) | Same as the home strip | Same | — |
| 103 | Investors and partners › form (name, email or phone, message, Send) | No form. In its place: "Would you like to invest in SugarCARE, or work with us as a partner? We would like to hear from you." and a Contact us button (→ /contact.html) | Different on purpose (DD4) | — |

## In the news (/in-the-news.html)

| # | Demo (page › section › item) | Site now (page + what shows) | Status | Fix commit |
|---|---|---|---|---|
| 104 | 11 items, links, dates, outlets | 11 items | Same | — |
| 105 | Newest first | Sorted by date; the two 10 Feb items come above the 9 Feb ones (the demo listed them lower) | Same | — |
| 106 | Old-numbers box | Same words as the home note (row 57) | Different on purpose (DD13) | — |
| 107 | Journalist line (email, 799 4884 799), Read our story · About us | Same | Same | — |
| 108 | "Coverage found on 30 Nov 2026" / last updated | "Last updated 30 November 2026" | Same | — |

## Blog (/blog.html and posts)

| # | Demo (page › section › item) | Site now (page + what shows) | Status | Fix commit |
|---|---|---|---|---|
| 109 | Blog list › heading and lead | "Articles from our care team"; lead says "Health articles in plain words from the SugarCARE care team" (the demo says doctors and dietitians write and a doctor reviews each one — no record yet) — Kept off until consent or sign-off (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 110 | Blog list › 4 post cards | 4 cards, demo order | Missing → added | 93e480f |
| 111 | Post 1 › CKM ("Diabetes, BP and kidneys…") | Same text | Same | — |
| 112 | Post 2 › matta rice: intro, "What our dietitians suggest" list, closing line | /blog/matta-rice.html, demo words, no photo | Missing → added | 93e480f |
| 113 | Post 2 › matta rice photo and credit ("Photo: Athul Santhosh, Pexels") | Not built. The photo (food/fish-curry-veg.jpg) is under food/*, banned until the licence is confirmed — article has no picture — Kept out until the photo is cleared (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 114 | Post 3 › HbA1c: intro, target sentence, "What is the HbA1c test?" video | /blog/hba1c.html with the click-to-play video (nothing loads before a tap); no "Upload your report" line (DD3); no readings (see next row) | Missing → added | 93e480f |
| 115 | Post 3 › HbA1c "How it is usually read" heading and the 3 readings (5.7%, 6.4%, 6.5%) | Built: "How it is usually read" and the 3 lines "Below 5.7% — usual range", "5.7% to 6.4% — higher than usual (prediabetes range)", "6.5% or above — in the diabetes range", between the intro and the target sentence. The "no % figures" rule is relaxed for these exact strings, in this post only. Claims rows: Dr. Rakesh (approved: false) | Missing → added | c3952c0 |
| 116 | Post 4 › Gulf parents | Same text (links to the clinic list moved into a row) | Same | — |
| 117 | Posts › "Written by / Medically reviewed by" | "Written by SugarCARE care team"; the reviewer line is hidden until someone is named (blank rule; data-to-confirm) | Different on purpose (blank rule) | — |
| 118 | Posts › disclaimer line + Medical disclaimer link | Same | Same | — |
| 119 | Posts › Book a visit | Booking strip at the foot of every page | Same | — |

## Doctors and dietitians

| # | Demo (page › section › item) | Site now (page + what shows) | Status | Fix commit |
|---|---|---|---|---|
| 120 | Doctors list (11 cards, "Meet our dietitians", "Need help choosing? Call…") | Consent OFF for all: the page shows "Our doctors’ profiles are coming soon. Call 799 4884 799…" and buttons | Different on purpose (DD7) | — |
| 121 | Dietitians list | Same kind of page | Different on purpose (DD7) | — |
| 122 | Doctor page › Qualifications, Sees patients at, Call + WhatsApp, About, Conditions cared for, "no ratings" line | Built per person once consent is ON (checked in a preview build); degrees only once confirmed | Different on purpose (DD7) | — |
| 123 | Doctor page › Registration no., "This week", Languages | "Timings" replaces "This week"; Registration no. and Languages appear only when filled (blank rule) | Different on purpose (DD7, blank rule) | — |
| 124 | Doctor page (Dr. Rakesh) › Videos (podcast) | Not built: his page exists only with his consent ON (it is OFF); the video is on the home page and Metabolic Health Check already | Different on purpose (DD7) | — |
| 125 | Doctor page (Dr. Rakesh) › "Articles reviewed by Dr. Rakesh K R" | Not built: no post has a recorded reviewer — Kept off until consent or sign-off (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 126 | Dietitian page (Qualifications, Works at, Days, Languages, Call + WhatsApp, About, Helps with, no-ratings line) | Built per person once consent is ON | Different on purpose (DD7) | — |

## About, Contact, Pricing

| # | Demo (page › section › item) | Site now (page + what shows) | Status | Fix commit |
|---|---|---|---|---|
| 127 | About › who we are, team, Preventify, links | Same text, minus "Our clinical work is led by Dr. Rakesh KR, Co-Founder and CMO" (a named doctor, consent OFF) | Different on purpose (DD7) | — |
| 128 | About › Backed by PedalStart, Viren Shetty, founders of Supertails, Agrizy, Cautio | PedalStart only (same consent rule as the Our story cards) — Kept off until consent or sign-off (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 129 | Contact › company, phone, WhatsApp, email, social links, clinics, grievance link | Same | Same | — |
| 130 | Contact › Registered office and Support hours ("to add") | Not shown (blank rule); the call-line hours are shown instead | Different on purpose (blank rule) | — |
| 131 | Pricing › 4 programmes with ₹ and length, labs and medicines charged separately | Same, plus the Metabolic Health Check price | Same | — |
| 132 | Pricing › consultation fee outside a programme ("to add") | Not shown (blank rule) | Different on purpose (blank rule) | — |

## Legal and help (each with DRAFT label and Last updated)

| # | Demo (page › section › item) | Site now (page + what shows) | Status | Fix commit |
|---|---|---|---|---|
| 133 | Terms of use | Draft label + date; "Courts at ___" line hidden while empty | Same | — |
| 134 | Privacy policy | Rewritten for no forms, no uploads, tracking switch (claims rows 73–76, 93) | Different on purpose (DD3, DD9) | — |
| 135 | Cookie policy | Rewritten for the tracking switch; no Ads (claims rows 83–92) | Different on purpose (DD9) | — |
| 136 | Cancellation and refunds | Draft + date; the four "to add" values hidden while empty | Same | — |
| 137 | Shipping and delivery | Draft + date; areas, time, charges hidden while empty | Same | — |
| 138 | Medical disclaimer | Same, minus "Patient stories are real and shared with consent" (no patient stories) | Same | — |
| 139 | Online consultation terms | No page and no footer link (Navaneeth, 4 Dec: "/online-consult.html is not a page"). The demo has the page text. Needs a decision: build it as a page, or keep it out — Kept out; goes in the lawyer pack (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 140 | How we use AI | Same, without the "Check your report" line | Different on purpose (DD3) | — |
| 141 | Grievance officer | Draft + date; name, email, phone, address hidden while empty | Same | — |
| 142 | Accessibility | Same, without "Available in English and Malayalam" (switch OFF) | Different on purpose (DD5) | — |
| 143 | Sitemap page | Lists every built page; no DRAFT label and no Last updated line (the demo puts both on it) — Accepted as on purpose (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 144 | Footer "Cookie settings" link reopens the banner | Only when the tracking switch is ON (OFF: no banner, no link) — Accepted as on purpose (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |

## Footer

| # | Demo (page › section › item) | Site now (page + what shows) | Status | Fix commit |
|---|---|---|---|---|
| 145 | Brand line, 799 4884 799, WhatsApp 92920 25379, email, 5 social icons | Same; phone, WhatsApp and email are links | Same | — |
| 146 | Care column | Our doctors, Our dietitians, Metabolic Health Check, What we treat, Weight care, Programmes, Pricing, Clinics, Blog; the site adds "Weight care" and "Online consultation" (pages the demo footer does not link; src/data/nav.ts) | Different on purpose (Phase 2–3 nav decisions) | — |
| 147 | Per-page draft labels ("Sample article — doctor review needed", "Sample — details from DM Pro", …) | Not shown. design-source/README says to ignore anything marked DRAFT or sample; the legal pages carry their own Draft notice | Different on purpose (house rule) | — |
| 148 | Care column › GLP-1 care | Not shown | Different on purpose (DD6) | — |
| 149 | Care column › Check your report | Not shown | Different on purpose (DD3) | — |
| 150 | Company column (About us, Our story, In the news, Contact us, Grievance officer) | Same | Same | — |
| 151 | Legal column › Terms, Privacy, Cookie policy, Refunds, Shipping, Medical disclaimer, How we use AI, Accessibility, Sitemap | Same | Same | — |
| 152 | Legal column › Online consultation terms | Not in the footer (no page — see the row above) — Kept out; goes in the lawyer pack (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 153 | © line, "SugarCARE is a brand of HomoRx Healthtech Private Limited." | Same | Same | — |
| 154 | CIN / GSTIN / Registered office / Pharmacy drug licence lines | Each shown only when its value is filled; all empty today (data-to-confirm) | Different on purpose (blank rule) | — |
| 155 | "Design demo with sample content…" line | Not shown | Different on purpose (DD11) | — |
| 156 | "This website gives general information and is not a substitute for a doctor’s advice." | Same | Same | — |

## Cookie banner (test build with tracking ON)

| # | Demo (page › section › item) | Site now (page + what shows) | Status | Fix commit |
|---|---|---|---|---|
| 157 | "We use cookies" heading and text | Heading same; text reworded (no ads); waits for the lawyer | Different on purpose (DD9) | — |
| 158 | Options: Needed (always on), Measuring visits, Ads (Meta, Google); Accept all / Reject / Choose | Accept and Reject only, no Choose panel and no ticks; no Ads | Different on purpose (DD9) | — |

## GLP-1 care (test build with the switch ON)

| # | Demo (page › section › item) | Site now (page + what shows) | Status | Fix commit |
|---|---|---|---|---|
| 159 | Draft label "not yet reviewed by our lawyer or Dr. Rakesh" | Same | Same | — |
| 160 | Heading, lead, "Not everyone qualifies. Individual results may vary." | Same (lead worded "work well", claims row 106) | Same | — |
| 161 | Buttons "Check if you may qualify" + Call 799 4884 799 | Call + "WhatsApp us"; no first-check button — Kept out; goes in the lawyer pack (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 162 | "Not one prescription. A year of care." and the 4 figures (7 · 12 · 13 · Monthly) | Same | Same | — |
| 163 | "Check if you may qualify" › 3 steps (about you with BMI, your health, safety), 4 result screens, privacy line | Not built. The page says "We do not collect your details on this page" and offers Call and WhatsApp — Kept out; goes in the lawyer pack (Jithin, 6 Dec 2026) | Different on purpose (DD14) | — |
| 164 | "Check if you may qualify" › Ask for a call back form | Not built | Different on purpose (DD4) | — |
| 165 | How it works (3 steps: ₹1,799 · ₹3,499 · ₹19,999) and the diet-and-exercise note | Same | Same | — |
| 166 | Your year, visit by visit (table of 7 rows) | Same | Same | — |
| 167 | Included / Not included, "No GST on care. Prices as on 30 November 2026." | Same (date sits with "Prices as on…" line) | Same | — |
| 168 | Who should not take a GLP-1 medicine (5 items) | Same | Same | — |
| 169 | 11 FAQs | 12 FAQs ("Is this injection for everyone?" added; several answers reworded: claims rows 105–118) | Different on purpose (DD13) | — |
| 170 | Medical disclaimer · Back to home line | Same | Same | — |
