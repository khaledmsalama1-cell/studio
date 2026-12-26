// Unit tests for the UI's pure logic (features/*/model.ts). Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { recommendStarters, exploreStarters, industriesOf, contrastRatio, gaps, readable, sampleScenes, withNarrator, byRecent, siteName, siteUrl } from "../web/src/features/brands/model.ts";
import { filterProjects, projectName } from "../web/src/features/projects/model.ts";
import { groupOn, withGroup, extraTools, permissionMode, connectionState, connectWays, agentState, TOOL_GROUPS } from "../web/src/features/settings/model.ts";
import { searchStudio } from "../web/src/features/home/model.ts";
import { aboutPath, buildPrompt, chatTitle, describeStep, findSkills, pageAbout, resumeCommand, skillName, summarise, threadOf, threadState, toBlocks, touched } from "../web/src/features/agents/model.ts";
import { fillTemplate, findTemplates, ideaPrompt, isIdea, matchFormats, matchSizes, mixTemplates, topicsOf, writePrompt } from "../web/src/features/create/model.ts";
import { filterApps, categoryName } from "../web/src/features/apps/model.ts";
import { filterMedia, inOrder } from "../web/src/features/library/model.ts";
import { findReport, needsSource, platformOf, rankPosts } from "../web/src/features/research/model.ts";

const starter = (id, industry) => ({ id, industry, industryLabel: industry });

test("brands: recommends starters from the industry a brand came from, topped up for variety", () => {
  const starters = [starter("c1", "coffee"), starter("c2", "coffee"), starter("b1", "bakery"), starter("s1", "saas")];
  const recs = recommendStarters([{ name: "Plain", template: "c1", updated: 1 }], starters, 3);
  assert.deepEqual(recs.map((s) => s.id), ["c2", "b1", "s1"]); // c1 is already used; coffee first
});
test("brands: words in a brand's name count towards an industry", () => {
  const starters = [starter("s1", "saas"), starter("c1", "coffee")];
  assert.equal(recommendStarters([{ name: "Bean Roasters", updated: 1 }], starters, 1)[0].id, "c1");
});
test("brands: a typed website becomes an address and a first name", () => {
  assert.equal(siteUrl(" ember.com "), "https://ember.com");
  assert.equal(siteUrl("http://ember.com"), "http://ember.com");
  assert.equal(siteName("https://www.ember-oak.com/shop"), "Ember oak");
});
test("brands: explore shows one per industry, avoiding ones already shown", () => {
  const starters = [starter("c1", "coffee"), starter("c2", "coffee"), starter("b1", "bakery")];
  assert.deepEqual(exploreStarters(starters, "", new Set(["c1"])).map((s) => s.id), ["c2", "b1"]);
  assert.deepEqual(exploreStarters(starters, "coffee", new Set()).map((s) => s.id), ["c1", "c2"]);
  assert.deepEqual(industriesOf(starters), [["coffee", "coffee"], ["bakery", "bakery"]]);
});
test("brands: contrast ratio matches WCAG, rejects bad colours", () => {
  assert.equal(Math.round(contrastRatio("#000000", "#ffffff")), 21);
  assert.equal(contrastRatio("#fff", "#000000"), null);
});
test("brands: a colour is moved only as far as it takes to be read", () => {
  assert.equal(readable("#111111", "#FFFFFF", 4.5), "#111111");
  const fixed = readable("#9BB7FF", "#FFFFFF", 4.5);
  assert.ok(contrastRatio(fixed, "#FFFFFF") >= 4.5 && contrastRatio(fixed, "#FFFFFF") < 5);
  assert.ok(contrastRatio(readable("#333333", "#111111", 4.5), "#111111") >= 4.5); // lighter on dark
});
test("brands: what's missing, and scenes to show the look on", () => {
  assert.equal(gaps({}, { logo: false, photos: false }).length, 6);
  const full = { voice: { tone: ["warm"], examples: ["Hello there"] }, audio: { voices: { narrator: { voice_id: "x" } } }, audience: [{}], content_pillars: [{ name: "Tips" }], name: "Ember" };
  assert.deepEqual(gaps(full, { logo: true, photos: true }), []);
  const s = sampleScenes(full);
  assert.deepEqual([s.reel.text, s.post.items, s.square.author], ["Ember", ["Tips"], "Ember"]);
  assert.equal(sampleScenes({ name: "New" }).square.type, "cta");
});
test("brands: swapping the narrator keeps its other settings", () => {
  const b = { name: "X", audio: { voices: { narrator: { provider: "kokoro", voice_id: "af_heart", settings: { s: 1 } } } } };
  const n = withNarrator(b, { provider: "elevenlabs", voice_id: "abc" }).audio.voices.narrator;
  assert.deepEqual(n, { provider: "elevenlabs", voice_id: "abc", settings: { s: 1 } });
  assert.equal(b.audio.voices.narrator.provider, "kokoro"); // input untouched
  assert.deepEqual(byRecent([{ updated: 1 }, { updated: 3 }]).map((x) => x.updated), [3, 1]);
});

