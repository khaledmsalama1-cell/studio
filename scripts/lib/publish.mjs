// Is this project ready to post? The rules a machine can check, shared by `npm run ready`, the studio app and agents.
// Judgement calls (is the hook strong, does it look right) stay with the qa-reviewer agent.
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJSON } from "./util.mjs";
import { tokens } from "./align.mjs";
import { brandTokens } from "./brand.mjs";

/** Where posts go. `max` is the platform's character limit; `seconds` its longest vertical video (templates/copy/platforms.md) */
export const PLATFORMS = [
  { id: "instagram", name: "Instagram", match: /instagram/i, max: 2200, seconds: 180, url: "https://www.instagram.com/" },
  { id: "tiktok", name: "TikTok", match: /tik\s?tok/i, max: 4000, seconds: 600, url: "https://www.tiktok.com/tiktokstudio/upload" },
  { id: "youtube", name: "YouTube", match: /youtube|shorts/i, max: 5000, titleMax: 100, seconds: 180, url: "https://www.youtube.com/upload" },
  { id: "linkedin", name: "LinkedIn", match: /linkedin/i, max: 3000, seconds: 600, url: "https://www.linkedin.com/feed/?shareActive=true" },
  { id: "facebook", name: "Facebook", match: /facebook/i, max: 63206, seconds: 90, url: "https://www.facebook.com/" },
  { id: "x", name: "X", match: /^(x|twitter)\b/i, max: 280, url: "https://x.com/compose/post" },
  { id: "threads", name: "Threads", match: /threads/i, max: 500, url: "https://www.threads.net/" },
  { id: "pinterest", name: "Pinterest", match: /pinterest/i, max: 500, url: "https://www.pinterest.com/pin-creation-tool/" },
];
const platformOf = (s) => PLATFORMS.find((p) => p.match.test(s.trim()));

/** caption.md as one post per "## Platform" section: { platform, heading, title, text, length, max, url } */
export function parsePosts(md) {
  const parts = String(md || "").replace(/\r\n/g, "\n").replace(/<!--[\s\S]*?-->/g, "").split(/^##[ \t]+(.+)$/m);
  const posts = [];
  for (let i = 1; i < parts.length; i += 2) {
    const heading = parts[i].trim();
    const p = platformOf(heading);
    let text = parts[i + 1].trim();
    let title = "";
    if (p?.titleMax) {
      // YouTube asks for a title and a description: "Title: …" or, without the label, the first line
      const labelled = text.match(/^\**title\**\s*:\**\s*(.+)$/im);
      title = (labelled ? labelled[1] : text.split("\n")[0]).trim();
      text = text.replace(labelled ? labelled[0] : text.split("\n")[0], "").replace(/^\**description\**\s*:\**\s*/im, "").trim();
    }
    posts.push({ platform: p?.id || null, name: p?.name || heading, heading, title, text, length: [...text].length, max: p?.max || null, titleMax: p?.titleMax || null, url: p?.url || null });
  }
  return posts;
}

/** Platforms named on the brief's "Platforms:" line */
export const plannedPlatforms = (brief) =>
  (String(brief || "").match(/\*\*Platforms:\*\*(.*)/i)?.[1] || "").split(",").map((s) => platformOf(s)?.id).filter(Boolean);

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Brand words to avoid that appear in a text, as whole words */
const avoidedIn = (text, avoid) => avoid.filter((w) => w.trim() && new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(w.trim())}(?![\\p{L}\\p{N}])`, "iu").test(text));
const quote = (list) => list.map((w) => `“${w}”`).join(", ");
const plainText = (s = "") => s.replace(/\*/g, "").trim();
const onScreen = (s) => [s.kicker, s.value, s.text, s.sub, ...(s.items || []), s.author, s.button].filter(Boolean).join(" ");
/** The voiceover script: every scene's spoken line in order (voiceover.mjs reads the same) */
export const spokenScript = (scenes) => scenes.map((s) => (s.say || "").trim()).filter(Boolean).join(" ");

/**
 * What stands between a project and posting.
 * Each result is { level: "fix" | "tip", text, scene?, tab?, step? }: fix = don't post yet, tip = worth a look.
 * scene (index), tab and step say where the fix is.
 */
export function checkProject({ project, content, brief = "", caption = "", captions, timing, brand, samples = new Set(), files = new Set(), exports = [], editedAt = 0 }) {
  const out = [];
  const fix = (text, where) => out.push({ level: "fix", text, ...where });
  const tip = (text, where) => out.push({ level: "tip", text, ...where });
  const scenes = content.scenes || [];
  const video = !content.static;
  const avoid = brand?.voice?.vocabulary?.avoid || [];
  const known = JSON.stringify(brand || {}) + brief;
  const n = (i) => (video ? `Scene ${i + 1}` : `Slide ${i + 1}`);

  scenes.forEach((s, i) => {
    const at = { scene: i };
    if (s.type === "media") {
      if (!s.src) fix(`${n(i)} has no photo or video`, at);
      else if (!files.has(s.src)) fix(`${n(i)} uses ${s.src}, which isn't in the project`, at);
    } else if (!plainText(onScreen(s))) fix(`${n(i)} is empty`, at);
    const number = s.type === "stat" && s.value?.match(/\d[\d.,]*/)?.[0];
    const proven = number && known.includes(number);
    // The call to action is filled from the brand, and a number the brand can back up is real, sample or not
    const sample = s.type === "cta" || proven ? [] : [s.type !== "list" && s.text, s.type === "list" && s.items?.join("\n"), s.sub, s.author, s.say].filter((v) => v && samples.has(v));
    if (sample.length) fix(`${n(i)} still has sample text: “${plainText(sample[0]).split("\n")[0]}”`, at);
    const bad = avoidedIn(`${onScreen(s)} ${s.say || ""}`.replace(/\*/g, ""), avoid);
    if (bad.length) fix(`${n(i)} says ${quote(bad)}, which the brand avoids`, at);
    const count = tokens(s.text).length;
    if (video && count > 7) tip(`${n(i)} shows ${count} words at once. Seven or fewer are easier to read`, at);
    if (number && !proven) tip(`Check that “${s.value}” is true. It isn't in the brand profile or the brief`, at);
  });

  if (video) {
    const script = spokenScript(scenes);
    if (script && !captions) fix("The voiceover isn't recorded yet", { step: "voice" });
    else if (script && tokens(captions.script).join(" ") !== tokens(script).join(" ")) fix("The script changed after the voiceover was recorded", { step: "voice" });
  }
  if (brand && project.brand) {
    const now = brandTokens(brand);
    if (JSON.stringify([now.colors, now.fonts]) !== JSON.stringify([project.brand.colors, project.brand.fonts])) fix("The brand's colours or fonts changed after this project was made", { step: "sync" });
  }

  const planned = plannedPlatforms(brief);
  const total = timing?.total;
  if (!exports.length) fix(video ? "The video isn't rendered yet" : "The images aren't exported yet", { step: "render" });
  else if (Math.max(...exports.map((e) => e.mtime)) < editedAt) fix("The project was edited after the last export", { step: "render" });
  if (video && total && content.height > content.width)
    for (const p of PLATFORMS) if (planned.includes(p.id) && p.seconds && total > p.seconds) fix(`${Math.round(total)} seconds is too long for ${p.name}, which takes up to ${p.seconds}`, { scene: 0 });
  if (content.static && scenes.length > 20 && planned.includes("instagram")) fix(`Instagram takes 20 slides at most, and this has ${scenes.length}`, { scene: scenes.length - 1 });

  const at = { tab: "caption" };
  const posts = parsePosts(caption);
  const written = posts.filter((p) => p.text || p.title);
  if (!written.length) fix("No post caption is written yet", at);
  // One section can cover two platforms ("Instagram & Facebook")
  else for (const p of PLATFORMS) if (planned.includes(p.id) && !written.some((w) => p.match.test(w.heading))) fix(`The ${p.name} caption is empty`, at);
  for (const p of written) {
    if (p.max && p.length > p.max) fix(`The ${p.name} caption is ${p.length - p.max} characters over the limit of ${p.max}`, at);
    if (p.titleMax && [...p.title].length > p.titleMax) fix(`The ${p.name} title is longer than ${p.titleMax} characters`, at);
    const bad = avoidedIn(`${p.title} ${p.text}`, avoid);
    if (bad.length) fix(`The ${p.name} caption says ${quote(bad)}, which the brand avoids`, at);
  }
  return out.sort((a, b) => (a.level === b.level ? 0 : a.level === "fix" ? -1 : 1));
}

