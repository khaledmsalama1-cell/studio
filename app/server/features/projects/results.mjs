// What happened after posting: a project's post links and numbers. Every change rewrites the brand's own reports.
import { ROOT, slugOk } from "../../core/paths.mjs";
import { startJob } from "../../core/jobs.mjs";
import { need } from "../../core/http.mjs";
import { node, script } from "../../core/scripts.mjs";
import { removeResult, saveResult, writeReports } from "../../../../scripts/lib/results.mjs";
import { projectDir } from "./projects.mjs";

/** Save a post's link, and its views when they're typed by hand */
export function savePost(brand, id, { url, views }) {
  saveResult(projectDir(brand, id), { url: String(url || "").trim(), views });
  writeReports(brand);
}
export function removePost(brand, id, platform) {
  removeResult(projectDir(brand, id), platform);
  writeReports(brand);
}
/** Fetch the numbers of every post of a brand (a job). One project's is the "results" step */
export function fetchBrandResults(brand) {
  need(slugOk(brand), "Bad brand");
  return startJob({ kind: "results", title: `Post numbers · ${brand}`, cmd: node, args: [script("results.mjs"), "--brand", brand], cwd: ROOT, meta: { brand } });
}
