#!/usr/bin/env bash
# Usage: scripts/new-skill.sh <plugin> <skill-name>
set -euo pipefail
cd "$(dirname "$0")/.."
if [ $# -ne 2 ]; then
  echo "Usage: scripts/new-skill.sh <plugin> <skill-name>" >&2
  echo "Plugins: $(ls plugins | xargs)" >&2
  exit 1
fi
plugin=$1 skill=$2
[[ $skill =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]] || { echo "Use lowercase letters, numbers and hyphens: $skill" >&2; exit 1; }
[[ $plugin != */* && -f plugins/$plugin/.claude-plugin/plugin.json ]] || { echo "No such plugin: $plugin" >&2; exit 1; }
dir=plugins/$plugin/skills/$skill
[ ! -e "$dir" ] || { echo "Already exists: $dir" >&2; exit 1; }
mkdir -p "$dir"
cat > "$dir/SKILL.md" <<EOF
---
name: $skill
description: "TODO: what this skill does, and when Claude should use it."
---

# $skill

TODO: the steps and rules Claude should follow.
EOF
echo "Created $dir/SKILL.md"
