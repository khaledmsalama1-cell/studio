# Files and API

There is no database. Everything the studio knows is a file in this repo, and the app, the `npm run` scripts and the agents all read and write the same ones. This page is the contract between them.

## A project: `projects/<brand>/<YYYY-MM-DD>-<name>/`

| File | Written by | What it holds |
|---|---|---|
| `project.json` | `npm run new`, the app | Settings and status, plus a copy of the brand's look at the time |
| `content.json` | you, agents, the app | The scenes: the source of everything below |
| `brief.md` | you, agents | Goal, hooks, and a `**Platforms:**` line that decides which captions are needed |
| `caption.md` | you, agents | One `## Platform` section per post |
| `assets/` | `npm run voice`, uploads | `voiceover.mp3`, `music.mp3`, photos and clips, `brand/` logos |
| `captions.json` | `npm run voice` | Every script word with its start and end |
| `timing.json`, `index.html` | `npm run build` | Scene timings and the composition |
| `results.json` | `npm run results`, the app | After posting: each post's link and numbers |
| `out/` | `npm run render` | `<project>.mp4`, `<project>-1x1.mp4` and so on, `slide-01.png` and so on, `thumbnail.jpg` |

### project.json

| Field | Meaning |
|---|---|
| `brandSlug`, `format`, `engine`, `static`, `language`, `createdAt` | Set when the project is made |
| `brand`, `logos` | Colours, fonts, motion, handle and logos copied from `brand.json`. `npm run brand:sync` refreshes them |
| `status` | `draft`, `in-review`, `ready`, `posted` or `archived` |
| `publishAt` | When it should go out: `2026-12-28` or `2026-12-28T18:00`, local time. Missing means it isn't on the plan |
| `postedAt` | The day it was marked as posted |

### content.json

`format`, `width`, `height`, `static`, `captions { enabled, wordsPerChunk, top }`, `voiceover { file, voice, tail }`, `music { file, volume }` and `scenes`.

Each scene has a `type` (`hook`, `point`, `list`, `stat`, `quote`, `media`, `cta`) and `text`. Depending on the type it can also have `sub`, `kicker`, `items`, `value`, `author`, `src` or `button`. `say` is the spoken line, and `duration` is used only when there's no voiceover. Wrap a word in `*asterisks*` to colour it. `bg` is the brand colour behind it (`primary`, `secondary`, `accent`, `bg`). A `media` scene can have `frame`: `"arch"` or `"card"` stands the photo or clip on the bottom edge, with the words above it (beside it on a wide canvas); without it the photo fills the design. Which way a scene reads comes from its words, not from a setting.

### captions.json

`{ source, script, words: [{ text, start, end }] }`. `script` is what the voiceover was made from. If it no longer matches the scenes, the voiceover is out of date.

### caption.md

```md
## Instagram
The caption, with hashtags.

## YouTube Shorts
Title: Is your coffee stale?
The description.
```

Headings are matched by platform name: Instagram, TikTok, YouTube or Shorts, LinkedIn, Facebook, X or Twitter, Threads, Pinterest. One section can cover two ("Instagram & Facebook"). HTML comments are ignored. Limits live in `PLATFORMS` in `scripts/lib/publish.mjs`.

### results.json

`{ "tiktok": { url, views, likes, comments, shares, saves, posted_at, checked_at } }`, one post per platform. Fetched for Instagram, TikTok, YouTube and Facebook, typed by hand for the rest. A number the platform hides is left out, not zero.

## Other folders

| Path | What it holds |
|---|---|
| `brands/<slug>/brand.json` | The brand DNA. Fields: [brand.md](brand.md), schema: `docs/brand.schema.json` |
| `brands/<slug>/research/` | Website and social research. `social/posted-<platform>/` is the brand's own posts, rewritten from every `results.json`; don't edit it |
| `projects/<brand>/calendars/*.md`, `campaigns/*.md` | Plans written by agents, shown on the Plan page. The first `# Heading` is the title |
| `library/` | Imported media and voice samples |
| `.env` | API keys. Never committed |
| `app/.data/` | The app's own state, never committed: `settings.json`, `jobs.json`, `registry/`, `trash/<time>/<path in the repo>`. `STUDIO_DATA` moves it, for tests or a second copy |

## The ready check

`npm run ready -- <project>` lists what stands between a project and posting, and exits with 1 while there's something to fix. The editor, the Plan page and Home show the same results (`checkFolder()` in `scripts/lib/publish.mjs`).

