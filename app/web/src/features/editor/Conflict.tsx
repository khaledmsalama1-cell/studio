import { Button } from "@/shared/ui/ui";

/** Someone else, usually an agent, saved a newer version during an edit: the reader picks which one stays */
export function Conflict({ what, resolve }: { what: string; resolve: (keep: "mine" | "theirs") => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line-soft bg-danger-soft px-5 py-3 text-body">
      <span className="min-w-0 flex-1 basis-60">{what} was changed somewhere else while you were editing, so your latest edits aren't saved</span>
      <Button size="sm" variant="ghost" onClick={() => resolve("theirs")}>Use the other version</Button>
      <Button size="sm" variant="primary" onClick={() => resolve("mine")}>Keep my edits</Button>
    </div>
  );
}
