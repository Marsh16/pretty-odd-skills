---
name: coding-tips
description: "Make short vertical coding tip videos (MP4, 1080x1920) for TikTok: a deadpan blocky host under a big code card that shows the mistake, the real output and the fix. All code is run first. Puts them in Panic Studio to approve. Use when the user says 'coding tip video', 'programming tip', 'make 5 coding tips', 'JavaScript tip video', 'Python tip video', or wants a short that teaches code. Not for general facts (use fun-facts) or a long lesson from a document (use explainer-video)."
---

# Coding tips

One mistake that people really make, and the one line that fixes it.

1. **Pick the tip.** Use the language or topic of the user, or pick one. Run `node ${CLAUDE_SKILL_DIR}/../studio/scripts/queue.mjs list` and do not repeat one. It must fit on a phone: at most 6 lines of 28 characters. If it needs more, take a smaller tip.
2. **Run the code before you write.** Run the wrong version and the fixed version in a scratch folder, and copy the real output to the card. If you cannot run that language here, check it in the official docs, and tell the user that it was not run. Say which version it needs when it is new.
3. **Write 6 to 9 beats:**
   - **The strange thing, at once.** "JavaScript thinks ten is smaller than nine."
   - **The code,** typed on the card, then the wrong output.
   - **Why,** in one line that a beginner understands.
   - **The fix,** with the changed line marked, then the right output.
   - **A flat last line** that closes the joke from the start.
4. **Say it, do not read it.** The voice never reads symbols. The card shows `n.sort((a, b) => a - b)`, and he says "tell it how to compare".
5. **Make it** by `${CLAUDE_SKILL_DIR}/../in-this-town/references/explain.md`. A finished one: `${CLAUDE_SKILL_DIR}/example/spec.json`. One huss at most, right after the wrong output.

Show good code: no real keys, names or private code of the user's projects, and nothing unsafe without the safe version.
