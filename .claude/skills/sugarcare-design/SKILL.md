---
name: sugarcare-design
description: "The SugarCARE / HomoRx design system. Use for EVERY visual or textual artifact produced for SugarCARE Clinics or HomoRx Healthtech — web UI, app screens, prototypes, landing pages, HTML, React, patient handouts, prescriptions, invoices, lab reports, diet and exercise worksheets, PDFs, Word documents, slide decks, spreadsheets, charts and diagrams. Load this BEFORE choosing any colour, typeface, spacing or component, and never fall back to a generic or default visual style. Tokens: purple 4A2FA0 (structure), orange E86A1A (wordmark + signature rule only), ink 1A0E50; Plus Jakarta Sans + Noto Sans Malayalam; white-dominant with brand colour at roughly 10 percent; 2.5px orange rule as the signature element; full light and dark themes; A4 print-safe. Bundles the logo asset and a Word/.docx production recipe with font embedding."
---

# SugarCARE Design System

**Brand:** SugarCARE Clinics / HomoRx Healthtech Private Limited, Kerala
**Ground truth:** `references/lab-module-v1.css` — the shipped DM Pro Laboratory Module stylesheet. It is the canonical implementation. When this document and that file disagree, the file wins. House size rules (14px text, 44px tap targets, amber warnings) win over the CSS file.

---

## 0. Read this first

This skill replaces the default visual judgement. Do not produce a "clean modern" or "professional" default and then tint it with brand colours — that is the failure mode this system exists to prevent. Start from these tokens and components.

**Before writing any code or generating any document:**

1. Copy the token block from `references/tokens-light.css` verbatim. Do not retype values from memory, do not invent intermediate shades.
2. Identify which artifact type you are making (§7) and use its established pattern.
3. Run the self-check in §9 before delivering.

**Never do these:**
- Emoji as iconography. Ever. Use inline SVG line icons at 1.5px stroke, or the approved flat-purple silhouette style.
- Gradients of any kind, including purple-to-orange.
- Orange as a background fill or a large block.
- Coloured body text.
- Brand colour above ~20% of any surface.
- Preventify blue (`#2e3b97`) anywhere inside SugarCARE work.
- Inter, Poppins or Roboto for Latin. Manjari or AnjaliOldLipi for Malayalam.
- Heavy or stacked shadows. Depth comes from the surface ladder and borders.

---

## 1. The one rule

**White-dominant. Brand colour is an accent, not a fill.** Purple and orange together cover about **10%** of any surface; 20% is a hard ceiling.

- **Purple carries structure** — table headers, section markers, headings, primary actions.
- **Orange is the rarest colour** — the wordmark, the 2.5px signature rule, and high-value CTAs. Nothing else.
- Everything else is white or near-white with deep-purple ink.

---

## 2. Tokens

Full block in `references/tokens-light.css` (light) and `references/lab-module-v1.css` §1b (dark). The structure matters as much as the values:

**Brand is split by role.** `--sc-purple` is the FILL that carries white text; `--brand-fg` is the INK used for text, icons and borders. Identical in light mode, they diverge in dark — a fill bright enough for white text is unreadable as text itself. Always pick by role, never by colour.

**Surface ladder, not shadows.** `--surface-0` app canvas → `--surface-1` grouping section → `--surface-2` card → `--surface-3` data row → floating. Depth comes from these steps plus `--sc-border`, with feather-light `--sh-1/2/3` only.

**Semantic status is one colour per state.** purple = active workflow · amber = waiting or action needed · green = ready, done, positive · red = urgent, critical, overdue · blue = informational or collected · grey = inactive or historical. Each has matched `-fg`, `-bg`, `-dot` and `-edge` tokens. Orange is deliberately absent from this scale.

**Tints are surfaces, never fills.** 3–8% in light, 8–11% in dark, each with a matching edge token, so a tinted card still reads white-dominant.

**Accessibility values are deliberate, not approximations.** `--accent-ink` (`#B4500C`) exists because brand orange measures 2.9:1 on the orange tint. `--sc-faint` (`#6E668C`) exists because the baseline muted grey failed AA at 11–12px. `.btn-accent` uses deep-purple ink on orange because white-on-orange measures 3.23:1. Do not "simplify" these back to the brand values.