const proj = (name, extra = {}) => ({ name, brand: "a", format: "reel", status: "draft", updated: 0, ...extra });
test("projects: filters hide archived unless asked, and sort", () => {
  const list = [proj("b", { updated: 2 }), proj("a", { updated: 1 }), proj("z", { status: "archived" })];
  const f = { q: "", type: "", brand: "", status: "", date: "", sort: "edited" };
  assert.deepEqual(filterProjects(list, f).map((p) => p.name), ["b", "a"]);
  assert.deepEqual(filterProjects(list, { ...f, sort: "name" }).map((p) => p.name), ["a", "b"]);
  assert.deepEqual(filterProjects(list, { ...f, status: "archived" }).map((p) => p.name), ["z"]);
  assert.deepEqual(filterProjects(list, { ...f, q: "ember" }, () => "Ember & Oak").map((p) => p.name), ["b", "a"]); // brand name is searchable
});
test("projects: date filters use the age of the last edit", () => {
  const now = 100 * 864e5;
  const list = [proj("today", { updated: now - 1000 }), proj("old", { updated: now - 40 * 864e5 })];
  const f = { q: "", type: "", brand: "", status: "", date: "today", sort: "edited" };
  assert.deepEqual(filterProjects(list, f, undefined, now).map((p) => p.name), ["today"]);
  assert.deepEqual(filterProjects(list, { ...f, date: "older" }, undefined, now).map((p) => p.name), ["old"]);
});
test("projects: a folder name reads as a title", () => {
  assert.equal(projectName("2026-11-22-test-reel"), "Test reel");
});

test("settings: permission switches map to tool rules and modes", () => {
  const allowed = withGroup([], TOOL_GROUPS.edit, true);
  assert.ok(groupOn(allowed, TOOL_GROUPS.edit));
  assert.equal(permissionMode(allowed, false), "acceptEdits");
  assert.equal(permissionMode([], false), "default");
  assert.equal(permissionMode(allowed, true), "plan");
  assert.deepEqual(withGroup(allowed, TOOL_GROUPS.edit, false), []);
  assert.deepEqual(extraTools(["Edit", "mcp__x"]), ["mcp__x"]);
  assert.equal(connectionState(false, false), "off");
  assert.equal(connectionState(true, true), "checking");
  assert.equal(connectionState(true, false, { ok: false }), "bad");
  assert.equal(connectionState(true, false, { ok: null }), "on"); // unreachable isn't "bad"
  assert.equal(agentState({ installed: true, signedIn: false }), "Not signed in");
  const file = String.raw`C:\my studio\scripts\mcp.mjs`;
  const ways = connectWays(String.raw`C:\my studio`);
  assert.ok(ways[0].code.endsWith(`"${file}"`), "quoted, because folders have spaces");
  assert.equal(JSON.parse(ways[1].code).mcpServers.studio.args[0], file);
  assert.ok(connectWays("/home/me/studio")[0].code.includes("/home/me/studio/scripts/mcp.mjs"));
});

test("home: search finds brands, projects and research", () => {
  const brand = { slug: "ember", name: "Ember & Oak", tagline: "Coffee" };
  const r = searchStudio("ember", { brands: [brand], projects: [{ ...proj("ember reel"), id: "1" }], research: [] });
  assert.deepEqual(r.map((x) => x.kind), ["brand", "project"]);
  assert.deepEqual(searchStudio("  ", { brands: [brand] }), []);
});

