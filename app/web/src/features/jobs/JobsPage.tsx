import { useState } from "react";
import { useShell } from "@/app/Layout";
import { Empty, PageHeader } from "@/shared/ui/ui";
import { JobRow } from "./Activity";
import { JobLog } from "./JobLog";

export default function Jobs() {
  const { jobs } = useShell();
  const [open, setOpen] = useState<string | null>(null);
  const shown = open || jobs[0]?.id;
  return (
    <>
      <PageHeader title="Activity" subtitle="Everything the studio has run, with its full output" />
      {jobs.length === 0 ? (
        <Empty title="Nothing has run yet" />
      ) : (
        <div className="grid gap-6 @3xl:grid-cols-[360px_minmax(0,1fr)]">
          <ul className="-mx-3 max-h-[72vh] overflow-y-auto">
            {jobs.map((j) => <JobRow key={j.id} job={j} on={shown === j.id} onOpen={() => setOpen(j.id)} />)}
          </ul>
          <div className="h-[72vh] overflow-hidden rounded-[var(--radius-panel)] border border-line-soft">{shown && <JobLog key={shown} id={shown} />}</div>
        </div>
      )}
    </>
  );
}
