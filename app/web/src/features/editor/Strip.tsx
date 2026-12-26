import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Mic, Pause, Play, Plus } from "lucide-react";
import type { Scene } from "@/shared/api/types";
import { Popover, popItem } from "@/shared/ui/Popover";
import { cx } from "@/shared/ui/ui";
import { Stage } from "@/shared/scene/ScenePreview";
import { BLANK, TYPE_LABEL, clock as mmss, plainText, sceneAt } from "./model";
import { useClock } from "./usePlayer";
import { Frame, useEditor } from "./workspace";

const PER_SECOND = 38;
/** Wide enough to recognise, and longer for scenes that last longer */
const cardWidth = (thumb: number, seconds: number) => Math.round(Math.max(thumb + 74, seconds * PER_SECOND));

/** Every scene in order along the bottom. For a video it's also the timeline: the width is the time */
export function Strip() {
  const ed = useEditor();
  const { scenes, sel, width: W, height: H, isStatic, times, player } = ed;
  const thumb = W > H ? 100 : W === H ? 60 : Math.round((64 * W) / H);
  const widths = isStatic ? [] : times.durs.map((d) => cardWidth(thumb, d));
  const lefts = widths.map((_, i) => widths.slice(0, i).reduce((a, w) => a + w + GAP, 0));
  const [drag, setDrag] = useState<number | null>(null);
  const [drop, setDrop] = useState<number | null>(null);
  const list = useRef<HTMLOListElement>(null);

  // The selected scene is always in view
  useEffect(() => {
    list.current?.children[sel]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [sel, scenes.length]);

  const finish = () => {
    if (drag !== null && drop !== null) ed.move(drag, drop > drag ? drop - 1 : drop);
    setDrag(null);
    setDrop(null);
  };
  const line = (at: number) => drop === at && drag !== null && drop !== drag && drop !== drag + 1 && <span aria-hidden className="absolute -left-[5px] top-0 h-full w-[3px] rounded-full bg-cobalt" />;

  return (
    <section aria-label={isStatic ? "Slides" : "Timeline"} className="flex flex-none items-stretch border-t border-line-soft bg-surface">
      {!isStatic && (
        <div className="flex w-[84px] flex-none flex-col items-center justify-center gap-1.5 border-r border-line-soft">
          <button onClick={player.toggle} aria-label={player.playing ? "Pause" : "Play"} title={`${player.playing ? "Pause" : "Play"} (Space)`} className="flex size-11 items-center justify-center rounded-full bg-inverse text-on-inverse transition-transform duration-150 active:scale-95">
            {player.playing ? <Pause className="size-5 fill-current" strokeWidth={0} /> : <Play className="ml-0.5 size-5 fill-current" strokeWidth={0} />}
          </button>
          <Time />
        </div>
      )}
      <div className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden overscroll-contain">
        <div className={cx("relative w-max min-w-full px-3", isStatic ? "py-3" : "pt-0 pb-3")}>
          {!isStatic && <Ruler lefts={lefts} widths={widths} />}
          <ol ref={list} role="listbox" aria-label={isStatic ? "Slides" : "Scenes"} aria-orientation="horizontal" className="flex items-start" style={{ gap: GAP }} onDragOver={(e) => drag !== null && e.preventDefault()} onDrop={finish}>
            {scenes.map((s, i) => (
              <li key={i} className="group/card relative flex-none" style={isStatic ? undefined : { width: widths[i] }}>
                {line(i)}
                <button
                  role="option"
                  aria-selected={i === sel}
                  aria-label={`${isStatic ? "Slide" : "Scene"} ${i + 1}: ${plainText(s) || TYPE_LABEL[s.type]}`}
                  draggable
                  onDragStart={(e) => ((e.dataTransfer.effectAllowed = "move"), setDrag(i))}
                  onDragEnd={() => (setDrag(null), setDrop(null))}
                  onDragOver={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    setDrop(e.clientX < r.left + r.width / 2 ? i : i + 1);
                  }}
                  onClick={() => ed.select(i)}
                  className={cx(
                    "flex w-full gap-2.5 rounded-lg p-1.5 text-left ring-inset transition-[background-color,box-shadow,opacity] duration-150",
                    i === sel ? "bg-cobalt-soft ring-2 ring-cobalt" : "bg-ground ring-0 hover:bg-press",
                    drag === i && "opacity-40"
                  )}
                >
                  <span className="pointer-events-none flex-none overflow-hidden rounded-[4px]" style={{ width: isStatic ? thumb + 12 : thumb }}>
                    <Stage width={W} height={H}>
                      <Frame scene={s} index={i} total={scenes.length} look={ed.look} mediaUrl={ed.assetUrl(s.src)} caption={null} />
                    </Stage>
                  </span>
                  {!isStatic && (
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span dir="auto" className="line-clamp-2 text-meta font-medium">{plainText(s) || TYPE_LABEL[s.type]}</span>
                      <span className="mt-auto flex items-center gap-1 text-meta text-ink-3 tabular-nums">
                        {ed.voice && s.say && <Mic className="size-3" strokeWidth={2} aria-label="Has a spoken line" />}
                        {times.durs[i].toFixed(1)}s
                      </span>
                    </span>
                  )}
                </button>
                <AddScene at={i + 1} between />
              </li>
            ))}
            <li className="relative flex-none self-stretch">
              {line(scenes.length)}
              <AddScene at={scenes.length} />
            </li>
          </ol>
          {!isStatic && <Playhead lefts={lefts} widths={widths} />}
        </div>
      </div>
    </section>
  );
}
const GAP = 8;

