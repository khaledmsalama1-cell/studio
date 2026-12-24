// The "ready to post" rules. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkProject, parsePosts, plannedPlatforms } from "../../scripts/lib/publish.mjs";
import { brandTokens } from "../../scripts/lib/brand.mjs";
import { today } from "../../scripts/lib/util.mjs";

const brand = { name: "Ember", slug: "ember", visual: { colors: { primary: "#111111" }, fonts: {} }, voice: { vocabulary: { avoid: ["elevate", "game-changer"] } }, products: [{ proof: ["Ships in 48 hours"] }] };
const good = () => ({
  project: { brand: brandTokens(brand) },
  content: { width: 1080, height: 1920, static: false, scenes: [{ type: "hook", text: "Your beans are *stale*", say: "Your beans are stale." }, { type: "stat", value: "48h", text: "roast to door", say: "Ours ship in two days." }, { type: "cta", text: "Get fresh beans", say: "Follow for more." }] },
  brief: "- **Platforms:** instagram, youtube",
  caption: "## Instagram\nStale beans? Try ours.\n\n## YouTube Shorts (title + description)\nTitle: Why coffee goes stale\nDescription: Two days from roast to door.\n",
  captions: { script: "Your beans are stale. Ours ship in two days. Follow for more." },
  timing: { total: 12 },
  brand,
  samples: new Set(["The hook goes *here*", "Follow for more."]),
  exports: [{ name: "a.mp4", mtime: 200 }],
  editedAt: 100,
});
const texts = (change) => {
  const p = good();
  change?.(p);
  return checkProject(p).map((r) => r.text);
};

test("ready: a finished project has nothing to fix", () => assert.deepEqual(texts(), []));
test("ready: scenes with sample text, avoided words, missing media or nothing on them", () => {
  assert.match(texts((p) => (p.content.scenes[0].text = "The hook goes *here*"))[0], /Scene 1 still has sample text: “The hook goes here”/);
  assert.match(texts((p) => (p.content.scenes[0].text = "A true *Game-changer*"))[0], /says “game-changer”, which the brand avoids/);
  assert.deepEqual(texts((p) => (p.content.scenes[0].text = "Elevated coffee")), []); // only the whole word counts
  assert.match(texts((p) => (p.content.scenes[0] = { type: "media", src: "assets/x.jpg", say: "Your beans are stale." }))[0], /uses assets\/x\.jpg, which isn't in the project/);
  assert.match(texts((p) => (p.content.scenes[0].text = " "))[0], /Scene 1 is empty/);
});
test("ready: sample wording is fine for a number the brand can back up", () => {
  const p = good();
  p.samples.add("roast to door");
  assert.deepEqual(checkProject(p), []);
  p.content.scenes[1].value = "72h";
  assert.match(checkProject(p)[0].text, /Scene 2 still has sample text/);
});
test("ready: long text and unproven numbers are tips, listed after fixes", () => {
  const p = good();
  p.content.scenes[0].text = "one two three four five six seven eight";
  p.content.scenes[1].value = "4.9★";
  p.exports = [];
  assert.deepEqual(checkProject(p).map((r) => r.level), ["fix", "tip", "tip"]);
});
test("ready: voiceover and export must match the latest edit", () => {
  assert.match(texts((p) => (p.captions = null))[0], /isn't recorded/);
  assert.match(texts((p) => (p.captions.script = "Old words."))[0], /changed after the voiceover/);
  assert.match(texts((p) => (p.editedAt = 300))[0], /edited after the last export/);
  assert.match(texts((p) => (p.project.brand = { ...p.project.brand, colors: { primary: "#222222" } }))[0], /colours or fonts changed/);
  assert.match(texts((p) => (p.timing.total = 200))[0], /too long for Instagram/);
});
test("ready: captions exist for each planned platform and fit it", () => {
  assert.match(texts((p) => (p.caption = "<!-- notes -->\n## Instagram\n\n## TikTok\n"))[0], /No post caption/);
  assert.match(texts((p) => (p.caption = "## Instagram\nHi"))[0], /YouTube caption is empty/);
  assert.match(texts((p) => (p.caption = p.caption.replace("Try ours.", "a".repeat(2200))))[0], /Instagram caption is 13 characters over/);
  assert.match(texts((p) => (p.caption = p.caption.replace("Try ours.", "Elevate it.")))[0], /caption says “elevate”/);
});
test("captions: sections become posts", () => {
  const posts = parsePosts("<!-- x -->\r\n## Instagram\r\nHello ☕\r\n\r\n#coffee\r\n## YouTube Shorts\r\n**Title:** Fresh\r\n**Description:** Beans\r\n## Newsletter\r\nHi\r\n");
  assert.deepEqual(posts.map((p) => [p.name, p.title, p.text]), [["Instagram", "", "Hello ☕\n\n#coffee"], ["YouTube", "Fresh", "Beans"], ["Newsletter", "", "Hi"]]);
  assert.equal(posts[0].length, 16);
  assert.deepEqual(parsePosts(""), []);
  assert.deepEqual(plannedPlatforms("- **Platforms:** instagram, TikTok, blog"), ["instagram", "tiktok"]);
});
test("dates are local, not UTC", () => assert.equal(today(new Date(2026, 0, 5, 0, 30)), "2026-01-05"));
