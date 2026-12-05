import path from 'node:path';

/** The built folder a spec reads when it sweeps every page: dist/ normally; dist-preview/ (PREVIEW_ALL_PEOPLE=1);
 *  dist-switches/ (TEST_SWITCHES=malayalam,glp1 — the switch test build). */
export const distName = (preview = process.env.PREVIEW_ALL_PEOPLE === '1') =>
  preview ? 'dist-preview' : process.env.TEST_SWITCHES ? 'dist-switches' : 'dist';
export const distDir = (preview?: boolean) => path.join(process.cwd(), distName(preview));
