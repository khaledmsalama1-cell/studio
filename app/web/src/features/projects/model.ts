// Project rules, kept out of components so they can be tested on their own.
export const TYPES = ["reel", "promo", "landscape", "carousel", "post", "square", "story"];
export const STATUSES = ["draft", "in-review", "ready", "posted", "archived"];
export const DATES: [string, string][] = [
  ["today", "Today"],
  ["week", "Last 7 days"],
  ["month", "Last 30 days"],
  ["older", "Older than 30 days"],
];
export const SORTS: [string, string][] = [
  ["edited", "Last edited"],
  ["created", "Newest first"],
  ["name", "Name"],
];

export type ProjectFilters = { q: string; type: string; brand: string; status: string; date: string; sort: string };
type ProjectLike = { name: string; brand: string; format: string; status: string; updated: number; createdAt?: string; firstScene?: { text?: string } | null };
const DAY = 864e5;

/** Projects matching the filters (archived hidden unless asked for), in the chosen order */
export function filterProjects<P extends ProjectLike>(list: P[], f: ProjectFilters, brandName: (slug: string) => string = () => "", now = Date.now()): P[] {
  const t = f.q.toLowerCase();
  const age = (p: P) => now - p.updated;
  const inDate = (p: P) =>
    !f.date || (f.date === "today" && age(p) < DAY) || (f.date === "week" && age(p) < 7 * DAY) || (f.date === "month" && age(p) < 30 * DAY) || (f.date === "older" && age(p) >= 30 * DAY);
  const rows = list.filter(
    (p) =>
      (!t || `${p.name} ${p.brand} ${brandName(p.brand)} ${p.format} ${p.firstScene?.text || ""}`.toLowerCase().includes(t)) &&
      (!f.type || p.format === f.type) &&
      (!f.brand || p.brand === f.brand) &&
      (f.status ? p.status === f.status : p.status !== "archived") &&
      inDate(p)
  );
  return rows.sort((a, b) =>
    f.sort === "name" ? a.name.localeCompare(b.name) : f.sort === "created" ? (b.createdAt || "").localeCompare(a.createdAt || "") || b.updated - a.updated : b.updated - a.updated
  );
}

/** Active projects per brand */
export function countByBrand(list: ProjectLike[]) {
  const m = new Map<string, number>();
  for (const p of list) if (p.status !== "archived") m.set(p.brand, (m.get(p.brand) || 0) + 1);
  return m;
}

/** A project's display name, from its folder: "2026-12-20-tired-beans" is "Tired beans" */
export const projectName = (id: string) => id.replace(/^\d{4}-\d{2}-\d{2}-/, "").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
/** Formats exported as still images rather than video */
export const STATIC = new Set(["carousel", "post", "square", "story"]);

export const FORMAT_LABEL: Record<string, string> = { reel: "Reel", promo: "Promo", landscape: "Video", carousel: "Carousel", post: "Post", square: "Square post", story: "Story" };
