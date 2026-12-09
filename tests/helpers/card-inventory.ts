// The card inventory (docs/reports/CARD_DEPTH_REPORT.md), shared by tests/card-depth.spec.ts and tests/page-gradient.spec.ts.
// ————— the inventory (docs/reports/CARD_DEPTH_REPORT.md): IN = the cards that get the style. `shadowOnly` = the shadow, no tint: a card
// where the tint would take a text under 4.5:1 at its darkest point (lavender cards: 4.23:1 on /programmes.html; chat cards: 4.34:1).
// `headed` = a purple header on top (WhatsApp chat cards): the shadow on the header + chat body, not on the figure (its caption is below). —————
export const IN: { sel: string; name: string; headed?: boolean; shadowOnly?: boolean }[] = [
  { sel: '.clinic-card:not(.clinic-card-online)', name: 'clinic card (ClinicCard)' },
  { sel: '.clinic-card-online', name: 'online-consultation clinic card (ClinicCard; lavender fill: shadow only)', shadowOnly: true },
  { sel: '.tile', name: 'condition / "what we treat" tile (Tiles)' },
  { sel: 'ol.steps > li', name: 'step card (Steps)' },
  { sel: '.plan', name: 'programme / price card (ProgrammeCards)' },
  { sel: '.pkg-tests', name: 'metabolic check: tests box (CheckBox)' },
  { sel: '.pkg-buy', name: 'metabolic check: price + booking box (CheckBox; lavender fill: shadow only)', shadowOnly: true },
  { sel: '.news-card', name: 'news card (NewsCard)' },
  { sel: '.post-card', name: 'blog card (PostCard)' },
  { sel: 'figure.chat', name: 'WhatsApp chat card (ChatStories; purple header: shadow on header + body, no tint)', headed: true, shadowOnly: true },
  { sel: '.pts > li', name: 'weight-care point card (WeightBlock)' },
  { sel: '.cp-facts > li', name: 'clinic page fact card ([clinic].astro)' },
  { sel: '.story-card', name: 'our-story card (our-story.astro)' },
  { sel: '.team-card', name: 'our-story team card (our-story.astro; only in the people preview build)' },
  { sel: '.bk', name: 'our-story backer box (our-story.astro)' },
  { sel: '.people-empty', name: 'doctors / dietitians contact box (PeopleList)' },
];
export const IN_SEL = IN.map((c) => c.sel).join(', ');
/** where each IN card shows in the normal build (every one must carry the mark there) */
export const PAGES: Record<string, string[]> = {
  '/': ['.clinic-card:not(.clinic-card-online)', '.clinic-card-online', '.tile', 'ol.steps > li', '.plan', '.pkg-tests', '.pkg-buy', '.post-card', 'figure.chat', '.pts > li'],
  '/clinics.html': ['.clinic-card:not(.clinic-card-online)', '.clinic-card-online'],
  '/programmes.html': ['.plan', '.pkg-tests', '.pkg-buy'],
  '/blog.html': ['.post-card'],
  '/in-the-news.html': ['.news-card'],
  '/what-we-treat.html': ['.tile'],
  '/metabolic-check.html': ['ol.steps > li', '.pkg-tests', '.pkg-buy'],
  '/weight-care.html': ['.pts > li'],
  '/our-story.html': ['.story-card', '.bk', '.news-card'],
  '/chemmad.html': ['.cp-facts > li', '.tile', 'ol.steps > li', '.pkg-tests', '.pkg-buy'],
  '/doctors.html': ['.people-empty'],
};