const read = (p, parse = (s) => s, fallback = undefined) => {
  try {
    return parse(fs.readFileSync(p, "utf8"));
  } catch {
    return fallback;
  }
};
/** Wording that ships with the starter scenes of every format */
let sampleCache;
function sampleText() {
  if (sampleCache) return sampleCache;
  const dir = path.join(ROOT, "templates/hyperframes/presets");
  const scenes = fs.readdirSync(dir).flatMap((f) => readJSON(path.join(dir, f)).scenes || []);
  // "Swipe →" and "Tap →" are real wording, not placeholders
  sampleCache = new Set(scenes.flatMap((s) => [s.text, s.sub, s.say, s.author, s.items?.join("\n")]).filter((v) => v && !/→|\{\{/.test(v)));
  return sampleCache;
}

/** checkProject for a project folder on disk */
export function checkFolder(dir) {
  const file = (f) => path.join(dir, f);
  const project = read(file("project.json"), JSON.parse, {});
  const content = read(file("content.json"), JSON.parse, { scenes: [] });
  const assets = file("assets");
  const files = new Set(fs.existsSync(assets) ? fs.readdirSync(assets, { recursive: true }).map((f) => `assets/${String(f).split(path.sep).join("/")}`) : []);
  const mtime = (f) => (fs.existsSync(file(f)) ? fs.statSync(file(f)).mtimeMs : 0);
  const outDir = file("out");
  const exports = (fs.existsSync(outDir) ? fs.readdirSync(outDir) : [])
    .filter((f) => /\.(mp4|webm|png)$/i.test(f))
    .map((f) => ({ name: f, mtime: fs.statSync(path.join(outDir, f)).mtimeMs }));
  return checkProject({
    project,
    content,
    brief: read(file("brief.md")),
    caption: read(file("caption.md")),
    captions: read(file("captions.json"), JSON.parse, null),
    timing: read(file("timing.json"), JSON.parse, null),
    brand: read(path.join(ROOT, "brands", String(project.brandSlug), "brand.json"), JSON.parse, null),
    samples: sampleText(),
    files,
    exports,
    editedAt: Math.max(mtime("content.json"), mtime("captions.json")),
  });
}
