// Plan service: the calendars and campaign plans agents write into projects/<brand>/. No HTTP here.
import fs from "node:fs";
import path from "node:path";
import { projectsDir } from "../projects/projects.mjs";
import { readText, relPath } from "../../core/paths.mjs";

const KIND = { calendars: "calendar", campaigns: "campaign" };

/** Every calendar and campaign document, newest first: { brand, kind, title, path, text, updated } */
export function listPlanDocs() {
  if (!fs.existsSync(projectsDir)) return [];
  return fs
    .globSync("*/{calendars,campaigns}/*.md", { cwd: projectsDir })
    .map((rel) => {
      const abs = path.join(projectsDir, rel);
      const [brand, folder, file] = rel.split(path.sep);
      const text = readText(abs);
      return { brand, kind: KIND[folder], title: text.match(/^#\s+(.+)$/m)?.[1].trim() || file.replace(/\.md$/, ""), path: relPath(abs), text, updated: fs.statSync(abs).mtimeMs };
    })
    .sort((a, b) => b.updated - a.updated);
}
