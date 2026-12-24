import { useEffect, useState } from "react";
import { AudioLines, ChevronLeft, ChevronRight, Download, Play } from "lucide-react";
import { ContactSheet, SheetBones } from "@/features/projects";
import { ago, bytes } from "@/shared/format";
import { Dialog, IconButton, LinkButton } from "@/shared/ui/ui";
import type { Media } from "./api";
import { SOURCE, origin } from "./model";
import { clock } from "./player";

export const WallBones = SheetBones;

/** Files side by side at one height, each in its real shape */
export function FileWall({ items }: { items: Media[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <ContactSheet>
        {items.map((m, i) => (
          <li key={m.id} className="group flex max-w-full flex-col">
            <button onClick={() => setOpen(i)} className="text-left">
              <span className="lifts relative block h-(--print) min-w-[calc(var(--print)*0.5)] overflow-hidden rounded-[6px] bg-ground ring-1 ring-line-soft">
                <Thumb m={m} />
                {m.kind !== "image" && (
                  <span className="absolute bottom-2 left-2 flex h-6 items-center gap-1.5 rounded-md bg-black/65 pr-2 pl-1.5 text-meta font-medium text-white tabular-nums">
                    <Play className="size-3" fill="currentColor" />
                    {m.duration != null && clock(m.duration)}
                  </span>
                )}
              </span>
              {/* As wide as the picture, however long the name */}
              <span className="mt-2 block w-0 min-w-full truncate text-body font-medium">{origin(m)}</span>
              <span className="block w-0 min-w-full truncate text-meta text-ink-3">{m.project ? ago(m.mtime) : m.name}</span>
            </button>
          </li>
        ))}
      </ContactSheet>
      <Viewer items={items} at={open} go={setOpen} />
    </>
  );
}

function Thumb({ m }: { m: Media }) {
  const fit = "h-full w-auto max-w-full object-cover";
  if (m.kind === "audio") return <span className="flex h-full w-[calc(var(--print)*0.8)] items-center justify-center text-ink-3"><AudioLines className="size-9" strokeWidth={1.5} /></span>;
  if (m.kind === "image" || m.poster) return <img src={m.poster || m.url} alt="" loading="lazy" className={fit} />;
  return <video src={`${m.url}#t=0.8`} preload="metadata" muted className={fit} />;
}

/** One file at full size. Arrow keys go through the rest */
function Viewer({ items, at, go }: { items: Media[]; at: number | null; go: (i: number | null) => void }) {
  const m = at === null ? undefined : items[at];
  useEffect(() => {
    if (at === null) return;
    const onKey = (e: KeyboardEvent) => {
      const to = at + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0);
      if (to !== at && items[to] && !(e.target instanceof HTMLMediaElement)) go(to);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [at, items, go]);
  return (
    <Dialog open={!!m} onClose={() => go(null)} title={m ? origin(m) : ""} wide>
      {m && at !== null && (
        <>
          <div className="flex min-h-[200px] items-center justify-center overflow-hidden rounded-xl bg-stage">
            {m.kind === "image" ? (
              <img src={m.url} alt={m.name} className="max-h-[66vh] max-w-full" />
            ) : m.kind === "video" ? (
              <video key={m.id} src={m.url} controls autoPlay className="max-h-[66vh] max-w-full" />
            ) : (
              <audio key={m.id} src={m.url} controls autoPlay className="w-full max-w-md px-6" />
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <IconButton label="Previous" disabled={!at} onClick={() => go(at - 1)}><ChevronLeft /></IconButton>
            <IconButton label="Next" disabled={at === items.length - 1} onClick={() => go(at + 1)}><ChevronRight /></IconButton>
            <p className="min-w-0 flex-1 basis-40 truncate px-2 text-caption text-ink-3">
              {[SOURCE[m.source], m.name, bytes(m.size), new Date(m.mtime).toLocaleDateString(undefined, { dateStyle: "medium" })].join(", ")}
            </p>
            {m.project && <LinkButton to={`/projects/${m.brand}/${m.project}`}>Open the design</LinkButton>}
            <LinkButton href={`${m.url}&download`} variant="primary" icon={<Download className="size-[18px]" strokeWidth={2} />}>Download</LinkButton>
          </div>
        </>
      )}
    </Dialog>
  );
}
