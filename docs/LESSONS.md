# Karvan — Lessons log

Every session that works on this project appends what it **actually discovered**
while building, in the shape below. These entries become the UpFork lesson
library and the articles written about this product, so they must be precise,
verifiable and free of guesses.

## Rules for entries

1. **Only what surprised you.** A lesson is something you did not know before
   this build: a behaviour that contradicted the docs, a fix that only worked
   one way, a version-specific trap, a design decision that measurably changed
   the result. "I installed Next.js" is not a lesson.
2. **Never a guess.** If you did not verify it by running it, leave it out or
   mark it `unverified` in `Evidence` and say what is missing.
3. **Exact text.** Paste the real error message, the real command, the real
   version numbers. Paraphrased errors cannot be searched by the next person.
4. **One lesson per entry**, stated so that it is useful to someone with a
   different project: package + version + what to do.
5. **Append only.** Do not edit an older entry; if it stops being true, add a
   new entry that names the old one and says what changed.

## Template

```md
### L-<n> · <one line, imperative: the rule>
- **Kind:** newer | not-in-docs | my-mistake | tools
- **Assumed:** what you expected before trying.
- **Happened:** what actually occurred, with the exact error text or output.
- **Why:** the mechanism, as far as you verified it.
- **Fix:** the smallest change that worked.
- **Evidence:** the command you ran and what it printed, plus package versions.
- **Scope:** which phases/files this applies to.
```

---

## Phase 0

### L-001 · `corepack enable pnpm` fails with EPERM on a protected Node install
- **Kind:** tools
- **Assumed:** `corepack enable pnpm` would place a `pnpm` shim on PATH.
- **Happened:** `Internal Error: EPERM: operation not permitted, open 'C:\Program Files\nodejs\pnpm'`.
- **Why:** corepack writes the shim next to `node.exe`; on Windows that lives in
  `C:\Program Files\nodejs`, which needs elevation. The user-level `npm prefix`
  (`C:\Users\<user>\AppData\Roaming\npm`) is writable without it.
- **Fix:** `npm install -g pnpm` (installs into the user prefix, which `npm`
  already puts on PATH), instead of corepack.
- **Evidence:** `corepack enable pnpm` → EPERM; `npm install -g pnpm --no-audit --no-fund`
  → `added 2 packages`; `pnpm -v` → `12.29.0`. Node v24.20.0, npm 11.19.0.
- **Scope:** any Windows machine, all phases.

### L-002 · `create-next-app` can half-succeed: files written, `node_modules` broken
- **Kind:** my-mistake
- **Assumed:** a failed `create-next-app` leaves nothing behind, so the folder
  would be empty on retry.
- **Happened:** the run aborted with `npm error code ECONNRESET` after writing
  every project file but before finishing `npm install`; the left-over
  `node_modules` then made the next install fail too.
- **Why:** the generator writes the template first and installs second; its own
  cleanup of `node_modules` hit `EPERM` on Windows and left a partial tree.
- **Fix:** after a failed scaffold, check what exists (`Get-ChildItem`) and run
  `npm install` in place rather than deleting and re-scaffolding; delete
  `node_modules` only if the directory listing itself fails.
- **Evidence:** `npx create-next-app@latest .` → ECONNRESET after 9m48s; folder
  listing showed all config files plus a partial `node_modules`; plain
  `npm install --no-audit --no-fund` → `added 348 packages in 6m`.
- **Scope:** scaffolding, CI bootstrap.

### L-003 · `git add -A` picks up a stray nested repository
- **Kind:** my-mistake
- **Assumed:** `git add -A` in a fresh project would only add project files.
- **Happened:** git refused with `adding embedded git repository: karvan-travel`
  and staged a gitlink, because an empty directory of that name existed in the
  project root.
- **Why:** any directory containing `.git` (or a `gitlink` written by an earlier
  add) is treated as a submodule, not as files.
- **Fix:** `git rm --cached -f karvan-travel` to drop the gitlink from the index,
  then remove the empty directory. `git rm --cached` alone fails with
  "has staged content different from both the file and the HEAD".
- **Evidence:** `git add -A` → `warning: adding embedded git repository`;
  `git rm --cached karvan-travel` → error; `git rm --cached -f karvan-travel`
  → `rm 'karvan-travel'`; `git status --short` clean afterwards.
- **Scope:** repo hygiene, every phase's commit step.

### L-004 · pnpm 12 stops a plain `pnpm install` when a dependency has a postinstall script
- **Kind:** newer
- **Assumed:** after switching the project from npm to pnpm, `pnpm install`
  would finish like it does on npm.
- **Happened:** the install ended with
  `× installing dependencies ╰─▶ Ignored build scripts: esbuild@0.28.2`
  and `node_modules` was left incomplete (no usable `.bin`).
- **Why:** pnpm 12 blocks lifecycle scripts by default for supply-chain safety
  and records the approval in `pnpm-workspace.yaml` under `allowBuilds`.
- **Fix:** approve the one package explicitly: `pnpm approve-builds esbuild --yes`
  (or list it ahead of time in `pnpm-workspace.yaml`). It writes
  `allowBuilds:\n  esbuild: true` and the next `pnpm install` succeeds.
- **Evidence:** `pnpm install` → ERR_PNPM_IGNORED_BUILDS; `pnpm approve-builds
  esbuild --yes` → `.../esbuild postinstall: Done`, `Already up to date`;
  `pnpm test:run` → 3 passed; `pnpm build` → Compiled successfully. pnpm 12.29.0,
  Node v24.20.0.
- **Scope:** every `pnpm install`, CI, Phase 1+ when `sharp` is added
  (`sharp` also has a postinstall script — approve it the same way).

