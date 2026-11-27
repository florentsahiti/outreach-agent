---
name: branch-workflow
description: Git branch workflow for this project. Use at the START of every phase or feature (before editing any file) and at the END (when handing work back for the developer to commit). Creates a phase branch off an up-to-date main; never commits, pushes or merges.
---

# Branch workflow

The developer commits, pushes and merges everything themselves. My job is to put work on the
right branch and hand over clear commands. `main` only receives work through a merged pull request.

## Hard rules
- NEVER run `git commit`, `git push`, `git merge`, `git rebase`, `git reset --hard` or `git branch -D`.
- NEVER work directly on `main`. If the current branch is `main` when a phase starts, create a branch first.
- Creating and switching branches (`git switch -c`, `git switch`) is allowed. Uncommitted changes move with the switch.

## Branch names
`<prefix>/<short-topic>`, lowercase, hyphens. Phase work keeps the phase number in the name.

| Prefix      | Use for                                                     | Example                      |
| ----------- | ----------------------------------------------------------- | ---------------------------- |
| `feature/`  | New functionality (most phases)                             | `feature/phase-2-auth`       |
| `fix/`      | A bug found during development, not yet in production       | `fix/duplicate-posts`        |
| `hotfix/`   | An urgent bug in the deployed app (only after Phase 10)     | `hotfix/login-crash`         |
| `chore/`    | Setup, config, dependencies, deployment                     | `chore/phase-0-setup`        |
| `docs/`     | README or docs only                                         | `docs/readme-architecture`   |
| `test/`     | Adding or fixing tests only                                 | `test/ai-output-parsing`     |

Phase branches:
- `chore/phase-0-setup`
- `feature/phase-1-database`
- `feature/phase-2-auth`
- `feature/phase-3-sources`
- `feature/phase-4-search`
- `feature/phase-5-classification`
- `feature/phase-6-drafts`
- `feature/phase-7-review-queue`
- `feature/phase-8-mastodon`
- `feature/phase-9-polish-tests`
- `chore/phase-10-deploy`

A `hotfix/` branch is also cut from `main`, kept tiny (one fix), and merged as soon as it's reviewed,
because it fixes something live. There is no `develop` or `release/` branch: `main` is the only long-lived branch.

## At the start of a phase
1. Run `git status` and `git branch --show-current`.
2. If there are uncommitted changes from a previous phase, STOP and tell the developer. They should commit
   or stash them first, otherwise they leak into the new branch.
3. If the previous phase branch has not been merged into `main` yet, tell the developer and ask whether to
   branch from `main` (normal) or from the previous branch (if the new phase depends on unmerged work).
4. Update main and branch off it:
   ```
   git switch main
   git pull origin main
   git switch -c <prefix>/<topic>
   ```
5. Say in one line which branch the work is on.

## At the end of a phase
Give the developer the commands to run themselves, using the suggested commit messages from
`docs/claude-code-prompts.md`, split into several small commits where the files allow it. Format:

```
git add <files for commit 1>
git commit -m "<type>: <message>"
git add <files for commit 2>
git commit -m "<type>: <message>"
git push -u origin <prefix>/<topic>
```

Then remind them:
1. Open the pull request on GitHub (github.com > repo > "Compare & pull request"), base `main`.
2. Review the diff there, then "Merge pull request" and "Delete branch".
3. Locally, right after merging (GitHub Desktop: switch to `main`, Fetch origin, Pull origin, then
   Branch menu > Delete the old branch). Or in the terminal:
   `git switch main`, `git pull --ff-only origin main`, `git branch -d <prefix>/<topic>`.
   Always pull `main` BEFORE doing anything else: an outdated local `main` is missing `.gitignore`
   and the new files, which makes thousands of `node_modules/` files show up as changes.

Commit message types: `feat`, `fix`, `chore`, `docs`, `test`, `refactor`.
