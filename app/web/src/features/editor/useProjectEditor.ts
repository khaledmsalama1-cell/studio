import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Content } from "@/shared/api/types";
import { useAutosave } from "@/shared/hooks/useAutosave";
import { getProject, saveProjectContent, useProject } from "@/features/projects/api";
import { NO_HISTORY, record, stepBack, stepForward, type History } from "./model";

/**
 * One project being edited: it saves itself, every change can be undone, and a version changed elsewhere is never
 * overwritten silently. `onOutside` hears about scenes an agent or another window changed; undo takes those back too.
 */
export function useProjectEditor(brand: string, id: string, onOutside: () => void) {
  const qc = useQueryClient();
  const { data, error } = useProject(brand, id);
  const [history, setHistory] = useState<History<Content>>(NO_HISTORY);
  const content = history.now;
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
  const take = (fresh: { content: Content; rev: string }) => {
    rev.current = fresh.rev;
    if (JSON.stringify(fresh.content) !== text) setHistory((h) => record(h, fresh.content));
  };
  useEffect(() => {
    if (!data || !autosave.adopt(JSON.stringify(data.content))) return;
    if (content && JSON.stringify(data.content.scenes) !== JSON.stringify(content.scenes)) onOutside();
    take(data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  /** Change the content. The same `key` in a row, like typing in one place, is one step to undo */
  const change = (make: (c: Content) => Content, key?: string) => setHistory((h) => (h.now ? record(h, make(h.now), key) : h));

  /** Settle a conflict: keep these edits, or drop them for the version on disk */
  const resolve = async (keep: "mine" | "theirs") => {
    if (keep === "mine") {
      rev.current = undefined; // replaces whatever is there
      if (await autosave.flush()) setConflict(false);
      return;
    }
    const fresh = await getProject(brand, id);
    autosave.adopt(JSON.stringify(fresh.content), true);
    take(fresh);
    setConflict(false);
  };
  return {
    data, error, content, change, conflict, resolve,
    undo: () => setHistory(stepBack),
    redo: () => setHistory(stepForward),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    dirty: autosave.dirty,
    saveError: conflict ? null : autosave.error,
    save: autosave.flush,
  };
}
