---
name: tiktok-upload
description: "Post one finished video on TikTok: writes the caption and hashtags, checks the file, uploads it in the user's Chrome and, after the user says yes to the video and the caption, presses Post. The user only logs in. Without Chrome tools it copies the caption and opens the upload page. Use when the user says 'upload to TikTok', 'upload this too', 'post this video', 'write a TikTok caption', or approves a video made with in-this-town. Not for making or editing the video, or for a batch (use studio)."
---

# TikTok upload

The user approves and logs in. You do the rest. It is made for Mac.

## Steps

1. **Find the video.** Use the one the user just approved. If it is not clear which one, ask. If the user has not said the video is good, ask that first: "Is it good to post?"
2. **Write the caption** from the story, not from the file name. If you did not make the video in this session, read its `spec.json`, or look at a few frames taken with ffmpeg.
3. **Save it** next to the video, with the same name and `.caption.txt` at the end. If that file is there already, show it and ask before you replace it.
4. **Ask once, for everything:** show the caption, name the account (@panicexplains) and that everyone can see it, and ask: "Is the video good, is this caption OK, and shall I post it?" Change the caption until the user says yes. That yes covers the upload and the Post button, so do not ask again. A yes to only the video or only the caption is not a yes to post.
5. **Check the file:** `node ${CLAUDE_SKILL_DIR}/scripts/handoff.mjs <video.mp4> <caption.txt> --check`. Check the original, not a copy. If it warns that the huss is unknown, look for the render log, or ask.
6. **Fill in the upload page** (next section). If there are no Chrome tools, or it fails twice, hand over by hand ("Hand over by hand").
7. **Press Post** (the section after the upload page), then tell the user what is live. Say if you uploaded a compressed copy.

## Fill in the upload page

1. **Make a copy that fits:** `node ${CLAUDE_SKILL_DIR}/scripts/fit.mjs <video.mp4> <scratchpad folder>`. The browser tool takes at most about 10.4 MB and only files the session can read, so upload the copy from the scratchpad. The original is not changed.
2. Load the `claude-in-chrome` skill and open `https://www.tiktok.com/tiktokstudio/upload` in a **new tab** for each video. Another tab can hold a video that is not posted yet.
3. If the page asks to log in, stop. The user logs in and tells you when it is done.
4. Find the hidden file input and use `file_upload` on it. Do not click "Select video": it opens a file window that you cannot use.
5. Wait for "Uploaded". If TikTok offers automatic content checks, press Cancel and tell the user: it is a setting of their account. Close tips with "Got it".
6. TikTok fills the caption with the file name. Click in the box, press Cmd+A and Backspace, then type the approved caption with a space at the end, so that no hashtag list stays open.
7. Read the page back: the file name, "Uploaded", the caption, the account and who can watch.

## Press Post

Only after a yes in the chat to this exact video and caption, or for a video on the list of `studio`.

1. Check again that the page shows the right file, "Uploaded", the exact caption, the account @panicexplains, "Everyone" and "Now". If anything is different, stop and tell the user.
2. Press Post **once**. If TikTok asks to confirm because a check is still running, or shows a warning about copyright or its rules, or new terms, do not click through: leave it to the user.
3. Open the Posts page and find the video. The list can be slow: if the video is not there, wait and reload the page twice. Only when you see it, say that it is posted. "Only me" with "Content under review" is normal for the first minutes. If it is still not there, do not press Post again: tell the user what you see.
4. If TikTok shows a CAPTCHA, a login or a limit on posts, stop. The user handles it.

## Hand over by hand

`node ${CLAUDE_SKILL_DIR}/scripts/handoff.mjs <video.mp4> <caption.txt>` copies the caption, shows the video in Finder and opens the upload page in the user's browser. Then the user:

1. Logs in, if TikTok asks, and checks that it is the right account.
2. Drags the video from Finder onto the page.
3. Clears the caption box, because TikTok may fill it with the file name, then pastes with Cmd+V.
4. Checks the cover and who can watch, then presses Post.

Do not say the video is posted unless you see it on the Posts page. If it says "Only me" there, tell the user. If the user wants the caption again, `pbcopy < <caption.txt>` copies it.

## The caption

- **First line: the hook.** 3 to 10 words, in the deadpan voice of the video. Do not give away the ending.
- **Second line, only if it helps:** one true fact from the video, or a question that is easy to answer in the comments.
- **Last line: 3 to 5 hashtags.** TikTok limits a post to 5. Use 2 or 3 about the topic and 1 or 2 about the style, such as `#brainrot` or `#inthistown`. No `#fyp`: it says nothing about the video.
- Keep it under 150 characters before the hashtags. One emoji at most.

Example:

```
in this town, everybody wakes up at 3am 🕒
do you check the clock too?

#sleep #3am #funfacts #inthistown #brainrot
```

## Rules

- **Never log in for the user**, and never ask for a password or a code.
- **Never press Post without the yes** described in "Press Post", and never twice for one video. Never press Discard.
- **Never post somebody else's recording.** If the user rendered with their own `huss.wav`, ask once if it is really theirs.
- **AI label:** TikTok asks for it on realistic AI scenes and on voices that copy a real person. A blocky cartoon with a computer voice does not need it. For anything realistic, tell the user to turn on "AI-generated content".
- Do not promise views, and do not write a caption that claims something the video does not show.
