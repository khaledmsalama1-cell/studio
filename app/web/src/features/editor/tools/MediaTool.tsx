import { useMemo, useState } from "react";
import { AudioLines, Upload } from "lucide-react";
import { buttonClass, Chip, cx } from "@/shared/ui/ui";
import { useLibrary } from "@/features/library/api";
import { useMedia, type Dragged } from "../useMedia";
import { useEditor } from "../workspace";
import { Group } from "./ToolPanel";

const CLIP = /\.(mp4|mov|webm)$/i;
const SOUND = /\.(mp3|wav|m4a|aac|ogg)$/i;

export function MediaTool() {
  const ed = useEditor();
  const media = useMedia();
  const { data: library } = useLibrary();
  const [mine, setMine] = useState(true);
  const here = ed.media.filter((a) => !SOUND.test(a.path));
  const others = useMemo(() => (library?.items || []).filter((m) => m.kind !== "audio" && m.source !== "render" && m.project !== ed.id), [library, ed.id]);
  const own = others.filter((m) => !m.brand || m.brand === ed.brand);
  const shown = (mine ? own : others).slice(0, 60);
  return (
    <>
      <label className={cx(buttonClass({ variant: "primary" }), "mb-6 w-full cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cobalt")}>
        <Upload className="size-[18px]" strokeWidth={1.75} />
        {media.busy ? "Adding…" : "Upload photos or clips"}
        <input type="file" multiple accept="image/*,video/*" className="sr-only" onChange={(e) => (e.target.files?.length && media.add([...e.target.files], { place: true }), (e.target.value = ""))} />
      </label>
      <Group title="In this project" hint={here.length ? `Click one to put it on this ${ed.noun}, or drag it there` : "Drop files on the canvas too. Use only what you own or have a licence for"}>
        {here.length > 0 && <Tiles items={here.map((a) => ({ url: a.url, name: a.path.split("/").pop()!, path: a.path }))} onUse={media.use} current={ed.scene.src} />}
      </Group>
      {others.length > 0 && (
        <Group title="From your library" action={own.length < others.length && <Chip on={mine} onClick={() => setMine(!mine)} className="!h-7 min-w-0 truncate !px-3 !text-caption" title={`Only what was made for ${ed.look.brandName}`}>{ed.look.brandName}</Chip>}>
          {shown.length ? <Tiles items={shown.map((m) => ({ url: m.url, name: m.name, poster: m.poster }))} onUse={media.use} /> : <p className="text-caption text-ink-3">Nothing for {ed.look.brandName} yet. Turn the filter off to see other brands' photos</p>}
        </Group>
      )}
    </>
  );
}

function Tiles({ items, onUse, current }: { items: (Dragged & { poster?: string | null })[]; onUse: (m: Dragged) => void; current?: string }) {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {items.map((m) => (
        <li key={m.url}>
          <button
            draggable
            onDragStart={(e) => (e.dataTransfer.setData("studio/media", JSON.stringify(m)), (e.dataTransfer.effectAllowed = "copy"))}
            onClick={() => onUse(m)}
            title={m.name}
            aria-label={`Use ${m.name}`}
            className={cx("block aspect-square w-full cursor-grab overflow-hidden rounded-lg bg-ground ring-inset transition-[box-shadow,transform] duration-150 hover:ring-2 hover:ring-ink-3 active:scale-[0.97] active:cursor-grabbing", m.path && m.path === current && "!ring-2 !ring-cobalt")}
          >
            {m.poster || !CLIP.test(m.name) ? <img src={m.poster || m.url} alt="" loading="lazy" className="pointer-events-none size-full object-cover" /> : CLIP.test(m.name) ? <video src={`${m.url}#t=0.5`} preload="metadata" muted className="pointer-events-none size-full object-cover" /> : <AudioLines className="m-auto size-5 text-ink-3" />}
          </button>
        </li>
      ))}
    </ul>
  );
}