test("agents: a request knows the page it was made from", () => {
  const project = pageAbout("/projects/ember/2026-12-20-tired-beans");
  assert.deepEqual([project.label, aboutPath(project)], ["Tired beans", "projects/ember/2026-12-20-tired-beans"]);
  assert.deepEqual(pageAbout("/brands/ember", () => "Ember & Oak"), { brand: "ember", label: "Ember & Oak" });
  assert.equal(aboutPath(pageAbout("/research/ember/tiktok-nike")), "brands/ember/research/social/tiktok-nike");
  for (const path of ["/", "/projects", "/settings", "/apps"]) assert.equal(pageAbout(path), null);
  assert.equal(buildPrompt({ text: " make a reel ", about: { brand: "ember", label: "" } }), "make a reel\n\n(About brands/ember)");
  assert.match(buildPrompt({ text: "", skill: "short-video" }), /^Use the short-video skill \(\.claude\/skills\/short-video\/SKILL\.md\)\.$/);
  assert.equal(chatTitle("first line\nsecond"), "first line");
  assert.equal(chatTitle("", "brand-dna"), "Brand DNA");
});
test("agents: skills are found by name first, then by what they're for", () => {
  const skills = [{ name: "campaign", about: "Ideas and a carousel plan", when: "" }, { name: "static-post", about: "Images", when: 'Use for "carousel"' }, { name: "carousel-pro", about: "", when: "" }];
  assert.deepEqual(findSkills(skills, "carousel").map((s) => s.name), ["carousel-pro", "campaign", "static-post"]);
  assert.equal(findSkills(skills, "").length, 3);
  assert.equal(skillName("static-post"), "Static post");
});
test("agents: what happened reads as messages, skills, roles and steps", () => {
  const tool = (id, name, input = "", extra = {}) => ({ t: "tool", id, name, input, ...extra });
  const events = [
    tool("1", "Skill", "", { skill: "voice" }), tool("2", "Read", "a.md", { skill: "voice" }), tool("3", "Read", "brands/x/brand.json"),
    { t: "tool_result", id: "3", error: false, text: "" }, tool("4", "Bash", "npm run voice -- p"), { t: "text", text: "Hi" },
    { t: "ask", id: "q", step: "5", tool: "ExitPlanMode", plan: "1. x" }, tool("5", "ExitPlanMode"), { t: "answer", id: "q", decision: "deny" },
    tool("6", "Task", "Check it", { role: "qa-reviewer" }), tool("7", "Read", "b.md", { parent: "6" }),
  ];
  const blocks = toBlocks(events);
  assert.deepEqual(blocks.map((b) => b.kind), ["skill", "steps", "text", "ask", "role"], "a skill is named once, and a plan isn't also a step");
  assert.equal(blocks[3].answer.decision, "deny");
  assert.equal(blocks[4].blocks[0].steps[0].id, "7", "a role's work is inside it");
  const [read, voice] = blocks[1].steps;
  assert.deepEqual(describeStep(read), { does: "Read", what: "x/brand.json" });
  assert.equal(describeStep(voice).does, "Recording the voiceover", "no result yet, so it's still going");
  assert.equal(summarise([read, read, voice]), "Read 1 file, ran 1 command", "the same file twice is one file");
});
test("agents: projects a task wrote to, not ones it only read", () => {
  const at = (name, id) => ({ t: "tool", id, name, input: String.raw`projects\ember\2026-01-01-${id}\content.json` });
  assert.deepEqual(touched([at("Read", "a"), at("Edit", "b"), at("Write", "b"), { t: "result", text: "Made projects/ember/2026-01-01-c/out/x.mp4" }]).map((p) => p.id), ["2026-01-01-b", "2026-01-01-c"]);
});
test("agents: conversations", () => {
  const threads = [{ id: "s1", jobs: ["j1", "j2"], status: "running" }];
  assert.equal(threadOf(threads, "j2").id, "s1");
  assert.equal(threadOf(threads, null), undefined);
  const job = (waiting) => [{ id: "j2", status: "running", waiting }];
  assert.deepEqual([threadState(threads[0], job(1)), threadState(threads[0], job(0)), threadState(threads[0], [{ id: "j2", status: "done", waiting: 0 }])], ["waiting", "working", "done"]);
  assert.equal(resumeCommand("claude", "abc", "/my studio"), 'cd "/my studio"\nclaude --resume abc');
  assert.match(resumeCommand("codex", "abc", "/x"), /\ncodex resume abc$/);
});

