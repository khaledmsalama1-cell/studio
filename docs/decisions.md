# Decisions

Why the studio is built the way it is. Add an entry when a choice would surprise the next person, or when you undo one. Newest first.

## 20. The build and the editor read the same layout numbers (Dec 2026)

You edit on a drawing of the design, so it has to match the file you get. Where words go and when things are on screen live in `scripts/lib/layout.mjs` and `timeline.mjs`, without Node APIs, and both the build script and the browser load them. Every size is laid out with its short side at 1080 and then scaled, so a new size needs no numbers of its own.

## 19. Making a design starts with the design (Dec 2026)

Create used to ask for a name, an engine and a brand. Now a click makes the project, named after its format, and opens it. The brand is the one picked in the sidebar and the engine is a setting. An unwanted project costs nothing: deleting it can be undone.
**Cost:** more half-started projects called "Reel 2". Home and Projects show them as pictures, which is how people recognise their work anyway.

## 18. The editor replaces the project page and its steps (Dec 2026)

Voiceover, Build, Preview and Render were four buttons because they're four scripts. Nobody making a reel needs to know that. Export runs what's needed, and the scripts are still there for the terminal and for agents. The rest of the redesign, and what it borrows from Canva, is in [design.md](design.md).

## 17. Yellow is the agent (Dec 2026)

The old design used yellow for "live", "waiting" and warnings, and gave every page its own coloured cards. Now cobalt is the studio and what you can press, and yellow is only the agent, drawn as the disc from the logo. One look at the sidebar says whether it's busy or needs you.
**Cost:** warnings can't be yellow. They're words, with a red mark when something is really wrong.

## 16. Other apps reach the studio through the running app (Dec 2026)

`scripts/mcp.mjs` could have edited files itself. It calls the app instead, so the same checks apply (no overwriting a newer version, valid dates) and what another agent does appears on screen. It has no tool to delete, change settings or read keys, because the agent using it was started somewhere we can't see.
**Cost:** the app has to be running. The tools say so when it isn't.

## 15. Pages hear about changed files from the disk (Dec 2026)

An agent in a terminal, an editor and Git all change projects without telling the app. So the server watches `projects/` and `brands/` and tells open pages, instead of every writer having to report. Windows also announces files that were only read, so a change counts only if the file was just written.

## 14. Claude's conversation stays open while it works (Dec 2026)

Undoes part of 5. Claude Code can exchange JSON messages with the program that started it, so it can ask for approval, put a question, or read a message halfway. Before, it refused what wasn't allowed and guessed the rest. We use the command-line tool for this, not its SDK: no extra dependency, and people keep their own sign-in and version.
**Cost:** the messages for approvals aren't documented as a stable interface. Everything that depends on them is in `adapters.mjs` and `run.mjs`, and `agents.test.mjs` plays the other side. Codex and Gemini can't do this yet, so they work as before.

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

`scripts/lib/publish.mjs` holds every rule a machine can check. The terminal, the editor, the Plan page, Home and the agents all use it, so they can't disagree. Taste stays with the `qa-reviewer` agent.

## 8. The studio doesn't post for you (Dec 2026)

Posting needs an app review by each platform and long-lived tokens on your computer. Post, in the editor, gets you to the last step instead: the file, the caption to copy, a link to the upload page, and Mark as posted. Scheduling tools can be added from the Apps page (Postiz).

## 7. The plan is a date on each project, not a separate calendar (Dec 2026)

A calendar file goes stale as soon as something moves. `publishAt` lives in `project.json`, so the Plan page, the agents and the terminal see the same date. Calendar documents keep the reasoning, not the status.

## 6. Captions show the script, timed by the audio (Dec 2026)

Speech recognition mishears: "Pour over" for "Pour-over", "or past" for "are past". `scripts/lib/align.mjs` matches what was heard to the script and keeps the script's words. For your own recordings it does so only when at least 60% of the script was heard. Below that you probably said something else, and the captions show what you said.

## 5. Agents are command-line tools run as jobs (2026)

Claude Code, Codex and Gemini run headless in the repo with their own sign-in. The studio never handles those accounts, and anything the app can do, an agent can do with the same files and scripts.
**Cost:** an agent that can't ask halfway has to finish and put its questions at the end. Claude can ask since 14.

## 4. The server listens on 127.0.0.1 only (2026)

It can run commands on your computer. It also checks Host and Origin, so another website open in your browser can't call it. There is no login because there is no remote access. Don't change either on its own.

## 3. HyperFrames by default, Remotion as an option (2026)

HTML and CSS are what agents write best, and the checks (safe areas, contrast) come with it. Both engines read the same `content.json` and `captions.json`. See [engines.md](engines.md).

## 2. Files are the database (2026)

Agents, scripts, Git and people can all read JSON and Markdown. No migrations, no sync, and history comes with Git.
**Cost:** lists are read from disk every time. That's fine for hundreds of projects, not for tens of thousands.

## 1. Few dependencies (2026)

The scripts need only Node and ffmpeg; the server adds Hono. Tests use Node's own runner. A dependency has to save more than a few lines.
