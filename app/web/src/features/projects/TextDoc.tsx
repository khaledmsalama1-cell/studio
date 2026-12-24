import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ProjectDetail } from "@/shared/api/types";
import { useAutosave } from "@/shared/hooks/useAutosave";
import { Markdown } from "@/shared/ui/Markdown";
import { Button, ErrorNote, Panel, Textarea } from "@/shared/ui/ui";
import { saveProjectText } from "./api";

/** The brief or the post captions: Markdown that saves itself */
export function TextDoc({ brand, id, file, initial }: { brand: string; id: string; file: "brief" | "caption"; initial: string }) {
  const qc = useQueryClient();
  const [text, setText] = useState(initial);
  const [edit, setEdit] = useState(!initial.trim());
  const { dirty, error, adopt } = useAutosave(text, async (next) => {
    await saveProjectText(brand, id, file, { text: next });
    // Coming back to this tab has to show what was just saved
    qc.setQueryData<ProjectDetail>(["project", brand, id], (d) => d && { ...d, [file]: next });
    qc.invalidateQueries({ queryKey: ["project", brand, id] });
  });
  useEffect(() => {
    if (initial !== text && adopt(initial)) setText(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);
  return (
    <Panel
      title={file === "brief" ? "Brief" : "Captions for each platform"}
      actions={
        <>
          <span className="text-meta text-ink-3">{error ? "Not saved" : dirty ? "Saving…" : "Saved"}</span>
          <Button size="sm" variant="ghost" onClick={() => setEdit(!edit)}>
            {edit ? "Preview" : "Edit"}
          </Button>
        </>
      }
    >
      <ErrorNote error={error} />
      {edit ? <Textarea rows={18} value={text} onChange={(e) => setText(e.target.value)} aria-label={file === "brief" ? "Brief" : "Captions"} className="font-mono text-caption" /> : <Markdown text={text} className="max-w-[75ch]" />}
    </Panel>
  );
}
