import { useMemo } from "react";
import { SceneFrame, Stage } from "@/shared/scene/ScenePreview";
import { cx } from "@/shared/ui/ui";
import { sampleScenes } from "../model";

const SHAPES = [
  { id: "reel", w: 1080, h: 1920 },
  { id: "post", w: 1080, h: 1350 },
  { id: "square", w: 1080, h: 1080 },
] as const;

/** The look on real scenes, redrawn as it's edited. All three stand at one height */
export function LookPreview({ draft, logo, logoOnDark, className }: { draft: any; logo?: string; logoOnDark?: string; className?: string }) {
  const scenes = useMemo(() => sampleScenes(draft), [draft]);
  const colors = { primary: "#222222", secondary: "#ffffff", accent: "#888888", background: "#ffffff", ink: "#111111", muted: "#888888", ...draft.visual?.colors };
  return (
    <div aria-hidden className={cx("flex gap-2.5", className)}>
      {SHAPES.map(({ id, w, h }) => (
        <div key={id} style={{ flex: w / h }} className="min-w-0">
          <Stage width={w} height={h} className="rounded-[6px] ring-1 ring-line-soft">
            <SceneFrame scene={scenes[id]} colors={colors} fonts={draft.visual?.fonts} width={w} height={h} logo={logo} logoOnDark={logoOnDark} brandName={draft.name} handle={`@${draft.slug}`} index={0} total={1} isStatic={id !== "reel"} />
          </Stage>
        </div>
      ))}
    </div>
  );
}
