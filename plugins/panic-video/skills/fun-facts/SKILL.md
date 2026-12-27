---
name: fun-facts
description: "Make short vertical fun fact videos (MP4, 1080x1920) for TikTok: a deadpan blocky host under a big card with emoji, numbers and bars, each fact checked on the web first. Puts them in Panic Studio to approve. Use when the user says 'fun fact video', 'did you know video', 'make 5 fun facts', or wants a short about animals, space, food, history or the body. Not for a story (use in-this-town), code (use coding-tips) or a long study video (use explainer-video)."
---

# Fun facts

One surprising true thing, told by somebody who is not impressed.

1. **Pick the fact.** Use the topic of the user, or pick one. Run `node ${CLAUDE_SKILL_DIR}/../studio/scripts/queue.mjs list` and do not repeat one.
2. **Check it before you write.** Search the web and find two good sources, such as a museum, a university, NASA or a science magazine. Look for what the popular version gets wrong, and say the careful version: "can stop for a moment", not "stops". If the sources disagree, or you find only lists of fun facts, take another fact. Put the links in `"sources"` at the top level of `spec.json`.
3. **Write 6 to 9 beats:**
   - **The fact, at once.** "A banana is a berry." No "did you know", no hello.
   - **Why it is true,** in two or three short lines. One idea per line, with a picture on the card.
   - **What it would be like for a person.** This is the joke: "You run for the bus, and your heart says no."
   - **A last line that closes it,** flat and kind, or a new way to see the thing. No "follow for more" and no sign-off.
4. **Make it** by `${CLAUDE_SKILL_DIR}/../in-this-town/references/explain.md`. A finished one: `${CLAUDE_SKILL_DIR}/example/spec.json`. One huss at most, at the most absurd moment.
5. **Give the sources** in your reply, one line per video.

No health, money or legal advice, no facts about private people, and nothing that makes a group of people the joke.
