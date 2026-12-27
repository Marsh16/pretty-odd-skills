#!/usr/bin/env bash
# Usage: board.sh new <owner/repo> <title> <body-file> [Todo|"In Progress"|Done] [label]
#        board.sh move <issue-url> <Todo|"In Progress"|Done>
set -euo pipefail
board=${PANIC_BOARD:-$(cat ~/.config/panic/board 2>/dev/null || true)}
[[ $board =~ ^[A-Za-z0-9-]+/[0-9]+$ ]] || { echo "No board. Write <owner>/<project number> in ~/.config/panic/board or PANIC_BOARD." >&2; exit 1; }
owner=${board%/*} number=${board#*/}

move() {
  local url=$1 status=$2 item project fields field option
  # Adding an issue that is on the board already just returns its item.
  item=$(gh project item-add "$number" --owner "$owner" --url "$url" --format json --jq .id)
  project=$(gh project view "$number" --owner "$owner" --format json --jq .id)
  fields=$(gh project field-list "$number" --owner "$owner" --format json)
  field=$(jq -r '.fields[] | select(.name=="Status") | .id' <<<"$fields")
  option=$(jq -r --arg s "$status" '.fields[] | select(.name=="Status") | .options[] | select(.name==$s) | .id' <<<"$fields")
  [ -n "$option" ] || { echo "No such status: $status" >&2; exit 1; }
  gh project item-edit --id "$item" --project-id "$project" --field-id "$field" --single-select-option-id "$option" >/dev/null
  echo "$status: $url"
}

case "${1:-}" in
  new)
    [ $# -ge 4 ] || { sed -n 2,3p "$0" >&2; exit 1; }
    [[ $2 == "$owner"/* ]] || { echo "Only for $owner's own repos: $2" >&2; exit 1; }
    url=$(gh issue create -R "$2" --title "$3" --body-file "$4" --label "${6:-enhancement}" --assignee @me)
    move "$url" "${5:-Todo}" ;;
  move)
    [ $# -eq 3 ] || { sed -n 2,3p "$0" >&2; exit 1; }
    move "$2" "$3" ;;
  *) sed -n 2,3p "$0" >&2; exit 1 ;;
esac
