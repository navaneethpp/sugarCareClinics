// Where scripts/screenshots.mjs writes: SHOTS_DIR (e.g. ../shots-phase-3, the worktree of the orphan branch
// shots/phase-3) or, by default, docs/shots/<build> in the repo. A relative SHOTS_DIR is read from the repo root.
import path from 'node:path';

export function shotsDir(env, root, build) {
  return env.SHOTS_DIR ? path.resolve(root, env.SHOTS_DIR) : path.join(root, 'docs/shots', build);
}
