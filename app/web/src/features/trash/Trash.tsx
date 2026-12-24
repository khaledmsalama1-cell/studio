import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2, Undo2 } from "lucide-react";
import { ago } from "@/shared/format";
import { useConfirm } from "@/shared/hooks/useConfirm";
import { Button, Dialog, ErrorNote } from "@/shared/ui/ui";
import { purgeFromTrash, restoreFromTrash, useTrash, type TrashItem } from "./api";

/** Right after deleting: says where it went and offers it back. The page that deletes passes { deleted } as link state */
export function DeletedNotice() {
  const location = useLocation();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [error, setError] = useState<unknown>(null);
  const { data: trash } = useTrash();
  const deleted = (location.state as { deleted?: { key: string; name: string } } | null)?.deleted;
  // It may have been restored or deleted for good since, from the Trash dialog or before a reload
  if (!deleted || !trash?.some((t) => t.key === deleted.key)) return null;
  const clear = () => nav({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
  const undo = async () => {
    try {
      await restoreFromTrash(deleted.key);
      await qc.invalidateQueries();
      clear();
    } catch (e) {
      setError(e);
    }
  };
  return (
    <div role="status" className="mb-6 flex flex-wrap items-center gap-3 rounded-[var(--radius-panel)] border border-line-soft bg-surface px-5 py-3 text-body">
      <span className="min-w-0 flex-1 truncate">“{deleted.name}” is in the trash</span>
      <Button size="sm" icon={<Undo2 className="size-4" />} onClick={undo}>
        Undo
      </Button>
      <Button size="sm" variant="ghost" onClick={clear}>
        Dismiss
      </Button>
      <ErrorNote error={error} />
    </div>
  );
}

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
