# Roadmap

What the studio can't do yet, and what's worth doing next. The order is a recommendation, not a promise.

## Next

1. **Produce a week in one go.** Pick several projects on the Plan page and run voice, build, render and the ready check for each, one after another. Say what the voiceovers will cost first.
2. **Carousels as PDF** for LinkedIn, which doesn't take separate images as a carousel.
3. **A second layout for headline scenes** (words at the top). Most variety for the least work, because every template gains from it. Photos have one: the arch and the card.

## Known limits

- **No free voice for Arabic.** Kokoro can't speak it. Use ElevenLabs, a recording, or make the video for music.
- **The app itself is in English.** Designs, captions and names can be in any language.
- **Only Claude can ask and listen while it works.** Codex and Gemini answer when they're done ([why](decisions.md)).
- **Conversations started in a terminal aren't listed in the app.** Their work shows up, the conversation doesn't.
- **Posting is manual** ([why](decisions.md)).
- **Numbers come when you ask.** Nothing checks posts on its own. Instagram and TikTok often refuse yt-dlp, and LinkedIn, X, Threads and Pinterest aren't fetched at all: type those views in. One post per platform per project.
- **One person, one computer.** No accounts, no sync. Two people share work through Git.
- **The trash never empties itself.** Watch it if you delete many rendered projects.
- **Times on the plan have no time zone.** 18:00 means 18:00 wherever you open it.
- **The editor's animations are simpler than the export's.** Words, places and times are the same. ••• → Check exact frames shows what the engine draws.
- **Videos in your own size always use HyperFrames.** Remotion has two fixed canvases.
- **The ready check can't judge taste.** It finds a number that isn't in the brand profile, not a claim that's untrue in words.
- **Platform limits change.** They're written down in `PLATFORMS` (`scripts/lib/publish.mjs`) and `templates/copy/platforms.md`; nothing updates them.

## Technical debt

- Scenes are drawn in three places: the build, the editor and Remotion. All three share `scripts/lib/layout.mjs` for direction, grounds and framed photos; Remotion still has its own numbers for the other scenes.
- Voices, HyperFrames and other tools run through `npx` with a pinned version, so the first run of each needs the internet.
- Views have no automated tests. If they start breaking, add a few browser tests for the main path rather than unit tests for components.
