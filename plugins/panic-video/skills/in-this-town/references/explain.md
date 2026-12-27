# The explain style

Used by `fun-facts` and `coding-tips`. The deadpan hero stands under a big card, and the card shows what he says. The renderer, the voice and the huss are the same as for "In this town".

## spec.json

At the top level: `"style": "explain"`, `"color"` (the background, a light and strong color), `"title"`, `"point"` (one sentence, shown in the studio), `"voice"` and `"hero"` as in the example. Then `beats`:

- `say` (a line) or `huss` (3), as in `in-this-town`. Write numbers as words in `say`.
- `do`: `idle`, `point`, `shiver`, `walk` or `run`. Not `jump`: it hides him behind the card.
- `hold`: extra seconds after the line. Use 0.2 to 0.4, about 0.8 after new code, and 1.4 on the last beat.
- `card`: stays until the next beat that has one.

| Card | Shows |
| --- | --- |
| `{"title": "10 < 9 ?"}` | Big words. `\n` starts a new line |
| `{"big": "🐙", "n": 3, "label": "three hearts"}` | One emoji, or `n` of them |
| `{"number": 243, "unit": "Earth days", "label": "to turn once", "big": "🔄"}` | A number that counts up. `big` is optional |
| `{"bars": [["One year", 225], ["One turn", 243]], "label": "in Earth days"}` | Bars from zero, 2 to 4 of them |
| `{"code": ["line 1", "line 2"], "tag": "wrong", "good": false, "mark": [2], "out": "[1, 10, 9]"}` | Code with colors. `out` is the output, a string or a list. `type: true` types it. `good` makes the tag red or green |

Code: at most 6 lines of 28 characters, or it is too small for a phone. An emoji must show the right thing: the planet emoji is Saturn, so it cannot stand for Venus.

## Make it

`TOWN` is the `in-this-town` skill folder, and `Q` is `node <studio skill folder>/scripts/queue.mjs`.

1. Write `spec.json` and `caption.txt` in `~/Movies/in-this-town/<short-name>/` (the queue folder for every kind of video). The caption follows the rules of `tiktok-upload`, without `#inthistown`.
2. `node TOWN/scripts/make_video.mjs <spec.json> <scratch folder>/<name>.mp4 --sheet`, then look at the sheet. Fix cut text, small code and a card that does not match its line.
3. `Q render`, in the background.
4. Open the studio with the `panic-video:studio` skill. Say that you checked the pictures but cannot hear the sound. Do not post: the user approves there first.

The length is 18 to 40 seconds. With no number from the user, make one video. For a batch, make at most 10, each about something different.
