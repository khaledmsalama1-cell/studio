// Deleting without losing work: a folder moves to app/.data/trash/<when>/<its path in the repo> and can be put back.
import fs from "node:fs";
import path from "node:path";
import { ROOT, DATA, relPath } from "./paths.mjs";
import { bad, need } from "./http.mjs";
import { withoutStreams } from "./stream.mjs";

const TRASH = path.join(DATA, "trash");

/** Move a folder. Windows refuses while a file inside is open, so close ours and give other programs a moment */
export async function moveFolder(from, to) {
  need(!fs.existsSync(to), "Something with that name is already there");
  fs.mkdirSync(path.dirname(to), { recursive: true });
  for (let tries = 0; ; tries++) {
    try {
      return await withoutStreams(from, () => fs.renameSync(from, to));
    } catch (e) {
      if (!["EPERM", "EBUSY", "EACCES"].includes(e.code)) throw e;
      if (tries === 15) throw bad("A file in this folder is open in another program. Close it and try again", 409);
      await new Promise((r) => setTimeout(r, 200));
    }
  }
}

/** Put a repo folder in the trash; returns the key that restores it */
export async function trashFolder(abs) {
  const key = String(Date.now());
  try {
    await moveFolder(abs, path.join(TRASH, key, relPath(abs)));
  } catch (e) {
    fs.rmSync(path.join(TRASH, key), { recursive: true, force: true }); // only the empty folders made for the move
    throw e;
  }
  return key;
}

/** Everything in the trash, newest first: { key, path, name, brand, kind, deleted } */
export function listTrash() {
  if (!fs.existsSync(TRASH)) return [];
  return fs
    .readdirSync(TRASH)
    .filter((key) => /^\d+$/.test(key))
    .flatMap((key) => {
      const found = fs.globSync(["projects/*/*", "brands/*"], { cwd: path.join(TRASH, key) })[0];
      if (!found) return [];
      const [top, brand, id] = found.split(path.sep);
      return [{ key, path: [top, brand, id].filter(Boolean).join("/"), kind: id ? "project" : "brand", name: (id || brand).replace(/^\d{4}-\d{2}-\d{2}-/, ""), brand, id: id || null, deleted: Number(key) }];
    })
    .sort((a, b) => b.deleted - a.deleted);
}

function entry(key) {
  const item = listTrash().find((x) => x.key === key);
  if (!item) throw bad("That isn't in the trash any more", 404);
  return item;
}
/** Put a deleted folder back where it was */
export async function restore(key) {
  const item = entry(key);
  await moveFolder(path.join(TRASH, key, item.path), path.join(ROOT, item.path));
  fs.rmSync(path.join(TRASH, key), { recursive: true, force: true });
  return item;
}
/** Delete for good */
export function purge(key) {
  entry(key);
  fs.rmSync(path.join(TRASH, key), { recursive: true, force: true, maxRetries: 5 });
}
