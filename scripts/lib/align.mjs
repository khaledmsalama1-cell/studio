// Matching a transcript to the script it was read from.
// Scenes cut on the script's Nth word and captions print each word, so one word the speech model merged, dropped or
// misheard would shift every later scene. The script's own words are kept and only the timings come from the audio.

export const tokens = (s = "") => String(s).trim().split(/\s+/).filter(Boolean);
/** A word as it sounds: no case, punctuation or accents */
const plain = (w) => w.normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

/** Longest run of words both lists share, in order: [index in a, index in b] pairs */
function commonWords(a, b) {
  const n = b.length + 1;
  const len = new Uint16Array((a.length + 1) * n);
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) len[i * n + j] = a[i] && a[i] === b[j] ? len[(i + 1) * n + j + 1] + 1 : Math.max(len[(i + 1) * n + j], len[i * n + j + 1]);
  const pairs = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] && a[i] === b[j]) pairs.push([i++, j++]);
    else if (len[(i + 1) * n + j] >= len[i * n + j + 1]) i++;
    else j++;
  }
  return pairs;
}

const MIN_WORD = 0.08; // seconds; a shorter word would never be seen in a caption

/** Share a stretch of time between words by their length */
function spread(words, start, end) {
  const size = words.map((w) => plain(w).length || 1);
  const total = size.reduce((a, b) => a + b, 0);
  let t = start;
  return words.map((text, i) => {
    const from = t;
    t += ((end - start) * size[i]) / total;
    return { text, start: from, end: t };
  });
}

/**
 * The script's words with the timings heard in the audio: exactly one entry per script word.
 * @param {{text:string,start:number,end:number}[]} heard
 * @returns {{ words: {text:string,start:number,end:number}[], match: number }} match = share of script words heard as written
 */
export function alignToScript(script, heard) {
  const want = tokens(script);
  if (!want.length || !heard.length) return { words: heard, match: 0 };
  const pairs = commonWords(want.map(plain), heard.map((h) => plain(h.text)));
  const out = [];
  let i = 0; // next script word to place
  let j = 0; // next heard word not used yet
  for (const [wi, hj] of [...pairs, [want.length, heard.length]]) {
    if (wi > i) {
      // Words that weren't heard as written take the time of whatever was heard in their place
      let gap = want.slice(i, wi);
      const between = heard.slice(j, hj);
      const end = between.at(-1)?.end ?? heard[hj]?.start ?? out.at(-1).end;
      let start = between[0]?.start ?? out.at(-1)?.end ?? Math.max(0, end - gap.length * 0.3);
      // Nothing was heard there (words run together): share the previous word's time too
      if (end - start < gap.length * MIN_WORD && out.length) {
        const prev = out.pop();
        gap = [prev.text, ...gap];
        start = prev.start;
      }
      out.push(...spread(gap, start, end));
    }
    if (wi < want.length) out.push({ text: want[wi], start: heard[hj].start, end: heard[hj].end });
    i = wi + 1;
    j = hj + 1;
  }
  return { words: out.map((w) => ({ text: w.text, start: +w.start.toFixed(3), end: +w.end.toFixed(3) })), match: pairs.length / want.length };
}
