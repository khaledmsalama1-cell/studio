# Roadmap

What the studio can't do yet, and what's worth doing next. The order is a recommendation, not a promise.

## Next

1. **Produce a week in one go.** Pick several projects on the Plan page and run voice, build, render and the ready check for each, one after another. Say what the voiceovers will cost first.
2. **Carousels as PDF** for LinkedIn, which doesn't take separate images as a carousel.

## Known limits

- **Only Claude can ask and listen while it works.** Codex and Gemini answer when they're done ([why](decisions.md)).
- **Conversations started in a terminal aren't listed in the app.** Their work shows up, the conversation doesn't.
- **Posting is manual** ([why](decisions.md)).
- **Numbers come when you ask.** Nothing checks posts on its own. Instagram and TikTok often refuse yt-dlp, and LinkedIn, X, Threads and Pinterest aren't fetched at all: type those views in. One post per platform per project.
- **One person, one computer.** No accounts, no sync. Two people share work through Git.
- **The trash never empties itself.** Watch it if you delete many rendered projects.
- **Times on the plan have no time zone.** 18:00 means 18:00 wherever you open it.
- **The scene editor's preview is close, not exact.** The Frames tab shows the real render.
- **The ready check can't judge taste.** It finds a number that isn't in the brand profile, not a claim that's untrue in words.
- **Platform limits change.** They're written down in `PLATFORMS` (`scripts/lib/publish.mjs`) and `templates/copy/platforms.md`; nothing updates them.

## Technical debt

- `BrandDetailPage.tsx` is over 1,000 lines. Split it by section, the way the project page was.
- Voices, HyperFrames and other tools run through `npx` with a pinned version, so the first run of each needs the internet.
- Views have no automated tests. If they start breaking, add a few browser tests for the main path rather than unit tests for components.
