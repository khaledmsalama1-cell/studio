import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { ImageUp } from "lucide-react";
import { Stage, type DrawText, type SceneField } from "@/shared/scene/ScenePreview";
import { cx } from "@/shared/ui/ui";
import { EditableText } from "./EditableText";
import { captionAt, fieldInfo } from "./model";
import { useClock } from "./usePlayer";
import { useMedia } from "./useMedia";
import { Frame, useEditor } from "./workspace";

const focusField = (name: string) => document.querySelector<HTMLElement>(`#canvas [data-field="${name}"]`)?.focus();

/** The selected scene, as it will be exported, with its words ready to type into. Photos and clips can be dropped on it */
export function Canvas() {
  const ed = useEditor();
  const { sel, width: W, height: H, player } = ed;
  const [over, setOver] = useState(false);
  const media = useMedia();

  const onDrop = async (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const dragged = e.dataTransfer.getData("studio/media");
    if (dragged) return media.use(JSON.parse(dragged));
    if (e.dataTransfer.files.length) media.add([...e.dataTransfer.files], { place: true });
  };

  return (
    <div
      id="canvas"
      className="relative min-h-0 flex-1"
      onDragOver={(e) => (e.preventDefault(), setOver(true))}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
      onDrop={onDrop}
    >
      <div className="grid size-full overflow-auto p-4 [container-type:size] @3xl:p-7">
        {/* As large as fits, whatever the shape; zoomed in, it scrolls */}
        <div
          className="relative m-auto overflow-hidden rounded-[3px] shadow-lift"
          style={{ width: `calc(min(100cqw, 100cqh * ${W / H}) * ${ed.zoom})` }}
        >
          <Stage width={W} height={H} className={cx(player.playing && "playing")}>
            {player.playing ? <Playing key={sel} /> : <Editing />}
            {ed.safe && ed.fullScreen && <SafeArea />}
          </Stage>
        </div>
      </div>
      {over && (
        <div className="pointer-events-none absolute inset-3 flex items-center justify-center rounded-panel border-2 border-dashed border-cobalt bg-cobalt/10">
          <span className="flex items-center gap-2 rounded-lg bg-cobalt-fill px-4 py-2 text-body font-semibold text-white"><ImageUp className="size-5" strokeWidth={1.75} />Drop it on this {ed.noun}</span>
        </div>
      )}
    </div>
  );
}

function Editing() {
  const ed = useEditor();
  const { scene, sel, adding } = ed;
  const caption = useCaption(true);

  const onKey = (field: SceneField, value: string) => (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") return e.preventDefault(), ed.colour();
    if (!field.startsWith("items.")) return;
    // A list behaves like one anywhere: Enter starts the next line, Backspace in an empty one removes it
    const items = scene.items || [];
    const i = Number(field.slice(6));
    if (e.key === "Enter") {
      e.preventDefault();
      flushSync(() => ed.patch(sel, { items: items.toSpliced(i + 1, 0, "") }));
      focusField(`items.${i + 1}`);
    } else if (e.key === "Backspace" && !value && items.length > 1) {
      e.preventDefault();
      flushSync(() => ed.patch(sel, { items: items.toSpliced(i, 1) }));
      focusField(`items.${Math.max(0, i - 1)}`);
    }
  };
  const draw: DrawText = (field, value, accent) => {
    const { label, hint } = fieldInfo(scene.type, field);
    return (
      <EditableText
        key={`${sel}:${field}`}
        name={field}
        value={value}
        accent={accent}
        label={label}
        hint={hint}
        onChange={(v) => ed.write(sel, field, v)}
        onKey={onKey(field, value)}
        onFocus={() => ed.setField(field)}
        onBlur={(e) => {
          if ((e.relatedTarget as HTMLElement | null)?.closest("#toolbar")) return;
          ed.setField(null);
          if (adding === field) ed.setAdding(null);
        }}
      />
    );
  };
  return <Frame scene={scene} index={sel} total={ed.scenes.length} look={ed.look} mediaUrl={ed.assetUrl(scene.src)} caption={caption} draw={draw} open={adding ? [adding] : undefined} />;
}

function Playing() {
  const { scene, sel, scenes, look, assetUrl, times, player } = useEditor();
  const caption = useCaption();
  const box = useRef<HTMLDivElement>(null);
  // A clip starts where the export starts it
  useEffect(() => {
    const clip = box.current?.querySelector("video");
    if (!clip) return;
    clip.currentTime = (scene.trim || 0) + Math.max(0, player.clock.get() - times.starts[sel]);
    clip.play().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={box} className="contents">
      <Frame scene={scene} index={sel} total={scenes.length} look={look} mediaUrl={assetUrl(scene.src)} caption={caption} />
    </div>
  );
}

/** The caption at the playhead. Standing still at the start of a scene, that's the first one to come */
function useCaption(still = false) {
  const { chunks, player } = useEditor();
  const at = (t: number) => (still ? captionAt(chunks, t + 0.06, true) : captionAt(chunks, t));
  const now = useClock(player.clock, (t) => JSON.stringify(at(t)));
  return JSON.parse(now) as ReturnType<typeof at>;
}

/** What Reels, TikTok and Shorts cover with their own buttons, names and captions */
function SafeArea() {
  const { width: W, height: H } = useEditor();
  const covered = "absolute bg-[rgb(214_40_40/0.28)]";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className={covered} style={{ top: 0, left: 0, width: W, height: 220 }} />
      <div className={covered} style={{ bottom: 0, left: 0, width: W, height: 420 }} />
      <div className={covered} style={{ top: H - 1000, right: 0, width: 150, height: 580 }} />
    </div>
  );
}
