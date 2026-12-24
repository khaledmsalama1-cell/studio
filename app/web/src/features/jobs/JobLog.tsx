import { useEffect, useRef, type ReactNode } from "react";
import { Square } from "lucide-react";
import type { JobDetail } from "@/shared/api/types";
import { useJob } from "./useJob";
import { Badge, Button } from "@/shared/ui/ui";
import { Turn } from "@/features/agents";
import { useShell } from "@/app/Layout";
import { cancelJob } from "./api";

/** Everything one task printed, live. Agent work reads as a conversation instead */
export function JobLog({ id, before }: { id: string; before?: ReactNode }) {
  const live = useShell().jobs.find((j) => j.id === id);
  const job = useJob(id, live);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 120) el.scrollTop = el.scrollHeight;
  }, [job?.log.length, job?.events.length]);
  if (!job) return <div className="p-4 text-body text-ink-3">Loading…</div>;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-11 flex-none items-center gap-2.5 px-4 py-1.5">
        {before}
        <span className="min-w-0 flex-1 truncate text-body font-medium">{job.title}</span>
        <Badge status={job.status} />
        <Duration job={job} />
        {job.status === "running" && (
          <Button size="sm" variant="ghost" icon={<Square className="size-3.5" />} onClick={() => cancelJob(job.id)}>
            Stop
          </Button>
        )}
      </div>
      <div ref={box} className={`min-h-0 flex-1 overflow-y-auto px-4 ${job.kind === "claude" ? "pt-2 pb-5" : "bg-stage py-3"}`}>
        {job.kind === "claude" ? (
          <Turn job={job} />
        ) : (
          <pre className="font-mono text-meta leading-relaxed whitespace-pre-wrap text-stage-ink">
            {job.log.length ? job.log.join("\n") : "Starting…"}
            {job.status === "failed" && <span className="mt-2 block text-[#ff9b92]">Failed (exit code {job.exitCode}). The last lines above say why.</span>}
          </pre>
        )}
      </div>
    </div>
  );
}

export function Duration({ job }: { job: Pick<JobDetail, "started" | "ended" | "status"> }) {
  const s = Math.round(((job.ended || Date.now()) - job.started) / 1000);
  return <span className="flex-none text-meta text-ink-3 tabular-nums">{s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`}</span>;
}
