import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Content } from "@/shared/api/types";
import { useAutosave } from "@/shared/hooks/useAutosave";
import { getProject, saveProjectContent, useProject } from "./api";

/** One project being edited: its scenes save themselves, and a version changed elsewhere is never overwritten silently */
export function useProjectEditor(brand: string, id: string) {
  const qc = useQueryClient();
  const { data, error } = useProject(brand, id);
  const [content, setContent] = useState<Content | null>(null);
  const [conflict, setConflict] = useState(false);
  const rev = useRef<string | undefined>(undefined);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["project", brand, id] });
    qc.invalidateQueries({ queryKey: ["projects"] });
  };

  const text = useMemo(() => content && JSON.stringify(content), [content]);
  const autosave = useAutosave(text, async (next) => {
    try {
      rev.current = (await saveProjectContent(brand, id, JSON.parse(next), rev.current)).rev;
      refresh();
    } catch (e) {
      if ((e as { status?: number }).status === 409) setConflict(true);
      throw e;
    }
  });
  useEffect(() => {
    if (!data || !autosave.adopt(JSON.stringify(data.content))) return;
    setContent(data.content);
    rev.current = data.rev;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  /** Settle a conflict: keep these edits, or drop them for the version on disk */
  const resolve = async (keep: "mine" | "theirs") => {
    if (keep === "mine") {
      rev.current = undefined; // replaces whatever is there
      if (await autosave.flush()) setConflict(false);
      return;
    }
    const fresh = await getProject(brand, id);
    autosave.adopt(JSON.stringify(fresh.content), true);
    setContent(fresh.content);
    rev.current = fresh.rev;
    setConflict(false);
  };
  return { data, error, content, setContent, dirty: autosave.dirty, saveError: conflict ? null : autosave.error, save: autosave.flush, conflict, resolve };
}
