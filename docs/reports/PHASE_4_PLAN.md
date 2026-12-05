# Phase 4 plan — review fixes, consent, cookie policy, videos, switches

Date: 5 December 2026. Base: `main` at `da4b4e5` (tags phase-0-done, phase-2-done, phase-3-done present).
Branch: this cloud session is tied to the auto-named branch `claude/confident-tesla-9l92gf` (= main at start);
work happens there and is pushed there. No `phase-4-consent` branch is created (the prompt's own rule for a session
tied to a `claude/*` branch).

**The brief stops at Task 4.1 item 10** ("Data: Nirmal's title "Co-founder and CEO";"). The tasks for the consent banner,
cookie policy, tap hooks, videos, the `tracking` switch, the Malayalam scaffold and the GLP-1 page are not in it.
This plan covers 4.0 and 4.1; the rest is asked for before any of it is built.

## Order
| # | Task | Acceptance | Test | Files |
|---|---|---|---|---|
| 4.0a | Cloud Chrome path | `CHROME_PATH` → `launchOptions.executablePath`; without it nothing changes | base suite runs | playwright.config.ts |
| 4.0b | Base suite | table recorded before any change | — | PHASE_4_PROGRESS.md |
| 4.0c | Email wraps (320) | every email link wraps in its column (`overflow-wrap: anywhere`) | mobile.spec: no sideways scroll on every page with an email at 320/360/390 | base.css, mobile.spec.ts |
| 4.1.1 | Phone headings | ≤600px: h1 34–36px, h2 26–28px | content-pages: Contact, Privacy, a post, Our story at 390 | base.css |
| 4.1.2 | Dated news note | new words, normal weight, amber, label NOTE; home, Our story, In the news | text + weight + allow-list | copy.ts, Notice |
| 4.1.3 | Home news strip | 3 at ≤600px + See all; 6 at 1440 | home.spec 390 / 1440 | NewsStrip |
| 4.1.4 | Hero alignment 1440 | breadcrumb, h1, intro start at the logo's left edge; one container | layout spec on every page with a hero | base.css |
| 4.1.5 | Backed by | PedalStart tile 320–400px, left; new subtitle when no person shown | content-pages | our-story, copy.ts |
| 4.1.6 | Home blog cards | "Read article" + arrow inside the card link | home.spec | PostCard |
| 4.1.7 | Phone menu | secondary list (Our doctors, Pricing, Our story, Blog, Contact us), 44px rows, lighter | header test | Header, nav.ts |
| 4.1.8 | Social + icon call button | 44×44 + names ("SugarCARE on YouTube…", "Call 799 4884 799") | test incl. 844×390 | Footer, Header |
| 4.1.9 | Footer | Online consultation moves Legal → Care | test | nav.ts |
| 4.1.10 | Data | Nirmal's title "Co-founder and CEO" | unit / data check | content/team |

Checkpoint after 4.1: full suite vs base (only new failures count), screenshots, UX / a11y / design passes on changed
screens, one review sub-agent, report. Push after each task to the session branch (never force, never main).

## Rules kept
No `npm run urlmap`. No PUBLIC_SITE_LIVE=true. Break-once only in a /tmp worktree, removed after. No tracking script, ID or key.
