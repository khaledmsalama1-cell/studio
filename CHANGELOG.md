# Changelog

What changed for people using the studio. Newest first.

## December 2026

### A new studio
Rebuilt around the design itself instead of forms about it. The logo is the same.
- **An editor.** Click any words and type, right on the design. Drop a photo on it, drag scenes into order, change the layout. The bar above changes with what you clicked.
- **Press play.** Videos play in the editor with their voice, captions and timing, before you export.
- **Undo anything** with Ctrl Z. Deleting, moving a date or changing a narrator offers Undo too.
- **One Export button.** It builds and checks by itself, and says what to fix first. If it stops, it tells you why in plain words, and your agent can fix it.
- **Create is one click.** Pick a format, a common size such as a YouTube thumbnail, or your own size, and you're in the design. Name it later.
- **Templates has its own page,** with every template drawn in your brand.
- **Pick your brand once,** in the sidebar. Every page follows.
- **Home** shows what you can make, what's half done and what goes out next.
- **A brand's page** opens on a cover in its own colours, with its type, logo, voice and photos below it.
- **Library** shows your files at their real shapes. Drop files anywhere to add them.
- **Each kind of format has a colour and a shape,** the same everywhere. Yellow means the agent, and nothing else.
- **Search** anything with Ctrl K. Press `?` in the editor for its shortcuts.
- Works from 390px wide, in light and dark. New typeface: Mona Sans.

### Arabic, and photos in a frame
- **Arabic and Hebrew work everywhere.** Designs read from the right, letters stay joined, and a web address or handle inside the line stays the right way round. It follows the words, scene by scene; there's nothing to switch on. Projects can have Arabic names too.
- **A photo can stand in an arch or a card,** with the words beside it on a brand colour. Pick the shape in the bar above a photo.
- **Closing slides use your logo for dark** on your main colour. So does the brand's page.
- **Designs made by hand** open on the finished file, with a button to ask for a change, instead of an editor that couldn't change them.
- **Website scans** read the colours a site names after its own brand first, and ignore the ones its framework ships with.
- **Research** ranks a quiet account's best post first, and no longer guesses an hour for posts that only have a date.
- The free voice says so when it can't speak your language, instead of reading it wrong.
- Coloured words and buttons show up on the accent colour. They were exported in the same colour as the background.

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
- **Plan:** a month of what goes out when. Drag projects between days, create something for a day, and read the calendars your agent wrote. Home shows what's next to post.
- **Post,** next to Design in the editor: what's left to fix, a caption to copy for each platform, the posting date, the files, and Mark as posted.
- **How it did:** paste the link of what you posted, under Post, and get its views, likes and comments, compared with your usual. Every brand gets a report of its own posts under Research, with the line each video really opened with. Agents read it before they plan the next ones. In the terminal: `npm run results`.
- **`npm run ready -- <project>`:** the same checks in the terminal. Agents run it before they call something finished.
- **Rename, duplicate and delete** projects, and delete brands. Deleted work goes to the trash and can be put back.
- **`npm run new … --publish-at 2026-12-28T18:00`** puts a project on the plan. `/content-calendar` now creates a dated draft for every row.
- **Windows** is supported without WSL.

### Better
- Edits save themselves. If an agent changed the same project meanwhile, you choose which version to keep.
- Captions show the words of your script, even where speech recognition heard something else.
- The editor says when a voiceover or export is older than your words.
- The app has less to load at the start, because each page loads when you open it.

### Fixed
- Words on a photo no longer sit behind the captions, which also stopped the export.
- Small and wide sizes, such as 1280×720, no longer put the brand's name over the headline.
- Permissions no longer calls something "not allowed" when it was you who said no.
- Exporting a shorter carousel no longer leaves the old extra slides in `out/`.
- A project with a broken `content.json` no longer takes the whole list down.
- A voice sample that was interrupted is made again instead of playing silence.
- Research no longer shows 0% engagement when a platform hides likes and comments.
- New projects use your local date, not the date in London.
- `npm test` works on Node 22.
