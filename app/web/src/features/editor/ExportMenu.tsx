import { useEffect, useRef, useState } from "react";
import { ChevronRight, Download, Share } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useShell } from "@/app/Layout";
import { Disc } from "@/features/agents";
import { getJob } from "@/features/jobs/api";
import { bytes, count } from "@/shared/format";
import { Popover } from "@/shared/ui/Popover";
import { Button, ErrorNote, buttonClass, cx } from "@/shared/ui/ui";
import { useSettings } from "@/features/settings/api";
import { Checklist } from "./Checklist";
import { exportProblems, exportStage, mainVideo } from "./model";
import { useEditor } from "./workspace";

const SIZES = [
  { id: "1x1", name: "Square", w: 18, h: 18 },
  { id: "4x5", name: "Feed", w: 16, h: 20 },
  { id: "16x9", name: "Wide", w: 24, h: 14 },
];

/** Everything about getting the files: what to fix first, which sizes, the button, and the result */
export function ExportMenu() {
  const ed = useEditor();
  const { data, isStatic } = ed;
  const { jobs, say, openLog } = useShell();
  const { data: settings } = useSettings({ staleTime: 60_000 });
  const [sizes, setSizes] = useState<string[] | null>(null);
  const chosen = sizes ?? settings?.studio.variants ?? [];
  const busy = ed.busy("render");
  const fixes = data.checks.filter((c) => c.level === "fix" && c.step !== "render" && !c.tab);
  const stale = data.checks.some((c) => c.step === "render");
  const files = data.outputs.filter((o) => o.kind !== "file");
  // The last try, if it's the last thing that happened
  const last = jobs.find((j) => j.kind === "render" && j.meta.brand === ed.brand && j.meta.project === ed.id);
  const stopped = last?.status === "failed" ? last : undefined;
  const { data: log } = useQuery({ queryKey: ["job", stopped?.id], queryFn: () => getJob(stopped!.id), enabled: !!stopped });
  const why = exportProblems(log?.log || []);

  // Exports take a minute, so say when it's there, wherever you got to meanwhile
  const was = useRef<string | null>(null);
  const setView = useRef(ed.setView);
  setView.current = ed.setView;
  useEffect(() => {
    if (busy) was.current = busy.id;
    else if (was.current) {
      const job = jobs.find((j) => j.id === was.current);
      was.current = null;
      if (job?.status === "done") say({ text: "Exported", action: { label: "See the files", run: () => setView.current("post") } });
    }
  }, [busy, jobs, say]);

  return (
    <Popover
      label="Export"
      area="bottom span-left"
      className="w-[min(360px,calc(100vw-24px))] !max-h-[80vh] !p-5"
      triggerClass={buttonClass({ variant: "white", className: "max-sm:px-3" })}
      trigger={<><Share className="size-[18px] max-sm:hidden" strokeWidth={2} />{busy ? "Exporting" : "Export"}</>}
    >
      {fixes.length > 0 && (
        <div className="mb-5 border-b border-line-soft pb-5">
          <p className="mb-3 text-body font-semibold">{count(fixes.length, "thing")} to fix first</p>
          <Checklist only={(c) => fixes.includes(c)} />
        </div>
      )}
      {stopped && (
        <div role="alert" className="mb-5 rounded-xl bg-danger-soft p-4 text-body">
          <p className="font-semibold">The last export stopped</p>
          {why.length ? <ul className="mt-1 text-ink-2">{why.map((w) => <li key={w}>{w}</li>)}</ul> : <p className="mt-1 break-words text-ink-2">{stopped.lastLine}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {why.length ? (
              <>
                <Button size="sm" icon={<Disc className="size-3.5" />} onClick={() => ed.ask(`The export stopped: ${why.join(" ")} Fix it without changing my words`)}>Ask {ed.who} to fix it</Button>
                <span data-keep><Button size="sm" variant="ghost" onClick={() => ed.action("render", { variants: isStatic ? [] : chosen, force: true })}>Export anyway</Button></span>
              </>
            ) : (
              <Button size="sm" onClick={() => openLog(stopped.id)}>See what happened</Button>
            )}
          </div>
        </div>
      )}
      <div data-keep>
        {!isStatic && (
          <fieldset className="mb-4">
            <legend className="mb-2 text-body font-semibold">Also in these sizes</legend>
            <div className="grid grid-cols-3 gap-2">
              {SIZES.map((s) => (
                <label key={s.id} className={cx("flex h-[76px] cursor-pointer flex-col items-center justify-end gap-2 rounded-lg pb-2.5 text-meta font-medium transition-colors duration-150 focus-within:outline-2 focus-within:outline-cobalt", chosen.includes(s.id) ? "bg-cobalt-soft text-cobalt" : "bg-hover text-ink-2 hover:bg-press")}>
                  <input type="checkbox" className="sr-only" checked={chosen.includes(s.id)} onChange={(e) => setSizes(e.target.checked ? [...chosen, s.id] : chosen.filter((x) => x !== s.id))} />
                  <span className="rounded-[4px] bg-current" style={{ width: s.w * 1.4, height: s.h * 1.4 }} />
                  {s.name} {s.id.replace("x", ":")}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <Button variant="primary" className="w-full" busy={!!busy} onClick={() => ed.action("render", { variants: isStatic ? [] : chosen })}>
          {busy ? "Exporting" : isStatic ? `Export ${count(ed.scenes.length, "image")}` : files.length ? "Export again" : "Export the video"}
        </Button>
        <p className="mt-2 min-h-4 truncate text-meta text-ink-3">{busy ? exportStage(busy.lastLine) : isStatic ? "PNG, ready to upload" : "MP4. Takes about a minute"}</p>
        <ErrorNote error={ed.runError} />
      </div>
      {files.length > 0 && (
        <div className="mt-4 border-t border-line-soft pt-4">
          <p className="mb-1.5 text-body font-semibold">{stale ? "From an earlier version" : "Ready to download"}</p>
          <ul className="-mx-2">
            {[mainVideo(files), ...files.filter((f) => f !== mainVideo(files))].filter((f) => !!f).slice(0, 6).map((f) => (
              <li key={f.name}>
                <a href={`${f.url}&download`} className="flex h-9 items-center gap-2 rounded-lg px-2 text-body transition-colors duration-150 hover:bg-hover">
                  <Download className="size-4 flex-none text-ink-3" strokeWidth={1.75} />
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                  <span className="flex-none text-meta text-ink-3 tabular-nums">{bytes(f.size)}</span>
                </a>
              </li>
            ))}
          </ul>
          <button onClick={() => ed.setView("post")} className="mt-2 flex w-full items-center justify-between rounded-lg text-body font-medium text-cobalt hover:underline">
            {files.length > 6 ? `All ${files.length} files, captions and posting` : "Captions and posting"}
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </Popover>
  );
}
