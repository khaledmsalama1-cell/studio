import type { ComponentType, ReactNode } from "react";
import { AudioLines, Image, LayoutTemplate, NotebookPen, Palette, ScrollText, TextCursorInput, X } from "lucide-react";
import { IconButton, cx } from "@/shared/ui/ui";
import { useEditor, type Tool } from "../workspace";
import { AudioTool } from "./AudioTool";
import { BrandTool } from "./BrandTool";
import { LayoutsTool } from "./LayoutsTool";
import { MediaTool } from "./MediaTool";
import { NotesTool } from "./NotesTool";
import { ScriptTool } from "./ScriptTool";

/** What you can bring to the design. Audio only for video */
function useTools() {
  const { isStatic } = useEditor();
  const tools: { id: Tool; label: string; title: string; icon: ReactNode; panel: ComponentType }[] = [
    { id: "layouts", label: "Layouts", title: "Layouts", icon: <LayoutTemplate />, panel: LayoutsTool },
    isStatic ? { id: "script", label: "Text", title: "All the text", icon: <TextCursorInput />, panel: ScriptTool } : { id: "script", label: "Script", title: "Script", icon: <ScrollText />, panel: ScriptTool },
    { id: "media", label: "Media", title: "Photos and clips", icon: <Image />, panel: MediaTool },
    ...(isStatic ? [] : [{ id: "audio" as const, label: "Sound", title: "Voice, captions and music", icon: <AudioLines />, panel: AudioTool }]),
    { id: "brand", label: "Brand", title: "Brand", icon: <Palette />, panel: BrandTool },
    { id: "notes", label: "Brief", title: "Brief", icon: <NotebookPen />, panel: NotesTool },
  ];
  return tools;
}

/** The tools: down the left side, or along the bottom on a phone. Pressing the open one closes it */
export function ToolRail() {
  const ed = useEditor();
  return (
    <nav aria-label="Tools" className="flex flex-none gap-1 bg-surface p-1.5 max-md:order-last max-md:justify-around max-md:border-t max-md:border-line-soft max-md:pb-[max(6px,env(safe-area-inset-bottom))] md:w-[76px] md:flex-col md:border-r md:border-line-soft md:pt-2">
      {useTools().map((t) => (
        <button
          key={t.id}
          aria-expanded={ed.tool === t.id}
          aria-controls="tool-panel"
          onClick={() => ed.setTool(ed.tool === t.id ? null : t.id)}
          className={cx(
            "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg py-2 text-meta font-medium transition-colors duration-150 md:h-[60px] md:flex-none [&>svg]:size-[22px] [&>svg]:stroke-[1.6]",
            ed.tool === t.id ? "bg-cobalt-soft text-cobalt" : "text-ink-2 hover:bg-hover hover:text-ink"
          )}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
    </nav>
  );
}

/** The open tool. Beside the canvas when there's room, over it when there isn't */
export function ToolPanel() {
  const { tool, setTool } = useEditor();
  const open = useTools().find((t) => t.id === tool);
  if (!open) return null;
  const Panel = open.panel;
  return (
    <section
      id="tool-panel"
      aria-label={open.title}
      onKeyDown={(e) => e.key === "Escape" && !e.defaultPrevented && setTool(null)}
      className="flex w-[328px] flex-none flex-col border-r border-line-soft bg-surface @max-4xl:absolute @max-4xl:inset-y-0 @max-4xl:left-0 @max-4xl:z-30 @max-4xl:shadow-float max-md:!inset-x-0 max-md:!top-auto max-md:!bottom-[calc(69px+env(safe-area-inset-bottom))] max-md:h-[62%] max-md:w-auto max-md:rounded-t-panel max-md:border-r-0"
    >
      <header className="flex h-12 flex-none items-center justify-between pr-2 pl-5">
        <h2 className="text-ui">{open.title}</h2>
        <IconButton size="sm" label="Close" onClick={() => setTool(null)}><X /></IconButton>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-8">
        <Panel />
      </div>
    </section>
  );
}

/** A labelled group inside a tool */
export function Group({ title, hint, action, children }: { title: string; hint?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="mb-7 last:mb-0">
      <div className="mb-2.5 flex min-h-8 items-center justify-between gap-2">
        <h3 className="flex-none text-body font-semibold tracking-normal [font-stretch:100%]">{title}</h3>
        {action}
      </div>
      {children}
      {hint && <p className="mt-2 text-caption text-ink-3">{hint}</p>}
    </div>
  );
}
