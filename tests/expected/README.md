# tests/expected

`home-main-c7e4d88.html` — the built home page (`dist/index.html`) of `main` at `c7e4d88` (tag `fix-2-done`), with no environment
variables set. `tests/home-interactive.spec.ts` compares the normal build's home page with it byte for byte: while the
`homeInteractive` switch is OFF the home page must be exactly main's.

When main's home page changes on purpose (a later merge), regenerate it from that main commit and say so in the commit:

```
git worktree add /tmp/golden <main-sha> && cd /tmp/golden && npm ci && npx astro build && cp dist/index.html <repo>/tests/expected/home-main-<sha>.html
```

then point the spec at the new file and remove the worktree (`git worktree remove /tmp/golden`).

## `dist-deead17.sha256` (CARD-DEPTH)

`<sha256>  ./<path>` of EVERY file of the normal build (`dist/`) at `deead17` (base of `website/card-depth`), no environment variables
set, made by `distManifest()` in `tests/helpers/golden.ts` (in `.html` files the footer's `© <year> ` is hashed as `© YYYY `, so it does
not break on 1 January). `tests/card-depth.spec.ts` compares the normal build with it: while the `cardDepth` switch is OFF, every
built file must be exactly the base build's.

When the site changes on purpose (a later merge), regenerate it from that commit's normal build and say so in the commit:

```
git worktree add /tmp/golden <sha> && cd /tmp/golden && npm ci && npx astro build && cd <repo> \
  && node -e "import('./tests/helpers/golden.ts').then(m=>console.log(m.distManifest('/tmp/golden/dist').join('\n')))" > tests/expected/dist-<sha>.sha256
```

then point the spec at the new file and remove the worktree (`git worktree remove /tmp/golden`).

## `dist-fc40452.sha256` and `home-main-fc40452.html` (UI-FIXES-1, 10 Dec 2026)

The normal build of `website/online-book` at `fc40452` = main `c7e4d88` + the Online card's "Video" → "Book" fix (part A, a real
fix for the live build, no switch). Against `dist-1f202de.sha256` / `dist-deead17.sha256` (identical lists) exactly two files
change, `index.html` and `clinics.html`, and in each only the Online card's third button (aria-label dropped, video icon →
calendar, "Video" → "Book" + " (opens WhatsApp)"). The four "switch OFF = byte-identical" checks (cardDepth, pageGradient, uiPolish,
homeInteractive) now compare with these files; the older files stay for history. Made with the commands above from `fc40452`.
