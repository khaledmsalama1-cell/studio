// What happened after posting: each project's post links and their numbers (results.json), and a report of what works
// for the brand, written by the same analysis as social research.
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJSON, writeJSON } from "./util.mjs";
import { PLATFORMS, parsePosts, spokenScript } from "./publish.mjs";
import { brandDir } from "./brand.mjs";
import { post, profile, save } from "../social/lib.mjs";
import { analyze } from "../social/analyze.mjs";

export const NUMBERS = ["views", "likes", "comments", "shares", "saves"];
const HOSTS = {
  instagram: ["instagram.com"],
  tiktok: ["tiktok.com"],
  youtube: ["youtube.com", "youtu.be"],
  linkedin: ["linkedin.com"],
  facebook: ["facebook.com", "fb.watch"],
  x: ["x.com", "twitter.com"],
  threads: ["threads.net", "threads.com"],
  pinterest: ["pinterest.com", "pin.it"],
};
/** The platform a post link belongs to, or null when it isn't one we know, or is only a home page or an @account */
export function platformOfLink(link) {
  const url = URL.canParse(link) ? new URL(link) : null;
  if (url?.protocol !== "https:" || /^[/](@[^/]*[/]?)?$/.test(url.pathname)) return null;
  return Object.keys(HOSTS).find((id) => HOSTS[id].some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`))) || null;
}

const orElse = (read, fallback) => {
  try {
    return read();
  } catch {
    return fallback;
  }
};
const invalid = (message) => Object.assign(new Error(message), { status: 400 });
const file = (dir) => path.join(dir, "results.json");
/** A project's posts by platform: { tiktok: { url, views, likes, comments, shares, saves, posted_at, checked_at } } */
export function readResults(dir) {
  if (!fs.existsSync(file(dir))) return {};
  try {
    return readJSON(file(dir));
  } catch {
    throw invalid("results.json can't be read. Fix the file, or ask your agent to"); // saving over it would lose the rest
  }
}
export const writeResults = (dir, results) => writeJSON(file(dir), results);

/** Save a post's link, with its views when typed by hand. A new link starts over; returns its platform */
export function saveResult(dir, { url, views }) {
  const platform = platformOfLink(url);
  if (!platform) throw invalid("Paste the https link of the post itself, from Instagram, TikTok, YouTube, Facebook, LinkedIn, X, Threads or Pinterest");
  const results = readResults(dir);
  const old = results[platform]?.url === url ? results[platform] : {};
  const typed = views === undefined || views === "" ? {} : { views: Number(views), checked_at: new Date().toISOString() };
  if (typed.views !== undefined && !(Number.isInteger(typed.views) && typed.views >= 0)) throw invalid("Views is a whole number");
  writeResults(dir, { ...results, [platform]: { ...old, url, ...typed } });
  return platform;
}
export function removeResult(dir, platform) {
  const { [platform]: _, ...rest } = readResults(dir);
  writeResults(dir, rest);
}

/** Newer numbers over older ones. A platform that hides a number leaves the one already there, for example typed by hand */
export function mergeNumbers(old, fresh) {
  const known = Object.fromEntries([...NUMBERS, "posted_at"].filter((k) => fresh[k] != null).map((k) => [k, fresh[k]]));
  return { ...old, ...known, checked_at: new Date().toISOString() };
}

/** One project's posts in the shape social research uses. The hook is the line the video really opens with */
export function toPosts({ id, project, content, caption = "", timing, results }) {
  const first = content.scenes?.[0] || {};
  const hook = (spokenScript([first]) || first.text || "").replace(/\*/g, "");
  const written = parsePosts(caption);
  return Object.entries(results)
    .filter(([, r]) => NUMBERS.some((k) => r[k] != null))
    .map(([platform, r]) => {
      const p = PLATFORMS.find((x) => x.id === platform);
      const text = written.find((w) => p?.match.test(w.heading));
      // Without the real time, the planned one is close; a day alone would count as midnight
      const planned = project.publishAt?.includes("T") ? new Date(project.publishAt) : null;
      return post({ ...r, platform, id, type: project.format, caption: [hook, text?.title, text?.text].filter(Boolean).join("\n"), posted_at: r.posted_at || planned, duration: timing?.total, author: project.brand?.handle });
    });
}

// Scraped accounts live beside it as <platform>-<handle>, so this name is never one of theirs
const ownDir = (brand, platform) => path.join(brandDir(brand), "research/social", `posted-${platform}`);
/** Rewrite the brand's "what works for us" reports, one per platform, from every project's results.json */
export function writeReports(brand) {
  const info = orElse(() => readJSON(path.join(ROOT, "brands", brand, "brand.json")), null);
  if (!info) return;
  const base = path.join(ROOT, "projects", brand);
  const posts = (fs.existsSync(base) ? fs.readdirSync(base) : []).flatMap((id) => {
    const dir = path.join(base, id);
    const json = (f, fallback) => orElse(() => readJSON(path.join(dir, f)), fallback);
    const results = json("results.json", {});
    if (!Object.keys(results).length) return [];
    return toPosts({ id, results, project: json("project.json", {}), content: json("content.json", {}), timing: json("timing.json", null), caption: orElse(() => fs.readFileSync(path.join(dir, "caption.md"), "utf8"), "") });
  });
  for (const { id: platform, name } of PLATFORMS) {
    const mine = posts.filter((p) => p.platform === platform).sort((a, b) => (b.posted_at || "").localeCompare(a.posted_at || ""));
    const dir = ownDir(brand, platform);
    if (!mine.length) {
      fs.rmSync(dir, { recursive: true, force: true }); // only ever holds this report
      continue;
    }
    const handle = (info.platforms?.[platform]?.handle || brand).replace(/^@/, "");
    save(dir, { scraped_at: new Date().toISOString(), provider: "studio", source: mine.map((p) => p.url), profile: profile({ platform, handle, name: `${info.name} on ${name}` }), posts: mine });
    analyze(dir);
  }
}

/** The brand's typical views per platform, once there are enough posts to compare with: { tiktok: 1200 } */
export function typicalViews(brand) {
  const typical = {};
  for (const { id } of PLATFORMS) {
    const s = orElse(() => readJSON(path.join(ownDir(brand, id), "summary.json")), null);
    if (s?.median_views && s.analysed_posts >= 3) typical[id] = s.median_views;
  }
  return typical;
}
