# Decisions

Why the studio is built the way it is. Add an entry when a choice would surprise the next person, or when you undo one. Newest first.

## 13. A brand's own posts are one more research report (Dec 2026)

Numbers sit with the project that made the post (`results.json`), and `writeReports()` turns them into the same report social research makes. So the charts, the insights and the agents need nothing new. The studio knows one thing a scraper doesn't: the line the video really opens with.
**Cost:** a report is only as good as the links people paste, and "your usual" needs three posts per platform before it means anything.

## 12. Deleting moves a folder to a trash inside the repo (Dec 2026)

Projects hold hours of work and paid voiceovers, and not everything is committed. Delete moves the folder to `app/.data/trash/<time>/` and offers Undo, so no "Are you sure?" is needed. Only the Trash dialog deletes for good, and that asks twice.
**Cost:** the trash takes disk space until it's emptied. Nothing empties it automatically.

## 11. The server closes its own files before moving a folder (Dec 2026)

Windows won't move a folder while a file inside is open, and a video on screen keeps its file open on the server. So `withoutStreams()` in `core/stream.mjs` ends those streams, turns away reconnecting players until the move is done, then moves. Retrying alone didn't work: the player reconnects faster than the retry.

## 10. Edits save themselves, and the newest version on disk wins (Dec 2026)

You and an agent often work on the same scenes, brief or captions. Each save says which version it started from. If the file changed since, the server answers 409 and the editor asks which version to keep. We didn't try to merge: scenes are short, and a wrong merge is worse than a question.

## 9. One set of checks for "ready to post" (Dec 2026)

`scripts/lib/publish.mjs` holds every rule a machine can check. The terminal, the Publish tab, the Plan page, Today and the agents all use it, so they can't disagree. Taste stays with the `qa-reviewer` agent.

## 8. The studio doesn't post for you (Dec 2026)

Posting needs an app review by each platform and long-lived tokens on your computer. The Publish tab gets you to the last step instead: the file, the caption to copy, a link to the upload page, and Mark as posted. Scheduling tools can be added from the Apps page (Postiz).

## 7. The plan is a date on each project, not a separate calendar (Dec 2026)

A calendar file goes stale as soon as something moves. `publishAt` lives in `project.json`, so the Plan page, the agents and the terminal see the same date. Calendar documents keep the reasoning, not the status.

## 6. Captions show the script, timed by the audio (Dec 2026)

Speech recognition mishears: "Pour over" for "Pour-over", "or past" for "are past". `scripts/lib/align.mjs` matches what was heard to the script and keeps the script's words. For your own recordings it does so only when at least 60% of the script was heard. Below that you probably said something else, and the captions show what you said.

## 5. Agents are command-line tools run as jobs (2026)

Claude Code, Codex and Gemini run headless in the repo with their own sign-in. The studio never handles those accounts, and anything the app can do, an agent can do with the same files and scripts.
**Cost:** agents can't ask a question halfway, so instructions tell them to finish and put questions at the end.

## 4. The server listens on 127.0.0.1 only (2026)

It can run commands on your computer. It also checks Host and Origin, so another website open in your browser can't call it. There is no login because there is no remote access. Don't change either on its own.

## 3. HyperFrames by default, Remotion as an option (2026)

HTML and CSS are what agents write best, and the checks (safe areas, contrast) come with it. Both engines read the same `content.json` and `captions.json`. See [engines.md](engines.md).

## 2. Files are the database (2026)

Agents, scripts, Git and people can all read JSON and Markdown. No migrations, no sync, and history comes with Git.
**Cost:** lists are read from disk every time. That's fine for hundreds of projects, not for tens of thousands.

## 1. Few dependencies (2026)

The scripts need only Node and ffmpeg; the server adds Hono. Tests use Node's own runner. A dependency has to save more than a few lines.
