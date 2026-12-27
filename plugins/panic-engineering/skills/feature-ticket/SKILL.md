---
name: feature-ticket
description: "Keep a GitHub project board up to date: every new feature gets an issue before the code and moves from Todo to In Progress to Done. Use at the start of ANY new feature in a repo that is on the board, when an idea is worth keeping for later, when a feature's pull request opens or merges, and when the user says 'make a ticket', 'add it to my project' or 'put it on the board'. Only for repos of the board's owner. Not for small fixes, typos or questions."
---

# Feature ticket

One feature, one issue, on the user's GitHub project board. Installing this skill makes it a standing rule, so do not ask first. Say in one line that the ticket is there, with its link.

## Check first

- **The board** comes from `PANIC_BOARD`, or from the file `~/.config/panic/board`, as `<owner>/<project number>`. If there is none, ask for the link of the board and save it there: `github.com/users/jane/projects/2` is `jane/2`.
- **Only the owner's repos:** `git remote get-url origin` must show the same owner. For any other owner, stop: that repo has its own process.
- For a repo that has no issue on the board yet, ask once whether it goes there.
- **Look for the same ticket:** `gh issue list -R <owner>/<repo> --state all --search "<words>"`. If there is one, use it.
- One feature in two repos is one issue, in the repo of the app. Name the other repo in it.

## Steps

1. **Before the code,** write the issue body to a file, then:

   ```sh
   ${CLAUDE_SKILL_DIR}/scripts/board.sh new <owner>/<repo> "<title>" <body.md> "In Progress"
   ```

   Use `Todo` for an idea that nobody is building yet, and add the label `triage` as the last argument if it is not decided.
2. **Before the pull request,** run the `panic-engineering:update-docs` skill, so the README, the docs and the library land with the code.
3. **The pull request** uses the commit convention for its title, `feat(website): let clients edit their landing page by chat`, and is **squash merged** (`gh pr merge --squash --delete-branch`), so that title becomes the one commit on main. Merge only when the user says so. In its description, write `Closes #<number>`. GitHub then closes the issue on merge. From another repo, write `<owner>/<repo>#<number>` without "Closes".
4. **While you build,** tick what is done and tested: `gh issue edit <number> -R <owner>/<repo> --body-file <body.md>`. Read the issue again first, because the user may have changed it.
5. **After the merge,** `scripts/board.sh move <issue-url> Done`. Not before: an open pull request is still In Progress.

## The issue

In simple English, as a normal ticket. Short enough to read on a phone.

- **Title:** what a person can do now, in plain words and under 60 characters, such as `Let clients edit their landing page by chat`. No `feat(scope):` here, that is for the pull request.
- One or two sentences: what it is and who it helps.
- `## In the code`: a checklist of parts.
- `## Set up by hand`: what only the user can do, such as keys and accounts. Leave it out if there is nothing.
- `## Done when`: a checklist of results that someone can check.

No secrets, client names or client contact details in an issue.