Geometry: `--r-sm` 8 · `--r-md` 12 · `--r-lg` 16 · `--r-xl` 20 · `--r-pill` 999.

---

## 3. Typography

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Noto+Sans+Malayalam:wght@400;500;600;700&display=swap" rel="stylesheet">
```

- **Latin and all numerals:** Plus Jakarta Sans. Headings 700–800, `letter-spacing: -0.015em`. Numerals stay Plus Jakarta Sans even inside Malayalam text.
- **Malayalam:** Noto Sans Malayalam, line-height **1.7**. Wrap in `lang="ml"` or `.ml`.
- **Monospace:** `--font-mono` for IDs, accession numbers, invoice numbers, references.
- Tabular figures (`font-variant-numeric: tabular-nums`) on any aligned numeric column.

**Malayalam needs its own display scale.** Its larger x-height and looping descenders mean Latin display sizes wrap badly and read as shouting. Where a mobile or patient-facing surface uses a Latin display scale of 32/26/21, Malayalam uses 26/22/19.

**Eyebrow labels** — the recurring small-caps device: 12px minimum on screen (A4 documents keep 9–11px), weight 800, `letter-spacing: 0.09–0.13em`, uppercase, in `--brand-fg` or `--sc-faint`. Used for section titles, document field keys and taglines.

### The wordmark

```html
<span class="sc-brand">Sugar<span>CARE</span></span>
```
```css
.sc-brand { color: var(--sc-ink); font-weight: 800; letter-spacing: -0.02em; }
.sc-brand > span { color: var(--sc-orange); }
```

"Sugar" title-case in ink, "CARE" upper-case in brand orange, no space. This is the one place orange is *required* and it does not count against the colour budget. The wordmark keeps exact `#E86A1A` even where `--accent-ink` would otherwise apply — logotypes are exempt from the contrast rule. Never separate "SugarCARE" from "Clinics". Stays Latin even on Malayalam surfaces.

### The logo asset

The two-run wordmark above is the **fallback**, for places an image cannot go — a
plain-text email, a CSV header, a terminal. Everywhere an image is possible, use the
real asset:

| File | Use |
|---|---|
| `references/sugarcare-logo.svg` | HTML, web UI, anything vector. 1683x406, transparent. |
| `references/sugarcare-logo.png` | `.docx`, `.pptx`, `.xlsx`. 3x raster, transparent, 5049x1218. |

The asset is a full lockup reading **SugarCARE Clinics**, with the cross-in-circle
counter forming the C.

- **Never redraw or re-typeset it.** The logotype is a custom italic and matches no
  weight of Plus Jakarta Sans.
- **Never set the word "Clinics" beside it** — it is already in the mark, and a
  second one reads as a duplication error.
- **Minimum height** 44px on screen, 11mm in print. Below that the cross counter
  fills in.
- **Clear space** of at least the cap-height of the S on all four sides.
- Place it top-left on the first page of any document, with the legal entity line
  (`HOMORX HEALTHTECH PVT LTD - KERALA`) beneath it as an eyebrow label in
  `--sc-faint`.

**Known token divergence — unresolved.** The supplied logo uses `#512480` purple and
`#F36F21` orange; the system tokens are `#4A2FA0` and `#E86A1A`. Logotypes are exempt
from the token rule, so the asset ships as-is and the surrounding surface keeps the
tokens — but the two sit close enough on a page to read as an inconsistency rather
than a deliberate exemption. Either reissue the logo on the tokens, or record
`#512480`/`#F36F21` as sanctioned logotype-only values. Until that is decided, do not
"fix" it in either direction inside an individual artifact.

---

## 4. The signature element

```css
.sc-rule       { border: 0; border-top: 2.5px solid var(--sc-orange); margin: 20px 0; }
.sc-rule-short { border: 0; border-top: 2.5px solid var(--sc-orange); width: 44px; margin: 0 0 14px; }
```

2.5px, never thinner, never omitted between major sections, never decorative. The short 44px variant marks a section start. This is the most recognisable mark in the system — if an artifact has no orange rule, it is not on brand.

---

## 5. Components

All implemented in `references/lab-module-v1.css`. Read the relevant section before building anything similar.

