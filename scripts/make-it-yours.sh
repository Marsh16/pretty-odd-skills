#!/usr/bin/env bash
# Puts your own names in a copy of this pack. Run it once, right after you fork or copy the repo.
# Usage: scripts/make-it-yours.sh <github-username> <repo-name> [pack-name]
# The pack name is what comes after the @ in "claude plugin install". Without one, it is the repo name.
# It only changes files in this folder. It sends nothing and does not commit.
set -euo pipefail
cd "$(dirname "$0")/.."
if [ $# -lt 2 ] || [ $# -gt 3 ]; then sed -n 2,5p "$0" >&2; exit 1; fi
export NEW_OWNER=$1 NEW_REPO=$2 NEW_PACK=${3:-$(tr '[:upper:]_.' '[:lower:]--' <<<"$2")}
[[ $NEW_OWNER =~ ^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$ ]] || { echo "Not a GitHub username: $NEW_OWNER" >&2; exit 1; }
[[ $NEW_REPO =~ ^[A-Za-z0-9._-]+$ ]] || { echo "Not a repo name: $NEW_REPO" >&2; exit 1; }
[[ $NEW_PACK =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]] || { echo "Use lowercase letters, numbers and hyphens for the pack: $NEW_PACK" >&2; exit 1; }

# The names that are in the files now.
OLD=$(perl -ne 'print "$1 $2" and exit if m{github\.com/([\w-]+)/([\w.-]+)/security}' SECURITY.md)
OLD_PACK=$(perl -ne 'print $1 and exit if /"name": "([^"]+)"/' .claude-plugin/marketplace.json)
export OLD_OWNER=${OLD% *} OLD_REPO=${OLD#* } OLD_PACK
[ -n "$OLD" ] && [ -n "$OLD_PACK" ] || { echo "Cannot find the names to replace in SECURITY.md and marketplace.json." >&2; exit 1; }

perl -pi -e '
  s{(?<![\w-])\Q$ENV{OLD_OWNER}/$ENV{OLD_REPO}\E(?![\w-])}{$ENV{NEW_OWNER}/$ENV{NEW_REPO}}g;
  s{(@|marketplace update |`)\Q$ENV{OLD_PACK}\E(?![\w/-])}{$1$ENV{NEW_PACK}}g;
' README.md CLAUDE.md CONTRIBUTING.md SECURITY.md docs/index.html
perl -pi -e 's{\@\Q$ENV{OLD_OWNER}\E(?![\w-])}{\@$ENV{NEW_OWNER}}g' .github/CODEOWNERS
perl -pi -e 's{"name": "\Q$ENV{OLD_OWNER}\E"}{"name": "$ENV{NEW_OWNER}"}; s{^  "name": "\Q$ENV{OLD_PACK}\E"}{  "name": "$ENV{NEW_PACK}"}' .claude-plugin/marketplace.json
perl -pi -e 's{^    "name": "\Q$ENV{OLD_OWNER}\E"}{    "name": "$ENV{NEW_OWNER}"}' plugins/*/.claude-plugin/plugin.json
# The MIT license asks to keep the first copyright line, so yours goes under it.
grep -qF ") $(date +%Y) $NEW_OWNER" LICENSE || perl -pi -e 'BEGIN { $y = (localtime)[5] + 1900 } if (/^Copyright/) { $seen = 1 } elsif ($seen) { print "Copyright (c) $y $ENV{NEW_OWNER}\n"; $seen = 0 }' LICENSE

echo "This pack is now $NEW_PACK, in $NEW_OWNER/$NEW_REPO. Look at it with: git diff"
echo "After you push: claude plugin marketplace add $NEW_OWNER/$NEW_REPO"
