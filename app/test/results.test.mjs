// Post links, their numbers, and the brand's own reports, on a throwaway brand. Run: npm test
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { mergeNumbers, platformOfLink, readResults, saveResult, toPosts, writeReports, writeResults } from "../../scripts/lib/results.mjs";
import { ROOT } from "../../scripts/lib/util.mjs";
import { duplicateProject } from "../server/features/projects/folders.mjs";
import { getProjectDetail, projectsDir } from "../server/features/projects/projects.mjs";
import { removePost, savePost } from "../server/features/projects/results.mjs";
import { getResearchDetail } from "../server/features/research/research.mjs";

const brand = `zz-results-${process.pid}`;
const brandFolder = path.join(ROOT, "brands", brand);
const dir = (id) => path.join(projectsDir, brand, id);
const tiktok = (n) => `https://www.tiktok.com/@zz/video/${n}`;
function make(id, say = "Your beans are stale.") {
  fs.mkdirSync(dir(id), { recursive: true });
  fs.writeFileSync(path.join(dir(id), "project.json"), JSON.stringify({ brandSlug: brand, format: "reel", status: "posted", publishAt: "2026-01-05T18:00" }));
  fs.writeFileSync(path.join(dir(id), "content.json"), JSON.stringify({ scenes: [{ type: "hook", text: "*Stale* beans", say }] }));
  fs.writeFileSync(path.join(dir(id), "caption.md"), "## TikTok\nTry ours. #coffee\n");
}
fs.mkdirSync(brandFolder, { recursive: true });
fs.writeFileSync(path.join(brandFolder, "brand.json"), JSON.stringify({ name: "ZZ", slug: brand }));
after(() => [brandFolder, path.join(projectsDir, brand)].forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

test("results: only links to a post on a known platform count", () => {
  const known = { [tiktok(1)]: "tiktok", "https://vm.tiktok.com/ZM1/": "tiktok", "https://youtu.be/abc": "youtube", "https://www.youtube.com/shorts/abc": "youtube", "https://x.com/zz/status/1": "x", "https://fb.watch/abc/": "facebook" };
  for (const [link, platform] of Object.entries(known)) assert.equal(platformOfLink(link), platform, link);
  for (const link of ["", "tiktok.com/x", "http://www.tiktok.com/@a/video/1", "https://evil-tiktok.com/@a/video/1", "https://netflix.com/title/1", "javascript:alert(1)", "--exec=x", "https://www.tiktok.com/@zz", "https://www.instagram.com/"]) assert.equal(platformOfLink(link), null, link);
});
test("results: views can be typed, a new link starts over, and a wrong value changes nothing", () => {
  make("2026-01-01-save");
  const d = dir("2026-01-01-save");
  saveResult(d, { url: tiktok(1), views: "1200" });
  saveResult(d, { url: tiktok(1) });
  assert.equal(readResults(d).tiktok.views, 1200);
  for (const views of ["12.5", "-1", "lots"]) assert.throws(() => saveResult(d, { url: tiktok(1), views }), { status: 400 });
  assert.equal(readResults(d).tiktok.views, 1200);
  saveResult(d, { url: tiktok(2) });
  assert.deepEqual(readResults(d), { tiktok: { url: tiktok(2) } });
});
test("results: an unreadable file is left alone", () => {
  make("2026-01-02-half");
  fs.writeFileSync(path.join(dir("2026-01-02-half"), "results.json"), '{ "tiktok": ');
  assert.throws(() => savePost(brand, "2026-01-02-half", { url: tiktok(1) }), /can't be read/);
  assert.equal(fs.readFileSync(path.join(dir("2026-01-02-half"), "results.json"), "utf8"), '{ "tiktok": ');
  assert.deepEqual(getProjectDetail(brand, "2026-01-02-half").results, {});
});
test("results: a hidden number doesn't erase one that's known", () => {
  const merged = mergeNumbers({ url: tiktok(1), views: 900, likes: 10 }, { views: null, likes: 12, comments: 0 });
  assert.deepEqual([merged.views, merged.likes, merged.comments, merged.url], [900, 12, 0, tiktok(1)]);
});
test("results: a report post opens with the spoken hook, and links without numbers are left out", () => {
  const [p, ...rest] = toPosts({ id: "a", project: { format: "reel", publishAt: "2026-01-05" }, content: { scenes: [{ type: "hook", text: "*Stale* beans", say: "Your beans are stale." }] }, caption: "## TikTok\nTry ours. #coffee", timing: { total: 14 }, results: { tiktok: { url: tiktok(1), views: 5 }, x: { url: "https://x.com/a/status/1" } } });
  assert.equal(rest.length, 0);
  assert.deepEqual([p.caption, p.type, p.duration, p.hashtags], ["Your beans are stale.\nTry ours. #coffee", "reel", 14, ["coffee"]]);
  assert.equal(p.posted_at, null, "a day without a time would count as midnight");
});
test("results: three posts make a report that ranks them and says what's usual", () => {
  const views = { "2026-01-03-a": 100, "2026-01-03-b": 200, "2026-01-03-c": 1000 };
  fs.rmSync(path.join(projectsDir, brand), { recursive: true, force: true });
  for (const [i, id] of Object.keys(views).entries()) {
    make(id, `Hook ${id.at(-1)}.`);
    savePost(brand, id, { url: ` ${tiktok(i)} `, views: views[id] });
    assert.equal(getProjectDetail(brand, id).typicalViews.tiktok, i < 2 ? undefined : 200);
  }
  const report = getResearchDetail(brand, "posted-tiktok");
  assert.equal(report.data.provider, "studio");
  assert.deepEqual([report.summary.top[0].hook, report.summary.top[0].score], ["Hook c.", 5]);
  assert.equal(report.summary.median_engagement_rate, null, "likes nobody has seen aren't zero likes");
  assert.match(fs.readFileSync(path.join(ROOT, report.dir, "report.md"), "utf8"), /Hook c\./);
  assert.ok(!fs.existsSync(path.join(dir(duplicateProject(brand, "2026-01-03-c", "copy")), "results.json")), "a copy hasn't been posted");
});
test("results: removing the last post removes its report and nothing else", () => {
  const scraped = path.join(brandFolder, "research/social/tiktok-posted");
  fs.mkdirSync(scraped, { recursive: true });
  for (const id of ["a", "b", "c"]) removePost(brand, `2026-01-03-${id}`, "tiktok");
  assert.deepEqual(fs.readdirSync(path.join(brandFolder, "research/social")), ["tiktok-posted"]);
  writeResults(dir("2026-01-03-a"), {});
  writeReports("no-such-brand"); // a project whose brand folder is gone
  assert.ok(!fs.existsSync(path.join(ROOT, "brands", "no-such-brand")));
});
