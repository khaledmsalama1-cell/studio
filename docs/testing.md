# Testing

```bash
cd app
npm test                                 # rules and services, about a second
npx tsc --noEmit --noUnusedLocals        # types
npx vite build                           # the UI builds
node ../scripts/check-secrets.mjs --all  # no keys or personal emails in tracked files
```

`.github/workflows/ci.yml` runs the same four on Windows and Linux, with Node 22 and the latest Node.

## What the tests cover

| File | Covers |
|---|---|
| `align.test.mjs` | Captions follow the script: misheard, missing and extra words, 500 random cases stay in order |
| `publish.test.mjs` | Every rule of the ready check, and reading `caption.md` |
| `plan.test.mjs` | Month grid, late and undated projects, day labels |
| `project-folders.test.mjs` | Duplicate, rename, delete and restore on real folders, also while a video plays; saves that would overwrite a newer version |
| `results.test.mjs` | Which links count, typed and fetched numbers, and the report they make |
| `agents.test.mjs` | Approvals, questions and messages while an agent works (against a stand-in for Claude), stopping, skills, watching files, the MCP server |
| `web-models.test.mjs`, `server-services.test.mjs` | The rules behind each page and service |
| `commands.test.mjs` | Finding and running command-line tools on Windows and elsewhere |

Two of them make `zz-…-<number>` folders in `projects/` and `brands/` and remove them at the end. If you stop the tests halfway, delete them yourself.

New rules go in `model.ts` or a service with a test. Views aren't unit-tested; check them by hand.

## Checking a UI change by hand

- 390, 768, 1024 and 1280 px wide, light and dark, no sideways scrolling
- With the agent open beside it (Ctrl J): the page gets narrower, not covered
- Keyboard only: reach it, see the focus ring, close it with Escape
- Empty, loading and error states, and long names
- With a video playing, if it touches project files (Windows locks open files)
- Work in a copy of the repo on another port (`PORT=4400 node server/index.mjs`), so your own projects stay out of it

For the agent, talk to a real one with Settings → Permissions → Claude model on Haiku: pick a skill with `/`, ask for a command that isn't allowed, answer a question, add a message halfway, stop it, plan first. Then edit a project in an editor and watch it change.

For the pipeline, make a real one: `npm run new`, `voice --provider kokoro`, `build`, `render`, `ready`.

## Last full check: 24 December 2026, Windows 11

Passed: the four commands above on Node 26. Every page and tab at 390, 768, 1024 and 1440 px, with and without the agent beside it: no sideways scrolling, no console errors. With Claude (Haiku): a skill from the menu, a question, a message halfway, a command allowed for good, stop, a plan turned down, continuing in a terminal, and Claude in another folder using the studio over MCP. An edit from outside showing up within a second, and typing while the page keeps refreshing. Earlier that day, before the new design: a reel from script to MP4 with the Kokoro voice, plan, publish, conflicts, rename and delete during playback, undo and trash.

Not checked: macOS, Safari and Firefox, a real phone, screen readers, Remotion, ElevenLabs, Codex and Gemini tasks, and connecting Claude Desktop or Cursor.
