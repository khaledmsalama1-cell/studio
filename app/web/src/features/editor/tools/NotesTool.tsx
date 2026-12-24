import { useState } from "react";
import { Markdown } from "@/shared/ui/Markdown";
import { ErrorNote, Segmented, Textarea } from "@/shared/ui/ui";
import { Conflict } from "../Conflict";
import { useTextDoc } from "../useTextDoc";
import { useEditor } from "../workspace";

/** The brief: who it's for, the hook options, what it has to do. The agent reads it before it writes */
export function NotesTool() {
  const { brand, id, data } = useEditor();
  const doc = useTextDoc(brand, id, "brief", data.brief);
  const [view, setView] = useState<"read" | "edit">(data.brief.trim() ? "read" : "edit");
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <Segmented label="View" value={view} onChange={setView} options={[{ id: "read", label: "Read" }, { id: "edit", label: "Edit" }]} />
        <span role="status" className="text-meta text-ink-3">{doc.state}</span>
      </div>
      {doc.conflict ? <Conflict what="The brief" resolve={doc.resolve} /> : <ErrorNote error={doc.error} />}
      {view === "edit" ? <Textarea value={doc.text} onChange={(e) => doc.setText(e.target.value)} aria-label="Brief" className="min-h-[60vh] font-mono text-caption" /> : <Markdown text={doc.text} />}
    </>
  );
}
