---
name: content-calendar
description: Plan a posting calendar (week or month) for a brand across platforms, balanced across content pillars and formats, optionally producing the assets. Use for "content plan", "calendar", "what should I post this month".
argument-hint: <brand-slug> [period, e.g. "December" or "next 2 weeks"] [posts per week]
---

# Content calendar

1. Load brand.json (pillars, platforms, products, audience) and what already worked: `brands/<slug>/research/social/posted-*/report.md` (the brand's own posts) and `insights.md`. Do more of what beat the usual and say so in the plan; under 5 posts, call it a hint, not a pattern. Ask for anything date-specific: launches, sales, holidays, events.
2. Decide cadence (default: 4 posts/week — 2 reels, 1 carousel, 1 post/story set).
3. Balance: rotate pillars evenly; ≤ 1 in 4 posts directly sells; put promos near the relevant dates.
4. Write `projects/<slug>/calendars/<period>.md`, starting with a `# Title`: the reasoning in a few lines, then a table: date · platform · format · pillar · working title · hook · CTA. It opens from the studio's Plan page. Leave status out: the projects carry it.
5. Put it on the plan: for each row, `npm run new -- --brand <slug> --format <format> --name <working-title> --publish-at <YYYY-MM-DDTHH:MM>` (local time; leave the time out if there's no reason for one), then fill the new project's `brief.md` from the row, including its **Platforms:** line. Dates and progress then live in the projects, so moving one on the Plan page moves it for you too. Read `projects/<slug>/*/project.json` (`publishAt`) first and don't plan over what's already there.
6. Offer to produce them: `/short-video` or `/static-post` on the project that already exists, not a new one. Do the first week, show it, then continue.
