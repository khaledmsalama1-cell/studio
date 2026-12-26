import { useBrandFonts } from "@/shared/scene/ScenePreview";
import type { Starter } from "./api";
import { svgUrl } from "./model";

/** A ready-made brand shown in its own identity */
export function StarterCard({ s, onPick }: { s: Starter; onPick: () => void }) {
  useBrandFonts(s.fonts);
  const c = s.colors;
  return (
    <button type="button" onClick={onPick} className="group block w-full min-w-0 text-left">
      <span className="lifts relative flex h-36 flex-col justify-end overflow-hidden rounded-xl p-4" style={{ background: c.primary, color: c.secondary }}>
        <span className="absolute top-3.5 left-4 flex size-9 items-center justify-center rounded-lg" style={{ background: c.background }}>
          <img src={svgUrl(s.logoSvg)} alt="" className="size-7" />
        </span>
        <span aria-hidden className="absolute top-4 right-4 size-3.5 rounded-full" style={{ background: c.accent }} />
        <span className="truncate text-[23px] leading-tight" style={{ fontFamily: `"${s.fonts.display?.family}", system-ui`, fontWeight: s.fonts.display?.weight || 700 }}>{s.name}</span>
        <span className="mt-0.5 line-clamp-1 text-caption opacity-80" style={{ fontFamily: `"${s.fonts.body?.family}", system-ui` }}>{s.tagline}</span>
      </span>
      <span className="mt-2 block truncate text-caption text-ink-2">{s.industryLabel}</span>
    </button>
  );
}
