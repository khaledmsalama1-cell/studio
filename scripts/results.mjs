#!/usr/bin/env node
// How did it do? Fetch the numbers of posted projects and write the brand's own reports: brands/<slug>/research/social/posted-<platform>/
//   npm run results -- <project>                            # one project
//   npm run results -- <project> --add <link> [--views 1200]  # save a post's link first, and its views if you know them
//   npm run results -- --brand <slug>                       # every project with a post link
// Free, with yt-dlp (Instagram often hides numbers from it). Numbers typed by hand stay when a platform doesn't show them.
import fs from "node:fs";
import path from "node:path";
import { ROOT, parseArgs, die, ok, readJSON, relPath, loadEnv } from "./lib/util.mjs";
import { mergeNumbers, platformOfLink, readResults, saveResult, writeReports, writeResults } from "./lib/results.mjs";
import { PLATFORMS } from "./social/lib.mjs";
import { scrape } from "./social/providers/ytdlp.mjs";

loadEnv();
const args = parseArgs();
const one = args._[0] && path.resolve(args._[0]);
if (!one && !args.brand) die("Usage: npm run results -- <project> [--add <link> --views 1200]  |  npm run results -- --brand <slug>");
if (one && !fs.existsSync(path.join(one, "project.json"))) die(`No project.json in ${one}`);
const brand = one ? readJSON(path.join(one, "project.json")).brandSlug : args.brand;
const base = path.join(ROOT, "projects", String(brand));
if (!fs.existsSync(base)) die(`No projects for ${brand}`);
if (args.add) {
  if (!one || !platformOfLink(args.add)) die("--add takes a project and the https link of a post on it");
  saveResult(one, { url: args.add, views: args.views });
}

const dirs = one ? [one] : fs.readdirSync(base).map((id) => path.join(base, id));
let got = 0;
const failed = [];
/** Fetch one post's numbers into its project; says how it went */
async function update(dir, platform, url) {
  const name = `${path.basename(dir)} on ${platform}`;
  try {
    const { posts } = await scrape({ platform, url, kind: "post", opts: {} });
    const now = readResults(dir); // it may have been edited during the download
    if (now[platform]?.url !== url) return;
    writeResults(dir, { ...now, [platform]: mergeNumbers(now[platform], posts[0]) });
    got++;
    console.log(`→ ${name}: ${posts[0].views ?? "hidden"} views`);
  } catch (e) {
    failed.push(e.message);
    console.log(`• ${name}: ${e.message}`);
  }
}
for (const dir of dirs) {
  let posts = {};
  try {
    posts = readResults(dir);
  } catch (e) {
    failed.push(e.message);
    console.log(`• ${path.basename(dir)}: ${e.message}`);
  }
  // LinkedIn, X and the rest only show numbers to you. The link is checked again: the file can be edited by hand
  for (const [platform, { url }] of Object.entries(posts)) if (PLATFORMS.includes(platform) && platformOfLink(url) === platform) await update(dir, platform, url);
}
writeReports(brand);
if (failed.length && !got) die(`No numbers came back. ${failed[0]}\nYou can type the views yourself on the project's Publish tab.`);
ok(`${got} updated${failed.length ? `, ${failed.length} failed` : ""}. Reports: ${relPath(path.join(ROOT, "brands", brand, "research/social"))}/posted-<platform>/report.md`);
