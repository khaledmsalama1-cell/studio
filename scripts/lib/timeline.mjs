// When each scene and caption is on screen. The build writes these times into the video and the app's editor
// plays them, so what you watch while editing is what gets exported. No Node APIs: the browser loads this file too.

const tokens = (s = "") => String(s).trim().split(/\s+/).filter(Boolean);
const r2 = (n) => Math.round(n * 100) / 100;

/**
 * Start and length of every scene, in seconds.
 * With a voiceover, a scene starts on the first word of its spoken line; without one its own `duration` counts.
 * @param {{ say?: string, duration?: number }[]} scenes
 * @param {{ isStatic?: boolean, words?: { text: string, start: number, end: number }[], tail?: number }} [options] `words` are the voiceover's, from captions.json
 * @returns {{ starts: number[], durs: number[], total: number }}
 */
export function sceneTimes(scenes, { isStatic = false, words = [], tail = 1 } = {}) {
  /** @type {number[]} */ const starts = [];
  /** @type {number[]} */ const durs = [];
  if (isStatic) {
    scenes.forEach((_, i) => ((starts[i] = i * 3), (durs[i] = 3))); // 3s per slide keeps the readability checks quiet; we only snapshot
  } else if (words.length) {
    let cum = 0;
    scenes.forEach((s, i) => {
      const n = tokens(s.say).length;
      if (i === 0) starts[i] = 0;
      else if (n > 0 && cum < words.length) starts[i] = Math.max(starts[i - 1] + 0.4, words[cum].start - 0.05);
      else starts[i] = Math.max(starts[i - 1] + 0.4, (words[Math.min(cum, words.length) - 1]?.end ?? 0) + 0.15);
      cum += n;
    });
    const lastWordEnd = words[words.length - 1].end;
    scenes.forEach((s, i) => {
      if (i < scenes.length - 1) durs[i] = starts[i + 1] - starts[i];
      else durs[i] = Math.max(s.duration || 2.5, lastWordEnd + tail - starts[i]);
    });
  } else {
    let t = 0;
    scenes.forEach((s, i) => ((starts[i] = t), (durs[i] = s.duration || 3), (t += durs[i])));
  }
  return { starts, durs, total: scenes.length ? r2(starts[starts.length - 1] + durs[durs.length - 1]) : 0 };
}

/**
 * The words that share the screen: up to `per` of them, and never across the end of a phrase
 * @param {{ text: string, start: number, end: number }[]} words
 * @param {number} [per]
 * @returns {{ start: number, end: number, words: { text: string, start: number, end: number, i: number }[] }[]}
 */
export function captionChunks(words, per = 3) {
  const chunks = [];
  let cur = [];
  words.forEach((w, i) => {
    cur.push({ ...w, i });
    if (cur.length >= per || /[.!?,;:]$/.test(w.text) || i === words.length - 1) (chunks.push(cur), (cur = []));
  });
  return chunks.map((c, k) => ({ start: c[0].start, end: k < chunks.length - 1 ? chunks[k + 1][0].start : c[c.length - 1].end + 0.3, words: c }));
}
