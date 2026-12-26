import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { ago } from "@/shared/format";
import { useConfirm } from "@/shared/hooks/useConfirm";
import { Button, Dialog, ErrorNote } from "@/shared/ui/ui";
import { purgeFromTrash, restoreFromTrash, useTrash, type TrashItem } from "./api";

/** Opens the trash. Shown only while there's something in it */
export function TrashButton() {
  const { data } = useTrash();
  const [open, setOpen] = useState(false);
  if (!data?.length && !open) return null;
  return (
    <>
      <Button variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => setOpen(true)}>
        Trash
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Trash">
        {data?.length ? (
          <ul className="max-h-[60vh] divide-y divide-line-soft overflow-y-auto">
            {data.map((t) => (
              <Row key={t.key} item={t} />
            ))}
          </ul>
        ) : (
          <p className="text-body text-ink-2">The trash is empty</p>
        )}
      </Dialog>
    </>
  );
}

function Row({ item }: { item: TrashItem }) {
  const qc = useQueryClient();
  const { armed, confirm } = useConfirm();
  const [error, setError] = useState<unknown>(null);
  const act = async (action: () => Promise<unknown>) => {
    try {
      await action();
      await qc.invalidateQueries();
    } catch (e) {
      setError(e);
    }
  };
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 basis-40">
          <span className="block truncate text-body font-medium">{item.name}</span>
          <span className="block text-meta text-ink-3">
            {item.kind === "brand" ? "Brand" : item.brand} · deleted {ago(item.deleted)}
          </span>
        </span>
        <Button size="sm" onClick={() => act(() => restoreFromTrash(item.key))}>
          Restore
        </Button>
        <Button size="sm" variant={armed ? "danger" : "ghost"} onClick={() => confirm(() => act(() => purgeFromTrash(item.key)))}>
          {armed ? "Delete for good?" : "Delete"}
        </Button>
      </div>
      <ErrorNote error={error} />
    </li>
  );
}
