<p align="center">
  <img src="assets/banner.svg" alt="I write skills, not tragedies" width="100%">
</p>

<p align="center"><b>Claude Code skills for software engineering and design.</b></p>

## 🎪 The setlist

Each act is a separate plugin, so a project only loads what it needs.

| | Act | What it plays |
| :-: | --- | --- |
| 🎩 | **`panic-engineering`** | Planning, clean code, testing, debugging and review |
| 🎨 | **`panic-design`** | UI, UX, layout, color, type and visual design |
| 🧊 | **`panic-blender-3d`** | 3D design and the Blender connector |
| 🧱 | **`panic-roblox`** | Roblox building and scripting |
| 🎬 | **`panic-video`** | Video making |
| 📱 | **`panic-ios-dev`** | iOS, Swift and SwiftUI |

### Every song

| Call it with | What it does |
| --- | --- |
| `panic-engineering:edit-website` | Change a live landing page by chat, with a preview before it goes online |
| `panic-engineering:feature-ticket` | Give every feature a ticket on the GitHub board |
| `panic-engineering:update-docs` | Keep the README and the docs true after each feature |
| `panic-design:photo-editor` | Decorate a photo, add text, fix its light and color |
| `panic-design:sticker-maker` | Make die-cut stickers for WhatsApp, Telegram, iMessage or print |
| `panic-design:ui-polish` | Make a UI that already works look finished |
| `panic-blender-3d:print-ready-3d` | Design a model in Blender and slice it for the Bambu Lab A1 |
| `panic-video:in-this-town` | One deadpan "In this town..." short |
| `panic-video:fun-facts` | Fun fact shorts, each fact checked on the web |
| `panic-video:coding-tips` | Coding tip shorts, all code run first |
| `panic-video:swarm` | Many videos in one go |
| `panic-video:studio` | Review, approve and post the finished videos |
| `panic-video:tiktok-upload` | Post one finished video on TikTok |
| `panic-video:explainer-video` | Turn a document into a long 3D explainer with a quiz |

`panic-roblox` and `panic-ios-dev` have no songs yet.

## 🎟️ Get in

Add the pack once, then install any act you like:

```sh
claude plugin marketplace add Marsh16/pretty-odd-skills
claude plugin install panic-engineering@pretty-odd
```

`pretty-odd` is the pack's stage name inside Claude Code. For one project only, run the install in that project with `--scope project`.

For videos, install `panic-video@pretty-odd`, restart Claude Code and call `/panic-video:in-this-town`. It checks for Node 22, ffmpeg and Chrome, and gets its own narrator voice on the first video.

## 📱 The app

