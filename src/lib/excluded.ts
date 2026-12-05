// Build-time only (never imported by the browser tracker): the pages excluded from every event in THIS build.
// The Malayalam pages and the 404 page are always on the list (src/lib/track-events.ts); the GLP-1 page only when its switch
// is ON — so a tracking-ON build with the `glp1` switch OFF carries no mention of it.
import { isExcluded } from './track-events';
import { glp1On } from './switches';
import { glp1 } from '../data/glp1';

export const extraExcluded: string[] = glp1On ? [glp1.path] : [];
export const excludedHere = (path: string) => isExcluded(path, extraExcluded);