/** Adds a scene: at the end, or between two by pointing at the gap */
function AddScene({ at, between }: { at: number; between?: boolean }) {
  const ed = useEditor();
  const name = ed.isStatic ? "Add a slide" : "Add a scene";
  const add = (type: Scene["type"]) => (ed.insert(at, BLANK[type]), ed.setTool(type === "media" ? "media" : ed.tool));
  return (
    <Popover
      label={between ? `${name} after ${at}` : name}
      area="top span-right"
      triggerClass={
        between
          ? "absolute top-1/2 -right-[16px] z-10 flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-cobalt-fill text-white opacity-0 transition-[opacity,transform] duration-150 hover:scale-110 focus-visible:opacity-100 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:none)]:hidden"
          : "flex h-full min-h-[76px] w-14 items-center justify-center rounded-lg bg-ground text-ink-2 transition-colors duration-150 hover:bg-press hover:text-ink"
      }
      trigger={<Plus className={between ? "size-4" : "size-5"} strokeWidth={between ? 2.5 : 1.75} />}
    >
      {(Object.keys(TYPE_LABEL) as Scene["type"][]).map((t) => (
        <button key={t} onClick={() => add(t)} className={popItem}>{TYPE_LABEL[t]}</button>
      ))}
    </Popover>
  );
}

function Time() {
  const { player, times } = useEditor();
  const now = useClock(player.clock, mmss);
  return <span className="text-meta text-ink-2 tabular-nums">{now} / {mmss(times.total)}</span>;
}

type Track = { lefts: number[]; widths: number[] };
/** Cards are at least as wide as their picture, so time runs evenly inside each one and not across all of them */
function useTrack({ lefts, widths }: Track) {
  const { times } = useEditor();
  const toX = (t: number) => {
    const i = sceneAt(times.starts, t);
    return (lefts[i] ?? 0) + Math.min(1, (t - times.starts[i]) / times.durs[i]) * widths[i];
  };
  const toTime = (x: number) => {
    const i = Math.max(0, lefts.findLastIndex((l) => l <= x));
    return times.starts[i] + Math.min(1, (x - lefts[i]) / widths[i]) * times.durs[i];
  };
  return { toX, toTime };
}

function Ruler(track: Track) {
  const { player, times, seek } = useEditor();
  const { toX, toTime } = useTrack(track);
  const now = useClock(player.clock, (t) => Math.round(t * 10) / 10);
  const scrub = (e: PointerEvent<HTMLDivElement>) => seek(toTime(e.clientX - e.currentTarget.getBoundingClientRect().left));
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Playhead"
      aria-valuemin={0}
      aria-valuemax={Math.round(times.total * 10) / 10}
      aria-valuenow={now}
      aria-valuetext={`${now} seconds`}
      onKeyDown={(e) => {
        const d = { ArrowLeft: -0.5, ArrowRight: 0.5 }[e.key];
        if (d) (e.preventDefault(), seek(player.clock.get() + d));
      }}
      onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), scrub(e))}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && scrub(e)}
      className="relative h-6 cursor-ew-resize touch-none text-meta text-ink-3 select-none"
    >
      {Array.from({ length: Math.floor(times.total) }, (_, i) => i + 1).map((s) => (
        <span key={s} className="absolute top-1" style={{ left: toX(s) }}>
          {s % 5 === 0 ? <span className="tabular-nums">{s}s</span> : <span className="absolute top-2 h-1 w-px bg-line" />}
        </span>
      ))}
    </div>
  );
}

function Playhead(track: Track) {
  const { player } = useEditor();
  const { toX } = useTrack(track);
  const ref = useRef<HTMLSpanElement>(null);
  const place = useRef(toX);
  place.current = toX;
  useEffect(() => {
    // Moved by hand: this runs every frame while it plays
    const move = () => ref.current && (ref.current.style.transform = `translateX(${place.current(player.clock.get())}px)`);
    move();
    return player.clock.subscribe(move);
  });
  return (
    <span ref={ref} aria-hidden className="pointer-events-none absolute top-1 bottom-2 left-3 z-20 -ml-px w-0.5 rounded-full bg-short">
      <span className="absolute -top-0.5 left-1/2 size-2.5 -translate-x-1/2 rounded-full bg-short" />
    </span>
  );
}
