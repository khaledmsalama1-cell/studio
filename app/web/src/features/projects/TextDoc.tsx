import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ProjectDetail } from "@/shared/api/types";
import { useAutosave } from "@/shared/hooks/useAutosave";
import { Markdown } from "@/shared/ui/Markdown";
import { Button, ErrorNote, Panel, Textarea } from "@/shared/ui/ui";
import { getProject, saveProjectText } from "./api";
import { Conflict } from "./Conflict";

/** The brief or the post captions: Markdown that saves itself, but never over a version an agent wrote meanwhile */
export function TextDoc({ brand, id, file, initial }: { brand: string; id: string; file: "brief" | "caption"; initial: string }) {
  const qc = useQueryClient();
  const [text, setText] = useState(initial);
  const [edit, setEdit] = useState(!initial.trim());
  const [conflict, setConflict] = useState(false);
  const onDisk = useRef<string | undefined>(initial);
  const { dirty, error, adopt, flush } = useAutosave(text, async (next) => {
    try {
      await saveProjectText(brand, id, file, { text: next, was: onDisk.current });
    } catch (e) {
      if ((e as { status?: number }).status === 409) setConflict(true);
      throw e;
    }
    onDisk.current = next;
    // Coming back to this tab has to show what was just saved
    qc.setQueryData<ProjectDetail>(["project", brand, id], (d) => d && { ...d, [file]: next });
    qc.invalidateQueries({ queryKey: ["project", brand, id] });
  });
  useEffect(() => {
    if (!adopt(initial)) return;
    setText(initial);
    onDisk.current = initial;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);
  const resolve = async (keep: "mine" | "theirs") => {
    if (keep === "mine") {
      onDisk.current = undefined; // replaces whatever is there
      if (await flush()) setConflict(false);
      return;
    }
    const fresh = (await getProject(brand, id))[file];
    adopt(fresh, true);
    setText(fresh);
    onDisk.current = fresh;
    setConflict(false);
  };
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
      {conflict ? <Conflict what={file === "brief" ? "The brief" : "The captions"} resolve={resolve} /> : <ErrorNote error={error} />}
      {edit ? <Textarea rows={18} value={text} onChange={(e) => setText(e.target.value)} aria-label={file === "brief" ? "Brief" : "Captions"} className="font-mono text-caption" /> : <Markdown text={text} className="max-w-[75ch]" />}
    </Panel>
  );
}
