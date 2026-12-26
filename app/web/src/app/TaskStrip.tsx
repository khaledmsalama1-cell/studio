import { useEffect, useRef, useState } from "react";
import { ChevronRight, CircleAlert, X } from "lucide-react";
import { Duration } from "@/features/jobs";
import { useShell } from "./Layout";

/** Voiceovers, exports and research while they run, and a failure until it's been seen. Agent work shows in the panel */
export function TaskStrip() {
  const { jobs, openLog, log, panel } = useShell();
  const [seen, setSeen] = useState<Set<string>>(new Set());
  // Only failures that happened while this window was open: old ones are in Activity
  const watched = useRef(new Set<string>());
  const tasks = jobs.filter((j) => j.kind !== "claude");
  useEffect(() => tasks.forEach((j) => j.status === "running" && watched.current.add(j.id)));
  const running = tasks.filter((j) => j.status === "running");
  const failed = tasks.find((j) => j.status === "failed" && watched.current.has(j.id) && !seen.has(j.id));
  const job = failed || running[0];
  if (!job || (panel === "activity" && log === job.id)) return null;
  const dismiss = () => setSeen(new Set([...seen, job.id]));
  return (
    <div role="status" className="flex h-11 flex-none items-center border-t border-line-soft bg-surface pr-2 text-caption">
      <button onClick={() => (openLog(job.id), failed && dismiss())} className="flex h-full min-w-0 flex-1 items-center gap-3 px-4 text-left transition-colors duration-150 hover:bg-hover @2xl:px-8">
        {failed ? <CircleAlert className="size-4 flex-none text-danger" strokeWidth={1.75} /> : <span className="live-dot flex-none" />}
        <span className="flex-none font-medium">{failed ? `${job.title} didn't finish` : job.title}</span>
        <span className="min-w-0 flex-1 truncate text-ink-3">{failed ? "See why" : job.lastLine}</span>
        {running.length > 1 && !failed && <span className="flex-none text-ink-3">{running.length - 1} more</span>}
        {!failed && <Duration job={job} />}
        <ChevronRight className="size-4 flex-none text-ink-3" />
      </button>
      {failed && (
        <button onClick={dismiss} aria-label="Dismiss" className="rounded-md p-1.5 text-ink-3 transition-colors duration-150 hover:bg-hover hover:text-ink">
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
