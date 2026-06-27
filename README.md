<p align="center">
  <img src="assets/logo.svg" alt="branchbroom" width="96" height="96" />
</p>

<h1 align="center">branchbroom</h1>

<p align="center"><b>Sweep up your local git branches. Safely.</b></p>

<p align="center">
  <img alt="license" src="https://img.shields.io/badge/license-MIT-34D399" />
  <img alt="deps" src="https://img.shields.io/badge/deps-zero-34D399" />
  <img alt="node" src="https://img.shields.io/badge/node-%E2%89%A518-blue" />
</p>

<p align="center">
  <img src="assets/demo.gif" alt="branchbroom classifying local branches and deleting the merged ones" width="760" />
</p>

Your branch list grows until it's a junk drawer. `branchbroom` reads your local
branches, labels each one — **merged**, **gone** (the upstream was deleted),
**stale** (no commits in months), or **active** — and deletes the safe ones after
a quick `y/N`. It never touches the branch you're on, `main`/`master`/`develop`,
or an unmerged branch unless you ask with `--force`.

## Run it

```bash
npx github:ryanda9910/branchbroom        # no install, runs straight from the repo
```

Or clone and link it: `git clone … && cd branchbroom && npm link`, then
`branchbroom`. (An `npx branchbroom` npm release is on the way.)

```
branchbroom — 6 local branches, default main

  ✓ keep    main             (current)
  🧹 merged  feat/login       merged into main, 3wk old
  🧹 merged  fix/typo         merged into main, 6wk old
  ⚠ gone    old-pr           upstream gone
  ⚠ stale   spike/idea       no commits in 6mo, not merged
  · active  wip/new          4d old

2 branches to delete (2 gone/stale skipped — use --force): feat/login, fix/typo
delete these 2? [y/N]
```

## Options

| flag | what |
|---|---|
| *(default)* | list, then delete the **merged** branches after a `y/N` |
| `-n`, `--dry-run` | show what would go, delete nothing |
| `-y`, `--yes` | skip the prompt |
| `--force` | also delete **gone** + **stale** branches (uses `-D`) |
| `--stale <m>` | months with no commits before "stale" (default 3) |
| `--protect a,b` | extra branch names to never touch |
| `-h`, `--help` | help |

## Safe by default

- Never deletes the **current** branch or `main` / `master` / `develop` / `release`.
- Only **merged** branches are deleted without `--force` (with `git branch -d`, which
  itself refuses to drop unmerged work).
- **gone** and **stale** branches are shown but left alone unless you pass `--force`.

## License

MIT.
