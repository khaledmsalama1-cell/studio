# Changelog

What changed for people using the studio. Newest first.

## December 2026

### New design
The logo is the same; everything around it changed.
- **One white sheet beside a dark rail.** The coloured cards, grey panels and tinted tiles are gone, so your own work is the only rich colour on screen. Works in light and dark, from 390px wide.
- **Yellow now means the agent, and nothing else.** It's the disc from the logo: a ring when it's free, lit while it works, a number when it needs an answer. The window title shows that number too.
- **The agent sits beside your work.** Open it on any page with the disc or Ctrl J. Pages make room for it instead of being covered.
- **Today** starts with a message box: ask for anything, or start an empty reel, carousel, post, story or video.
- **Projects** are a contact sheet, every piece at its real proportions. In the editor, scenes, preview and settings are side by side, and the four production steps are one row.
- **Search** anything with Ctrl K.
- **Brands** and **Apps** open with what's yours instead of a banner. Apps shows what's worth adding, then what your agent has.
- New typeface: Instrument Sans.

### Working with the agent
- **Claude asks you, and listens, while it works.** Approve a command (once, or always), answer its questions with a click, agree to a plan, or add something halfway. It used to refuse and carry on.
- **You see what it's doing:** the skills and specialists it uses, each step in plain words, and the projects it made, ready to open.
- **Use skills yourself.** Type `/` in any message box, or press Skills, to pick one.
- **It knows what you're looking at.** A message from a project is about that project. Change it under the message box.
- **Stop** ends the task and keeps the conversation.
- **Outside the app:** Settings → Outside the app has what you need to work in a terminal, or to connect Claude Desktop, Cursor, Codex, Gemini, or Claude Code in another folder. Every answer has Continue in terminal.
- **Changes made anywhere show up at once:** in a terminal, an editor or by another agent.
- Codex and Gemini still work on their own until they're done; they can't ask or listen halfway.

### New
- **Plan:** a month of what goes out when. Drag projects between days, create something for a day, and read the calendars your agent wrote. Today shows what's next to post.
- **Publish tab:** what's left to fix, a caption to copy for each platform, the posting date, the files, and Mark as posted.
- **How it did:** paste the link of what you posted on the Publish tab and get its views, likes and comments, compared with your usual. Every brand gets a report of its own posts under Research, with the line each video really opened with. Agents read it before they plan the next ones. In the terminal: `npm run results`.
- **`npm run ready -- <project>`:** the same checks in the terminal. Agents run it before they call something finished.
- **Rename, duplicate and delete** projects, and delete brands. Deleted work goes to the trash and can be put back.
- **`npm run new … --publish-at 2026-12-28T18:00`** puts a project on the plan. `/content-calendar` now creates a dated draft for every row.
- **Windows** is supported without WSL.

### Better
- Edits save themselves. If an agent changed the same project meanwhile, you choose which version to keep.
- Captions show the words of your script, even where speech recognition heard something else.
- The production steps say when a voiceover or render is out of date.
- The app has less to load at the start, because each page loads when you open it.

### Fixed
- Permissions no longer calls something "not allowed" when it was you who said no.
- Exporting a shorter carousel no longer leaves the old extra slides in `out/`.
- A project with a broken `content.json` no longer takes the whole list down.
- A voice sample that was interrupted is made again instead of playing silence.
- Research no longer shows 0% engagement when a platform hides likes and comments.
- New projects use your local date, not the date in London.
- `npm test` works on Node 22.
