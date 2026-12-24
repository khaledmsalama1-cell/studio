import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useShell } from "@/app/Layout";
import { count } from "@/shared/format";
import { importMedia } from "./api";

/** Copies files into the library */
export function useImport() {
  const qc = useQueryClient();
  const { say } = useShell();
  const [busy, setBusy] = useState(false);
  const add = async (files: FileList | null) => {
    const list = Array.from(files || []);
    if (!list.length) return;
    setBusy(true);
    try {
      const form = new FormData();
      for (const f of list) form.append("file", f);
      await importMedia(form);
      qc.invalidateQueries({ queryKey: ["library"] });
      say({ text: `${count(list.length, "file")} added` });
    } catch (e) {
      say({ text: e instanceof Error ? e.message : "That didn't work. Try again" });
    } finally {
      setBusy(false);
    }
  };
  return { add, busy };
}