| Need | Section | Class |
|---|---|---|
| Buttons, groups | 5 | `.btn` + `-primary/-accent/-ghost/-quiet/-soft/-danger`, `.btn-group` |
| Cards | 6 | `.card`, `.card-pad`, `.card-head` |
| KPI tiles | 7 | `.stat-tile` |
| Status chips | 8 | `.chip` + status tokens |
| Forms | 10 | `.field`, `.input` |
| Tables | 12 | purple header, alternating `--sc-row-alt` |
| List rows | 13 | `.list-row` |
| Timeline | 15 | `.timeline` |
| Wizard / stepper | 18 | `.wizard` |
| A4 documents | 23 | `.paper`, `.doc-*` |
| Placeholders | 24 | `.future` |
| Empty states | 25 | `.empty` |
| Toast, modal, drawer | 26–28 | — |
| Print | 32 | `@media print` |

**Buttons** are min 44px tall, `--r-sm`, 14px/700, 16px icons. `.btn-lg` 48px for primary mobile actions. Disabled is `opacity: .45; pointer-events: none` — never a washed-out fill, which reads as broken.

**Chips** are 14px minimum (dense data tables may go to 13px, nothing smaller).

**Text size on screen:** body, helper, meta and control text are 14px minimum. Eyebrow / small-caps labels, badges and table header cells are 12px minimum. Dense data tables may use 13px (body cells in `table.tbl` stay 13.5px). A4 documents (`.paper`, `.doc-*`) keep print sizes.

Tap targets 44px minimum on phone.

Warnings use amber; orange only for the wordmark and signature rule.

**Focus** is always visible: `2px solid var(--brand-fg)`, `outline-offset: 2px`.

---

## 6. Iconography and imagery

- **Line icons:** inline SVG, 1.5px stroke, `currentColor`, 16px in buttons, 24px in lists, 32px as an anchor. Lucide is the reference set. Never an icon font, never emoji.
- **Figures:** flat single-colour `#4A2FA0` silhouettes, transparent PNG or SVG, consistent character across a set, no religious markers, loose kurta and trousers. Nine approved exercise figures exist as `EX-v1`.
- **No AI-generated faces, ever.** Real consented photography or initial-based avatars only. Kerala audiences notice, and the credibility cost is permanent.
- **No fear imagery** — no amputations, dialysis, or complications. No imagery of poverty. Religion-neutral.
- AI-generated *food* photography is acceptable; faces are the prohibition. AI renders drift `#4A2FA0` toward magenta — specify the hex plus a descriptive analogy ("deep iris petal, not magenta orchid").

---

## 7. Artifact patterns

**Clinical and financial documents** (invoice, prescription, lab report, receipt) — use §23. `.paper` is 794×1123px (A4 at 96dpi), 46×52px padding, 12.5px base. Structure: `.doc-head` with logo tile, wordmark, uppercase tagline and address, `.doc-meta` right-aligned with document type and mono number → `.sc-rule` → `.doc-grid` 4-column key/value block → `.doc-sec-title` eyebrow → `table.doc-tbl` → totals with a second `.sc-rule` above the net figure → `.doc-foot` pinned with signatory block. See `references/invoice-exemplar.html` for a complete working example.

**Application UI** — 244px sidebar, 62px topbar, optional 296px context rail. Canvas is `--surface-0`, cards are `--surface-2`.

**Patient-facing surfaces** — Malayalam-first. Never Malayalam and English in one visible state; bilingual uses a toggle, not inline mixing. The wordmark is the only permitted Latin exception.

**Word documents, PDFs, slides, spreadsheets** — carry the same tokens across. Purple table headers with white text, `#F8F7FB` alternating rows, the 2.5px orange rule between sections, Plus Jakarta Sans, ink `#1A0E50` body text, eyebrow labels in small caps. A deck or a spreadsheet is as much a brand surface as a web page. For `.docx` specifically, follow §7.1 — it is the weakest surface in this system and fails in four specific ways.

### 7.1 Word documents (.docx)

Unlike HTML, a `.docx` cannot fall back, cannot load a webfont, and silently
substitutes anything it does not find. An unbranded-looking Word file is almost
always one of the four failures below, not a layout problem. Fix these before
touching layout.

