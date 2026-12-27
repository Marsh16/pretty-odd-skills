---
name: swarm
description: "Make many 'In this town...' videos in one go, each with its own story and caption, and put them in Panic Studio for the user to review and approve later. Use when the user says 'swarm', 'make 5 videos', 'bulk videos', 'make many videos at once', or wants a batch for TikTok. Also for a mix with fun facts and coding tips. Not for one video (use in-this-town) and not for reviewing or posting (use studio)."
---

# Swarm

You make a batch without questions. The user judges the videos later in the studio, so the review there replaces the story approval and the "is it good to post" question of `in-this-town`.

`Q` is `node ${CLAUDE_SKILL_DIR}/../studio/scripts/queue.mjs`. `TOWN` is `${CLAUDE_SKILL_DIR}/../in-this-town`.

1. **How many:** the number the user gave, or 5. At most 10 in one run: say so if they want more, and offer a second run.
   If the user wants fun facts or coding tips, read `fun-facts/SKILL.md` or `coding-tips/SKILL.md` next to this skill and follow it for those videos. Steps 2 to 5 are for the town stories.
2. **Read** `TOWN/SKILL.md`, above all "The story" and "spec.json", and the caption rules in `${CLAUDE_SKILL_DIR}/../tiktok-upload/SKILL.md`. Run `Q list` to see the points that are used already.
3. **Write all the points first,** in one list: the point, the person, what the rule hides, and why only the hero can help. Compare them with each other and with the queue. Replace any two that share a feeling, a job or an ending. A batch of the same story in different hats is worse than fewer videos.
4. **Write each video** in `~/Movies/in-this-town/<short-name>/` (small letters, numbers and dashes):
   - `spec.json`, as in `TOWN`, plus `"point"` at the top level: the one true sentence. The studio shows it.
   - `caption.txt`

   For more than 4 videos, share them between up to 4 subagents, with their points from step 3 and the paths of the files to read. Each one writes and checks its own folders.
5. **Test each story** against the list in `TOWN/SKILL.md`. Read only the lines, as somebody who knows nothing. Rewrite a weak one, or drop it and say so.
6. **Check the stills** of each: `node TOWN/scripts/make_video.mjs <spec.json> <scratch folder>/<name>.mp4 --sheet`, two at a time. Look at every sheet, and fix hidden faces and people inside furniture.
7. **Render:** `Q render` makes everything that is new, two at a time, with the huss that is safe to post. It takes about a minute per video, so run it in the background. Fix a FAILED one and run it again.
8. **Open the studio** with the `panic-video:studio` skill. Give the list of titles with their points, say that you checked the pictures but cannot hear the sound, and stop. Do not post anything.
