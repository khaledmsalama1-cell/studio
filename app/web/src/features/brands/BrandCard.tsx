import { Link } from "react-router";
import type { BrandSummary } from "@/shared/api/types";
import { count } from "@/shared/format";
import { useBrandFonts } from "@/shared/scene/ScenePreview";

// Its own colour is the card
const SWATCHES = ["secondary", "accent", "background", "ink", "muted"];

/** The brand speaking for itself: its own ground, type and colours */
export function BrandCard({ b }: { b: BrandSummary }) {
  useBrandFonts(b.fonts);
  const c = b.colors as Record<string, string>;
  return (
    <Link to={`/brands/${b.slug}`} className="group block">
      <div className="lifts relative flex h-56 flex-col justify-end overflow-hidden rounded-panel px-6 pt-6 pb-10" style={{ background: c.primary || "#222", color: c.secondary || "#fff" }}>
        {b.logo && <img src={b.logo} alt="" className="absolute top-5 left-6 size-11 object-contain object-left" />}
        <div className="line-clamp-2 text-[34px] leading-[1.05] tracking-[-0.01em] text-balance" style={{ fontFamily: `"${b.fonts.display?.family}", system-ui`, fontWeight: b.fonts.display?.weight || 700 }}>{b.name}</div>
        {b.tagline && <div className="mt-2 line-clamp-1 text-body opacity-80" style={{ fontFamily: `"${b.fonts.body?.family}", system-ui` }}><bdi>{b.tagline}</bdi></div>}
        <div aria-hidden className="absolute inset-x-0 bottom-0 flex h-4">
          {SWATCHES.map((k) => <span key={k} className="flex-1" style={{ background: c[k] }} />)}
        </div>
      </div>
      <p className="mt-2.5 text-caption text-ink-2">{[b.projects ? count(b.projects, "project") : "Nothing made yet", b.research > 0 && count(b.research, "report"), b.fonts.display?.family].filter(Boolean).join(", ")}</p>
    </Link>
  );
}
