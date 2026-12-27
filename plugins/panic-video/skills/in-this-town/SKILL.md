---
name: in-this-town
description: "Make a short vertical \"In this town...\" Roblox-style brainrot video (MP4, 1080x1920) from any topic: deadpan narrator, blocky 3D characters, big pop captions, and the chipmunk \"huss huss huss\" gag. Use when the user says 'in this town video', 'brainrot video', 'hus hus hus', 'huss huss huss', 'Roblox meme video', 'everybody goes out partying except me', or wants a TikTok, Reel or Short in that style. Not for a long study video from a document (use explainer-video) or for building a Roblox game."
---

# In this town

You write a small script file. `scripts/make_video.mjs` makes the voice, the huss sound, the 3D scenes and the captions, and joins them into an MP4. It needs ffmpeg, Node 22 or later, and Google Chrome. The first run needs a network connection: it installs the free Kokoro voice in `~/.cache/in-this-town` (about 600 MB), so tell the user it takes longer.

It is made for Mac and tested there. Windows and Linux should work but are not tested.

## Steps

0. **First time on a computer:** run `node ${CLAUDE_SKILL_DIR}/scripts/make_video.mjs --check`. It names anything missing and how to install it. Offer to install it, then go on.
1. **Get the topic.** If the user gave none, pick a funny one and go. Do not interview them.
2. **Write `spec.json`** in a scratch folder. `${CLAUDE_SKILL_DIR}/example/spec.json` is a finished one.
3. **Check the stills:** `node ${CLAUDE_SKILL_DIR}/scripts/make_video.mjs spec.json out.mp4 --sheet`. Look at `out-sheet.jpg`: one still per beat. Fix a hidden face, a crowd in the way or two beats that look the same.
4. **Read the story once more** against the tests below, with the stills in view.
5. **Render:** the same command without `--sheet`. A one-minute video takes a minute or two on an Apple silicon Mac.
6. **Deliver** the MP4 where the user keeps videos, or `~/Movies`, and open it for them. Say that you checked the stills but cannot hear the sound, so they should listen once.
7. **Post it.** Ask the user to listen, because only they can hear it. When they like it, start the `panic-video:tiktok-upload` skill with the Skill tool and give it the path of the MP4. It writes the caption, asks once, then uploads and posts. If they want changes, fix the video and ask again. If they do not want to post, stop here.

## The story

A list of jokes is not a story, and a rescue without a point is not one either. Somebody who watches to the end must feel something, or see their own life in it. The style stays silly and flat. The story under it is true.

**Decide these three first,** and write them down before the beats:

- **The point:** one true sentence about people, such as "you are not the only one who is awake at night". If you cannot say it to a friend without the town, find another.
- **What the rule hides:** the town does its one thing for a reason that people know from real life: they are afraid, proud, lonely, too busy, or copying each other.
- **"Only the hero can help, because ___."** The blank is the hero's difference from the rule. It must be the cure for what the rule hides, not a random skill.

Then tell it in this order. A step can take more than one beat:

1. **The rule.** "In this town, everybody [does one thing]."
2. **What it is like.** Two or three people who live by the rule, each with a small, real detail. One of them is the person who gets into trouble later. The silliest one starts with "Even".
3. **What they hide.** The thing nobody says out loud.
4. **The turn.** "Except me." What the hero does instead, then `"huss": 6` on that action.
5. **The price.** What being different costs the hero.
6. **The trouble.** Something breaks for the person from step 2, **because of the rule**. The viewer must see why it happened.
7. **Why nobody helps.** The hidden thing from step 3 stops them.
8. **The hero goes,** because of their difference. Say why this person is in this place.
9. **They talk.** One honest line from the person in trouble. This is the heart of the video, so give it its own shot and no joke.
10. **The change.** The hero does their odd thing again, with the huss, and this time others join. The help comes from what the hero does, not from luck.
11. **The proof.** The thing from step 6 works again.
12. **The rule again, changed.** Say the first line again with one small difference, then one last line that shows the point. Put `"hold": 1.6` on it for the last chord of the music, and stop. Add no catchphrase, no sign-off and no "THE END".

**One real person, one real feeling, no puzzle.** The user turned down a story where pizza slices stood for energy: people had to solve it before they could feel anything, and it ended like a lesson. So:

- Build it around one person with one plain, human reason: he misses his wife, he is afraid that people only like him when he is funny.
- Say what happened in normal words. Nothing stands for something else.
- The hero does not need to fix it. To notice, to ask and to stay is enough.
- Give the huss a job in the story. It is how the hero runs after the bus, or the terrible laugh that cheers somebody up.
- Let a small detail come back: the driver remembers the wife who always said good night.
- Put `hold` of 0.6 to 1.2 on the honest lines, and use `"speed": 0.97, "tape": 1.4` for a calmer voice.

`example/spec.json` does all of this: everybody is in a hurry, an old man sits at the bus stop and never gets on, and the slow hero misses the bus and asks him why. Do not reuse it, and do not reuse the baker who has no joke one morning. Other people to build on: a mother who sets an extra plate every Sunday, a child who says "I'm fine", a neighbour who waves and nobody waves back.

**Test it before you render:**
- Read only the lines, in order, as if you know nothing. Does each line follow from the one before with "so" or "but"? If you ask "why?" or "why there?" anywhere, fix that line.
- Would it still be a sad or warm story with normal people in a normal town? If not, it is only strange.
- Say the point in one sentence. Does the last line show it without explaining it like a lesson?
- Take the hero's difference out. If the ending still works, the story is not about it yet.
- Is every person and thing in the end already in the start?
- After the last line, does the viewer still have a question? Answer it.

**Show the user the lines and the point before the full render,** and change them until they like the story. If they asked you to just make it, go on.

