// Home rules, kept out of components so they can be tested on their own.
import type { BrandSummary, ProjectSummary, ResearchSummary } from "@/shared/api/types";

export type SearchResult =
  | { kind: "brand"; key: string; label: string; to: string; brand: BrandSummary }
  | { kind: "project"; key: string; label: string; to: string; project: ProjectSummary }
  | { kind: "research"; key: string; label: string; to: string; research: ResearchSummary };

/** Brands, projects and research matching a search, a few of each */
export function searchStudio(q: string, data: { brands?: BrandSummary[]; projects?: ProjectSummary[]; research?: ResearchSummary[] }): SearchResult[] {
  const t = q.trim().toLowerCase();
  if (!t) return [];
  const has = (...s: (string | undefined | null)[]) => s.some((x) => x?.toLowerCase().includes(t));
  return [
    ...(data.brands || []).filter((b) => has(b.name, b.tagline)).slice(0, 3).map((b): SearchResult => ({ kind: "brand", key: "b" + b.slug, label: b.name, to: `/brands/${b.slug}`, brand: b })),
    ...(data.projects || []).filter((p) => has(p.name, p.format, p.brand, p.firstScene?.text)).slice(0, 5).map((p): SearchResult => ({ kind: "project", key: "p" + p.brand + p.id, label: p.name, to: `/projects/${p.brand}/${p.id}`, project: p })),
    ...(data.research || []).filter((r) => has(r.name, r.handle, r.platform)).slice(0, 3).map((r): SearchResult => ({ kind: "research", key: "r" + r.brand + r.key, label: `${r.name} @${r.handle}`, to: `/research/${r.brand}/${r.key}`, research: r })),
  ];
}
