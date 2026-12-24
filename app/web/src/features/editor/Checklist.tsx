import { Check as Tick, CircleAlert, Lightbulb } from "lucide-react";
import type { Check } from "@/shared/api/types";
import { cx } from "@/shared/ui/ui";
import { useEditor } from "./workspace";

/** What's between this and posting, each with the button that takes you to it or does it */
export function Checklist({ only }: { only?: (c: Check) => boolean }) {
  const ed = useEditor();
  const checks = only ? ed.data.checks.filter(only) : ed.data.checks;
  const act: Record<string, { label: string; run: () => void }> = {
    sync: { label: "Update", run: () => ed.action("sync") },
    voice: { label: "Open Sound", run: () => (ed.setView("design"), ed.setTool("audio")) },
    render: { label: "Export", run: () => ed.action("render", { variants: [] }) },
    caption: { label: "Write it", run: () => ed.setView("post") },
    scene: { label: `Open ${ed.noun}`, run: () => {} },
  };
  if (!checks.length)
    return (
      <p className="flex items-start gap-2.5 text-body text-ink-2">
        <Tick className="mt-0.5 size-[18px] flex-none text-ok" strokeWidth={2.25} />
        Words, brand, voice, export and captions all check out
      </p>
    );
  return (
    <ul className="space-y-3">
      {checks.map((c) => {
        const { label, run } = act[c.step || c.tab || "scene"];
        return (
          <li key={c.text} className="flex items-start gap-2.5">
            {c.level === "fix" ? <CircleAlert className="mt-0.5 size-[18px] flex-none text-danger" strokeWidth={1.75} aria-label="Fix" /> : <Lightbulb className="mt-0.5 size-[18px] flex-none text-ink-3" strokeWidth={1.75} aria-label="Worth a look" />}
            <span className={cx("min-w-0 flex-1 text-body", c.level === "tip" && "text-ink-2")}>{c.text}</span>
            <button onClick={() => (c.scene == null ? run() : ed.go(c))} className="-my-1 flex-none rounded-md py-1 text-body font-medium text-cobalt hover:underline">{label}</button>
          </li>
        );
      })}
    </ul>
  );
}
