---
name: northwind-pr
description: Write a pull request title and description in the Northwind team's required format, from evidence collected by running the checks. Use when the user asks for a Northwind or team-format PR description, says a PR description was bounced or needs rewriting, or invokes /northwind-pr.
---

# /northwind-pr

Write the title and description for a branch. Default to the current branch; use the branch the user names if they name one. Run the commands below from the repository root.

## Steps

### 1. Collect the evidence

```bash
out=$(mktemp -d)
bash .claude/skills/northwind-pr/scripts/collect-evidence.sh <branch> > "$out/evidence.txt"
```

It records the commits, the changed files, the ticket from `docs/tickets/`, and the real result of `npm test`, lint and the type check. Checks only run when the branch is checked out in a worktree with no uncommitted app changes. Otherwise they are `NOT RUN`, and the description must say so.

Then read the diff itself: `git diff main...<branch>`.

### 2. Write the description

Follow [references/format.md](references/format.md). Save the body to `$out/body.md`.

### 3. Check it

```bash
node .claude/skills/northwind-pr/scripts/check-description.mjs "<title>" "$out/body.md" "$out/evidence.txt"
```

Fix the description and run the check again until it passes. Never edit the evidence file to make it pass.

### 4. Hand it over

Show the title and body. List every line the check marked `CONFIRM BY HAND`, since no script can prove those. Ask before opening or editing a pull request.

## Rules

- Never claim a verification step that was not run. A browser check or manual request counts only if it was run in this session or the user says they ran it, and the line says who did it.
- If something was not verified, say so in the description.
- Tick a criterion only when you can point to the code or output that meets it.
