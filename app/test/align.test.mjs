// Caption timings stay in step with the script however the speech model heard it. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { alignToScript, tokens } from "../../scripts/lib/align.mjs";

/** Half a second per word, back to back */
const heard = (s) => tokens(s).map((text, i) => ({ text, start: i * 0.5, end: i * 0.5 + 0.5 }));
const texts = (r) => r.words.map((w) => w.text).join(" ");
const inOrder = (r) => r.words.every((w, i) => w.end >= w.start && (i === 0 || w.start >= r.words[i - 1].start));

test("align: words heard as written keep their own timings", () => {
  const r = alignToScript("Fresh beans, slow mornings.", heard("fresh beans slow mornings"));
  assert.equal(r.match, 1);
  assert.deepEqual(r.words[1], { text: "beans,", start: 0.5, end: 1 });
});
test("align: misheard, merged and split words don't shift the rest", () => {
  // "Ember & Oak" heard as "emberen oak", "48" as "forty eight", "pour-over" as "pour over"
  const script = "Ember & Oak ships in 48 hours for your pour-over at home.";
  const audio = heard("emberen oak ships in forty eight hours for your pour over at home");
  const r = alignToScript(script, audio);
  assert.equal(texts(r), script);
  assert.equal(r.words.length, tokens(script).length);
  assert.ok(inOrder(r));
  const at = (w) => r.words.find((x) => x.text === w).start;
  assert.equal(at("ships"), 1);
  assert.deepEqual(r.words.find((w) => w.text === "48"), { text: "48", start: 2, end: 3 });
  assert.equal(at("home."), 6);
});
test("align: a dropped word gets time next to its neighbour", () => {
  const r = alignToScript("Stop buying old coffee today", heard("stop buying coffee today"));
  assert.equal(texts(r), "Stop buying old coffee today");
  assert.ok(inOrder(r));
  const old = r.words[2];
  assert.ok(old.end - old.start > 0.05 && old.start >= 0.5 && old.end <= 1);
  assert.equal(r.words[3].start, 1); // "coffee" still starts where it was heard
});
test("align: order holds for any transcript", () => {
  const vocab = ["slow", "fresh", "beans", "and", "&", "48", "brew"];
  let seed = 7;
  const pick = () => vocab[(seed = (seed * 16807) % 2147483647) % vocab.length];
  for (let n = 0; n < 500; n++) {
    const script = Array.from({ length: 1 + (n % 12) }, pick).join(" ");
    const audio = heard(Array.from({ length: 1 + ((n * 5) % 11) }, pick).join(" "));
    const r = alignToScript(script, audio);
    assert.equal(texts(r), script);
    assert.ok(inOrder(r), `${script} / ${audio.map((w) => w.text).join(" ")}`);
  }
});
test("align: other languages, extra words and empty input", () => {
  assert.equal(alignToScript("قهوة طازجة كل صباح", heard("قهوة طازجة كل صباح")).match, 1);
  assert.equal(texts(alignToScript("Slow coffee", heard("um slow like coffee yeah"))), "Slow coffee");
  assert.ok(alignToScript("A completely different script here", heard("one two three")).match < 0.5);
  assert.deepEqual(alignToScript("", heard("free talk")).words.length, 2);
  assert.deepEqual(alignToScript("Hello", []).words, []);
});
