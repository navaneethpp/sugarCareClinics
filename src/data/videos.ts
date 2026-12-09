// Videos shown on the site (Phase 4, task 4.4) — all from demo v16 (home "Watch our doctors explain" and the
// Metabolic Health Check page "Why these tests matter"). The YouTube ids and titles are the demo's: NOT verified.
// Each video is a self-hosted poster until someone taps play (src/components/VideoPlayer.astro).
// - verified: Jithin checked the id opens the right video on the SugarCARE channel.
// - audioChecked: a person watched it WITH SOUND: no cure / reversal claim, nobody shown without consent.
//   Our tests cannot hear a video. A live build (PUBLIC_SITE_LIVE=true) fails while a shown video has either false.
// Left out: the demo's doctor profile page for Dr. Rakesh (the page is built only with consent) also shows the
// podcast episode; it will use this same entry when that page exists.

export interface Video {
  /** our slug (anchor / key) */
  id: string;
  youtubeId: string;
  title: string;
  /** the demo's one-line caption (shown under the poster of the wide video; the title is the caption of a short) */
  caption: string;
  shape: 'wide' | 'tall';
  /** self-hosted, in public/ — never a YouTube thumbnail */
  poster: string;
  /** the demo's small tag, e.g. "Malayalam · 28 min" */
  tag?: string;
  verified: boolean;
  audioChecked: boolean;
  /** Jithin answered "REMOVE FROM SITE" (docs/confirm): the video is left out of every page and no longer blocks a live build */
  removed?: boolean;
}

const wide = '/img/video/poster-wide.svg';
/** the 16:9 poster, for a short shown in a wide frame (blog posts) */
export const videoWidePoster = wide;
const tall = '/img/video/poster-tall.svg';
const short = (id: string, youtubeId: string, title: string, state: { verified?: boolean; audioChecked?: boolean; removed?: boolean } = {}): Video => ({ id, youtubeId, title, caption: title, shape: 'tall', poster: tall, verified: state.verified ?? false, audioChecked: state.audioChecked ?? false, ...(state.removed ? { removed: true } : {}) });

export const videos: Video[] = [
  {
    id: 'kerala-diabetes-capital', youtubeId: '6S_UKGg2bIk', title: 'Is Kerala India’s diabetes capital?',
    // the demo adds "Dr. Rakesh K.R, CMO" here; his profile is not published (no consent), so his name is left out
    caption: 'Is Kerala India’s diabetes capital? — SugarCARE Podcast Ep. 1', shape: 'wide', poster: wide, tag: 'Malayalam · 28 min',
    verified: false, audioChecked: false,
  },
  short('medicines-kidneys', '-IKvcmZqM5g', 'Do diabetes medicines damage the kidneys?'),
  short('what-is-hba1c', 'Aed6Mc_c3J4', 'What is the HbA1c test?'),
  short('thin-people-diabetes', 'kx-64drINd8', 'Can thin people get diabetes?'),
  short('whole-body', 'SeuaUGuklfc', 'How diabetes affects the whole body'),
  short('sugar-normal-keep-going', '2G2nqkWz2H8', 'Sugar normal? Keep your medicines and tests'),
  short('laddu', 'vSkGv-Luflo', 'Can you eat laddu with diabetes?'),
  short('hidden-sugar-drinks', 'Oe1iLm8wIVE', 'Tea, coffee, soda — how much hidden sugar?'),
  short('tests-measure-properly', 'Z0CX4_Thjks', 'The tests that measure diabetes properly'),
  short('thorn-in-foot', 'mDCNkb3-lZI', 'Can’t feel a thorn in your foot?'),
];

const isRemoved = (id: string) => videos.find((v) => v.id === id)?.removed === true;
const stay = <T extends string>(ids: readonly T[]): T[] => ids.filter((id) => !isRemoved(id));
/** where the demo shows them, in the demo's order (a removed video is left out) */
export const videoSets = {
  home: {
    main: stay(['kerala-diabetes-capital']),
    shorts: stay(['medicines-kidneys', 'what-is-hba1c', 'thin-people-diabetes', 'whole-body', 'sugar-normal-keep-going', 'laddu', 'hidden-sugar-drinks']),
  },
  metabolicCheck: stay(['tests-measure-properly', 'thorn-in-foot', 'medicines-kidneys']),
};

export const videoById = (id: string): Video => {
  const v = videos.find((x) => x.id === id);
  if (!v) throw new Error(`video "${id}" is missing from src/data/videos.ts`);
  return v;
};

/** the videos a built page shows (for the go-live guard and data-to-confirm) */
export const shownVideos = (): Video[] => {
  const ids = [...videoSets.home.main, ...videoSets.home.shorts, ...videoSets.metabolicCheck];
  return videos.filter((v) => ids.includes(v.id as never) && !v.removed);
};
