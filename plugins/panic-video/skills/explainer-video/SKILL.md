---
name: explainer-video
description: Turn a doc, an article, an RFC, a GitHub issue or a PR into a narrated "in this town…" explainer that plays like a short 3D video. Blocky 3D town characters act out the content, with captions, a fast male narrator, an original music loop, a portrait mode, chapters and a quiz, as one claude.ai artifact page. Use for "make me a video to study this", "explain this like an in this town video", "make one about <link>", "help me learn this RFC fast", or any request to turn written material into a story-style study video. For a short brainrot meme MP4 with the "huss huss huss" gag, use in-this-town.
---

# Explainer video

The output is one HTML page, built from `template.html` in this folder. The template holds the player, the 3D town (three.js), the drawing kit, the chapters and the quiz. You write only the story: a cast, the scenes and the quiz. `build.py` puts the story in the template and tests it.

`example/` holds a finished story (how DNS finds a website). Read it before you write your first story. It shows every helper in use.

## Steps

1. **Read the source in full.** A web page: fetch it and read the whole page, not a summary. A file: read all of it. A GitHub issue: `gh issue view <n> -R <repo> --comments`, plus `--json title`. A PR: `gh pr view <n> --comments`. Follow a link only when the story needs it.
2. **Plan the story.** Pick 4 to 8 characters. Each one is a thing in the source: a service, a guard, a store, a person's role. Put a "detective" or a newcomer in it to ask the questions. Plan 10 to 22 scenes, in the source's own order, grouped into parts with `p`. End with a recap scene with `night:1`.
3. **Write `story.js` and `page.json`** in a new folder in the scratchpad. Use the formats below.
4. **Build:** `python3 "${CLAUDE_SKILL_DIR}/build.py" <story.js> <page.json> <out.html>`. It refuses an unfilled placeholder. It runs every scene's drawing in node, and it checks the scene and quiz shapes. Fix each error and build again. It also warns on a caption line over 32 words (split it), on a board that leaves the stage, and on a character or prop that overlaps a board (move it).
5. **Create the artifact**, if the source is fine to put on claude.ai (it starts private), with `mcp__claude-artifacts__publish_files`, the title from `page.json`, and the icon `video`. To change one later, rebuild and republish with its slug and the last version.
6. **Tell the user**: the link, the cast in one line each, what the chapters cover, and any point that you marked as open. Say that you checked the script but did not watch it play, unless you did.

## Content rules

- Every fact comes from the source. Invent no number, date, cause or fix. When the source says a thing is not known, the story says it is open.
- Never use real customer data: no real names, phone numbers, emails or chat text. Use the source's own made-up examples, or make up new ones.
- A study aid is not a verdict. Do not add your own recommendation to the story.
- Keep ids, paths, flags and config names exact, in `<code>`, on the boards. In the narration, write them the way a voice reads them: "slash new client", "step dot on".
- One idea per caption line, about 8 to 25 words. Three to five lines per scene.
- The first scene opens with "In this town, …". The recap opens with "So, in this town:".
- The quiz: 5 to 7 questions on the facts that matter most, each with the reason for its answer.

## page.json

```json
{
  "title": "Two to four words",
  "search": "Two to four plain sentences on what the page is and how it looks. Name no client or person.",
  "h1": "In this town, <the story's hook>",
  "intro": "A narrated story of <b>the source title</b>: what it covers. About N minutes at 1×.",
  "note": "Study aid made from <source> of <date>. <What is open or not built.>",
  "sources": [{"label": "Readable name", "url": "https://..."}]
}
```

`h1`, `intro` and `note` take HTML. The build prints the length at 1×: put that number in `intro`.

## story.js

It defines the cast, then `const S=[...]`, then `const Q=[...]`. It must not redefine a kit helper.

```js
const DET={shirt:'#6d4c41',pants:'#2b2d42',hair:'#1d1d1d',hat:'#5d4037',name:'Detective'};
const S=[
{p:'Part name',t:'Scene title',k:'One-line takeaway, shown in the chapter list',
 n:["Caption line one.","Caption line two."],
 bt:'Board title', b:['Board item','Another <code>item</code>'],
 d:s=>av(130,470,DET)+board(400,40,530,370,s.bt,ul(s.b))},
{p:'Recap',t:'In this town…',night:1,k:'...',n:["So, in this town:","..."],d:()=>av(110,470,DET,{wave:1})},
];
const Q=[
 ['Question?',['Option A','Option B','Option C'],1,'Why B is right.'],
];
```

Scene fields:

