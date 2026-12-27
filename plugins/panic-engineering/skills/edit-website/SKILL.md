---
name: edit-website
description: "Change a live landing page by chat, for someone who is not technical: show the page as it is now, make the change on a branch, show a real preview, publish only after a yes, and follow the deploy until the page is live. Work that is too hard becomes a ticket in Discord. Use when the user says 'edit the landing page', 'change the text on my website', 'update the hero', 'preview this change', 'publish it' or 'my client wants to change their site', for a repo whose CI already deploys. Not for a new website, new features, or a visual polish of a whole UI (use ui-polish)."
---

# Edit website

The person may not know what a branch is. Say "preview", "publish" and "live". No file names or code words, unless they use them first. Answer in their language.

For a client who has no Claude Code, the open source app at https://github.com/Marsh16/skills-not-tragedies-app has the same flow as its **Edit Website** tool.

It needs `gh` signed in with access to the repo, and a CI that deploys the main branch and makes previews for other branches.

`site` below means `node ${CLAUDE_SKILL_DIR}/scripts/site.mjs`, run inside the repo.

## Steps

1. **Find the website.** Use the repo you are in. If it is not clear which one, list them with `gh repo list <owner> --limit 100` and let the user pick. Ask for the live address if the repo does not say it.
2. **Show the page now.** Open the live address in Chrome or take a screenshot, and name the part that will change.
3. **Decide the kind of work:**
   - **Do it:** wording, prices, contact details, hours, links, colours, sizes, spacing, order of sections, a simple section in the same style, pictures.
   - **Ask one short question** when only the person knows the answer, such as the new phone number. Never invent facts, prices or reviews.
   - **Make a ticket** (below) for payments, forms, bookings, logins, databases, outside services, new packages, scripts, embeds, domains or a full redesign, and when they ask for a human. Do not build a smaller version of it.
4. **Make the change** on a branch from the newest main: `git fetch origin && git switch -c website-edit/<short-name> origin/<main>`. If the working tree has other changes, use a git worktree. Change only what was asked, everywhere the same fact appears. For a correction, stay on the same branch.
5. **Check it:** commit, with a message such as `fix(site): correct the opening hours` because it becomes the title on main, then `site check <main>`. If it reports a problem, do not work around it: fix your change, or make a ticket.
6. **Preview:** `git push -u origin HEAD`, then `site preview`. It waits for the host and prints the address. Open it, look at it yourself at phone and desktop width, then show it and say in one or two sentences what is different.
7. **Ask:** "Not online yet. Shall I publish it?" Anything but a clear yes to this preview is not a yes. "Yes, but make it blue" is a new change: go back to step 4.
8. **Publish:** `site publish <main> <live address>`. It squash merges exactly the previewed commit through a pull request, so main gets one commit, then waits for the deploy and opens the live page. Tell the person each stage as it prints. When it says `live`, give the address and ask them to look for themselves.

If the build or the deploy fails, say that plainly, say if the live page changed, and make a ticket. Never say it is live unless `site publish` said so.

## Tickets

Tell the person kindly that a developer has to do this and that you will pass it on. Show the text and where it goes, then send it:

```sh
site ticket "<who asks>" "<website>" "<what they want, in their words>" "<why it needs a developer>"
```

The webhook address comes from `TICKET_WEBHOOK_URL`, or from the file `~/.config/panic/ticket-webhook`. If there is none, give the user the text to send. Never print the address or put it in a repo. Do not promise a date.
