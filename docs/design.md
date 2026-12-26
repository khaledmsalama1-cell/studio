# Design

What the app should look and feel like, and why. Read it before adding or changing a screen. How the code is organised is in [app.md](app.md).

## The idea

**The design is the page.** You click a format and you're looking at it, in your brand's colours. You type on it, drop pictures on it, and press play. Forms, build steps and settings don't stand between you and the thing you're making.

Three words decide close calls: **bold, hands-on, exact.** The studio's world is cut coloured paper, taken from the logo: solid blocks with clean edges that lie flat. So there are no gradients, no glass and no shadows on things that aren't moving.

## What was wrong (audit, December 2026)

| Problem | What it is now |
|---|---|
| A design was made in a long web form next to a small read-only picture | You edit on the design itself: click words and type, drop a photo, change the layout |
| No way to hear or watch a video without starting a second server | Play in the editor, with the voice and captions, timed like the export |
| No undo | Ctrl Z for every change, and Undo on every message about something removed or replaced |
| The page showed how the program works: Voiceover, Build, Preview, Render, Frames | One Export button. It saves, builds and checks by itself |
| Making something took name, engine and brand first | One click makes it. Name it later, in the editor |
| About 100 templates and 100 brands to borrow sat inside a pop-up | Templates is a page, and every one is drawn in your brand |
| Eight menu items of equal weight, with tiny labels on a black rail | A sidebar in two groups, making and material, with Create on top and your recent work below |
| Every page asked for the brand again | You pick a brand once, in the sidebar. Every page follows |
| Home was a message box and lists | Home shows what you can make, what's half done and what goes out next |
| White and grey, small text, colour only on buttons | Cobalt, a wide bold typeface, and a colour for each kind of format |
| Blank screens while loading | The shapes of what's coming, in the right place |
| A failed export showed a log | The menu says which scene is wrong and offers to have the agent fix it |
| Pages had a second sidebar and a second brand picker (Brand), or opened on an empty block (Library) | One sidebar. Brand opens on its cover, Library on your files |

## What we learned from Canva

Canva puts a lot of tools in one window and still feels simple. These are the reasons we found, and what each became here.

| In Canva | Here |
|---|---|
| The toolbar over the canvas changes with what you clicked | Same. Click the headline and it's about words. Click the design and it's about the layout, colour and picture |
| Tabs on the left open one panel beside the canvas | Layouts, Script, Media, Sound, Brand, Brief. One open at a time, and it can be closed |
| Click or drag to add something | Both work for media. Drop a file from your computer straight on the design too |
| Popular formats on the home page open a blank design at once | The paper sheets on Home, and Create anywhere |
| One box on the home page to search or ask | The message box on Home goes to the agent. Ctrl K searches |
| Your brand's colours come first in the colour menu | Your brand's colours are the only ones. Changing them is something you do to the brand |

**What we didn't take.** Free placement of every element: a scene has a layout, so an agent can write it and it stays readable at any size. And not its look: no gradients, no teal and purple.

