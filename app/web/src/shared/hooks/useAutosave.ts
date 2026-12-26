import { useEffect, useRef, useState } from "react";

/**
 * Saves `text` shortly after it stops changing, and at once when the page is left or hidden, so nothing typed is lost.
 * Saves run one after another. `adopt` takes a newer version from the server, but not over unsaved edits unless forced.
 */
export function useAutosave(text: string | null, save: (text: string) => Promise<void>, delay = 1000) {
  const latest = useRef({ text, save });
  latest.current = { text, save };
  const saved = useRef(text);
  const queue = useRef<Promise<boolean>>(Promise.resolve(true));
  const [error, setError] = useState<unknown>(null);
  const [, rerender] = useState(0);

  /** Save now if there's anything to save; resolves to false when that failed */
  const flush = () =>
    (queue.current = queue.current.then(async () => {
      const { text: now, save: write } = latest.current;
      if (now === null || now === saved.current) return true;
      try {
        await write(now);
        saved.current = now;
        setError(null);
        return true;
      } catch (e) {
        setError(e);
        return false;
      } finally {
        rerender((n) => n + 1);
      }
    }));
  const adopt = (incoming: string, force = false) => {
    if (!force && latest.current.text !== saved.current) return false;
    saved.current = incoming;
    return true;
  };

  const dirty = text !== saved.current;
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(flush, delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { dirty, error, flush, adopt };
}
