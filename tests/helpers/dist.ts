import path from 'node:path';

/** The built folder a spec reads when it sweeps every page: dist/ normally; dist-preview/ (PREVIEW_ALL_PEOPLE=1);
 *  dist-switches/ (TEST_SWITCHES=malayalam,glp1 — the switch test build); SC_OUT_DIR=./dist-all (every switch ON, Phase 5 header tests);
 *  dist-draft/ (SHOW_DRAFT_CLAIMS=1 — the review build that shows the draft claims, FIX-2). */
export const distName = (preview = process.env.PREVIEW_ALL_PEOPLE === '1') =>
  process.env.SC_OUT_DIR ? path.basename(process.env.SC_OUT_DIR) : preview ? 'dist-preview' : process.env.TEST_SWITCHES ? 'dist-switches' : process.env.SHOW_DRAFT_CLAIMS === '1' ? 'dist-draft' : 'dist';
export const distDir = (preview?: boolean) => path.join(process.cwd(), distName(preview));
