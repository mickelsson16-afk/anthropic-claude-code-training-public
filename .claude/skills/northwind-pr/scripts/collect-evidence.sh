#!/usr/bin/env bash
# Collects the facts a PR description may be built from.
# Usage: collect-evidence.sh [branch] [base]
set -uo pipefail
export NO_COLOR=1 FORCE_COLOR=0

branch="${1:-$(git branch --show-current)}"
base="${2:-main}"
for ref in "$branch" "$base"; do
  git rev-parse --verify -q "$ref^{commit}" >/dev/null || { echo "Unknown branch: $ref" >&2; exit 2; }
done
ticket=$(printf '%s' "$branch" | grep -oE '^[A-Z]+-[0-9]+')
# Quoted repository text is indented so it can never look like a result line.
quote() { sed 's/^/  | /'; }

echo "BRANCH: $branch"
echo "COMMIT: $(git rev-parse --short "$branch")"
echo "TICKET: ${ticket:-NONE}"
echo "COMMITS:"
git log --reverse --format='%h %s' "$base..$branch" | quote
echo "CHANGED FILES:"
git diff --stat "$base...$branch" | quote

if [ -n "$ticket" ] && text=$(git show "$branch:docs/tickets/$ticket.md" 2>/dev/null); then
  echo "TICKET TEXT:"
  printf '%s\n' "$text" | quote
  echo "CRITERIA: $(printf '%s\n' "$text" | awk '/^## /{on = /^## Acceptance criteria/} on && /^- \[[ x]\]/{n++} END{print n+0}')"
fi

dir=$(git worktree list --porcelain | awk -v want="branch refs/heads/$branch" '/^worktree /{w = substr($0, 10)} $0 == want {print w}')
app="$dir/build-battle/merchant-console"
skip=""
if [ -z "$dir" ]; then
  skip="branch is not checked out in any worktree"
elif [ -n "$(git -C "$dir" status --porcelain --untracked-files=no)$(git -C "$dir" status --porcelain -- build-battle/merchant-console)" ]; then
  skip="worktree has uncommitted changes"
elif [ ! -d "$app/node_modules" ]; then
  skip="dependencies are not installed"
fi

run() {
  local label="$1" output result
  shift
  if [ -n "$skip" ]; then
    echo "RESULT $label: NOT RUN ($skip)"
    return
  fi
  if output=$(cd "$app" && "$@" 2>&1); then result=PASS; else result=FAIL; fi
  echo "RESULT $label: $result"
  printf '%s\n' "$output" | tail -n 15 | quote
  if [ "$label" = "npm test" ]; then
    echo "TESTS: $(printf '%s\n' "$output" | sed -nE 's/^ *Tests .*[^0-9]([0-9]+) passed.*/\1/p')"
  fi
}

run "npm test" npm test
run "npm run lint" npm run lint
run "tsc --noEmit" npx --no-install tsc --noEmit
