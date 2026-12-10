# Clinic card photos (UI-POLISH item 5, switch `uiPolish`)

`placeholder.webp` — drawn for this site (10 Dec 2026): plain lavender `#F3F0FA` with a 1.5 px line building
in brand purple `#4A2FA0`, made locally with `sharp` from an SVG. No stock photo, no person, no logo, no text,
no licence needed. It is shown on every clinic card (with `alt=""`) until that clinic's real photo exists.

Real photos (no code change): put `public/images/clinics/<clinic-slug>.webp` — 16:9, about 800 × 450 — and the
card uses it with the alt "SugarCARE <Clinic> clinic". Slugs: areekode, calicut, chemmad, edappal, kanjirathani,
kondotty, padinjarangadi, punnayurkulam, tirur. (online-consultation has no photo: a video icon.)
A live build with the switch ON fails while any of those nine files is missing (`clinic photo missing: <slug>`).
Record each real photo here: file, who took it, date, consent for any person in it.
