// Research rules, kept out of components so they can be tested on their own.
import type { ResearchSummary } from "@/shared/api/types";

/** The report a finished scrape produced: same platform and handle, else the newest */
export function findReport(list: ResearchSummary[], platform: string, target: string) {
  const handle = target.trim().replace(/^@/, "").toLowerCase();
  return list.find((x) => x.platform === platform && x.handle?.toLowerCase() === handle) || list[0];
}

export const PLATFORM_LABEL: Record<string, string> = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", facebook: "Facebook", linkedin: "LinkedIn", x: "X", threads: "Threads", pinterest: "Pinterest" };

/** The platforms that can be looked up, and what each takes */
export const PROVIDER_NOTE: Record<string, Record<string, string>> = {
  tiktok: { auto: "Free, with yt-dlp. If TikTok blocks it, Apify is used when you've added a token" },
  youtube: { auto: "Free, with yt-dlp, including likes, comments and dates" },
  instagram: { auto: "Accounts come from Apify, which costs money, or from Meta for business and creator accounts, which is free. Links to single posts are free" },
  facebook: { auto: "Pages come from Apify, or from Meta for pages you manage. Links to single videos are free" },
};

/** The platform a pasted link belongs to */
export const platformOf = (text: string) => (/^https?:\/\//i.test(text.trim()) ? Object.keys(PROVIDER_NOTE).find((p) => text.includes(`${p}.com`) || (p === "youtube" && text.includes("youtu.be"))) : undefined);

type Env = Record<string, unknown>;
/** Whole Instagram and Facebook accounts need a paid or connected source. True while there is none */
export function needsSource({ platform, target, provider, env = {} }: { platform: string; target: string; provider: string; env?: Env }) {
  if (platformOf(target) || provider !== "auto" || env.APIFY_TOKEN) return false;
  if (platform === "instagram") return !(env.META_ACCESS_TOKEN && env.META_IG_USER_ID);
  return platform === "facebook" && !env.META_ACCESS_TOKEN;
}

export const DAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type PostLike = { views?: number | null; comments?: number | null; posted_at?: string | null };
/** Posts with a score (views against the account's median) in the chosen order */
export function rankPosts<P extends PostLike>(posts: P[], sort: string, medianViews: number | null) {
  const score = (p: P) => (medianViews && p.views != null ? p.views / medianViews : 0);
  return [...posts]
    .sort((a, b) => (sort === "date" ? (b.posted_at || "").localeCompare(a.posted_at || "") : sort === "comments" ? (b.comments ?? 0) - (a.comments ?? 0) : score(b) - score(a)))
    .map((p) => ({ ...p, score: score(p) }));
}
