import type { ReactNode } from "react";
import { cx } from "./ui";

/** What kind of thing a format is. Each kind has one colour everywhere: Create, projects, the calendar, the editor */
type Kind = "short" | "feed" | "story" | "long";
const INK: Record<Kind, string> = { short: "text-short", feed: "text-feed", story: "text-story", long: "text-long" };
const play = <path d="M8.6 7.4v5.2l4.4-2.6z" fill="#fff" />;

/** Every format as a cut of coloured paper in its real proportions, like the bar and block in the logo */
const MARKS: Record<string, { kind: Kind; shape: ReactNode }> = {
  reel: { kind: "short", shape: <><rect x="4.75" y="1" width="10.5" height="18" rx="2.5" />{play}</> },
  promo: { kind: "short", shape: <><rect x="4.75" y="1" width="10.5" height="18" rx="2.5" /><path d="M10 6.2l1.15 2.33 2.57.37-1.86 1.82.44 2.56L10 12.07l-2.3 1.21.44-2.56L6.28 8.9l2.57-.37z" fill="#fff" /></> },
  story: { kind: "story", shape: <><rect x="4.75" y="1" width="10.5" height="18" rx="2.5" /><path d="M6.6 3.8h1.8M9.1 3.8h1.8M11.6 3.8h1.8" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" /></> },
  carousel: { kind: "feed", shape: <><rect x="7.5" y="4.2" width="11" height="11.6" rx="2" opacity=".45" /><rect x="1.5" y="2.5" width="12" height="15" rx="2.5" /></> },
  post: { kind: "feed", shape: <rect x="3.4" y="1.75" width="13.2" height="16.5" rx="2.5" /> },
  square: { kind: "feed", shape: <rect x="2.25" y="2.25" width="15.5" height="15.5" rx="2.5" /> },
  landscape: { kind: "long", shape: <><rect x="1" y="4.4" width="18" height="11.2" rx="2.5" />{play}</> },
};
const markOf = (format: string) => MARKS[format] || MARKS.post;

export function FormatMark({ format, className = "size-5" }: { format: string; className?: string }) {
  const { kind, shape } = markOf(format);
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden className={cx("flex-none", INK[kind], className)}>
      {shape}
    </svg>
  );
}

/** The kind's colour, thinned out for the ground a format's tile lies on */
const TINT: Record<Kind, string> = { short: "bg-short/12", feed: "bg-feed/12", story: "bg-story/12", long: "bg-long/12" };
export const formatTint = (format: string) => TINT[markOf(format).kind];
