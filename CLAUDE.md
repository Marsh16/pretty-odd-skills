# I write skills, not tragedies

Claude Code skills, one plugin per folder in `plugins/`. The marketplace is called `pretty-odd`.

- New skill: `scripts/new-skill.sh <plugin> <skill>`. Check with `claude plugin validate .`
- `edit-website/scripts/site.mjs` and `src/website/rules.ts` in Marsh16/skills-not-tragedies-app hold the same safety rules. Change both together.
- Every feature gets an issue first.
- Before a pull request, run the `panic-engineering:update-docs` skill.
- Installed copies change only after a merge, `claude plugin marketplace update pretty-odd` and `claude plugin update <plugin>@pretty-odd`.
- This repo is public. No secrets, personal details or work of others without a license.
