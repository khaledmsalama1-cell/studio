import type { ProjectSummary } from "@/shared/api/types";
import { SceneFrame, Stage } from "@/shared/scene/ScenePreview";
import { cx } from "@/shared/ui/ui";
import { STATIC } from "./model";

/** What a project looks like: its thumbnail, or its first scene drawn in the brand's style. `size` is the longer side in px; without it the frame keeps its shape in whatever height or width its class gives it */
export function ProjectFrame({ p, size, className }: { p: ProjectSummary; size?: number; className?: string }) {
  const w = p.width || 1080;
  const h = p.height || 1920;
  const scale = (size || 0) / Math.max(w, h);
  return (
    <span className={cx("block flex-none overflow-hidden", className)} style={size ? { height: Math.round(h * scale), width: Math.round(w * scale) } : { aspectRatio: `${w} / ${h}` }}>
      {p.thumbnail ? (
        <img src={p.thumbnail} alt="" className="size-full object-cover" draggable={false} />
      ) : p.firstScene ? (
        <Stage width={w} height={h}>
          <SceneFrame scene={p.firstScene} colors={p.colors} fonts={p.fonts} width={w} height={h} index={0} total={p.scenes} isStatic={STATIC.has(p.format)} />
        </Stage>
      ) : null}
    </span>
  );
}
