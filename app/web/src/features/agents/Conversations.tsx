import { useShell } from "@/app/Layout";
import { ago, count } from "@/shared/format";
import { cx } from "@/shared/ui/ui";
import { AGENT_SHORT, type Thread } from "./api";
import { Disc } from "./Disc";
import { threadState } from "./model";

/** Every conversation, newest first. The disc says which ones are working or need an answer */
export function Conversations({ threads, current, onOpen, empty = "Conversations are kept here" }: { threads: Thread[]; current?: string; onOpen: (t: Thread) => void; empty?: string }) {
  const { jobs } = useShell();
  if (!threads.length) return <p className="px-3 py-2 text-caption text-ink-3">{empty}</p>;
  return (
    <ul>
      {threads.map((t) => {
        const state = threadState(t, jobs);
        return (
          <li key={t.id}>
            <button onClick={() => onOpen(t)} aria-current={t.id === current || undefined} className={cx("flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition-colors duration-150 hover:bg-hover", t.id === current && "bg-hover")}>
              <span className="min-w-0 flex-1">
                <span className={cx("block truncate text-body", t.id === current && "font-medium")}>{t.title}</span>
                <span className="block truncate text-meta text-ink-3">
                  {state === "waiting" ? "Needs your answer" : state === "working" ? "Working" : ago(t.updated)}
                  {state === "done" && t.jobs.length > 1 && ` · ${count(t.jobs.length, "message")}`}
                  {t.agent && t.agent !== "claude" && ` · ${AGENT_SHORT[t.agent]}`}
                </span>
              </span>
              {state !== "done" && <Disc working waiting={state === "waiting" ? 1 : 0} className="mt-1 size-4" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
