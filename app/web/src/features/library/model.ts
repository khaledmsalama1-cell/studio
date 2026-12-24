// Library rules, kept out of components so they can be tested on their own.
import type { Media, Voice } from "./api";

/** Where a file came from */
export const SOURCE: Record<Media["source"], string> = { render: "Exported", voiceover: "Voiceover", "project-audio": "Music and sound", imported: "Imported", folder: "From a folder" };

/** The project, folder or import a file belongs to */
export const origin = (m: Media) => (m.project ? m.projectName : m.source === "folder" ? m.folder : "Imported") || m.name;

/** What to show: one brand's files and the ones that belong to no brand, of one kind, with these words in their names */
export const filterMedia = (items: Media[], { brand = "", kind = "", q = "" }: { brand?: string; kind?: string; q?: string }) => {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((i) => (!brand || !i.brand || i.brand === brand) && (!kind || i.kind === kind) && words.every((w) => `${i.name} ${i.projectName || ""} ${i.folder || ""}`.toLowerCase().includes(w)));
};

/** Newest first, with the files of one export together and in order: a carousel reads from its first slide */
export function inOrder(items: Media[]) {
  const group = (m: Media) => (m.source === "render" ? `${m.brand}/${m.project}` : m.id);
  const newest = new Map<string, number>();
  for (const m of items) newest.set(group(m), Math.max(m.mtime, newest.get(group(m)) || 0));
  return [...items].sort((a, b) => newest.get(group(b))! - newest.get(group(a))! || group(a).localeCompare(group(b)) || a.name.localeCompare(b.name));
}

const CATEGORY: Record<string, string> = { generated: "Designed", cloned: "Cloned", professional: "Professional clone" };
/** A voice in a few words: "Cloned, British, warm" */
export const voiceNote = (v: Voice) => v.description || [CATEGORY[v.category], ...Object.values(v.labels || {}).slice(0, 4)].filter(Boolean).join(", ");
export const findVoices = (voices: Voice[], q: string) => voices.filter((v) => `${v.name} ${voiceNote(v)} ${Object.values(v.labels || {}).join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()));
