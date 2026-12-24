import { useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CopyPlus, Ellipsis, PencilLine, Trash2 } from "lucide-react";
import { Popover, popItem } from "@/shared/ui/Popover";
import { Button, Dialog, ErrorNote, Field, Input, cx } from "@/shared/ui/ui";
import { deleteProject, duplicateProject, renameProject } from "./api";
import { projectName } from "./model";

/** Rename, duplicate or delete a project. `leave` saves open edits first, because the folder is about to move */
export function ProjectMenu({ brand, id, leave }: { brand: string; id: string; leave: () => Promise<boolean> }) {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const act = async (action: () => Promise<void>) => {
    setError(null);
    setBusy(true);
    try {
      if (!(await leave())) return;
      await action();
      qc.invalidateQueries();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Popover label="More actions" area="bottom span-left" trigger={<Ellipsis className="size-5" />} triggerClass="flex size-10 items-center justify-center rounded-lg text-ink-2 transition-colors duration-150 hover:bg-line-soft hover:text-ink">
        <button className={popItem} onClick={() => (setName(projectName(id)), setError(null), setRenaming(true))}>
          <PencilLine className="size-4" />Rename
        </button>
        <button className={popItem} onClick={() => act(async () => { const copy = await duplicateProject(brand, id); nav(`/projects/${brand}/${copy.id}`); })}>
          <CopyPlus className="size-4" />Duplicate
        </button>
        <button className={cx(popItem, "text-danger")} onClick={() => act(async () => { const { key } = await deleteProject(brand, id); nav("/projects", { state: { deleted: { key, name: projectName(id) } } }); })}>
          <Trash2 className="size-4" />Delete
        </button>
      </Popover>
      {!renaming && <ErrorNote error={error} />}
      <Dialog open={renaming} onClose={() => setRenaming(false)} title="Rename project">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act(async () => {
              const r = await renameProject(brand, id, name);
              setRenaming(false);
              nav(`/projects/${brand}/${r.id}`, { replace: true });
            });
          }}
        >
          <Field label="Name" hint="The folder and its renders are renamed too">
            <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </Field>
          <div className="mt-5 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setRenaming(false)}>Cancel</Button>
            <Button type="submit" variant="primary" busy={busy} disabled={!name.trim()}>Rename</Button>
          </div>
          <div className="mt-3"><ErrorNote error={error} /></div>
        </form>
      </Dialog>
    </>
  );
}
