import { useState } from "react";
import type { Scene } from "@/shared/api/types";
import { Stage } from "@/shared/scene/ScenePreview";
import { cx } from "@/shared/ui/ui";
import { useBrands } from "@/features/brands/api";
import { fillTemplate, useTemplates } from "@/features/create";
import { projectName } from "@/features/projects";
import { FIELDS, TYPE_LABEL, changeSceneType, layoutSample } from "../model";
import { Frame, useEditor } from "../workspace";
import { Group } from "./ToolPanel";

/** Every layout drawn with this scene's own words, and whole designs to start over from */
export function LayoutsTool() {
  const ed = useEditor();
  const { scene, sel, width: W, height: H, scenes } = ed;
  const wide = W > H;
  const tile = "block w-full overflow-hidden rounded-[6px] ring-1 ring-line-soft transition-[box-shadow] duration-150 group-hover:ring-2 group-hover:ring-ink-3";
  return (
    <>
      <Group title={`This ${ed.noun}`} hint={`Your words stay when the layout changes. One without a place for them drops them, and undo brings them back.`}>
        <ul className={cx("grid gap-x-3 gap-y-4", wide ? "grid-cols-2" : "grid-cols-3")}>
          {(Object.keys(FIELDS) as Scene["type"][]).map((t) => (
            <li key={t}>
              <button aria-pressed={scene.type === t} onClick={() => scene.type !== t && ed.setScene((s) => changeSceneType(s, t))} className="group w-full text-left">
                <span aria-hidden className={cx(tile, scene.type === t && "!ring-2 !ring-cobalt")}>
                  <Stage width={W} height={H}>
                    <Frame scene={layoutSample(scene, t)} index={sel} total={scenes.length} look={ed.look} mediaUrl={ed.assetUrl(scene.src)} caption={null} />
                  </Stage>
                </span>
                <span className={cx("mt-1.5 block text-meta", scene.type === t ? "font-semibold text-cobalt" : "text-ink-2")}>{TYPE_LABEL[t]}</span>
              </button>
            </li>
          ))}
        </ul>
      </Group>
      <Templates tile={tile} />
    </>
  );
}

function Templates({ tile }: { tile: string }) {
  const ed = useEditor();
  const { data } = useTemplates();
  const { data: brands } = useBrands();
  const [all, setAll] = useState(false);
  const brand = brands?.find((b) => b.slug === ed.brand);
  const list = (data?.templates || []).filter((t) => t.kind === "studio" && t.format === ed.data.project.format && t.scenes?.length);
  if (!brand || !list.length) return null;
  const fill = (s: Scene) => fillTemplate(s, brand, projectName(ed.id).toLowerCase());
  return (
    <Group title="Start from a template" action={list.length > 6 && <button onClick={() => setAll(!all)} className="text-caption font-medium text-cobalt hover:underline">{all ? "Show fewer" : `See all ${list.length}`}</button>} hint={`Replaces every ${ed.noun}`}>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-4">
        {(all ? list : list.slice(0, 6)).map((t) => (
          <li key={t.id}>
            <button
              title={t.description}
              onClick={() => {
                ed.setScenes(() => t.scenes!.map(fill));
                ed.select(0);
                ed.undoable(`Started over from ${t.name}`);
              }}
              className="group w-full text-left"
            >
              <span aria-hidden className={tile}>
                <Stage width={ed.width} height={ed.height}>
                  <Frame scene={fill(t.scenes![0])} index={0} total={t.scenes!.length} look={ed.look} caption={null} />
                </Stage>
              </span>
              <span className="mt-1.5 line-clamp-2 text-meta text-ink-2">{t.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </Group>
  );
}
