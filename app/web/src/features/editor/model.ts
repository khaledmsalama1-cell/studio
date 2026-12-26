// Editor rules, kept out of components so they can be tested on their own.
import type { Scene } from "@/shared/api/types";

type Type = Scene["type"];
export const TYPE_LABEL: Record<Type, string> = { hook: "Hook", point: "Point", list: "List", stat: "Big number", quote: "Quote", media: "Photo or video", cta: "Call to action" };

/** The words each layout shows, top to bottom. `always` is there even while it's empty; the rest can be added */
export type WordField = "kicker" | "value" | "text" | "items" | "sub" | "author" | "button";
export const FIELDS: Record<Type, { field: WordField; label: string; hint: string; always?: boolean }[]> = {
  hook: [{ field: "text", label: "Headline", hint: "Your hook", always: true }, { field: "sub", label: "Supporting line", hint: "Supporting line" }],
  point: [{ field: "kicker", label: "Number", hint: "01" }, { field: "text", label: "Headline", hint: "Make one point", always: true }, { field: "sub", label: "Supporting line", hint: "Supporting line" }],
  list: [{ field: "text", label: "Headline", hint: "What the list is about", always: true }, { field: "items", label: "Lines", hint: "A line", always: true }],
  stat: [{ field: "value", label: "Number", hint: "48h", always: true }, { field: "text", label: "What it means", hint: "What the number means", always: true }, { field: "sub", label: "Supporting line", hint: "Supporting line" }],
  quote: [{ field: "text", label: "Quote", hint: "What they said", always: true }, { field: "author", label: "Who said it", hint: "Who said it" }],
  media: [{ field: "text", label: "Words over it", hint: "Words over the picture" }, { field: "sub", label: "Supporting line", hint: "Supporting line" }],
  cta: [{ field: "text", label: "Headline", hint: "What to do next", always: true }, { field: "sub", label: "Supporting line", hint: "Supporting line" }, { field: "button", label: "Button", hint: "Shop now" }],
};
/** The label and example of a place on the scene: "text", or "items.2" for a list's third line */
export const fieldInfo = (type: Type, field: string) => FIELDS[type].find((f) => f.field === field.split(".")[0])!;
export const wordsIn = (scene: Scene, field: string) => (field.startsWith("items.") ? scene.items?.[Number(field.slice(6))] : (scene[field as "text"] as string)) || "";
export const setWords = (scene: Scene, field: string, value: string): Scene =>
  field.startsWith("items.") ? { ...scene, items: (scene.items || []).map((x, i) => (i === Number(field.slice(6)) ? value : x)) } : { ...scene, [field]: value };

// ---------------------------------------------------------------- scenes
/** What a scene says on screen, without the *colour marks* */
export const plainText = (s: Scene) => (s.type === "stat" ? `${s.value || ""} ${s.text || ""}` : s.text || s.button || "").replaceAll("*", "").trim();
/** An empty scene of each type */
export const BLANK: Record<Type, Scene> = {
  hook: { type: "hook", text: "", say: "" },
  point: { type: "point", kicker: "", text: "", say: "" },
  list: { type: "list", text: "", items: ["", "", ""], say: "" },
  stat: { type: "stat", value: "", text: "", say: "" },
  quote: { type: "quote", text: "", author: "", say: "" },
  media: { type: "media", src: "", text: "", say: "" },
  cta: { type: "cta", text: "", button: "", say: "" },
};
export const words = (s?: string) => (s || "").trim().split(/\s+/).filter(Boolean).length;
/** The pace the voices read at */
export const WORDS_PER_SECOND = 2.8;
/** Roughly how long a line takes to say */
export const speakingSeconds = (s?: string) => words(s) / WORDS_PER_SECOND;
export const totalWords = (scenes: Scene[]) => scenes.reduce((n, s) => n + words(s.say), 0);

export const patchScene = (scenes: Scene[], i: number, change: Partial<Scene>) => scenes.map((x, j) => (j === i ? { ...x, ...change } : x));
/** Put a scene in another place; `to` is where it ends up */
export function moveScene(scenes: Scene[], from: number, to: number) {
  if (to < 0 || to >= scenes.length || from === to) return scenes;
  const next = scenes.toSpliced(from, 1);
  return next.toSpliced(to, 0, scenes[from]);
}
export const insertScene = (scenes: Scene[], at: number, scene: Scene) => scenes.toSpliced(at, 0, structuredClone(scene));
export const duplicateScene = (scenes: Scene[], i: number) => insertScene(scenes, i + 1, scenes[i]);
export const removeScene = (scenes: Scene[], i: number) => scenes.filter((_, j) => j !== i);
/** A scene in another layout: it keeps its look, its spoken line, and the words the new layout has a place for */
export function changeSceneType(scene: Scene, type: Type): Scene {
  const kept = [...FIELDS[type].map((f) => f.field), "say", "bg", "align", "duration"] as (keyof Scene)[];
  return { ...BLANK[type], ...Object.fromEntries(kept.filter((k) => scene[k] !== undefined).map((k) => [k, scene[k]])) };
}
/** What a layout looks like with this scene's words in it. Empty places show what goes there */
export function layoutSample(scene: Scene, type: Type): Scene {
  const s = scene.type === type ? { ...scene } : changeSceneType(scene, type);
  for (const f of FIELDS[type]) {
    if (f.field === "items") s.items = s.items?.some(Boolean) ? s.items : ["First", "Second", "Third"];
    else if (f.always && !s[f.field]) s[f.field] = f.hint;
  }
  return s;
}
/** The scene with a photo or clip behind its words */
export const withMedia = (scene: Scene, src: string): Scene => ({ ...(scene.type === "media" ? scene : changeSceneType(scene, "media")), src, trim: undefined });

