import { useState } from "react";
import type { JobSummary } from "@/shared/api/types";
import { useShell } from "@/app/Layout";

/** Run an action that starts a job (from a feature's api.ts) and expose busy/error state. Agent work opens beside the page */
export function useRun() {
  const { openJob, jobs } = useShell();
  const [error, setError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);
  const run = async (action: () => Promise<{ job: JobSummary }>, { show = true } = {}) => {
    setError(null);
    setPending(true);
    try {
      const { job } = await action();
      if (show && job.kind === "claude") openJob(job);
      return job;
    } catch (e) {
      setError(e);
      return null;
    } finally {
      setPending(false);
    }
  };
  /** Is a job of this kind running for the given meta (e.g. a render for this project)? */
  const running = (kind: string, meta: Record<string, string | undefined>) =>
    jobs.find((j) => j.status === "running" && j.kind === kind && Object.entries(meta).every(([k, v]) => (j.meta as Record<string, unknown>)[k] === v));
  return { run, error, pending, running };
}