**1. The font is named but not embedded.** Naming `Plus Jakarta Sans` in a run does
nothing on a machine that lacks it — Word substitutes, and on most Windows installs
it substitutes a *serif*. The document then reads as a legal draft. Every `.docx`
leaving this system MUST embed the four faces (Regular, Bold, Italic, BoldItalic).

Embedding is a post-processing step; `docx` (npm) cannot do it. Run
`references/embed_fonts.py` over the generated file:

```bash
node build.js                                   # produces out.docx
python references/embed_fonts.py out.docx final.docx
python /mnt/skills/public/docx/scripts/office/validate.py final.docx
```

The script obfuscates each TTF (first 32 bytes XORed with the embedding GUID), writes
`word/fontTable.xml`, its `.rels`, the `[Content_Types].xml` entries, and
`<w:embedTrueTypeFonts/>` in `word/settings.xml`. That last element sits in a strict
schema sequence — it must go **after** `<w:displayBackgroundShape/>` and **before**
`<w:defaultTabStop>`. Inserting it at the top of `<w:settings>` produces a file Word
refuses to open. The script handles this; do not hand-edit. Font source:
`https://github.com/tokotype/PlusJakartaSans` (OFL), `fonts/ttf/`.

**2. A global fixed line height clips images.** Setting
`paragraph: { spacing: { line: 300 } }` in the document default styles makes every
line 15pt — including the line an `ImageRun` sits on. The image is drawn upward from
that baseline and everything above the page top is clipped, so a full-page graphic
renders as a thin sliver. Set line spacing **per paragraph**, never in
`styles.default.document.paragraph`.

**3. `ImageRun` dimensions are pixels at 96dpi, not points.** A4 usable width with
54pt side margins is 487pt = **649px**. Passing `487` yields an image at 75% size.
Convert: `px = pt * 96 / 72`.

**4. Empty runs become tofu boxes.** `new TextRun({ text: '', size: 2 })` inside a
bordered paragraph or table cell renders as a box glyph in Word. Use a single space
in the paragraph colour instead:
`new TextRun({ text: ' ', font: FONT, size: 6, color: 'FFFFFF' })`.

**Rules that hold:**

- **The signature rule** is a paragraph bottom border, `size: 15` (eighths of a point,
  ~2.5px), colour `E86A1A`, on a paragraph containing one white space run. Never a
  table, never underscores, never a picture.
- **The short 44px variant does not survive Word.** Narrow bordered tables and
  right-indented paragraph borders render inconsistently across Word, LibreOffice and
  Google Docs. In `.docx`, use the full-width rule **above** each major heading
  instead. This is the one place the system deliberately diverges from §4.
- **Tables** need `columnWidths` on the table AND `width` on every cell, both
  `WidthType.DXA`, summing to the table width — percentages break in Google Docs.
  Header row: `ShadingType.CLEAR` fill `4A2FA0`, white 800-weight uppercase text at
  ~8pt with `characterSpacing: 22`. Body rows alternate `F8F7FB`. Cell borders
  `E7E4F0` at `size: 4`. Set `tableHeader: true` on the header row, `cantSplit: true`
  on body rows.
- **Never `ShadingType.SOLID`** — it renders black.
- **The wordmark is three runs**, not one: `Sugar` (bold, `1A0E50`), `CARE` (bold,
  `E86A1A`), then the rest. This applies inside eyebrow labels, bullets and table
  cells too — a single-run "SugarCARE" anywhere in the file is a defect.
- **Eyebrow labels:** 8pt, bold, `characterSpacing: 26`, uppercase, `4A2FA0`.
- **Callouts** replace the filled band used in web layouts: `F8F7FB` fill, `E7E4F0`
  border, `18`-size `4A2FA0` left border. Orange never becomes a fill in a document
  any more than on screen.
- **Bullets** need a `numbering` config with `LevelFormat.BULLET` and the marker run
  coloured `4A2FA0`. Never type the bullet character into the text.
- **Never `\n`** — one `Paragraph` per line.
- **Page breaks:** `pageBreakBefore: true` on the following paragraph. A standalone
  `PageBreak` paragraph before a full-page image interacts badly with image sizing.
