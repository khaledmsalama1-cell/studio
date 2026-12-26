// Duplicate, rename, delete and restore on a throwaway brand folder; plus saving without overwriting. Run: npm test
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { deleteProject, duplicateProject, renameProject } from "../server/features/projects/folders.mjs";
import { freeId, getProjectDetail, listProjects, projectsDir, saveContent, saveText, setPublishAt } from "../server/features/projects/projects.mjs";
import { listTrash, purge, restore } from "../server/core/trash.mjs";
import { fileResponse } from "../server/core/stream.mjs";
import { today } from "../../scripts/lib/util.mjs";

const brand = `zz-test-${process.pid}`;
const dir = path.join(projectsDir, brand);
const at = (id, ...f) => path.join(dir, id, ...f);
const has = (id, ...f) => fs.existsSync(at(id, ...f));
function make(id) {
  for (const d of ["assets", "out"]) fs.mkdirSync(at(id, d), { recursive: true });
  fs.writeFileSync(at(id, "project.json"), JSON.stringify({ brandSlug: brand, format: "reel", status: "ready", publishAt: "2027-01-05" }));
  fs.writeFileSync(at(id, "content.json"), JSON.stringify({ scenes: [{ type: "hook", text: "Hi" }] }));
  fs.writeFileSync(at(id, "assets", "voiceover.mp3"), "x");
  for (const f of [`${id}.mp4`, `${id}-1x1.mp4`, "thumbnail.jpg"]) fs.writeFileSync(at(id, "out", f), "x");
}
const mine = () => listTrash().filter((t) => t.brand === brand);
after(() => {
  fs.rmSync(dir, { recursive: true, force: true });
  for (const t of mine()) purge(t.key);
});

