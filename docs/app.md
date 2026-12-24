# Studio UI

A local web app for everything in this repo. Start it from the repo root:

```bash
npm run app            # installs + builds on first run, then serves http://127.0.0.1:4317
npm run app:dev        # hot reload: UI on http://127.0.0.1:5173 updates as you edit app/web, API restarts on app/server edits
```

| Page | What you do there |
|---|---|
| **Today** | What goes out next and what it still needs, recent projects, brands and research. Ask the agent for anything, or start from an empty format |
| **Brands** | Add a brand from a website (Claude runs `/brand-dna`) or create one with Claude (`/brand-create`); edit the DNA: colours with live contrast checks, fonts, logos, motion, tone, words to use/avoid, narrator voice (pick and preview your ElevenLabs voices, or Kokoro), personas, products, pillars, CTAs, hashtags, raw brand.json |
| **Projects** | Create reels, promos, landscape videos, carousels, posts, stories. The editor shows every scene as a live frame strip in the brand's colours and fonts; edit scenes, then run Voiceover → Build → Preview → Render. Upload media and your own voice recordings, check exact frames, edit the brief and post captions, and ask the agent to change a scene. Edits save themselves. **Publish** lists what's left to fix, gives you a caption to copy for each platform, and holds the posting date and the files. Rename, duplicate and delete are in the ••• menu; deleted projects go to the trash, where you can restore them |
| **Plan** | A month of what goes out when, with what each project still needs. Drag a project onto a day or pick its date, create something for a day, and read the calendars and campaigns agents wrote. On a phone it's a list |
| **Library** | Hear every voice and watch every result. **Voices:** your ElevenLabs voices (designed, cloned, added from the library) and the free Kokoro voices; type a line and press play to hear any voice read it (samples are cached in `library/samples/`, so replays cost nothing), play ElevenLabs preview clips, and set a voice as a brand's narrator. **Videos / Audio / Images:** every render and voiceover from every project, files you import, and files in folders you add (e.g. Voice Studio's export folder), with a video player and a shared audio player |
| **Apps** | Add tools, skills and connectors: video engines (HyperFrames, Remotion), voice (ElevenLabs, Kokoro, Voicebox, Chatterbox, Parakeet), AI generation (fal, Replicate, HeyGen), research (yt-dlp, Apify, Meta), publishing (Postiz), Claude skills (HyperFrames, Remotion, Anthropic) and design connectors. Each app installs from a fixed recipe in `apps/catalog.json`, saves its API keys to `.env`, adds its MCP connector to `.mcp.json`, or connects an export folder to the Library. **Add from a link** takes a GitHub skills repo (`owner/repo`), a remote MCP URL, or an MCP package. What's installed is written to `apps/INSTALLED.md` for Claude |
| **Registries** | The Apps page and Create picker also read two GitHub repos: [studio-apps](https://github.com/khaledmsalama1-cell/studio-apps) (167 apps) and [studio-templates](https://github.com/khaledmsalama1-cell/studio-templates) (110 templates). The server fetches each `index.json` with your `gh` login (so private repos work), caches it in `app/.data/registry/`, and refreshes daily or on **Apps → Sources → Refresh**. Registry apps can only add connectors, keys, folders or copied skills, never run commands. Templates appear under **Create → Templates**, drawn in your brand, and create projects with their scenes filled from brand.json. The same repo holds **100 brand starters** (fictional brands across 20 industries): **Brands → Add brand → From a template** copies one in under your own name, with the name, handle, hashtag and logo initials swapped |
| **Research** | Pull posts from Instagram, TikTok, YouTube or Facebook; see breakout posts, what lengths/days/hours/hashtags perform, the hooks of the top videos, and Claude-written insights |
| **The agent** | On every page: the yellow disc, or Ctrl J. Ask in your own words, or type `/` to pick a skill. You see the skills and specialists it uses and each step it takes; Claude can ask you something, wait for approval of a command or a plan, and read what you add while it works. It knows which project, brand or report you have open. A conversation continues with the agent it began with, here or in a terminal. `/agent` is the same thing on its own page |
| **Search** | Ctrl K: brands, projects and research |
| **Activity** | Everything that runs, with its full log: beside your work, or on its own page. A strip at the bottom shows running tasks that aren't the agent's |
| **Settings** | Agents (connect Claude Code, Codex or Gemini CLI: install, sign in with your account or an API key, test, pick one), service keys (written to `.env`), what the agent may do without asking, using the agent outside the app, studio defaults, theme, system check |

## How it works

- `app/server/` — a small Node server (Hono) bound to **127.0.0.1 only**, with Host/Origin checks so other sites can't call it. It reads and writes the same files as the CLI (`brands/`, `projects/`, `.env`) and runs the same `npm` scripts as child processes. Files are only served from `brands/`, `projects/` and `research/`.
- Long actions are **jobs** (`app/server/core/jobs.mjs`) streamed to the browser over Server-Sent Events; history is kept in `app/.data/jobs.json`.
- **Agents** are the command-line tools, started in the repo (`app/server/features/agents/`). `adapters.mjs` knows how each is started and turns whatever it prints into the same chat events; `run.mjs` starts a task, passes on messages and answers. Each uses its own sign-in (your Claude, ChatGPT or Google account) or an API key from Settings → Agents, and reads the studio's instructions (`CLAUDE.md`; Codex via `AGENTS.md`, Gemini via `GEMINI.md`).
- **Claude stays on the line** (`talks` in `agents.mjs`): `claude -p` with JSON lines both ways, so it can ask and be told things. Codex (`codex exec --json`) and Gemini (`gemini -p`) get one message and answer when they're done.
- **Settings → Permissions** lists what an agent does without asking (at first: edit files, run the studio's npm scripts, HyperFrames, ffmpeg). Claude asks about the rest, and Always allow adds a rule there. Codex and Gemini can't ask: the list becomes Codex's sandbox and Gemini's approval mode, and what's refused is reported in the chat.
- **Files changing on disk** reach open pages within a second or so, whoever changed them (`core/watch.mjs`, sent through `/api/events`).
- **Other apps** use the studio through `scripts/mcp.mjs`, a small MCP server that passes everything on to the running app. Settings → Outside the app shows how to connect each one.
- Signing in to an agent happens in a terminal (`claude auth login`, `codex login`, or `gemini` → Sign in with Google); the Agents card shows the command and updates on its own when you're done.
- `app/web/` — React + Vite + Tailwind. The scene frames (`shared/scene/ScenePreview.tsx`) mirror the HyperFrames template's layout so edits look like the render; the **Frames** tab shows the real rendered frames.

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
    ├── app/                      # the shell: router, Layout (useShell), Navigation, SidePanel, TaskStrip, Logo, styles.css
    ├── shared/                   # used by every feature
    │   ├── api/                  #   client.ts (requests, errors), types.ts, queries.ts
    │   ├── hooks/                #   useAutosave, useUnsavedGuard, useRun, useConfirm, useCopy…
    │   ├── ui/                   #   UI kit (buttons, fields, dialog, panels), Markdown, BarChart
    │   ├── scene/                #   ScenePreview: draws a scene in a brand's colours and fonts
    │   ├── theme.ts  format.ts
    └── features/<name>/          # pages, components and hooks of one feature
        ├── index.ts              #   its public API: other code imports from "@/features/<name>" only
        ├── home/  brands/  projects/  plan/  create/  library/  research/  trash/
        ├── agents/  apps/  jobs/
        └── settings/             #   SettingsPage + controls.tsx + sections/ (one file per section)
```

Rules: a feature may import `@/shared/*`, `@/app/*`, and another feature's `index.ts` (components, pages) or `api.ts` (data), never its other files. `@/` is `app/web/src` (set in `vite.config.ts` and `tsconfig.json`). On the server, a new feature is a folder with a `register<Name>(app)` function added to `index.mjs`.

## Design rules

The studio is one flat sheet beside a dark rail, and your brand's work is the only rich colour on it. Check these before adding UI.

- **Colour.** Every colour is a token in `app/web/src/app/styles.css`, with a light and a dark value. Don't write hex values in components, except when drawing a brand's own palette. Cobalt means "you can act on this". Yellow means the agent, or something live: never a warning, never decoration. Text needs at least 4.5:1 contrast in both themes.
- **The disc** (`Disc`) is the agent, wherever it appears: a ring at rest, lit while it works, a number when it needs an answer. Buttons that hand something to the agent carry it, and use its name through `useWho()`, not "Claude".
- **Surfaces.** Pages sit directly on the sheet. Group with space and hairlines first; use a bordered `Panel` only for something that's a unit of its own. `ground` is for wells, `raised` for fields and anything floating.
- **Type.** Instrument Sans for everything; headings are the same family, narrower. One scale: `text-meta` 12, `text-caption` 13, `text-body` 14, `text-ui` 15, `text-section` 19, `text-title` 34, `text-display` 48. Text shown in a brand's font may use its own size.
- **Shapes.** A pill (`Chip`) filters or suggests; a square-cornered `Button` does something. Give each view one primary button.
- **Selected** is a step of grey (`bg-hover`) or an ink border, never a filled colour block.
- **Motion.** Only overlays (dialogs, menus) animate in. Hover changes colour, nothing lifts or slides, and reduced-motion settings are respected.
- **Copy.** Sentence case, plain words, no exclamation marks. Counts go through `count()` in `shared/format.ts` ("1 project", "2 projects").
- **Width.** Pages must work from 390px up without scrolling sideways. They respond to the room they have, not the window: use container widths (`@xl:`, `@3xl:`) inside pages, so they reflow when the agent opens beside them. Window widths (`md:`, `lg:`) are for the shell and dialogs.

**The shell.** `useShell()` (`app/Layout.tsx`) is what pages use from the window around them: running tasks (`jobs`), `openJob`, `openCreate`, `openSearch`, and `compose(draft)`, which opens the agent with a message already written.

Shared pieces to use before writing your own, all in `app/web/src/shared/ui/`: `Button`, `LinkButton`, `Chip`, `SearchField`, `Input`, `Select`, `Tabs`, `Panel`, `PageHeader`, `Empty`, `Dialog`, `navItem` (side-menu rows), `Popover` (menus) and `ScrollRow` (sideways rows).

## Code standards (logic apart from UI)

Every feature is split by job, so each file has one reason to change:

| Layer | Web (`app/web/src/features/<name>/`) | Server (`app/server/features/<name>/`) |
|---|---|---|
| **Data / HTTP** | `api.ts`: every request the feature makes. Query hooks (`useBrands()`, `useProject(brand, id)`) with the cache keys defined once, and actions (`saveBrand(slug, brand)`, `runProjectStep(…)`) that take the server's request body. Components never call `fetch` or the API client. | `routes.mjs`: reads the request (params, JSON, uploads as plain `{ name, bytes }`), calls the service, sends the response. No logic. |
| **Rules** | `model.ts`: pure functions and domain constants (filtering, sorting, recommendations, scene operations, permission mapping, contrast…). No React, no requests, so they're unit-tested directly. | `<name>.mjs`: the service. Reads and writes files, validates, starts jobs. Pure pieces (`renameStarter`, `voiceProvider`, `parseAppLink`, `parseDoctor`…) are exported and unit-tested. |
| **State** | `use….ts` hooks for stateful flows (`useServiceConnection`, `useAgentSetup`, `useChat`, `useMediaFilters`). Generic ones live in `shared/hooks/` (`useRun`, `useConfirm`, `useKeyEntry`, `useCopy`). | `core/`: shared plumbing (paths, jobs, settings, `.env`, errors, file streaming). |
| **View** | Components: render what hooks and models give them, and call actions. | (none) |

When adding to a feature: a new request goes in `api.ts` (or the service + `routes.mjs`), a new rule goes in `model.ts` (or the service) with a test, and the component only wires them up.

Pages load on demand: a new page is a `lazy` route in `app/router.tsx`. If a page fails, its error page shows inside the layout and the menu keeps working.

**Saving.** Text that people type saves itself through `useAutosave`; a page with a Save button uses `useUnsavedGuard`. Deleting never needs a confirmation when it can be undone: use `trashFolder()` and pass `{ deleted }` to the page that shows `DeletedNotice`.

**Tests:** `npm test` in `app/`. What they cover, and what to check by hand, is in [testing.md](testing.md). File formats and API routes are in [files.md](files.md).

Nothing here is exposed to the internet. Don't change the server to listen on `0.0.0.0`: it can run commands on your computer.
