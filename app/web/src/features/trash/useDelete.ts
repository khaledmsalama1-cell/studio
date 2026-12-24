import { useQueryClient } from "@tanstack/react-query";
import { useShell } from "@/app/Layout";
import { restoreFromTrash } from "./api";

/** Deletes something into the trash and offers it back. Resolves to true once it's gone */
export function useDelete() {
  const { say } = useShell();
  const qc = useQueryClient();
  const failed = (e: unknown) => say({ text: e instanceof Error ? e.message : "That didn't work" });
  return async (name: string, remove: () => Promise<{ key: string }>) => {
    try {
      const { key } = await remove();
      const undo = () => restoreFromTrash(key).then(() => qc.invalidateQueries(), failed);
      say({ text: `“${name}” is in the trash`, action: { label: "Undo", run: undo } });
      qc.invalidateQueries();
      return true;
    } catch (e) {
      failed(e);
      return false;
    }
  };
}