test("create: a search finds formats and sizes by what people call them", () => {
  const ids = (q) => matchFormats(q).map((f) => f.id);
  assert.deepEqual(ids("tiktok"), ["reel"]);
  assert.deepEqual(ids("youtube"), ["reel", "landscape"]);
  assert.deepEqual(ids("Quote"), ["square"]);
  assert.deepEqual(ids("  "), []);
  assert.equal(matchSizes("twitter")[0].name, "X post");
  assert.ok(isIdea("why fresh beans matter") && !isIdea("instagram post"));
});
test("create: templates are found, mixed and filled with the brand's words", () => {
  const tpl = (id, format, category) => ({ kind: "studio", id, name: id, description: "", category, format, scenes: [] });
  const all = [tpl("a", "post", "x"), tpl("b", "reel", "y"), tpl("c", "reel", "x"), { kind: "external", id: "e", name: "e", description: "", category: "" }];
  assert.deepEqual(findTemplates(all).map((t) => t.id), ["b", "c", "a"]); // reels before posts, no external starters
  assert.deepEqual(findTemplates(all, { format: "reel", topic: "x" }).map((t) => t.id), ["c"]);
  assert.deepEqual(findTemplates(all, { q: "post x" }).map((t) => t.id), ["a"]);
  assert.deepEqual(topicsOf(all), ["x", "y"]);
  assert.deepEqual(mixTemplates(all, 2).map((t) => t.id), ["b", "a"]); // one of each format in turn
  const brand = { slug: "ember", name: "Ember", ctas: ["Order now"] };
  assert.equal(fillTemplate({ type: "cta", text: "{{brand}}: {{cta}} {{unknown}}" }, brand).text, "Ember: Order now {{unknown}}");
});
test("create: the agent is told what to write, and when to stop", () => {
  assert.match(ideaPrompt(" launch "), /^launch\. Pick the right formats/);
  assert.match(writePrompt({ dir: "projects/a/b", topic: "beans", format: "Reel", video: true }), /^Write the reel in projects\/a\/b.*Topic: beans\. Don't record/);
  assert.match(writePrompt({ dir: "d", topic: "beans", format: "Post", template: "Tip", video: false }), /"Tip" template.*Then render it\.$/);
});

test("apps, library and research rules", () => {
  const apps = [{ name: "Remotion", category: "video", installed: true }, { name: "Kokoro", category: "voice", builtin: true }, { name: "Fal", category: "ai" }];
  assert.equal(filterApps(apps, "", "for-you"), null);
  assert.deepEqual(filterApps(apps, "", "installed").map((a) => a.name), ["Remotion", "Kokoro"]);
  assert.deepEqual(filterApps(apps, "fal", "installed").map((a) => a.name), ["Fal"]);
  assert.equal(categoryName([["ai", "AI generation"]], "ai"), "AI generation");
  assert.equal(categoryName([], "video-editors"), "video editors");
  const media = [{ brand: "a", source: "render" }, { brand: "b", source: "imported" }, { source: "imported" }];
  assert.deepEqual(filterMedia(media, { brand: "a" }), [media[0], media[2]]); // imported files belong to every brand
  assert.equal(filterMedia([{ name: "Reel.mp4", kind: "video", projectName: "Fresh beans" }], { kind: "video", q: "beans reel" }).length, 1);
  const file = (name, mtime, project) => ({ id: name, name, mtime, project, brand: "a", source: project ? "render" : "imported" });
  assert.deepEqual(inOrder([file("slide-02.png", 5, "deck"), file("new.png", 9), file("slide-01.png", 4, "deck"), file("old.png", 1)]).map((m) => m.name), ["new.png", "slide-01.png", "slide-02.png", "old.png"]);
  assert.equal(platformOf("https://youtu.be/abc"), "youtube");
  assert.equal(platformOf("@nike"), undefined);
  const ask = { platform: "instagram", target: "@nike", provider: "auto" };
  assert.equal(needsSource({ ...ask, env: {} }), true);
  assert.equal(needsSource({ ...ask, env: { APIFY_TOKEN: true } }), false);
  assert.equal(needsSource({ ...ask, target: "https://www.instagram.com/p/x", env: {} }), false);
  const list = [{ platform: "tiktok", handle: "Nike" }, { platform: "instagram", handle: "nike" }];
  assert.equal(findReport(list, "instagram", "@NIKE").platform, "instagram");
  const ranked = rankPosts([{ views: 10 }, { views: 40 }], "score", 20);
  assert.deepEqual(ranked.map((p) => p.score), [2, 0.5]);
});
