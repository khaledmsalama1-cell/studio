import { useState } from "react";
import { useShell } from "@/app/Layout";
import { useEditor } from "./workspace";

const PICTURE = /\.(png|jpe?g|webp|gif|svg|mp4|mov|webm)$/i;
/** A file to put on a scene: `path` when it's already in this project, otherwise where to copy it from */
export type Dragged = { url: string; name: string; path?: string };

/** Bringing photos, clips and sound into the project, and onto the selected scene */
export function useMedia() {
  const ed = useEditor();
  const { say } = useShell();
  const [busy, setBusy] = useState(false);

  /** Copies files into the project; resolves to where they are, or nothing when that failed (which it says itself) */
  const add = async (files: File[], { place = false } = {}) => {
    setBusy(true);
    try {
      const saved = await ed.upload(files);
      const picture = saved.find((f) => PICTURE.test(f));
      if (place && picture) ed.place(picture);
      return saved;
    } catch (e) {
      say({ text: e instanceof Error ? e.message : "That file couldn't be added" });
    } finally {
      setBusy(false);
    }
  };
  const use = async (m: Dragged) => {
    if (m.path) return ed.place(m.path);
    const blob = await fetch(m.url).then((r) => r.blob());
    await add([new File([blob], m.name, { type: blob.type })], { place: true });
  };
  return { busy, add, use };
}
