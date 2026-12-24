// Notices files changing on disk, whoever changed them: an agent in a terminal, an editor, Git, or a job here.
// Open pages hear about it through /api/events and load the new version.
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./paths.mjs";

const QUIET = 700; // a render writes for minutes; say it changed once it stops
const listeners = new Set();
const timers = new Map();

/** "projects/<brand>/<id>" or "brands/<slug>" for a changed file, or null for working files nobody looks at */
export function changedThing(file) {
  const parts = file.split(/[\\/]/).filter(Boolean);
  if (parts.length < 2 || parts.some((p) => p.startsWith(".") || p === "node_modules")) return null;
  return parts.slice(0, parts[0] === "projects" ? 3 : 2).join("/");
}

/** Windows also reports files that were only read, which would make pages reload themselves for ever */
const justWritten = (file) => {
  try {
    return Date.now() - fs.statSync(file).mtimeMs < 5000;
  } catch {
    return true; // deleted or moved away
  }
};

export function watchFiles(folders = ["projects", "brands"]) {
  for (const folder of folders) {
    const dir = path.join(ROOT, folder);
    if (!fs.existsSync(dir)) continue;
    try {
      const watcher = fs.watch(dir, { recursive: true }, (_, name) => {
        const thing = name && changedThing(`${folder}/${name}`);
        if (!thing || !justWritten(path.join(dir, name))) return;
        clearTimeout(timers.get(thing));
        timers.set(thing, setTimeout(() => {
          timers.delete(thing);
          for (const tell of listeners) tell(thing);
        }, QUIET));
      });
      watcher.on("error", () => {}); // pages still refresh when you come back to them
    } catch {}
  }
}

/** Calls `fn` with each changed thing; returns a function that stops it */
export function onFilesChanged(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