| Field | Use |
|---|---|
| `p` | Starts a part. The chapter list shows it as a heading |
| `t`, `k`, `n` | Title, takeaway, caption lines. All are required |
| `d` | Places the scene's items: join helper calls with `+`. The template supplies the town, the light and the camera |
| `b`, `bt` | Board items and title. On a phone, boards hide and a notes panel shows `b` |
| `b2` | `[[heading, text], ...]` for a two-column board. The notes panel shows it too |
| `night` | `night:1` is a night town with lit windows and street lamps. Use it on the recap |
| `sky` | `'day'` (default), `'dusk'` or `'night'`. Dusk suits a turning point or an incident |
| `cam` | Optional camera: `'close'`, `'high'`, `'low'`, `'left'` or `'right'`. Without it, the camera takes a new angle on each caption line |

With no `b` or `b2`, the phone notes panel shows `k`.

## The drawing kit

The helpers place 3D objects, but you still give positions on a flat 960×540 stage. x runs left to right, y runs top to bottom. Characters stand with their feet at y 470, and they are about 175 tall. The captions cover the bottom 15 %, so keep boards above y 440. The usual layout puts the characters at x 100 to 330, and a board at x 400 to 930, y 30 to 430.

Show the mechanism, not only a board. In at least a third of the scenes, use props, `flow` or `arrow` to act the point out. Vary the layout from scene to scene.

A character hops and gestures when a caption line says its `name`, so use the cast names in the narration. When no name matches, the first character gestures.

- `av(x, y, cast, opt)`: a character. `cast` is `{name, shirt, pants, skin?, hair?, hat?, cap?, glasses?, bot?, s?}`. `bot:1` draws a robot, for an agent or a service. `opt` is `{s: scale, in: 'l'|'r' (walks in), d: bob delay, sad: 1, wave: 1, hold: svg}`.
- `book(color, label)`: a prop to pass as `hold`. Any small SVG at (0,0) also works as `hold`, and shows as a flat card.
- `shop(x, w, h, color, sign, signColor?)`: a building on the ground, with a sign. `x` is its left edge. It is at least 264 tall, so the name tags stay below the sign.
- `bub(x, y, w, text, rightTail?)`: a speech bubble. Keep it under about 8 words.
- `board(x, y, w, h, title, html)`: an info board. Fill it with:
  - `ul([...])`: a list.
  - `chips([...], 'r'|'g'|'')`: tags. A `'→'` item draws an arrow, for a pipeline.
  - `bars([[label, value, color, text?], ...], max=100)`: bars. `text` replaces "value / max".
  - `<div class="cols">…</div>`: two columns.
- `seats(x, y, n, color)`: a 10×10 grid with `n` filled, for "n of 100".
- `arrow(x1, y1, x2, y2, color?)`: a 3D arrow.
- `flow(x1, y1, x2, y2, color?, n?)`: packets that travel from one point to the other, for requests, rows or messages.
- `db(x, label, color?)`: a database cylinder. `rack(x, label, color?)`: a server rack with blinking lights.
- `crate(x, label, color?)`: a labelled box, for a job, a payload or a file. `truck(x, label, color?)`: a truck that drives in on the road, for a queue or a delivery.
- `gate(x, label, open?)`: a barrier, for a guard or a check. With `open` set to 1 it lifts.

For these props, `x` is the centre, and they stand on the ground. A story must not name its own constants after a helper.

## Player features

- **3D town.** Drag the stage to look around; it swings back on release. With reduced motion set, the scene holds still. With no WebGL, the boards, captions and narrator still work. The page loads three.js 0.160.0 from jsDelivr, so it needs a network connection.
- **Portrait** switches the player to 9:16 for a phone or a screen recording. The scene stays on top, and the scene's board shows as HTML below it. It needs nothing from the story: `board()` records its own content.
- **Narrator** is on by default. It uses the browser's own voices, with a male storyteller tone: a male English voice from a preferred list, fast (rate 1.35), normal pitch. With no male voice on the device, it falls back to any English voice. On a phone it starts with the tap on Play. Where the page cannot speak at all, a note says so and the story plays with captions and music. It copies no real person's voice.
- **Music** is on by default. It plays an original 4-bar loop that the page synthesises in the browser (104 BPM, kick, clap, hats, bass and a plucked lead). **Your track** plays an audio file that the viewer picks from their own computer in place of the loop. The file stays in that browser and is never part of the page.
- Never download, embed, link or recreate a track you do not have the rights to, such as the sound from a viral video. A replica of its melody is a cover and needs a licence too. If a user asks for one, write an original tune in the same style, or tell them to pick their own copy with Your track.

The page reads well in light and dark, on a phone and beside the chat. Keep the template's look. Change the template only to fix a bug in it. Then rebuild `example/` and look at it in a browser, because the build does not run the 3D stage.