- **The logo** goes in the masthead at `transformation: { width: 215, height: 52 }`
  (preserve the 4.14:1 ratio) — about 11.5mm tall, the print minimum with margin.

**Verify before delivering.** Every failure above is invisible in the source and
obvious in the output, so rendering is not optional:

```bash
python /mnt/skills/public/docx/scripts/office/soffice.py --headless --convert-to pdf final.docx
pdftoppm -jpeg -r 70 final.pdf page
```

Then look at every page. Is the body text sans-serif? Is there a visible orange rule
between sections? Are images full column width and uncropped? Any tofu boxes? Is
`CARE` orange everywhere it appears?

### 7.2 Why HTML outperforms DOCX here, and what to do about it

HTML gets webfonts, real CSS borders, flexbox and SVG icons — this system maps onto it
almost directly. Word has none of that. So for anything where layout carries meaning —
a process diagram, a timeline, a card grid — **build it in HTML, render it to PNG at
2x device scale, and place that PNG in the document.** Do not rebuild a card grid out
of Word tables. `.docx` is for prose, tables and headings; everything visual arrives
as an image.

```bash
python3 - <<'EOF'
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1240, 'height': 1754}, device_scale_factor=2)
    pg.goto('file:///path/to/graphic.html'); pg.wait_for_timeout(500)
    pg.locator('.page').screenshot(path='graphic.png')
    b.close()
EOF
```

---

## 8. Print

```css
@media print {
  @page { size: A4; margin: 12mm; }
  body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sidebar, .topbar, .doc-toolbar, .act-rail, .no-print { display: none !important; }
  .paper { width: 100%; min-height: auto; box-shadow: none !important; padding: 0; page-break-after: always; }
  table { page-break-inside: auto; }
  tr, .card, .doc-grid, .doc-foot { page-break-inside: avoid; }
  thead { display: table-header-group; }
  h2, h3, .doc-sec-title { page-break-after: avoid; }
}
```

A signed clinical record must never split a row or a section across pages. Background tints below ~9% are invisible in print — use ≥9% for colour-coded sections on paper.

---

## 9. Self-check before delivering

1. Are the tokens copied from the reference file, not retyped from memory?
2. Is the surface white-dominant, brand colour ≤10% (20% ceiling)?
3. Every brand mention rendered **Sugar** (ink) + **CARE** (orange), no space, CARE uppercase?
4. Orange only on the wordmark, the rule, and rare high-value CTAs — never a fill or a background?
5. Is there a 2.5px orange rule between major sections?
6. Zero emoji? Icons inline SVG at 1.5px stroke?
7. Body text `#1A0E50`, secondary `#5C5478`, fine print `#6E668C`?
8. Malayalam wrapped for Noto Sans Malayalam at line-height 1.7, with its own display scale?
9. Numerals in Plus Jakarta Sans, tabular where aligned?
10. Depth from the surface ladder and borders, not stacked shadows?
11. Status colours from the semantic scale, one colour per state?
12. Focus visible? Contrast checked using `--accent-ink` and `--sc-faint` where required?
13. If printable: page-break rules, repeating table headers, colours forced to print?
14. Works at 375px and on A4?
15. Logo placed from `references/`, never redrawn, never with a second "Clinics"?
16. If `.docx`: fonts embedded, output rendered to PDF and every page looked at?

---

## 10. Bundled references

| File | What it is |
|---|---|
| `references/lab-module-v1.css` | The full shipped stylesheet, 32 sections, light + dark. Canonical. |
| `references/tokens-light.css` | The token block alone, for copying into a new artifact. |
| `references/invoice-exemplar.html` | A complete A4 clinical/financial document. Copy this structure for any prescription, report or receipt. |
| `references/sugarcare-logo.svg` | The logo lockup, vector. HTML and any vector surface. |
| `references/sugarcare-logo.png` | The same lockup at 3x with transparency, for `.docx`, `.pptx`, `.xlsx`. |
| `references/embed_fonts.py` | Embeds the four Plus Jakarta Sans faces into a generated `.docx`. Run on every Word deliverable. |
| `references/docx-exemplar.js` | A complete `docx` (npm) build script — token block, table helper, callout, eyebrow, rule, logo placement and three-run wordmark already wired. Copy this rather than starting from scratch. |
