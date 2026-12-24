// Whole-project actions: duplicate, rename and delete. No HTTP here; routes.mjs calls these.
import fs from "node:fs";
import path from "node:path";
import { listJobs } from "../../core/jobs.mjs";
import { need } from "../../core/http.mjs";
import { relPath } from "../../core/paths.mjs";
import { moveFolder, trashFolder } from "../../core/trash.mjs";
import { slugify, today, writeJSON } from "../../../../scripts/lib/util.mjs";
import { projectDir, projectJSON, projectsDir } from "./projects.mjs";

// Renders, captured frames and post numbers belong to the original; the copy makes its own
const NOT_COPIED = new Set(["out", "results.json", ".ui-snapshots", ".hyperframes", "snapshots", ".remotion-props.json"]);

/** A project folder name that isn't taken: <date>-<name>, then -2, -3… */
function freeId(brand, date, name) {
  const slug = slugify(name);
  need(slug, "Give the project a name with letters or numbers");
  for (let i = 1; ; i++) {
    const id = `${date}-${slug}${i > 1 ? `-${i}` : ""}`;
    if (!fs.existsSync(path.join(projectsDir, brand, id))) return id;
  }
}
const needIdle = (brand, id) => need(!listJobs({ brand, project: id, status: "running" }).length, "A task is still running for this project. Wait for it to finish, or stop it in Activity");

/** Copy a project's scenes, media, voiceover and captions into a new draft; returns the new id */
export function duplicateProject(brand, id, name) {
  const dir = projectDir(brand, id);
  const { publishAt, postedAt, ...project } = projectJSON(dir);
  const copy = freeId(brand, today(), name?.trim() || `${id.replace(/^\d{4}-\d{2}-\d{2}-/, "")}-copy`);
  const dest = path.join(projectsDir, brand, copy);
  fs.cpSync(dir, dest, { recursive: true, filter: (src) => path.dirname(src) !== dir || !NOT_COPIED.has(path.basename(src)) });
  writeJSON(path.join(dest, "project.json"), { ...project, createdAt: today(), status: "draft" });
  return copy;
}

/** Rename a project (its date stays), along with its renders and its place in the task history; returns the new id */
export async function renameProject(brand, id, name) {
  const dir = projectDir(brand, id);
  needIdle(brand, id);
  const date = id.match(/^\d{4}-\d{2}-\d{2}/)?.[0] || today();
  if (`${date}-${slugify(name || "")}` === id) return id;
  const renamed = freeId(brand, date, name || "");
  const dest = path.join(projectsDir, brand, renamed);
  await moveFolder(dir, dest);
  // Renders are named after the project, so the next one replaces them instead of sitting beside them
  const out = path.join(dest, "out");
  for (const f of fs.existsSync(out) ? fs.readdirSync(out) : []) if (f.startsWith(id)) fs.renameSync(path.join(out, f), path.join(out, renamed + f.slice(id.length)));
  for (const j of listJobs({ brand, project: id })) j.meta.project = renamed;
  return renamed;
}

/** Move a project to the trash; returns the key that restores it */
export async function deleteProject(brand, id) {
  const dir = projectDir(brand, id);
  needIdle(brand, id);
  return { key: await trashFolder(dir), path: relPath(dir) };
}
