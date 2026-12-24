# Changelog

What changed for people using the studio. Newest first.

## December 2026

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
- One design across every page, from 390px wide, in light and dark. The app has less to load at the start, because each page loads when you open it.

### Fixed
- Exporting a shorter carousel no longer leaves the old extra slides in `out/`.
- A project with a broken `content.json` no longer takes the whole list down.
- A voice sample that was interrupted is made again instead of playing silence.
- Research no longer shows 0% engagement when a platform hides likes and comments.
- New projects use your local date, not the date in London.
- `npm test` works on Node 22.