- **Fix:** empty or sample scenes, missing media, words the brand avoids, a voiceover or export older than the script, brand colours that changed since, a video too long for a planned platform, a missing caption or one over the limit.
- **Tip:** more than seven words on screen, or a number that isn't in `brand.json` or the brief.

## HTTP API

Served on `127.0.0.1` only, to the app's own page (Host and Origin are checked). It isn't a public API and has no versions. Errors are `{ "error": "What went wrong, in words" }` with a 4xx or 5xx status. Actions that take a while answer with a job, which you follow at `/api/jobs/:id/stream`.

| Area | Routes |
|---|---|
| Projects | `GET, POST /api/projects` · `GET, DELETE /api/projects/:brand/:id` · `PUT …/content?rev=`, `…/brief`, `…/caption`, `…/status`, `…/plan`, `…/results` · `DELETE …/results/:platform` · `POST /api/projects/:brand/results` · `POST …/duplicate`, `…/rename`, `…/assets` · `POST …/run/voice`, `build`, `render`, `snapshot`, `preview`, `sync`, `results` |
| Brands | `GET, POST /api/brands` · `GET, PUT, DELETE /api/brands/:slug` · `POST …/logo`, `…/assets`, `…/extract` · `GET /api/brand-starters` · `POST /api/brands/from-starter` |
| Plan, trash | `GET /api/plan/docs` · `GET /api/trash` · `POST /api/trash/:key/restore` · `DELETE /api/trash/:key` |
| Research | `GET, POST /api/research` · `GET /api/research/:brand/:key` · `POST …/hooks` |
| Library, voices | `GET /api/library` · `GET /api/library/voices` · `POST /api/library/sample`, `…/upload` · `PUT /api/library/folders` · `GET /api/voices` |
| Agents, jobs | `GET, PUT /api/agents` · `POST …/:id/install`, `…/:id/test` · `POST, DELETE …/:id/key` · `GET /api/skills` · `POST /api/chat`, `…/:id/message`, `…/:id/answer/:ask` · `GET /api/conversations` · `GET /api/jobs`, `…/:id`, `…/:id/stream` · `POST …/:id/cancel` · `GET /api/events` |
| Apps, registry | `GET /api/apps` · `POST …/:id/install`, `connect`, `folder`, `remove` · `POST /api/apps/custom` · `GET /api/registry`, `/api/templates` · `POST /api/registry/refresh` · `PUT /api/registry/sources` |
| Everything else | `GET /api/overview`, `/api/meta`, `/api/doctor` · `GET, PUT /api/settings` · `POST /api/settings/test`, `/api/settings/fix/:id` · `GET /files/*`, `/media/:i/*` (streamed, with ranges) |

**Saving scenes.** `GET` a project returns `rev`, a fingerprint of `content.json`. Send it back as `?rev=` when saving. If the file changed in between, for example because an agent wrote it, the answer is `409` and nothing is overwritten. Without `rev` the save always goes through. The brief and captions work the same way with `was`, the text being replaced.

**Talking with an agent.** `POST /api/chat` takes `{ prompt, sessionId?, title?, meta? }` and answers with a job; `sessionId` continues a conversation. In the job's events, `ask` is something the agent waits for. Answer it with `{ decision: "allow" | "always" | "deny" }`, or `{ answers: { "<question>": ["<choice>"] } }`. The command that runs is always the one that was asked about, whatever the page sends.

**Staying up to date.** `/api/events` sends `job` when a task moves on, and `files` with the changed folders (`["projects/ember/2026-12-28-launch"]`) when anything on disk changes.

**Moving folders.** Rename and delete answer `409` when another program has a file in the folder open, and refuse while a task is running for the project. A brand can't be deleted while projects use it.

## MCP: the studio for other agents

`scripts/mcp.mjs` speaks MCP over stdin and stdout, and calls the routes above, so the app has to be running (`STUDIO_PORT` if it isn't on 4317). Connect it from Settings → Outside the app.

| Tool | Does |
|---|---|
| `studio_overview`, `get_brand`, `get_project` | Look things up |
| `create_project`, `write_project` | Start a project; change scenes, brief, captions, date or status. An edit made meanwhile isn't overwritten |
| `run_step`, `check_task` | Voice, build or render, and how it's going |
| `get_workflow` | The skills in `.claude/skills/`, also offered as MCP prompts |

It can't delete anything, change settings or read keys.