// ---------------------------------------------------------------- *coloured* words
/** Colour the words between two places in the text as it's read (without marks), or uncolour them if they all are */
export function toggleAccent(value: string, start: number, end = start) {
  const chars = value.split(/(\*[^*]+\*)/).flatMap((part) => {
    const on = /^\*[^*]+\*$/.test(part);
    return [...(on ? part.slice(1, -1) : part)].map((c) => ({ c, on }));
  });
  const space = (i: number) => !chars[i] || /\s/.test(chars[i].c);
  // A caret inside a word means that word
  while (start > 0 && !space(start - 1)) start--;
  while (end < chars.length && !space(end)) end++;
  while (start < end && space(start)) start++;
  while (end > start && space(end - 1)) end--;
  if (start >= end) return value;
  const on = !chars.slice(start, end).every((x) => x.on || /\s/.test(x.c));
  for (let i = start; i < end; i++) chars[i].on = on;
  return chars.map((x, i) => (x.on && !chars[i - 1]?.on ? "*" : "") + x.c + (x.on && !chars[i + 1]?.on ? "*" : "")).join("");
}

// ---------------------------------------------------------------- caption.md
/** caption.md as its "## Platform" sections. What comes before the first one is kept in `intro` */
export function captionSections(md: string) {
  const [intro, ...parts] = md.replace(/\r\n/g, "\n").split(/^(?=##[ \t]+)/m);
  const starts = intro.startsWith("## ") ? [intro, ...parts] : parts;
  return {
    intro: intro.startsWith("## ") ? "" : intro,
    sections: starts.map((p) => {
      const [head, ...body] = p.split("\n");
      return { heading: head.replace(/^##[ \t]+/, "").trim(), body: body.join("\n").trim() };
    }),
  };
}
export const joinSections = ({ intro, sections }: ReturnType<typeof captionSections>) =>
  `${intro.trim() ? `${intro.trim()}\n` : ""}${sections.map((s) => `## ${s.heading}\n${s.body.trim() ? `${s.body.trim()}\n` : ""}`).join("\n")}`;

/** The local preview server's address, once the preview job has printed it */
export const findPreviewUrl = (log: string[]) => log.join("\n").match(/https?:\/\/(?:localhost|127\.0\.0\.1):\d+[^\s"')]*/)?.[0];

/** Asks for the judgement calls a checklist can't make: the hook, the wording, the look */
export const reviewPrompt = (dir: string) => `Run the qa-reviewer agent on ${dir} and report PASS or the numbered fixes. Don't edit files.`;

/** Platforms whose numbers can be fetched from a post's link. The others only show them to you */
export const FETCHED = new Set(["instagram", "tiktok", "youtube", "facebook"]);

/** The date and time parts of "2026-12-28T18:00"; the time is optional */
export const splitWhen = (when?: string | null) => ({ date: when?.slice(0, 10) || "", time: when?.slice(11, 16) || "" });
export const joinWhen = (date: string, time: string) => (date && time ? `${date}T${time}` : date);

/** How far an export is, from the last thing its script printed */
export function exportStage(line = "") {
  const percent = line.match(/(\d{1,3})(?:\.\d+)?\s?%/)?.[1];
  return percent ? `Making the files, ${percent}%` : /check/i.test(line) ? "Checking every scene" : "Getting it ready";
}
/** What an export's check found, in its own words: "Two text blocks overlap and may render unreadable." */
export const exportProblems = (log: string[]) => [...new Set(log.map((l) => l.match(/^\s*✗ .* — (.+)$/)?.[1]).filter(Boolean) as string[])];

/** The main render (not one of the extra sizes) */
export const mainVideo = <O extends { kind: string; name: string }>(outputs: O[]) => outputs.find((o) => o.kind === "video" && !/-(1x1|4x5|16x9)\.mp4$/.test(o.name));

// ---------------------------------------------------------------- undo
export type History<T> = { past: T[]; now: T | null; future: T[]; key?: string; at: number };
export const NO_HISTORY = { past: [], now: null, future: [], at: 0 };
/** A change as one step to undo. Changes with the same key close together, like typing in one place, are one step */
export function record<T>(h: History<T>, next: T, key?: string, at = Date.now()): History<T> {
  const goesOn = !!key && key === h.key && at - h.at < 1500;
  return { past: h.now === null || goesOn ? h.past : [...h.past, h.now].slice(-100), now: next, future: [], key, at };
}
export const stepBack = <T>(h: History<T>): History<T> => (h.past.length ? { past: h.past.slice(0, -1), now: h.past.at(-1)!, future: [h.now!, ...h.future], at: 0 } : h);
export const stepForward = <T>(h: History<T>): History<T> => (h.future.length ? { past: [...h.past, h.now!], now: h.future[0], future: h.future.slice(1), at: 0 } : h);

// ---------------------------------------------------------------- time
/** The scene on screen at a moment */
export const sceneAt = (starts: number[], t: number) => Math.max(0, starts.findLastIndex((s) => s <= t + 0.001));

type Chunk = { start: number; end: number; words: { text: string; start: number }[] };
/** The caption on screen at a moment, and which of its words is being said. `next` looks ahead when nothing is said yet */
export function captionAt(chunks: Chunk[], t: number, next = false) {
  const c = chunks.find((x) => t < x.end);
  if (!c || (!next && t < c.start)) return null;
  return { words: c.words.map((w) => w.text), on: Math.max(0, c.words.findLastIndex((w) => w.start <= t)) };
}

/** "0:07" */
export const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
