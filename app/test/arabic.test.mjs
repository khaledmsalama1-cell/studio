// Designs in Arabic, framed photos, and reading a brand's colours and numbers. Run: npm test
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { frameLayout, sceneDir, sceneGround, sceneLayout, textDir } from "../../scripts/lib/layout.mjs";
import { namedColours, stockBootstrap } from "../../scripts/lib/site-colours.mjs";
import { ROOT, slugify } from "../../scripts/lib/util.mjs";
import { analyze } from "../../scripts/social/analyze.mjs";
import { slugOk } from "../server/core/paths.mjs";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "studio-ar-"));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test("direction: Arabic reads right to left, also with a web address in it", () => {
  assert.equal(textDir("افتح يا سمسم"), "rtl");
  assert.equal(textDir("اطلبها من example.com"), "rtl");
  assert.equal(textDir("Our dates (تمر) are back this week"), "ltr");
  assert.equal(textDir("650"), "ltr");
  assert.equal(sceneDir({ type: "list", text: "", items: ["تمر", "بن"] }), "rtl");
});

test("frame: the words never reach the photo, on any shape and in both directions", () => {
  for (const [width, height] of [[1080, 1350], [1080, 1080], [1080, 1920], [1920, 1080], [1280, 720]])
    for (const dir of ["ltr", "rtl"]) {
      const layout = sceneLayout({ width, height, isStatic: true });
      const f = frameLayout(layout, "arch", dir);
      const [top, right, bottom, left] = f.pad;
      assert.ok(f.left >= 0 && f.left + f.width <= layout.w + 1 && Math.abs(f.top + f.height - layout.h) < 1);
      const beside = left >= f.left + f.width || layout.w - right <= f.left;
      assert.ok(beside || layout.h - bottom <= f.top, `${width}x${height} ${dir}`);
      assert.ok(layout.h - bottom - top > 2 * f.headline); // room for two lines
    }
  assert.equal(sceneGround({ type: "media" }), "primary");
});

test("build: an Arabic design is laid out from the right, with a framed photo standing on the edge", () => {
  fs.writeFileSync(path.join(tmp, "index.html"), fs.readFileSync(path.join(ROOT, "templates/hyperframes/base/index.html")));
  fs.writeFileSync(path.join(tmp, "project.json"), JSON.stringify({ language: "ar", static: true, brand: { name: "سمسم", handle: "@semsem" }, logos: { mark: "mark.svg", onDark: "light.png" } }));
  const scenes = [{ type: "media", frame: "arch", src: "assets/a.webp", text: "افتح يا *سمسم*" }, { type: "hook", text: "Hello" }, { type: "cta", text: "افتح يا سمسم" }];
  fs.writeFileSync(path.join(tmp, "content.json"), JSON.stringify({ static: true, width: 1080, height: 1350, scenes }));
  execFileSync(process.execPath, [path.join(ROOT, "scripts/build.mjs"), tmp], { timeout: 20000 });
  const html = fs.readFileSync(path.join(tmp, "index.html"), "utf8");
  assert.match(html, /<html lang="ar"/);
  assert.match(html, /id="s0" dir="rtl" class="clip scene media bg-primary"/);
  assert.match(html, /id="s1" dir="ltr"/);
  assert.match(html, /border-radius:325px 325px 0 0;overflow:hidden"><img class="media-fill kb" src="assets\/a.webp"/);
  assert.doesNotMatch(html, /<div class="media-shade"/);
  assert.match(html, /<bdi>@semsem<\/bdi>/); // or the @ lands on the wrong side
  assert.match(html, /class="logo in" src="assets.brand.light.png"/); // the closing slide is on the brand's colour
});

test("names: a design keeps its Arabic name, and a folder name still can't leave its folder", () => {
  assert.equal(slugify("افتح يا سمسم!"), "افتح-يا-سمسم");
  assert.equal(slugify("أول طلب"), "اول-طلب");
  assert.equal(slugify("Café Été"), "cafe-ete");
  assert.ok(slugOk("2026-12-26-افتح-يا-سمسم"));
  for (const bad of ["../x", "a/b", "a\\b", ".env", "a.b", "", "-x"]) assert.ok(!slugOk(bad), bad);
});

test("website colours: what the site names after the brand beats what its framework ships with", () => {
  const css = ":root{--bs-primary:#0d6efd;--acme-navy: #0E2446;--acme-sand:tan;--acme-gap:4px;--acme-ivory:#fed}";
  assert.deepEqual(namedColours(css, ["acme"]), [["navy", "#0e2446"], ["sand", "#d2b48c"], ["ivory", "#ffeedd"]]);
  assert.deepEqual(namedColours(css, ["other"]), []);
  assert.ok(stockBootstrap(css));
  assert.ok(!stockBootstrap(":root{--bs-primary:#0e2446}"));
});

test("report: a quiet account's one liked post ranks first, and a date without a time has no hour", () => {
  const post = (id, likes, posted_at) => ({ id, url: id, type: "reel", caption: id, hashtags: [], posted_at, likes, comments: 0 });
  fs.writeFileSync(path.join(tmp, "posts.json"), JSON.stringify({ scraped_at: "2026-01-04T00:00:00.000Z", provider: "import", profile: { platform: "instagram", handle: "x", followers: 100 }, posts: [post("a", 0, "2026-01-03T00:00:00.000Z"), post("b", 0, "2026-01-02T00:00:00.000Z"), post("liked", 3, "2026-01-01T00:00:00.000Z")] }));
  const s = analyze(tmp);
  assert.deepEqual([s.top[0].url, s.top[0].score, s.by_hour], ["liked", 3, []]);
});
