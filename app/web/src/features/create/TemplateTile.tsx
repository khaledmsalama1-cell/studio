import { useEffect, useState } from "react";
import { useMeta } from "@/shared/api/queries";
import type { BrandSummary, Scene } from "@/shared/api/types";
import { STATIC } from "@/features/projects";
import { SceneFrame, Stage } from "@/shared/scene/ScenePreview";
import { count } from "@/shared/format";
import { FormatMark } from "@/shared/ui/FormatMark";
import { cx } from "@/shared/ui/ui";
import type { Template } from "./api";
import { FORMATS, fillTemplate } from "./model";

export function useTemplateSize(t: Template) {
  const { data: meta } = useMeta();
  const f = meta?.formats.find((x) => x.id === t.format);
  return { w: f?.width || 1080, h: f?.height || 1920 };
}

/** One scene of a template, drawn in a brand's style */
export function TemplateScene({ t, i, brand, className }: { t: Template; i: number; brand: BrandSummary; className?: string }) {
  const { w, h } = useTemplateSize(t);
  const scenes = t.scenes as Scene[];
  return (
    <Stage width={w} height={h} className={className}>
      <SceneFrame scene={fillTemplate(scenes[i], brand)} colors={brand.colors} fonts={brand.fonts} width={w} height={h} logo={brand.logo} brandName={brand.name} handle={`@${brand.slug}`} index={i} total={scenes.length} isStatic={STATIC.has(t.format!)} />
    </Stage>
  );
}

/** A template in your brand, on a contact sheet: how it opens, with what follows beside it. Pointing at it goes through its scenes */
export function TemplateTile({ t, brand, onPick }: { t: Template; brand: BrandSummary; onPick: () => void }) {
  const { w, h } = useTemplateSize(t);
  const total = t.scenes!.length;
  const next = total > 2 && w <= h ? [1, 2] : []; // wide ones already take half a row
  const [on, setOn] = useState(false);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!on || total < 2) return setI(0);
    const timer = setInterval(() => setI((n) => (n + 1) % total), 900);
    return () => clearInterval(timer);
  }, [on, total]);
  return (
    <li className="group relative max-w-full" style={{ width: `calc(var(--print) * ${(w / h) * (next.length ? 1.5 : 1)})` }}>
      <button onClick={onPick} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(true)} onPointerLeave={() => setOn(false)} className="block w-full text-left">
        <span className="lifts flex gap-[3px] overflow-hidden rounded-[6px] bg-surface ring-1 ring-line-soft">
          <span className="relative block min-w-0 flex-[2]">
          <TemplateScene t={t} i={i} brand={brand} />
          {on && total > 1 && (
            <span aria-hidden className="absolute inset-x-2 bottom-2 flex gap-1">
              {t.scenes!.map((_, n) => <span key={n} className={cx("h-[3px] flex-1 rounded-full bg-white shadow-[0_0_2px_rgb(0_0_0/0.4)]", n > i && "opacity-40")} />)}
            </span>
          )}
          </span>
          {next.length > 0 && <span className="flex min-w-0 flex-1 flex-col justify-between gap-[3px]">{next.map((n) => <TemplateScene key={n} t={t} i={n} brand={brand} />)}</span>}
        </span>
        <span className="mt-2.5 line-clamp-2 text-body font-medium">{t.name}</span>
      </button>
      <span className="mt-0.5 flex items-center gap-1.5 text-meta text-ink-3">
        <FormatMark format={t.format!} className="size-3.5" />
        <span className="truncate">{total > 1 ? count(total, STATIC.has(t.format!) ? "slide" : "scene") : FORMATS.find((f) => f.id === t.format)?.name}</span>
      </span>
    </li>
  );
}
