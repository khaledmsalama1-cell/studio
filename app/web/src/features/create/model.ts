// Create rules: the formats and sizes on offer, matching templates, filling placeholders, and what the agent is asked.
import type { BrandSummary, Scene } from "@/shared/api/types";
import type { Template } from "./api";

export type Format = { id: string; name: string; plural: string; note: string; keywords: string };
/** The formats on offer, in the order they're shown everywhere. `keywords` are what people call them */
export const FORMATS: Format[] = [
  { id: "reel", name: "Reel", plural: "Reels", note: "Instagram, TikTok, Shorts", keywords: "short vertical video tiktok instagram youtube shorts 9:16" },
  { id: "carousel", name: "Carousel", plural: "Carousels", note: "Slides to swipe", keywords: "slides swipe instagram linkedin 4:5" },
  { id: "post", name: "Post", plural: "Posts", note: "Instagram, Facebook", keywords: "feed instagram facebook portrait graphic 4:5" },
  { id: "story", name: "Story", plural: "Stories", note: "Instagram, Facebook", keywords: "stories frames instagram facebook 9:16" },
  { id: "landscape", name: "Video", plural: "Videos", note: "YouTube, LinkedIn", keywords: "youtube linkedin landscape horizontal wide long website 16:9" },
  { id: "promo", name: "Promo", plural: "Promos", note: "Sells one product", keywords: "product ad advert launch sale short vertical video 9:16" },
  { id: "square", name: "Square", plural: "Squares", note: "Any feed, quotes", keywords: "post quote review testimonial card feed 1:1" },
];

export type Size = { name: string; w: number; h: number; keywords?: string };
export const SIZES: Size[] = [
  { name: "X post", w: 1600, h: 900, keywords: "twitter" },
  { name: "LinkedIn banner", w: 1584, h: 396 },
  { name: "YouTube thumbnail", w: 1280, h: 720 },
  { name: "Pinterest pin", w: 1000, h: 1500 },
  { name: "Facebook cover", w: 1640, h: 624 },
];
export const sizeOk = (n: number) => n >= 200 && n <= 4096;

const hits = (text: string, q: string) => {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return words.length > 0 && words.every((w) => text.toLowerCase().includes(w));
};
export const matchFormats = (q: string) => FORMATS.filter((f) => hits(`${f.name} ${f.plural} ${f.note} ${f.keywords}`, q));
export const matchSizes = (q: string) => SIZES.filter((s) => hits(`${s.name} ${s.w} ${s.h} ${s.keywords || ""}`, q));
/** A search like "reel" is a format; a few words are something to make */
export const isIdea = (q: string) => q.trim().split(/\s+/).length >= 3;

/** Studio templates in format order, narrowed by format, topic and search */
export function findTemplates(templates: Template[], { format = "", topic = "", q = "" }: { format?: string; topic?: string; q?: string } = {}) {
  const order = FORMATS.map((f) => f.id);
  return templates
    .filter((t) => t.kind === "studio" && (!format || t.format === format) && (!topic || t.category === topic) && (!q.trim() || hits(`${t.name} ${t.description} ${t.category} ${t.format} ${(t.tags || []).join(" ")}`, q)))
    .sort((a, b) => order.indexOf(a.format!) - order.indexOf(b.format!));
}
/** The topics templates are sorted under, most used first */
export function topicsOf(templates: Template[]) {
  const n = new Map<string, number>();
  for (const t of templates) if (t.kind === "studio") n.set(t.category, (n.get(t.category) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).map(([topic]) => topic);
}
/** A few templates that don't look alike: one of each format in turn */
export function mixTemplates(templates: Template[], limit: number) {
  const byFormat = FORMATS.map((f) => findTemplates(templates, { format: f.id }));
  const out: Template[] = [];
  for (let i = 0; out.length < limit && byFormat.some((l) => l[i]); i++) out.push(...byFormat.flatMap((l) => l[i] || []));
  return out.slice(0, limit);
}

/** A template's scene with the brand's words in its placeholders, the way creating a project fills them */
export const fillTemplate = (s: Scene, b: BrandSummary, topic = "your topic"): Scene => {
  const v: Record<string, string> = { brand: b.name, product: b.name, cta: b.ctas?.[0] || "Follow for more", topic, audience: "you", handle: `@${b.slug}` };
  const f = (x: unknown): unknown => (typeof x === "string" ? x.replace(/\{\{(\w+)\}\}/g, (m, k) => v[k] ?? m) : Array.isArray(x) ? x.map(f) : x);
  return Object.fromEntries(Object.entries(s).map(([k, x]) => [k, f(x)])) as Scene;
};

/** What the agent is asked when someone starts from an idea */
export const ideaPrompt = (idea: string) =>
  `${idea.trim()}. Pick the right formats, create the projects and write the scripts. Don't record voiceovers or render yet; list the projects you made.`;

/** What the agent is asked when a project was just made for it to write */
export function writePrompt({ dir, topic, format, template, video }: { dir: string; topic: string; format: string; template?: string; video: boolean }) {
  const then = video ? "Don't record the voiceover or render yet." : "Then render it.";
  return template
    ? `${dir} was created from the "${template}" template. Keep its scene structure, but rewrite every scene's on-screen text${video ? " and voiceover line" : ""} for this topic in the brand's voice, using the scriptwriter agent: ${topic.trim()}. Fill brief.md. ${then}`
    : `Write the ${format.toLowerCase()} in ${dir}: fill brief.md, then write content.json with the scriptwriter agent (3 hook options in the brief first). Topic: ${topic.trim()}. ${then}`;
}