The narrator never sounds excited and never explains the joke. Keep most lines to 5 to 10 words, and the video to 45 to 70 seconds: about 22 to 30 beats. Go shorter only when the user asks. Specific beats random: a detail from real life is funnier than a strange word. Write new lines each time, and do not reuse the original video's script.

Do not claim a health or science fact unless you are sure of it. Tease a habit, not a real private person, and keep it fine for kids, since many viewers are.

## spec.json

```json
{
  "title": "Short name",
  "voice": { "name": "am_michael", "speed": 1.05, "tape": 1.45, "huss": 1 },
  "hero": { "shirt": "#e63946", "pants": "#1d3557", "hair": "#2b1d14", "skin": "#f0c08a", "hat": "#111111" },
  "beats": [
    { "say": "In this town, everybody dances.", "set": "party", "shot": "wide", "crowd": 9, "crowdDo": "dance", "hero": false },
    { "say": "Except me.", "set": "court", "sky": "night", "shot": "close", "do": "dribble" },
    { "huss": 6, "set": "court", "sky": "night", "shot": "low", "do": "dribble" }
  ]
}
```

Each beat is one camera shot with either `say` or `huss` (the number of shouts: 6 is the classic, two quick bursts of three). Everything else is optional:

| Field | Values |
|---|---|
| `set` | `town` `court` `party` `gym` `office` `bedroom` `busstop` (a bench on the sidewalk, the road behind) `kitchen` (a table, with `"plates": 4`) `garage` (shelves of sleeping balls) `forest` (at night, eyes blink between the trees) |
| `sky` | `day` `dawn` `dusk` `night` |
| `shot` | `wide` `mid` `close` `low` `high` `push` (slow zoom in) `side` `orbit` `far` (4 people on a bench) `duo` (the hero beside one townsperson: use `"crowd": 1`) |
| `do` | What the hero does: `idle` `walk` `run` `dance` `dribble` `lift` `pushup` `type` `sleep` `jump` `point` `phone` `pull` `shiver` `sit` (on the bench) `sad` (looks down) |
| `crowd`, `crowdDo`, `crowdShirt` | Number of townspeople, their action, one shirt color for all (police, a team) |
| `with` | Dresses the first townsperson, with the same fields as `look`. Use it to show the same person again, for example beside the hero in `duo` |
| `last` | Dresses the last townsperson, the same way as `with` |
| `standing` | Number of people who stand behind the others |
| `bus` | In `busstop`: `arrive` `stop` `leave` `pass` |
| `bench` | In `busstop`: the width, 8 for two people, 13 for three, 17 for four. Use `0` to hide it when people stand or run there |
| `at`, `face` | Moves the middle person left or right (-1.9 is the left seat), or turns them (1.35 runs to the right) |
| `hero` | `false` leaves the hero out |
| `look` | Dresses the person in the middle as someone else, such as the baker. Same fields as the top-level `hero` |
| `wear` | Adds something to the hero, who stays the narrator: `{ "tophat": true }`, or `{ "medal": true }` for a thank-you at the end. Good for evidence in the last shot |
| `left` | `"tophat"` leaves a hat on the desk (`office`) or the ground, for someone who is gone. Use it with `"hero": false` |
| `look` extras | `"tophat": true` adds a top hat, `"santa": true` adds a Santa hat, `"beard": true` a white beard |
| `sign` | A big sign behind them, 1 to 3 words |
| `hold` | Extra seconds at the end. Use about 1.6 on the last beat |
| `seconds` | Exact beat length, to match a sound's timing |

`"theme": "christmas"` at the top level adds snow, a lit tree, presents, Santa hats on the crowd and sleigh bells.

What works: `sit` goes with `busstop`, for the hero and for `crowdDo`, and seats everybody in a row. `walk` and `run` in `forest` bring the hero toward the camera. `pull` goes with `duo`. `type` goes with `office`, `sleep` with `bedroom` or `office`. `dribble`, `lift`, `pushup`, `run` and `jump` keep time with the huss. Change `set` or `shot` on every beat. Use `wide` for crowds of 6 or more.

## Sound

These videos use a deep, flat AI voice played faster, like tape, so the pitch rises with the speed. `tape` sets that, and `speed` sets the pace without changing the pitch. The huss is a separate chipmunk shout that the script synthesises: in a tenth of a second the pitch jumps to about 475 Hz and falls to 290 Hz, on a bright "uh", then a short, thin "ss" closes the word. Keep that "ss" short and high: a long or low one sounds like a swish, and with none the word becomes "huy". The timing (about 0.2 s apart, bursts 0.97 s apart) was measured on a real video in this style, so keep it. `voice.huss` multiplies its pitch, for example 1.2 for squeakier. A quiet original tune in D minor plays underneath; `"music": false` at the top level of the spec turns it off. It is the same gag, not a copy of the viral recording, which belongs to the person who made it. Do not download, rip or clone that recording. Offer these when the user wants it closer:

- **Their own voice, the funniest option.** Record `huss.wav` (all the breaths of one huss beat) and, if they like, `01.wav`, `02.wav`... for the lines, numbered by beat. Render with `--clips <folder>`. A beat with no recording keeps the computer voice.
- **The real sound.** Render with `--mute`, post it, and add the sound from the app's own sound library. This is the only way to get the exact voice, huss and music, so go straight to it when the user says "exact" or "the same". Ask for a screen recording of the sound, measure when each line starts, and set `seconds` on every beat to match. With `--mute` such beats need no voice. Keep the recording out of the video.

Other narrators: `am_fenrir` (higher), `am_adam`, `am_puck`, `am_liam`. `--audio` writes only the sound, for a fast check. Characters are original blocky people: add no Roblox logo and no copy of a real game's assets.
