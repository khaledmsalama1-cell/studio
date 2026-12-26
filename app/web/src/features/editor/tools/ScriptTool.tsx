import { Mic } from "lucide-react";
import { count } from "@/shared/format";
import { Textarea, cx } from "@/shared/ui/ui";
import { Disc } from "@/features/agents";
import { FIELDS, TYPE_LABEL, speakingSeconds, totalWords, words } from "../model";
import { useEditor } from "../workspace";

/** All the words in one column: quicker than going scene by scene, and the only place the spoken lines are written */
export function ScriptTool() {
  const ed = useEditor();
  const { scenes, sel, isStatic } = ed;
  const spoken = totalWords(scenes);
  // Same field, same scene: typing in it is one step to undo
  const area = (i: number, name: string, value: string, label: string, hint: string, className?: string) => (
    <Textarea
      key={name}
      data-scenes
      rows={1}
      value={value}
      aria-label={`${label}, ${ed.noun} ${i + 1}`}
      placeholder={hint}
      onFocus={() => i !== sel && ed.select(i)}
      onChange={(e) => ed.write(i, name, e.target.value.replaceAll("\n", " "))}
      className={cx("resize-none border-transparent !bg-transparent !px-2 !py-1 [field-sizing:content] hover:!border-line focus:!bg-raised", className)}
    />
  );
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3 text-caption text-ink-2">
        <span className="tabular-nums">{isStatic ? count(scenes.length, "slide") : spoken ? `${count(spoken, "word")}, about ${Math.round(speakingSeconds(scenes.map((s) => s.say).join(" ")))}s spoken` : "Nothing to say yet"}</span>
        <button onClick={() => ed.ask(isStatic ? "Write the text for every slide: " : "Write the script, with three hook options first: ")} className="flex h-8 flex-none items-center gap-1.5 rounded-lg px-2 font-medium text-ink hover:bg-hover">
          <Disc className="size-3.5" />Ask {ed.who}
        </button>
      </div>
      <ol className="-mx-2 space-y-2">
        {scenes.map((s, i) => (
          <li key={i} className={cx("rounded-xl p-2 transition-colors duration-150", i === sel ? "bg-ground" : "hover:bg-ground/60")}>
            <button onClick={() => ed.select(i)} className="mb-0.5 flex w-full items-baseline gap-2 px-2 text-left text-meta text-ink-3">
              <span className="font-semibold text-ink-2 tabular-nums">{i + 1}</span>
              {TYPE_LABEL[s.type]}
            </button>
            {FIELDS[s.type].flatMap((f) =>
              f.field === "items"
                ? (s.items || []).map((it, j) => area(i, `items.${j}`, it, `Line ${j + 1}`, f.hint))
                : f.always || s[f.field] || i === sel
                  ? [area(i, f.field, (s[f.field] as string) || "", f.label, f.label, f.field === "text" ? "font-semibold" : undefined)]
                  : []
            )}
            {!isStatic && (
              <div className="mt-1 flex items-start gap-1.5 rounded-lg bg-surface pl-2 ring-1 ring-line-soft">
                <Mic className="mt-1.5 size-4 flex-none text-ink-3" strokeWidth={1.75} aria-hidden />
                {area(i, "say", s.say || "", "Spoken line", "What the voice says")}
                {!!words(s.say) && <span className="mt-1.5 flex-none pr-2 text-meta text-ink-3 tabular-nums">{speakingSeconds(s.say).toFixed(1)}s</span>}
              </div>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-4 text-caption text-ink-3">Words between *stars* take the brand's colour</p>
    </>
  );
}