Want these for people who do not use Claude Code? [**Skills Not Tragedies**](https://github.com/Marsh16/skills-not-tragedies-app) is the open source web app that goes with this pack. People sign in from a phone or computer and make explainer videos, "In this town" shorts, website changes, 3D prints, cards and split bills. Fork it, put in your own AI key and run it yourself. [See how the skills and the app fit together](https://marsh16.github.io/pretty-odd-skills/).

## 🎬 From idea to TikTok

### Many videos in one go

1. **Make them,** then go and do something else:
   - `/panic-video:swarm 5 videos` for "In this town" stories
   - `/panic-video:fun-facts 5 about space`. Claude checks each fact on the web first
   - `/panic-video:coding-tips 5 about Python`. Claude runs the code first
2. **Review them:** `/panic-video:studio` opens Panic Studio in the browser. Watch each video with the sound on, because Claude cannot hear it. Fix the caption if you like, then click **Approve** (A), **Ask for changes** (C) or **Reject** (X). A house in the town lights up for each approved video.
3. **Post them:** tell Claude `post the approved videos`. It posts them one by one and does not ask again.

If you asked for changes, say `fix the videos with notes`. The new version comes back to the studio.

### One video

```
/panic-video:in-this-town everybody wakes up at 3am, for TikTok
```

Approve the story, listen to the video, then say yes to the caption. Claude uploads it and presses Post. For a video that is finished already: `/panic-video:tiktok-upload ~/Movies/my-video.mp4`

**Good to know**

- It needs a Mac, ffmpeg and the Claude in Chrome extension. Log in to TikTok in Chrome first. Claude never logs in for you.
- For a video you made somewhere else, say `add ~/Movies/my-video.mp4 to the studio`.
- The videos are in `~/Movies/in-this-town`, one folder each. The studio runs only on your computer.
- If a video or its caption changes after you approved it, the approval is gone and you review it again.
- The browser tool takes about 10 MB, so Claude uploads a compressed copy of a bigger video. Your file does not change.
- Look at the **Posts** page later. If a video says "Only me" when the review is over, switch it to "Everyone".

## 🌐 Edit a website by chat

`/panic-engineering:edit-website change the opening hours to 9 to 5` shows the page now, makes a preview, publishes after your yes and follows the deploy until it is live. Too hard? It becomes a ticket in Discord. Clients can do the same without Claude Code, with the Edit Website tool in [the app](https://github.com/Marsh16/skills-not-tragedies-app).

For tickets, put a Discord webhook address in `~/.config/panic/ticket-webhook`.

## 📌 Features go on the board

`/panic-engineering:feature-ticket` makes an issue on your GitHub project board for every new feature, and moves it from Todo to Done. Put your board in `~/.config/panic/board` as `<owner>/<project number>`.

## 🍴 Make your own version

1. **Copy it.** Press [**Fork**](https://github.com/Marsh16/pretty-odd-skills/fork) to get later updates from here too. For a fresh start with no link to this repo, make an empty repo and push a copy of the files.
2. **Put your names in.** Clone your copy, then:

   ```sh
   scripts/make-it-yours.sh <your-github-username> <your-repo> <your-pack-name>
   ```

3. **Make it yours.** Delete the folders in `plugins/` that you do not want, with their entries in `.claude-plugin/marketplace.json`. Change this README and `assets/banner.svg`, and [write a new song](#-write-a-new-song).
4. **Check and push:** `claude plugin validate .`, then commit and push.
5. **Install it:**

   ```sh
   claude plugin marketplace add <your-github-username>/<your-repo>
   claude plugin install panic-engineering@<your-pack-name>
   ```

In a fork, open the **Actions** tab once and turn workflows on, so the secret scan runs. To protect your `main`, import `.github/rulesets/main.json` under **Settings → Rules → Rulesets**.

You may use, change and sell your version. Keep the copyright line in `LICENSE`; the script adds yours under it.

## 🎤 Write a new song

```sh
scripts/new-skill.sh panic-engineering my-skill
```

1. Fill in the new `SKILL.md`. Claude picks skills by their `description`, so say what it does and when to use it.
2. Put any scripts or references in the same folder.
3. Say `update the docs`. `update-docs` adds the skill to the list above.
4. Commit, push, then pull the update:

```sh
claude plugin marketplace update pretty-odd
claude plugin update panic-engineering@pretty-odd
```

Call it on stage with `/panic-engineering:my-skill`. Every act starts with `panic`, so typing `/panic` lists the whole pack.

<details>
<summary><b>🎺 Add a whole new act</b></summary>

<br>

1. Copy the layout of a folder in `plugins/`, then change the name and description in its `.claude-plugin/plugin.json`.
2. Add the plugin to `.claude-plugin/marketplace.json`.
3. Check it with `claude plugin validate .`

</details>

## 🚪 House rules

- **Close the door on secrets.** No API keys or tokens in here.
- **One skill, one job.** If it needs two descriptions, it's two skills.
- **Useless but fun is allowed.** Pretty odd is the whole point.

## 📜 License

[MIT](LICENSE). Files made by others keep [their own licenses](plugins/panic-video/skills/in-this-town/assets/LICENSES.md). Want to help? Read [CONTRIBUTING](CONTRIBUTING.md).