test("projects: the same name twice in a day gets a number", () => {
  assert.equal(freeId(brand, "2026-01-02", "Fresh beans"), "2026-01-02-fresh-beans");
  make("2026-01-02-fresh-beans");
  assert.equal(freeId(brand, "2026-01-02", "Fresh beans"), "2026-01-02-fresh-beans-2");
  assert.throws(() => freeId(brand, "2026-01-02", "!!"), /letters or numbers/);
});
test("folders: a duplicate is a fresh draft without the renders or the date", () => {
  make("2026-01-02-launch");
  const id = duplicateProject(brand, "2026-01-02-launch", "");
  assert.equal(id, `${today()}-launch-copy`);
  assert.ok(has(id, "assets", "voiceover.mp3") && !has(id, "out"));
  const p = JSON.parse(fs.readFileSync(at(id, "project.json"), "utf8"));
  assert.deepEqual([p.status, p.publishAt, p.createdAt], ["draft", undefined, today()]);
  assert.equal(duplicateProject(brand, "2026-01-02-launch", ""), `${today()}-launch-copy-2`);
});
test("folders: renaming keeps the date and takes the renders along", async () => {
  make("2026-01-03-old");
  const id = await renameProject(brand, "2026-01-03-old", "New Name!");
  assert.equal(id, "2026-01-03-new-name");
  assert.deepEqual(fs.readdirSync(at(id, "out")).sort(), ["2026-01-03-new-name-1x1.mp4", "2026-01-03-new-name.mp4", "thumbnail.jpg"]);
  assert.equal(await renameProject(brand, id, "new name"), id);
  await assert.rejects(() => renameProject(brand, id, "!!!"), /name with letters/);
});
test("folders: a deleted project comes back whole, and never replaces a new one", async () => {
  make("2026-01-04-gone");
  const { key } = await deleteProject(brand, "2026-01-04-gone");
  assert.ok(!has("2026-01-04-gone"));
  assert.deepEqual(mine().map((t) => [t.kind, t.name, t.id]), [["project", "gone", "2026-01-04-gone"]]);
  make("2026-01-04-gone");
  await assert.rejects(() => restore(key), /already there/);
  fs.rmSync(at("2026-01-04-gone"), { recursive: true });
  await restore(key);
  assert.ok(has("2026-01-04-gone", "out", "2026-01-04-gone.mp4"));
  assert.deepEqual(mine(), []);
  assert.throws(() => purge("../../brands"), /isn't in the trash/);
});
test("folders: a player that keeps reconnecting doesn't stop a delete", async () => {
  make("2026-01-09-playing");
  const video = at("2026-01-09-playing", "out", "2026-01-09-playing.mp4");
  fs.writeFileSync(video, Buffer.alloc(2_000_000));
  const tick = () => new Promise((r) => setTimeout(r));
  const paused = fileResponse(video); // opened and never read
  const player = (async () => {
    while (fs.existsSync(video)) {
      try {
        for await (const _ of fileResponse(video).body) await tick();
      } catch {} // cut off: connect again
      await tick();
    }
  })();
  await new Promise((r) => setTimeout(r, 50));
  const started = Date.now();
  await deleteProject(brand, "2026-01-09-playing");
  assert.ok(!has("2026-01-09-playing"));
  assert.ok(Date.now() - started < 1000, "the move works the first time, without waiting for retries");
  await player;
  await paused.body.cancel().catch(() => {});
});
test("saving: a newer version on disk isn't overwritten", () => {
  make("2026-01-05-edit");
  const { rev, content } = getProjectDetail(brand, "2026-01-05-edit");
  const next = saveContent(brand, "2026-01-05-edit", { ...content, scenes: [{ type: "cta", text: "Mine" }] }, rev);
  assert.notEqual(next, rev);
  assert.throws(() => saveContent(brand, "2026-01-05-edit", content, rev), { status: 409 });
  assert.equal(getProjectDetail(brand, "2026-01-05-edit").content.scenes[0].text, "Mine");
});
test("saving: captions an agent wrote meanwhile aren't overwritten", () => {
  make("2026-01-10-text");
  saveText(brand, "2026-01-10-text", "caption", "mine", "");
  fs.writeFileSync(at("2026-01-10-text", "caption.md"), "the agent's");
  assert.throws(() => saveText(brand, "2026-01-10-text", "caption", "mine, longer", "mine"), (e) => e.status === 409);
  saveText(brand, "2026-01-10-text", "caption", "mine, longer"); // "Keep my edits"
  assert.equal(fs.readFileSync(at("2026-01-10-text", "caption.md"), "utf8"), "mine, longer");
});
test("saving: a half-written project.json is left alone", () => {
  make("2026-01-11-half");
  const half = '{ "brandSlug": "x", "for';
  fs.writeFileSync(at("2026-01-11-half", "project.json"), half);
  assert.throws(() => setPublishAt(brand, "2026-01-11-half", "2027-02-01"), /can't be read/);
  assert.throws(() => duplicateProject(brand, "2026-01-11-half", "copy"), /can't be read/);
  assert.equal(fs.readFileSync(at("2026-01-11-half", "project.json"), "utf8"), half);
});
test("projects: one broken content.json doesn't take the list down", () => {
  make("2026-01-06-broken");
  fs.writeFileSync(at("2026-01-06-broken", "content.json"), "{ not json");
  make("2026-01-07-missing");
  fs.rmSync(at("2026-01-07-missing", "content.json"));
  assert.ok(listProjects(brand).some((p) => p.name === "Broken") && listProjects(brand).some((p) => p.name === "Missing"));
  assert.throws(() => getProjectDetail(brand, "2026-01-06-broken"), { status: 422 });
});
test("plan: dates are checked, and clearing one takes the project off the plan", () => {
  make("2026-01-08-dated");
  const planned = () => listProjects(brand).find((p) => p.name === "Dated");
  setPublishAt(brand, "2026-01-08-dated", "2027-02-01T18:30");
  assert.equal(planned().publishAt, "2027-02-01T18:30");
  assert.ok(planned().fixes > 0);
  for (const bad of ["tomorrow", "0002-02-01", "2027-13-01"]) assert.throws(() => setPublishAt(brand, "2026-01-08-dated", bad), /Choose a date/);
  setPublishAt(brand, "2026-01-08-dated", "");
  assert.deepEqual([planned().publishAt, planned().fixes], [null, null]);
});
test("projects: a design whose index.html was written by hand says so", () => {
  make("2026-01-04-by-hand");
  const handMade = () => getProjectDetail(brand, "2026-01-04-by-hand").handMade;
  assert.equal(handMade(), false); // Remotion projects have no index.html
  fs.writeFileSync(at("2026-01-04-by-hand", "index.html"), "<!-- @build:scenes:start -->");
  assert.equal(handMade(), false);
  fs.writeFileSync(at("2026-01-04-by-hand", "index.html"), "<div id=\"root\"></div>");
  assert.equal(handMade(), true);
});
