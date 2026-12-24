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
| `web-models.test.mjs`, `server-services.test.mjs` | The rules behind each page and service |
| `commands.test.mjs` | Finding and running command-line tools on Windows and elsewhere |

Two of them make `zz-…-<number>` folders in `projects/` and `brands/` and remove them at the end. If you stop the tests halfway, delete them yourself.

New rules go in `model.ts` or a service with a test. Views aren't unit-tested; check them by hand.

## Checking a UI change by hand

- 390, 768, 1024 and 1280 px wide, light and dark, no sideways scrolling
- Keyboard only: reach it, see the focus ring, close it with Escape
- Empty, loading and error states, and long names
- With a video playing, if it touches project files (Windows locks open files)
- Work in a copy of the repo on another port (`PORT=4400 node server/index.mjs`), so your own projects stay out of it

For the pipeline, make a real one: `npm run new`, `voice --provider kokoro`, `build`, `render`, `ready`.

## Last full check: 24 December 2026, Windows 11

Passed: the four commands above on Node 22 and 26, also in a fresh clone. A reel from script to MP4 with the Kokoro voice. In the browser: Plan (drag, date picker), Publish, autosave and conflicts, rename and delete during playback, undo, trash, brand delete, leaving with unsaved changes, a page that fails to load.

Not checked: macOS and Linux since these changes, Safari and Firefox, a real phone, screen readers, Remotion, ElevenLabs, live social research, and tasks run by Codex or Gemini.
