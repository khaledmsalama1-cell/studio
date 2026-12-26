import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import { cx } from "@/shared/ui/ui";

// Its own colour is the cover
const STRIP = ["secondary", "accent", "background", "ink", "muted"];

/** The top of a brand's page: the brand itself, in the colours and type being edited. Tall where you arrive, a band above its settings */
export function Cover({ draft, logo, tall, actions }: { draft: any; logo?: string; tall: boolean; actions: ReactNode }) {
  const c = draft.visual?.colors || {};
  const f = draft.visual?.fonts || {};
  return (
    <header className={cx("relative flex flex-col justify-between overflow-hidden rounded-panel px-5 pt-4 @2xl:px-8", tall ? "min-h-[320px] gap-10 pb-11 @2xl:pt-6" : "gap-5 pb-9")} style={{ background: c.primary || "#222", color: c.secondary || "#fff" }}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <Link to="/brands" className="-ml-1.5 flex h-9 items-center gap-1.5 rounded-lg px-1.5 text-body font-medium opacity-80 transition-opacity duration-150 hover:opacity-100">
          <ArrowLeft className="size-[18px]" strokeWidth={2} />
          Brands
        </Link>
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      </div>
      <div className={cx("flex gap-5", tall ? "flex-col" : "items-center")}>
        {logo && <img src={logo} alt="" className={cx("flex-none object-contain object-left", tall ? "h-14 max-w-[180px]" : "size-11 object-center")} />}
        <div className="min-w-0">
          <h1 className={cx("line-clamp-2 !tracking-[-0.02em] break-words", tall ? "text-[44px] !leading-none @2xl:text-[68px]" : "text-[30px] !leading-[1.1]")} style={{ fontFamily: `"${f.display?.family}", system-ui`, fontWeight: f.display?.weight || 700, fontStretch: "normal" }}>
            {draft.name}
          </h1>
          {tall && draft.tagline && <p className="mt-3 max-w-[48ch] text-ui opacity-85 @2xl:text-[18px]" style={{ fontFamily: `"${f.body?.family}", system-ui` }}><bdi>{draft.tagline}</bdi></p>}
        </div>
      </div>
      <div aria-hidden className="absolute inset-x-0 bottom-0 flex h-4">
        {STRIP.map((k) => <span key={k} className="flex-1" style={{ background: c[k] }} />)}
      </div>
    </header>
  );
}
