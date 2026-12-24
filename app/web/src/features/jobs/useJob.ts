import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ChatEvent, JobDetail, JobSummary } from "@/shared/api/types";
import { getJob } from "./api";

/** One job, live: its log lines and what an agent does. `live` is the same job in the feed of all jobs, which hears first that it ended or needs an answer */
export function useJob(id: string | null | undefined, live?: JobSummary) {
  const liveStatus = live?.status;
  const [job, setJob] = useState<JobDetail | null>(null);
  // Safety net: if the global feed says the job ended but this stream missed it, refetch once
  useEffect(() => {
    if (id && liveStatus && liveStatus !== "running" && job?.status === "running")
      getJob(id).then(setJob).catch(() => {});
  }, [id, liveStatus, job?.status]);
  useEffect(() => {
    setJob(null);
    if (!id) return;
    const es = new EventSource(`/api/jobs/${id}/stream`);
    es.addEventListener("snapshot", (e) => setJob(JSON.parse((e as MessageEvent).data)));
    es.addEventListener("line", (e) => {
      const { line } = JSON.parse((e as MessageEvent).data);
      setJob((j) => (j ? { ...j, log: [...j.log, line], lastLine: line } : j));
    });
    es.addEventListener("event", (e) => {
      const { event } = JSON.parse((e as MessageEvent).data) as { event: ChatEvent };
      setJob((j) => (j ? { ...j, events: [...j.events, event], draft: event.t === "text" && !event.parent ? "" : j.draft } : j));
    });
    es.addEventListener("draft", (e) => {
      const { text } = JSON.parse((e as MessageEvent).data);
      setJob((j) => (j ? { ...j, draft: j.draft + text } : j));
    });
    es.addEventListener("end", (e) => {
      const { job: s } = JSON.parse((e as MessageEvent).data) as { job: JobSummary };
      setJob((j) => (j ? { ...j, ...s, draft: "" } : j));
      es.close();
    });
    es.onerror = () => es.close();
    return () => es.close();
  }, [id]);
  return useMemo(() => job && (live ? { ...job, waiting: live.waiting } : job), [job, live]);
}

/** The page data that shows a changed folder: "projects/<brand>/<id>" or "brands/<slug>" */
const shownBy = (thing: string) => {
  const [area, brand, id] = thing.split("/");
  return area === "projects" ? [["project", brand, id], ["projects"], ["overview"], ["plan-docs"]] : [["brand", brand], ["brands"], ["overview"], ["research"], ["library"]];
};

/**
 * All jobs, live. Also what keeps pages current: they load again when a job finishes, and when files change on disk,
 * whoever changed them. A hidden tab lets go of its stream, because browsers allow six connections to one address and
 * each open tab would otherwise hold one for good.
 */
export function useJobFeed() {
  const [jobs, setJobs] = useState<Record<string, JobSummary>>({});
  const qc = useQueryClient();
  const prev = useRef<Record<string, JobSummary>>({});
  useEffect(() => {
    let es: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout>;
    const open = () => {
      clearTimeout(retry);
      es?.close();
      es = new EventSource("/api/events");
      es.addEventListener("job", (e) => {
        const j = JSON.parse((e as MessageEvent).data) as JobSummary;
        setJobs((all) => ({ ...all, [j.id]: j }));
        const was = prev.current[j.id];
        if (was?.status === "running" && j.status !== "running") qc.invalidateQueries();
        else if (j.kind === "claude" && (!was || was.meta.sessionId !== j.meta.sessionId)) qc.invalidateQueries({ queryKey: ["conversations"] }, { cancelRefetch: false });
        prev.current[j.id] = j;
      });
      es.addEventListener("files", (e) => {
        const things = JSON.parse((e as MessageEvent).data) as string[];
        const keys = new Map(things.flatMap(shownBy).map((k) => [k.join("/"), k]));
        for (const queryKey of keys.values()) qc.invalidateQueries({ queryKey });
      });
      es.onerror = () => {
        es?.close();
        retry = setTimeout(open, 2000);
      };
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") return open();
      clearTimeout(retry);
      es?.close();
    };
    open();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      es?.close();
      clearTimeout(retry);
    };
  }, [qc]);
  return Object.values(jobs).sort((a, b) => b.started - a.started);
}
