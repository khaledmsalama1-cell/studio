import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ProjectDetail } from "@/shared/api/types";
import { useAutosave } from "@/shared/hooks/useAutosave";
import { getProject, saveProjectText } from "@/features/projects/api";

/** brief.md or caption.md: Markdown that saves itself, but never over a version an agent wrote meanwhile */
export function useTextDoc(brand: string, id: string, file: "brief" | "caption", initial: string) {
  const qc = useQueryClient();
  const [text, setText] = useState(initial);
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
    // Coming back to it has to show what was just saved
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
  return { text, setText, conflict, resolve, error: conflict ? null : error, state: error ? "Not saved" : dirty ? "Saving…" : "Saved" };
}
