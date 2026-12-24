// The editor's rules: scenes, coloured words, undo, captions and time. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { captionAt, captionSections, changeSceneType, duplicateScene, exportProblems, exportStage, findPreviewUrl, insertScene, joinSections, layoutSample, mainVideo, moveScene, NO_HISTORY, record, removeScene, sceneAt, setWords, speakingSeconds, stepBack, stepForward, toggleAccent, totalWords, withMedia, wordsIn } from "../web/src/features/editor/model.ts";
import { sceneLayout } from "../../scripts/lib/layout.mjs";
import { captionChunks, sceneTimes } from "../../scripts/lib/timeline.mjs";

const two = [{ type: "hook", text: "a", say: "one two" }, { type: "cta", text: "b", say: "three" }];

test("scenes: moving, copying and removing leave the original alone", () => {
  assert.equal(moveScene(two, 0, -1), two); // past the ends nothing moves
  assert.deepEqual(moveScene([1, 2, 3, 4], 0, 2), [2, 3, 1, 4]); // `to` is where it ends up
  assert.deepEqual(moveScene([1, 2, 3, 4], 3, 1), [1, 4, 2, 3]);
  assert.deepEqual(duplicateScene(two, 0).map((s) => s.text), ["a", "a", "b"]);
  assert.notEqual(insertScene(two, 1, two[0])[1], two[0]); // a copy, not the same object twice
  assert.deepEqual(removeScene(two, 0).map((s) => s.text), ["b"]);
  assert.deepEqual(two.map((s) => s.text), ["a", "b"]);
  assert.equal(totalWords(two), 3);
  assert.ok(Math.abs(speakingSeconds("a b c d e f g h i j k l m n") - 5) < 0.01);
});

test("scenes: another layout keeps the words it has a place for, the voice and the look", () => {
  const s = { type: "hook", text: "Hi", sub: "there", say: "Hi there", bg: "accent" };
  assert.deepEqual(changeSceneType(s, "stat"), { type: "stat", value: "", text: "Hi", sub: "there", say: "Hi there", bg: "accent" });
  assert.equal("sub" in changeSceneType(s, "quote"), false);
  assert.deepEqual(layoutSample(s, "list").items, ["First", "Second", "Third"]); // empty places show what goes there
  assert.deepEqual(withMedia(s, "assets/a.jpg"), { type: "media", src: "assets/a.jpg", text: "Hi", sub: "there", say: "Hi there", bg: "accent", trim: undefined });
});

test("scenes: a list's lines are edited by position", () => {
  const list = { type: "list", text: "t", items: ["x", "y"] };
  assert.equal(wordsIn(list, "items.1"), "y");
  assert.deepEqual(setWords(list, "items.1", "z").items, ["x", "z"]);
  assert.equal(setWords(list, "text", "new").text, "new");
});

test("coloured words: a caret colours its word, again uncolours it, a selection its words", () => {
  assert.equal(toggleAccent("beans are lying", 7), "beans *are* lying");
  assert.equal(toggleAccent("beans *are* lying", 7), "beans are lying");
  assert.equal(toggleAccent("beans are lying", 0, 8), "*beans are* lying");
  assert.equal(toggleAccent("beans *are* lying", 0, 8), "*beans are* lying"); // partly coloured: colour the rest
  assert.equal(toggleAccent("  ", 1), "  ");
});

test("undo: typing in one place is one step, and a new change drops what was undone", () => {
  let h = record(NO_HISTORY, "a");
  h = record(h, "ab", "s0.text", 1000);
  h = record(h, "abc", "s0.text", 1500);
  h = record(h, "abcd", "s0.text", 9000); // much later: its own step
  assert.deepEqual(h.past, ["a", "abc"]);
  h = stepBack(h);
  assert.equal(h.now, "abc");
  assert.equal(stepForward(h).now, "abcd");
  h = stepBack(h);
  assert.equal(h.now, "a");
  assert.equal(stepBack(h), h);
  assert.deepEqual(record(h, "b").future, []);
});

