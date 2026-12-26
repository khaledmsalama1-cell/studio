import type { ReactNode } from "react";
import { AlignCenter, AlignLeft, ArrowLeft, ArrowRight, Copy, Ellipsis, Highlighter, ImagePlus, Keyboard, LayoutTemplate, ListPlus, Plus, Smartphone, Trash2, ZoomIn, ZoomOut } from "lucide-react";
import { sceneGround } from "@studio/layout.mjs";
import type { Scene } from "@/shared/api/types";
import { count } from "@/shared/format";
import { Popover, popItem } from "@/shared/ui/Popover";
import { IconButton, Input, cx, iconButton } from "@/shared/ui/ui";
import { Disc } from "@/features/agents";
import { FIELDS, TYPE_LABEL, fieldInfo, words, wordsIn } from "./model";
import { useEditor } from "./workspace";

const button = "flex h-9 flex-none items-center gap-2 rounded-lg px-2.5 text-body font-medium whitespace-nowrap text-ink transition-colors duration-150 hover:bg-hover active:bg-press [&>svg]:size-[18px] [&>svg]:stroke-[1.75]";
const Rule = () => <span aria-hidden className="mx-1 h-5 w-px flex-none bg-line" />;

/** Only what fits the thing you're on: the words while the cursor is in them, otherwise the whole scene */
export function Toolbar({ showShortcuts }: { showShortcuts: () => void }) {
  const ed = useEditor();
  return (
    <div
      id="toolbar"
      role="toolbar"
      aria-label={ed.field ? "Text" : `This ${ed.noun}`}
      // Pressing a button must not take the cursor out of the words it's about
      onMouseDown={(e) => !(e.target as HTMLElement).closest("input") && e.preventDefault()}
      className="@container flex h-12 flex-none items-center gap-0.5 border-b border-line-soft bg-surface pr-2"
    >
      <div className="flex min-w-0 flex-1 items-center gap-0.5 self-stretch overflow-x-auto px-2 [scrollbar-width:none]">{ed.field ? <TextTools field={ed.field} /> : <SceneTools />}</div>
      <Zoom />
      <IconButton size="sm" label="Duplicate (Ctrl D)" onClick={ed.duplicate}><Copy /></IconButton>
      <IconButton size="sm" label="Delete" disabled={ed.scenes.length === 1} onClick={ed.remove}><Trash2 /></IconButton>
      <Popover label="More" area="bottom span-left" triggerClass={cx(iconButton, "size-8")} trigger={<Ellipsis />}>
        <button className={popItem} disabled={!ed.sel} onClick={() => ed.move(ed.sel, ed.sel - 1)}><ArrowLeft className="size-4" />Move earlier</button>
        <button className={popItem} disabled={ed.sel === ed.scenes.length - 1} onClick={() => ed.move(ed.sel, ed.sel + 1)}><ArrowRight className="size-4" />Move later</button>
        <button className={popItem} onClick={showShortcuts}><Keyboard className="size-4" />Keyboard shortcuts</button>
      </Popover>
    </div>
  );
}

const ZOOMS = [1, 1.5, 2, 3];
/** How the design is shown, not what it is */
function Zoom() {
  const { zoom, setZoom, safe, setSafe, fullScreen } = useEditor();
  const at = ZOOMS.indexOf(zoom);
  return (
    <span className="flex flex-none items-center @max-2xl:hidden">
      {fullScreen && (
        <IconButton size="sm" label="Show what the apps cover with their buttons" on={safe} aria-pressed={safe} onClick={() => setSafe(!safe)}><Smartphone /></IconButton>
      )}
      <IconButton size="sm" label="Zoom out" disabled={!at} onClick={() => setZoom(ZOOMS[at - 1])}><ZoomOut /></IconButton>
      <button onClick={() => setZoom(1)} title="Fit in the window" className="h-8 w-11 rounded-md text-caption font-medium text-ink-2 tabular-nums hover:bg-hover">{at ? `${zoom}×` : "Fit"}</button>
      <IconButton size="sm" label="Zoom in" disabled={at === ZOOMS.length - 1} onClick={() => setZoom(ZOOMS[at + 1])}><ZoomIn /></IconButton>
      <Rule />
    </span>
  );
}

function Ask({ text, children }: { text: string; children: ReactNode }) {
  const ed = useEditor();
  return (
    <button className={button} onClick={() => ed.ask(text)}>
      <Disc className="!size-3.5" />
      {children}
    </button>
  );
}

