import type { JobSummary } from "@/shared/api/types";
import { cx } from "@/shared/ui/ui";

/** What the agent is up to across every conversation */
export function agentState(jobs: JobSummary[]) {
  const live = jobs.filter((j) => j.kind === "claude" && j.status === "running");
  return { working: live.length > 0, waiting: live.reduce((n, j) => n + j.waiting, 0) };
}

/** The agent is the yellow disc of the logo: a ring at rest, lit while it works, a number when it needs you */
export function Disc({ working, waiting = 0, className = "size-5" }: { working?: boolean; waiting?: number; className?: string }) {
  if (waiting) return <span className={cx("inline-flex flex-none items-center justify-center rounded-full bg-signal text-[11px] leading-none font-semibold text-[#17191c] tabular-nums", className)}>{waiting}</span>;
  return <span aria-hidden className={cx("inline-block flex-none rounded-full", working ? "tally bg-signal" : "border-2 border-signal-line", className)} />;
}