Sources: [Canva's own overview of its redesign](https://www.canva.com/help/glow-up/) and [homepage guide](https://www.canva.com/design-school/resources/navigating-the-homepage), [Fast Company on the redesign](https://www.fastcompany.com/91313361/canva-unveils-its-biggest-redesign-in-13-years), and the written walk-throughs of the editor by the [NSW Department of Education](https://education.nsw.gov.au/teaching-and-learning/technology-for-learning/resources/professional-learning-resources/canva-for-education/canva-foundations/transcript-canva-editing-tools). Canva's pages turn away automated reading, so those were read through search summaries.

## The system

Every value is a token in `app/web/src/app/styles.css`, with a light and a dark version. Components never contain hex values, except to draw a brand's own colours.

### Colour

| Token | Means |
|---|---|
| `cobalt`, `cobalt-fill`, `cobalt-soft` | The studio, and what you can press. Fill for solid blocks, plain for text and lines, soft for "this one is open" |
| `signal` | The agent. Nothing else, ever: not a warning, not decoration |
| `short` coral, `feed` green, `story` pink, `long` blue | What kind of thing it is. Used through `FormatMark`, for drawings and not for text |
| `ink`, `ink-2`, `ink-3` | Text: main, second, quiet. All reach 4.5:1 on pages, panels, fields and wells |
| `surface`, `ground`, `desk`, `raised` | Pages; sidebar and wells; what a design lies on; fields and anything floating |
| `hover`, `press`, `line`, `line-soft` | Steps of ink, so they work on any surface |
| `danger`, `ok` | Something is wrong, or done. Always with words |

A brand's own page is the exception: its cover is in the brand's colour.

### Type

Mona Sans for everything. Headings are the same family, bold and a little wider (`font-stretch: 112%`), like the blocks in the logo. Use `font-display` for that lettering outside a heading.

| Class | Size | For |
|---|---|---|
| `text-display` | 46 | The one big line on Home and first runs |
| `text-title` | 32 | Page titles |
| `text-section` | 21 | Sections and dialogs |
| `text-ui` | 16 | Lead text, message boxes |
| `text-body` | 14 | Everything else |
| `text-caption` | 13 | Notes beside something |
| `text-meta` | 12 | Labels under icons and pictures. Only the phone's bottom bar is smaller |

### Shape and space

- Everything sits on a 4px grid. Buttons and fields are 40px high; 32 inside panels, 48 for the main action.
- Corners say what something is: `rounded-lg` you press, `rounded-xl` a tile, `rounded-panel` a panel or dialog. Pictures of work stay at 6px, so they look like paper.
- Shadows belong to things that float (`shadow-float`) or are being picked up (`lifts`).
- Group with space first, then a hairline. No card around something that's already a group, and no card inside a card.
- Pages work from 390px. They answer to the room they have, not the window (`@xl:`, `@3xl:`), so they reflow when the agent opens beside them. Window widths (`md:`, `lg:`) are for the shell and dialogs.

### Icons

Lucide at 18px with a 1.75 stroke, 16px in small buttons, always in the colour of the text beside them. Formats have their own drawings (`FormatMark`): the real proportions, cut from coloured paper. They're the studio's signature, so don't use a generic icon where a format is meant.

### Motion

- Only things that open move in: dialogs, menus, toasts, the agent on a phone. 140 to 260ms, and they leave at once.
- Pictures of work lift 3px under the pointer. Buttons press down a little. Nothing else moves by itself.
- What a keyboard shortcut does happens at once, without animation.
- The disc pulses while the agent works. That and playing a video are the only things that keep moving.
- Everything stops for people who ask for reduced motion.

### Words

Sentence case and plain words. A button says what happens: "Export", "Have Claude write it". An error says what to do next. No exclamation marks. Counts go through `count()` ("1 slide", "2 slides"). Use the agent's name through `useWho()`, never a fixed "Claude".

## Parts to use

Look here before drawing something new.

| Part | Where | For |
|---|---|---|
| `Button`, `IconButton`, `LinkButton` | `shared/ui/ui` | Things you press. One `primary` per view; the rest are soft or `ghost` |
| `Chip`, `Segmented`, `Tabs` | `shared/ui/ui` | Filter; choose one of two or three; parts of a page |
| `Input`, `Textarea`, `Select`, `SearchField`, `Field` | `shared/ui/ui` | Forms. `Field` ties label, hint and error to the input |
| `Dialog`, `Popover`, `say()` | `shared/ui`, `useShell()` | A task apart from the page; a menu on its button; a message with an optional Undo |
| `Empty`, `ErrorNote`, the `bone` class | `shared/ui/ui`, `styles.css` | Nothing yet and what to do about it; what went wrong; what's loading |
| `FormatMark`, `ScrollRow` | `shared/ui` | What kind of thing it is; a row that goes on past the edge |
| `Stage`, `SceneFrame` | `shared/scene` | Any scene, in any brand, at any size, exactly as it will export |
| `ContactSheet`, `ProjectTile`, `ProjectFrame` | `features/projects` | Work at its real proportions, hung in rows |
| `BrandPicker`, `useStudioBrand()` | `features/brands` | Which brand this is about |
| `Disc` | `features/agents` | The agent: a ring when free, filled while it works, a number when it needs you |

## How screens are put together

- **The shell** (`app/Layout.tsx`): sidebar, page, and the agent beside it. On a phone the sidebar becomes a bar at the bottom with Create in the middle.
- **The editor** (`features/editor`) has no sidebar. The bar on top is cobalt, so you always know you're inside a design. `workspace.tsx` holds what's being edited (scenes, selection, history, playback) and every part reads it with `useEditor()`: `Header`, `Toolbar`, `tools/`, `Canvas`, `Strip`, `ExportMenu`. The rules, such as moving scenes, undo and what an export problem means, are plain functions in `model.ts` with tests.
- **The preview is the export.** `scripts/lib/layout.mjs` (where words go) and `scripts/lib/timeline.mjs` (when things are on screen) are read by both the build and the editor. Change a number there and both change.
- **Doing first, asking later.** Things that can be undone happen at once and offer Undo. Only what can't be undone asks.

## Shortcuts

Ctrl K searches and Ctrl J opens the agent, everywhere. The editor's own are in `features/editor/useShortcuts.ts`; press `?` there to see them. A shortcut never takes a key from someone who is typing.

## Checking a change

What was checked and how is in [testing.md](testing.md). In short: look at it at 390, 768, 1024 and 1440 in light and dark, with the agent open, with nothing in it, with a very long name, and with only the keyboard.

## Still open

- Remotion videos have their own drawing code (`engines/remotion/src/BrandVideo.tsx`). A change to a scene's look has to be made there too.
- One layout per scene type. A second layout for the headline and photo scenes would add the most variety for the least work.
- The words of a scene can't be placed freely, by choice. If people ask, start with "top, middle, bottom".
- No shared cursor or comments: one person, one computer.
- Not checked: Safari, Firefox, a real phone, a screen reader.