test("captions: a file splits into its platforms and joins back", () => {
  const md = "Notes first\n\n## Instagram\nFresh beans\n#coffee\n\n## TikTok\n";
  const parts = captionSections(md);
  assert.deepEqual(parts, { intro: "Notes first\n\n", sections: [{ heading: "Instagram", body: "Fresh beans\n#coffee" }, { heading: "TikTok", body: "" }] });
  assert.equal(joinSections(parts), "Notes first\n## Instagram\nFresh beans\n#coffee\n\n## TikTok\n");
  assert.equal(captionSections("## A\r\nx").sections[0].body, "x");
  assert.equal(captionSections("## A\n### Not a platform\ny").sections.length, 1);
});

const said = (text, start, end) => ({ text, start, end });
test("time: scenes start on their first spoken word; without a voice their own length counts", () => {
  const words = [said("one", 0, 0.4), said("two", 0.5, 0.9), said("three", 2, 2.5)];
  const t = sceneTimes(two, { words });
  assert.deepEqual(t.starts, [0, 1.95]);
  assert.equal(t.total, 4.45); // the last scene stays up at least 2.5 s
  assert.deepEqual(sceneTimes([{ duration: 2 }, {}]), { starts: [0, 2], durs: [2, 3], total: 5 });
  assert.equal(sceneTimes([]).total, 0);
  assert.equal(sceneAt([0, 1.95], 1.9), 0);
  assert.equal(sceneAt([0, 1.95], 1.95), 1);
});

test("time: captions break at the end of a phrase, and light up the word being said", () => {
  const chunks = captionChunks([said("one,", 0.2, 0.4), said("two", 0.5, 0.9), said("three", 1, 1.4), said("four", 1.5, 1.8), said("five", 2, 2.5)]);
  assert.deepEqual(chunks.map((c) => c.words.length), [1, 3, 1]);
  assert.deepEqual(captionAt(chunks, 1.2), { words: ["two", "three", "four"], on: 1 });
  assert.equal(captionAt(chunks, 0), null); // nothing said yet
  assert.deepEqual(captionAt(chunks, 0, true).words, ["one,"]);
  assert.equal(captionAt(chunks, 60), null);
});

test("outputs: the main render and the preview's address", () => {
  assert.equal(mainVideo([{ kind: "video", name: "x-1x1.mp4" }, { kind: "video", name: "x.mp4" }]).name, "x.mp4");
  assert.equal(findPreviewUrl(["starting", "Studio at http://localhost:3002/preview ready"]), "http://localhost:3002/preview");
  assert.equal(findPreviewUrl(["nothing yet"]), undefined);
});

test("export: a stopped export is explained by what its check found, once each", () => {
  const log = ["Layout", '  ✗ t=0.1s content_overlap div "The h" — Two text blocks overlap and may render unreadable.', '  ✗ t=1.9s content_overlap h2 "here" — Two text blocks overlap and may render unreadable.', "  ⚠ t=0.7s outside_safe_zone — a warning"];
  assert.deepEqual(exportProblems(log), ["Two text blocks overlap and may render unreadable."]);
  assert.deepEqual(exportProblems(["ffmpeg isn't installed"]), []);
  assert.deepEqual(["[hyperframes] check: samples 3/9", "Capturing 45%", ""].map(exportStage), ["Checking every scene", "Making the files, 45%", "Getting it ready"]);
});

test("layout: other sizes are laid out at 1080 and scaled, and captions stay on the canvas", () => {
  const reel = sceneLayout({ width: 1080, height: 1920 });
  assert.deepEqual([reel.scale, reel.pad, reel.cap.top], [1, [300, 200, 680, 120], 1000]);
  assert.equal(sceneLayout({ width: 1920, height: 1080 }).cap.top, 800);
  assert.equal(sceneLayout({ width: 1080, height: 1920, captionTop: 700 }).cap.top, 700);
  const thumbnail = sceneLayout({ width: 1280, height: 720, isStatic: true });
  assert.deepEqual([thumbnail.w, thumbnail.h].map(Math.round), [1920, 1080]);
  assert.ok(thumbnail.pad[0] > 110 + 64); // words start under the brand's name
  const square = sceneLayout({ width: 1080, height: 1080 });
  assert.ok(square.cap.top + 2 * square.cap.size < square.h);
});
