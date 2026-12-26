# Studio UI

A local web app for everything in this repo. Start it from the repo root:

```bash
npm run app            # installs + builds on first run, then serves http://127.0.0.1:4317
npm run app:dev        # hot reload: UI on http://127.0.0.1:5173 updates as you edit app/web, API restarts on app/server edits
```

| Page | What you do there |
|---|---|
| **Home** | Tell the agent what you need, or click a format and start. Below: what's half done, what goes out next, templates in your brand and new ideas for posts |
| **Create** (the button on top) | Any format, common sizes such as a YouTube thumbnail, your own size, or a search ("quote", "tiktok"). One click makes it and opens it |
| **The editor** | Opens for every project. Click words to change them, drop a photo on the design, drag scenes into order. The bar above the design changes with what you clicked. Beside it, one panel at a time: **Layouts** (and starting over from a template), **Script** with the time each line takes, **Media** from the project or library, **Sound** (voiceover, your own recording, captions, music), **Brand** and **Brief**. Space plays it with voice and captions. Everything saves itself and can be undone. **Export** says what to fix first, then saves, builds, checks and renders, also in other sizes. **Post** has the files, a caption to copy for each platform, the posting date and, once it's out, its numbers. The ••• menu has the status, exact frames from the engine, duplicate and delete |
| **Projects** | All your work at its real proportions. Filter by status and format, search, rename, duplicate, delete. Deleted projects go to the trash, where you can restore them |
| **Templates** | Every template drawn in your brand. Use it as it is, or type a topic and let the agent write it |
| **Plan** | A month of what goes out when, with what each project still needs. Drag a project onto a day, create something for a day, and read the calendars and campaigns agents wrote. On a phone it's a list |
| **Brands** | Add a brand from a website (`/brand-dna`), from an idea (`/brand-create`), or borrow one of 100 ready-made ones. A brand's page opens on its cover: colours with live contrast checks, logos, type, narrator, photos, audience, research and the raw brand.json. Changes wait for **Save changes** |
| **Library** | Every render, voiceover and import, from every project, in one place. Drop files anywhere to add them, or watch a folder (e.g. Voice Studio's exports). **Voices:** your ElevenLabs voices and the free Kokoro ones read a line you type, and one click makes one a brand's narrator. Samples are kept in `library/samples/`, so hearing them again costs nothing |
| **Research** | Paste a profile link to pull posts from Instagram, TikTok, YouTube or Facebook; see breakout posts, what lengths, days, hours and hashtags perform, the hooks of the top videos, and insights written by the agent |
| **Apps** | Add tools, skills and connectors: video engines (HyperFrames, Remotion), voice (ElevenLabs, Kokoro, Voicebox, Chatterbox, Parakeet), AI generation (fal, Replicate, HeyGen), research (yt-dlp, Apify, Meta), publishing (Postiz), Claude skills and design connectors. Each app installs from a fixed recipe in `apps/catalog.json`, saves its API keys to `.env`, adds its MCP connector to `.mcp.json`, or connects an export folder to the Library. **Add from a link** takes a GitHub skills repo (`owner/repo`), a remote MCP URL, or an MCP package. What's installed is written to `apps/INSTALLED.md` for the agent |
| **The agent** | On every page: the yellow disc, or Ctrl J. Ask in your own words, or type `/` to pick a skill. You see the skills and specialists it uses and each step it takes; Claude can ask you something, wait for approval of a command or a plan, and read what you add while it works. It knows which project, brand or report you have open. A conversation continues with the agent it began with, here or in a terminal. `/agent` is the same thing on its own page |
| **Search** | Ctrl K: brands, projects, research and pages |
| **Activity** | Everything that runs, with its full log: beside your work, or on its own page. A strip at the bottom shows running tasks that aren't the agent's |
| **Settings** | Agents (connect Claude Code, Codex or Gemini CLI: install, sign in with your account or an API key, test, pick one), service keys (written to `.env`), what the agent may do without asking, using the agent outside the app, studio defaults, theme, system check |

**Two shared collections.** Apps and Templates also read two GitHub repos: [studio-apps](https://github.com/khaledmsalama1-cell/studio-apps) and [studio-templates](https://github.com/khaledmsalama1-cell/studio-templates), which holds the brand starters too. The server fetches each `index.json` with your `gh` login (so private repos work), caches it in `app/.data/registry/`, and refreshes daily or on **Apps → Sources → Refresh**. Apps from there can only add connectors, keys, folders or copied skills, never run commands.

## How it works

- `app/server/` — a small Node server (Hono) bound to **127.0.0.1 only**, with Host/Origin checks so other sites can't call it. It reads and writes the same files as the CLI (`brands/`, `projects/`, `.env`) and runs the same `npm` scripts as child processes. Files are only served from `brands/`, `projects/` and `research/`.
- Long actions are **jobs** (`app/server/core/jobs.mjs`) streamed to the browser over Server-Sent Events; history is kept in `app/.data/jobs.json`.
- **Agents** are the command-line tools, started in the repo (`app/server/features/agents/`). `adapters.mjs` knows how each is started and turns whatever it prints into the same chat events; `run.mjs` starts a task, passes on messages and answers. Each uses its own sign-in (your Claude, ChatGPT or Google account) or an API key from Settings → Agents, and reads the studio's instructions (`CLAUDE.md`; Codex via `AGENTS.md`, Gemini via `GEMINI.md`).
- **Claude stays on the line** (`talks` in `agents.mjs`): `claude -p` with JSON lines both ways, so it can ask and be told things. Codex (`codex exec --json`) and Gemini (`gemini -p`) get one message and answer when they're done.
- **Settings → Permissions** lists what an agent does without asking (at first: edit files, run the studio's npm scripts, HyperFrames, ffmpeg). Claude asks about the rest, and Always allow adds a rule there. Codex and Gemini can't ask: the list becomes Codex's sandbox and Gemini's approval mode, and what's refused is reported in the chat.
- **Files changing on disk** reach open pages within a second or so, whoever changed them (`core/watch.mjs`, sent through `/api/events`).
- **Other apps** use the studio through `scripts/mcp.mjs`, a small MCP server that passes everything on to the running app. Settings → Outside the app shows how to connect each one.
- Signing in to an agent happens in a terminal (`claude auth login`, `codex login`, or `gemini` → Sign in with Google); the Agents card shows the command and updates on its own when you're done.
- `app/web/` — React + Vite + Tailwind. The editor draws scenes itself (`shared/scene/ScenePreview.tsx`), with the same numbers the build uses: `scripts/lib/layout.mjs` for where words go on each size, `scripts/lib/timeline.mjs` for when things are on screen. `@studio/` points at `scripts/lib/`. **••• → Check exact frames** shows what the engine really draws. A project whose `index.html` has no `@build` markers was made by hand: the scenes don't reach it, so the editor opens on Post.

## Code layout (feature-based)

Both halves of the app are organised by feature: everything about brands lives in one folder, everything about projects in another, and so on. Shared plumbing sits apart from the features.

```
app/
├── server/
│   ├── index.mjs                 # bootstrap: Host/Origin guard, registers every feature, serves the built UI
│   ├── core/                     # shared by all features
│   │   ├── paths.mjs             #   repo paths, safe file access, JSON/text reading
│   │   ├── jobs.mjs              #   background jobs (child processes) + their event streams
│   │   ├── watch.mjs             #   notices files changing on disk
│   │   ├── settings.mjs          #   app/.data/settings.json (permissions, studio defaults, agent choice)
│   │   ├── env.mjs               #   .env keys the UI may write
│   │   ├── http.mjs              #   bad()/need() errors, job response envelope
│   │   ├── stream.mjs            #   sending files with ranges, and closing them before a folder moves
│   │   ├── trash.mjs             #   moving, deleting and restoring folders
│   │   └── scripts.mjs           #   running scripts/*.mjs with the server's Node
│   └── features/<name>/          # one folder per feature: its logic (<name>.mjs) and routes (routes.mjs)
│       ├── home/  brands/  projects/  plan/  trash/  research/  voices/  files/
│       ├── agents/               #   agents.mjs (which there are, sign-in), adapters.mjs (how each talks), run.mjs (a task),
│       │                         #   conversations.mjs, skills.mjs
│       ├── jobs/  settings/  library/  apps/  registry/
└── web/src/
    ├── main.tsx                  # entry: providers + router
    ├── app/                      # the shell: router, Layout (useShell), Navigation, SidePanel, TaskStrip, Logo, styles.css (the design tokens)
    ├── shared/                   # used by every feature
    │   ├── api/                  #   client.ts (requests, errors), types.ts, queries.ts
    │   ├── hooks/                #   useAutosave, useUnsavedGuard, useRun, useConfirm, useCopy…
    │   ├── ui/                   #   UI kit (buttons, fields, dialog, panels), Popover, Toast, FormatMark, ScrollRow, Markdown, BarChart
    │   ├── scene/                #   ScenePreview: draws a scene in a brand's colours and fonts
    │   ├── theme.ts  format.ts
    └── features/<name>/          # pages, components and hooks of one feature
        ├── index.ts              #   its public API: other code imports from "@/features/<name>" only
        ├── home/  create/  projects/  plan/  library/  research/  trash/
        ├── brands/               #   the list, a brand's page, and kit/ (one file per section of it)
        ├── editor/               #   workspace.tsx (what's being edited) and the parts around it; tools/ (the side panels)
        ├── agents/  apps/  jobs/
        └── settings/             #   SettingsPage + controls.tsx + sections/ (one file per section)
```

Rules: a feature may import `@/shared/*`, `@/app/*`, and another feature's `index.ts` (components, pages) or `api.ts` (data), never its other files. `@/` is `app/web/src` and `@studio/` is `scripts/lib` (set in `vite.config.ts` and `tsconfig.json`); files the app reads from there can't use Node APIs. On the server, a new feature is a folder with a `register<Name>(app)` function added to `index.mjs`.

## Design

[design.md](design.md) has the idea behind the interface, every token and what it means, the parts to reuse and how screens are put together. Read it before adding UI. The rules people trip over most:

- No hex values, sizes or corners of your own: use a token. Cobalt is what you can press, yellow is the agent and nothing else.
- One primary button per view. No card inside a card.
- Container widths (`@xl:`) inside pages, window widths (`md:`) only in the shell and dialogs. Everything works from 390px.

**The shell.** `useShell()` (`app/Layout.tsx`) is what pages use from the window around them: running tasks (`jobs`), `openLog`, `openCreate`, `openSearch`, `say()` for a message with an optional Undo, and `compose(draft)`, which opens the agent with a message already written. The brand picked in the sidebar comes from `useStudioBrand()`.

## Code standards (logic apart from UI)

Every feature is split by job, so each file has one reason to change:

| Layer | Web (`app/web/src/features/<name>/`) | Server (`app/server/features/<name>/`) |
|---|---|---|
| **Data / HTTP** | `api.ts`: every request the feature makes. Query hooks (`useBrands()`, `useProject(brand, id)`) with the cache keys defined once, and actions (`saveBrand(slug, brand)`, `runProjectStep(…)`) that take the server's request body. Components never call `fetch` or the API client. | `routes.mjs`: reads the request (params, JSON, uploads as plain `{ name, bytes }`), calls the service, sends the response. No logic. |
| **Rules** | `model.ts`: pure functions and domain constants (filtering, sorting, recommendations, scene operations, permission mapping, contrast…). No React, no requests, so they're unit-tested directly. | `<name>.mjs`: the service. Reads and writes files, validates, starts jobs. Pure pieces (`renameStarter`, `voiceProvider`, `parseAppLink`, `parseDoctor`…) are exported and unit-tested. |
| **State** | `use….ts` hooks for stateful flows (`useServiceConnection`, `useAgentSetup`, `useChat`, `useCreate`). Generic ones live in `shared/hooks/` (`useRun`, `useConfirm`, `useKeyEntry`, `useCopy`). | `core/`: shared plumbing (paths, jobs, settings, `.env`, errors, file streaming). |
| **View** | Components: render what hooks and models give them, and call actions. | (none) |

When adding to a feature: a new request goes in `api.ts` (or the service + `routes.mjs`), a new rule goes in `model.ts` (or the service) with a test, and the component only wires them up.

Pages load on demand: a new page is a `lazy` route in `app/router.tsx`. If a page fails, its error page shows inside the layout and the menu keeps working.

**Saving.** Text that people type saves itself through `useAutosave`; a page with a Save button uses `useUnsavedGuard`. Deleting never needs a confirmation when it can be undone: move the folder with `trashFolder()` and offer Undo with `useDelete()`.

**Tests:** `npm test` in `app/`. What they cover, and what to check by hand, is in [testing.md](testing.md). File formats and API routes are in [files.md](files.md).

Nothing here is exposed to the internet. Don't change the server to listen on `0.0.0.0`: it can run commands on your computer.