function SceneTools() {
  const ed = useEditor();
  const { scene, sel, isStatic } = ed;
  const t = scene.type;
  const isClip = /\.(mp4|mov|webm)$/i.test(scene.src || "");
  const canAdd = FIELDS[t].filter((f) => !f.always && f.field !== "items" && !(f.field === "text") && !scene[f.field]);
  return (
    <>
      <button className={cx(button, ed.tool === "layouts" && "bg-hover")} onClick={() => ed.setTool(ed.tool === "layouts" ? null : "layouts")} title="Change the layout">
        <LayoutTemplate />
        {TYPE_LABEL[t]}
      </button>
      <Rule />
      {t === "media" ? (
        <>
          <button className={button} onClick={() => ed.setTool("media")}><ImagePlus />{scene.src ? "Replace" : "Choose a photo or clip"}</button>
          {isClip && (
            <label className="flex flex-none items-center gap-2 px-2 text-body text-ink-2">
              Start at
              <Input type="number" min={0} step={0.1} value={scene.trim ?? 0} onChange={(e) => ed.patch(sel, { trim: Number(e.target.value) || undefined }, `${sel}:trim`)} className="h-8 w-20 tabular-nums" />
              s
            </label>
          )}
          <Frames />
        </>
      ) : null}
      {(t !== "media" || scene.frame) && <Backgrounds />}
      {!["cta", "quote", "media"].includes(t) && (
        <IconButton size="sm" label={scene.align === "center" ? "Align left" : "Centre"} onClick={() => ed.patch(sel, { align: scene.align === "center" ? undefined : "center" })}>
          {scene.align === "center" ? <AlignCenter /> : <AlignLeft />}
        </IconButton>
      )}
      {!isStatic && !ed.voice && (
        <label className="flex flex-none items-center gap-2 px-2 text-body text-ink-2" title="Once there's a voiceover, the words set the length">
          <Input type="number" aria-label="Length in seconds" min={0.5} step={0.5} value={scene.duration ?? 3} onChange={(e) => ed.patch(sel, { duration: Number(e.target.value) || undefined }, `${sel}:duration`)} className="h-8 w-[72px] tabular-nums" />
          seconds
        </label>
      )}
      {canAdd.length > 0 && <Rule />}
      {canAdd.map((f) => (
        <button key={f.field} className={button} onClick={() => ed.edit(f.field as "sub")}><Plus />{f.label}</button>
      ))}
      <Rule />
      <Ask text={`In ${ed.noun} ${sel + 1}, `}>Ask for a change</Ask>
    </>
  );
}

const FRAMES = [
  { id: undefined, name: "Fill the whole design", shape: "rounded-[2px]" },
  { id: "arch", name: "In an arch, beside the words", shape: "mt-auto h-3 rounded-t-full" },
  { id: "card", name: "In a card, beside the words", shape: "mt-auto h-3 rounded-t-[3px]" },
] as const;
/** The photo behind the words, or in a frame on the brand's colour */
function Frames() {
  const { scene, sel, patch } = useEditor();
  return (
    <span role="group" aria-label="Photo shape" className="flex flex-none items-center gap-0.5 px-1">
      {FRAMES.map((f) => (
        <button
          key={f.name}
          aria-label={f.name}
          title={f.name}
          aria-pressed={scene.frame === f.id}
          onClick={() => patch(sel, { frame: f.id })}
          className={cx("grid size-8 place-items-center rounded-lg transition-colors duration-150 hover:bg-hover active:bg-press", scene.frame === f.id ? "text-cobalt" : "text-ink-3")}
        >
          <span aria-hidden className="flex h-[18px] w-3.5 rounded-[2px] ring-[1.5px] ring-current"><span className={cx("mx-auto bg-current", f.id ? "w-2" : "w-full", f.shape)} /></span>
        </button>
      ))}
    </span>
  );
}

const GROUNDS: { id: NonNullable<Scene["bg"]>; name: string; color: "primary" | "secondary" | "accent" | "background" }[] = [
  { id: "primary", name: "Primary", color: "primary" },
  { id: "secondary", name: "Secondary", color: "secondary" },
  { id: "accent", name: "Accent", color: "accent" },
  { id: "bg", name: "Background", color: "background" },
];
/** The brand's colours as the scene's background */
export function Backgrounds({ className = "size-7" }: { className?: string }) {
  const { scene, sel, look, patch } = useEditor();
  const now = sceneGround(scene);
  return (
    <span role="group" aria-label="Background" className="flex flex-none items-center gap-1.5 px-1">
      {GROUNDS.map((g) => (
        <button
          key={g.id}
          aria-label={`${g.name} background`}
          title={`${g.name} background`}
          aria-pressed={now === g.id}
          onClick={() => patch(sel, { bg: g.id })}
          className={cx("rounded-full ring-1 ring-line transition-[box-shadow,transform] duration-150 active:scale-90", now === g.id && "ring-2 ring-cobalt ring-offset-2 ring-offset-surface", className)}
          style={{ background: look.colors[g.color] || "#fff" }}
        />
      ))}
    </span>
  );
}

function TextTools({ field }: { field: string }) {
  const ed = useEditor();
  const { scene, sel, isStatic, look } = ed;
  const { label } = fieldInfo(scene.type, field);
  const value = wordsIn(scene, field);
  const n = words(value);
  const colours = ["text", "sub"].includes(field) || field.startsWith("items.");
  const tooLong = !isStatic && field === "text" && n > 7;
  return (
    <>
      <span className="flex-none px-2.5 text-body font-semibold">{label}</span>
      <Rule />
      {colours && (
        <button className={button} onClick={ed.colour} title="Colour the selected words (Ctrl B)">
          <Highlighter />
          Colour words
          <span aria-hidden className="size-3.5 rounded-full ring-1 ring-line" style={{ background: look.colors.accent }} />
        </button>
      )}
      {field.startsWith("items.") && (
        <button className={button} onClick={() => ed.patch(sel, { items: [...(scene.items || []), ""] })}><ListPlus />Add a line</button>
      )}
      <span className={cx("flex-none px-2 text-caption tabular-nums", tooLong ? "font-medium text-danger" : "text-ink-3")}>
        {count(n, "word")}{tooLong && ", 7 or fewer read better"}
      </span>
      {value && <Ask text={`Give me three other ways to write “${value.replaceAll("*", "")}” in ${ed.noun} ${sel + 1}, then use the best one.`}>Rewrite</Ask>}
    </>
  );
}
