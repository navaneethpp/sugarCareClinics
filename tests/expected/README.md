# tests/expected

`home-main-c7e4d88.html` — the built home page (`dist/index.html`) of `main` at `c7e4d88` (tag `fix-2-done`), with no environment
variables set. `tests/home-interactive.spec.ts` compares the normal build's home page with it byte for byte: while the
`homeInteractive` switch is OFF the home page must be exactly main's.

When main's home page changes on purpose (a later merge), regenerate it from that main commit and say so in the commit:

```
git worktree add /tmp/golden <main-sha> && cd /tmp/golden && npm ci && npx astro build && cp dist/index.html <repo>/tests/expected/home-main-<sha>.html
```

then point the spec at the new file and remove the worktree (`git worktree remove /tmp/golden`).
