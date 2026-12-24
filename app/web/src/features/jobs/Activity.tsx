import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import type { JobSummary } from "@/shared/api/types";
import { ago } from "@/shared/format";
import { useShell } from "@/app/Layout";
import { Badge, statusLabel } from "@/shared/ui/ui";
import { Duration, JobLog } from "./JobLog";

const KIND: Record<string, string> = { claude: "Agent", voice: "Voiceover", build: "Build", render: "Export", snapshot: "Frames", preview: "Preview", research: "Research", hooks: "Hooks", results: "Post numbers", extract: "Website scan", install: "Install" };

/** One task: how it went, what it is, when */
export function JobRow({ job, onOpen, on }: { job: JobSummary; onOpen: () => void; on?: boolean }) {
  return (
    <li className={`relative rounded-lg px-3 py-2.5 transition-colors duration-100 hover:bg-hover ${on ? "bg-hover" : ""}`}>
      {/* The title's button covers the whole row; the project link sits above it */}
      <button onClick={onOpen} aria-pressed={on} className="block w-full truncate text-left text-body font-medium after:absolute after:inset-0">
        {job.title}
      </button>
      <div className="mt-0.5 flex items-center gap-2 text-meta text-ink-3">
        <Badge status={job.status} />
        <span>{KIND[job.kind] || statusLabel(job.kind)}</span>
        {job.meta.project && (
          <Link to={`/projects/${job.meta.brand}/${job.meta.project}`} className="relative min-w-0 truncate text-cobalt hover:underline">
            {job.meta.project}
          </Link>
        )}
        <span className="ml-auto flex-none">{job.status === "running" ? <Duration job={job} /> : ago(job.started)}</span>
      </div>
    </li>
  );
}

/** The side panel's Activity: what the studio is running and ran, and the log of the one you open */
export function Activity() {
  const { jobs, log, openLog, openJob } = useShell();
  if (log)
    return (
      <JobLog
        key={log}
        id={log}
        before={
          <button onClick={() => openLog(null)} aria-label="All activity" title="All activity" className="-ml-1.5 flex size-8 flex-none items-center justify-center rounded-lg text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink">
            <ArrowLeft className="size-[18px]" strokeWidth={1.5} />
          </button>
        }
      />
    );
  return (
    <div className="flex h-full flex-col">
      <ul className="min-h-0 flex-1 overflow-y-auto px-1.5 py-1">
        {!jobs.length && <li className="px-3 py-2 text-caption text-ink-2">Voiceovers, exports and research show up here while they run</li>}
        {jobs.slice(0, 20).map((j) => <JobRow key={j.id} job={j} onOpen={() => openJob(j)} />)}
      </ul>
      {jobs.length > 0 && <Link to="/jobs" className="flex-none border-t border-line-soft px-4 py-3 text-caption text-cobalt hover:underline">All activity</Link>}
    </div>
  );
}
