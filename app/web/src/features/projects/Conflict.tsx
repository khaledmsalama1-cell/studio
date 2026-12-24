import { Button } from "@/shared/ui/ui";

/** Someone else, usually an agent, saved a newer version during an edit: the reader picks which one stays */
export function Conflict({ what, resolve }: { what: string; resolve: (keep: "mine" | "theirs") => void }) {
  return (
    <div role="alert" className="mb-6 flex flex-wrap items-center gap-3 rounded-[var(--radius-panel)] border border-line bg-signal-soft px-5 py-3 text-body">
      <span className="min-w-0 flex-1 basis-60">{what} was changed somewhere else while you were editing, so your latest edits aren't saved</span>
      <Button size="sm" onClick={() => resolve("theirs")}>Use the other version</Button>
      <Button size="sm" onClick={() => resolve("mine")}>Keep my edits</Button>
    </div>
  );
}
