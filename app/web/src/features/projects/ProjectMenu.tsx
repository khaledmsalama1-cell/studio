import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CopyPlus, Ellipsis, Trash2 } from "lucide-react";
import type { ProjectSummary } from "@/shared/api/types";
import { useShell } from "@/app/Layout";
import { useDelete } from "@/features/trash";
import { Popover, popItem } from "@/shared/ui/Popover";
import { cx, iconButton } from "@/shared/ui/ui";
import { deleteProject, duplicateProject, setProjectStatus } from "./api";
import { StatusChoice } from "./StatusChoice";

/** What can be done to a project without opening it */
export function ProjectMenu({ p, className }: { p: ProjectSummary; className?: string }) {
  const nav = useNavigate();
  const qc = useQueryClient();
  const { say } = useShell();
  const toTrash = useDelete();
  const act = async (action: () => Promise<unknown>) => {
    try {
      await action();
      qc.invalidateQueries({ queryKey: ["projects"] });
    } catch (e) {
      say({ text: e instanceof Error ? e.message : "That didn't work" });
    }
  };
  return (
    <Popover label={`More for ${p.name}`} area="bottom span-left" className="w-60" triggerClass={cx(iconButton, "size-8 [&>svg]:!size-[18px]", className)} trigger={<Ellipsis />}>
      <StatusChoice value={p.status} onPick={(status) => act(() => setProjectStatus(p.brand, p.id, { status }))} />
      <div className="my-1.5 border-t border-line-soft" />
      <button className={popItem} onClick={() => act(async () => nav(`/projects/${p.brand}/${(await duplicateProject(p.brand, p.id)).id}`))}><CopyPlus className="size-4" />Duplicate</button>
      <button className={cx(popItem, "text-danger")} onClick={() => toTrash(p.name, () => deleteProject(p.brand, p.id))}><Trash2 className="size-4" />Delete</button>
    </Popover>
  );
}
