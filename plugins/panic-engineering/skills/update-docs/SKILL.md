---
name: update-docs
description: "Keep what is written about a repo true after its code changes: the README, the knowledge base in docs/, and CLAUDE.md. Use at the end of EVERY feature in a repo the user owns, after the tests pass and before the pull request opens, whenever a skill or tool is added, renamed, changed or removed, and when the user says 'update the README', 'update the docs', 'update the knowledge base' or 'is the README still right'. Only for the user's own repos: a work repo has its own process. Not for API reference pages, marketing copy or a changelog."
---

# Update docs

The user should not have to ask for this. Do it as the last step of the feature, on the same branch, so that code and docs land in one pull request. If nothing written became wrong or incomplete, change nothing and say so in one line.

`git remote get-url origin` must show the user's own account (`gh api user --jq .login`). For any other owner, ask first.

## 1. See what changed

```sh
git fetch -q origin && node ${CLAUDE_SKILL_DIR}/scripts/check.mjs origin/main
```

It lists the changed files with the pages that mention them, and what is broken: links, file names and commands that do not exist, pages missing from the index, skills missing from the README. Its exit code is 1 when something is broken.

The list is a start. Read the diff too, and ask: **what would somebody now believe that is no longer true, and what would they not find?** Look for new or changed commands, settings, secrets, tables, limits, tools, steps by hand, and traps you ran into while building.

## 2. Put each fact in one place

| Where | What belongs there |
|---|---|
| `README.md` | What it is, what it can do now, how to run it, links to `docs/`. Readable in two minutes |
| `docs/README.md` | The index: one line per page, saying which question it answers |
| `docs/<topic>.md` | How one part works, how to set it up, and why it is that way |
| `docs/traps.md` | What went wrong once and will again: what you see, why, what to do |
| `CLAUDE.md` | What Claude must know every session, under 40 lines. It points to `docs/` and does not repeat it |

- Edit the page that has the topic. Make a new page only when no page fits, and add it to the index.
- Move text, do not copy it. A README section that passes about 20 lines goes to its own page.
- Delete what is no longer true. Do not write "previously" or "new": the history is in git.
- Write a fact only after you saw it in the code, a config file or a command's output. If you cannot check it, ask or leave it out.
- Do not repeat what the code says clearly. Write the reasons and the steps by hand.
- Match the page's language and tone. Simple English, short sentences.
- Leave the user's own jokes, voice and pictures alone.
- No secrets, client names, email addresses or account ids.

**No `docs/` yet?** Make one only for a repo that somebody has to run or come back to: start with the index and `traps.md`, and split the README if it is long. A small repo only needs a good README. Add one line to `CLAUDE.md`: `Before a pull request, run the panic-engineering:update-docs skill.`

## 3. The skill list

In a repo with skills, the list in its README changes on the same branch as the skill.

## 4. Check

1. Run `check.mjs` again until nothing is broken. A finding that is wrong is fine: say why.
2. Run the commands you wrote down, if they are safe and free.
3. Read the changed pages once as somebody new to the repo.
4. Run the skill's check a second time in your head: with no new code, it must change nothing.

Other sessions may be working in the same folder. If the working tree has changes that are not yours, use a git worktree.

## 5. Report

One or two lines: which pages changed and why, or that nothing had to. Mention what only the user can do, such as a deploy.
