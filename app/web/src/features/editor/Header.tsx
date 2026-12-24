import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CopyPlus, Ellipsis, ExternalLink, Hammer, Redo2, ScanEye, Trash2, Undo2 } from "lucide-react";
import { useShell } from "@/app/Layout";
import { Popover, popItem } from "@/shared/ui/Popover";
import { Button, Dialog, Empty, IconButton, Segmented, cx, iconButton, statusLabel } from "@/shared/ui/ui";
import { Disc, agentState } from "@/features/agents";
import { getJob } from "@/features/jobs/api";
import { STATUSES, projectName } from "@/features/projects";
import { deleteProject, duplicateProject, renameProject, setProjectStatus } from "@/features/projects/api";
import { ExportMenu } from "./ExportMenu";
import { findPreviewUrl } from "./model";
import { useEditor } from "./workspace";

const onCobalt = "!text-white/85 hover:!bg-white/15 hover:!text-white";

/** The bar over the editor: where you are, going back, and getting it out */
export function Header() {
  const ed = useEditor();
  const { jobs, panel, openPanel } = useShell();
  const agent = agentState(jobs);
  return (
    <header className="on-cobalt flex h-14 flex-none items-center gap-1 bg-[#2747e8] px-2 text-white md:gap-1.5 md:px-3">
      <Link to="/projects" aria-label="Back to projects" title="Back to projects" className={cx(iconButton, onCobalt, "size-10")}><ArrowLeft /></Link>
      <Name />
      <IconButton label="Undo (Ctrl Z)" disabled={!ed.canUndo} onClick={ed.undo} className={onCobalt}><Undo2 /></IconButton>
      <IconButton label="Redo (Ctrl Shift Z)" disabled={!ed.canRedo} onClick={ed.redo} className={cx(onCobalt, "max-sm:hidden")}><Redo2 /></IconButton>
      <span role="status" className="flex-1 truncate pl-1 text-caption text-white/75 max-lg:text-transparent">{ed.saveError || ed.conflict ? "Not saved" : ed.dirty ? "Saving…" : "Saved"}</span>
      <Segmented onColor label="View" value={ed.view} onChange={ed.setView} options={[{ id: "design", label: "Design" }, { id: "post", label: "Post" }]} />
      <span className="flex-1 max-sm:hidden" />
      <button
        onClick={() => openPanel(panel ? null : "chat")}
        aria-expanded={!!panel}
        title={`Talk with ${ed.who} (Ctrl J)`}
        className="flex h-10 flex-none items-center gap-2 rounded-lg px-2.5 text-body font-medium text-white/90 transition-colors duration-150 hover:bg-white/15 hover:text-white max-sm:hidden"
      >
        <Disc {...agent} className="size-[18px]" />
        <span className="max-lg:sr-only">{agent.waiting ? `${ed.who} needs you` : agent.working ? `${ed.who} is working` : `Ask ${ed.who}`}</span>
      </button>
      <More />
      <ExportMenu />
    </header>
  );
}

/** The project's name, renamed in place. Its folder is renamed with it */
function Name() {
  const { brand, id, save } = useEditor();
  const { say } = useShell();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [name, setName] = useState(projectName(id));
  const ref = useRef<HTMLInputElement>(null);
  const commit = async () => {
    if (!name.trim() || name.trim() === projectName(id)) return setName(projectName(id));
    try {
      if (!(await save())) return;
      const r = await renameProject(brand, id, name.trim());
      qc.invalidateQueries({ queryKey: ["projects"] });
      nav(`/projects/${brand}/${r.id}${location.search}`, { replace: true });
    } catch (e) {
      say({ text: e instanceof Error ? e.message : "It couldn't be renamed" });
      setName(projectName(id));
    }
  };
  return (
    <input
      ref={ref}
      value={name}
      onChange={(e) => setName(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") ref.current!.blur();
        if (e.key === "Escape") (setName(projectName(id)), requestAnimationFrame(() => ref.current?.blur()));
      }}
      aria-label="Project name"
      title="Rename"
      className="h-9 max-w-[280px] min-w-0 rounded-lg border border-transparent bg-transparent px-2 text-ui font-semibold text-ellipsis text-white transition-colors duration-150 [field-sizing:content] hover:border-white/40 focus:border-white focus:bg-white/10 focus:outline-none max-md:hidden"
    />
  );
}

function More() {
  const ed = useEditor();
  const { say, openPanel } = useShell();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [frames, setFrames] = useState(false);
  const { brand, id, data } = ed;
  const hyperframes = data.project.engine !== "remotion";
  const act = async (action: () => Promise<unknown>) => {
    try {
      if (!(await ed.save())) return;
      await action();
      qc.invalidateQueries();
    } catch (e) {
      say({ text: e instanceof Error ? e.message : "That didn't work" });
    }
  };
  /** The engine's own preview runs as a local server, and prints its address when it's up */
  const openPreview = async () => {
    const job = await ed.action("preview");
    for (let i = 0; job && i < 60; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const j = await getJob(job.id);
      const url = findPreviewUrl(j.log);
      if (url) return say({ text: "The preview is running", action: { label: "Open it", run: () => window.open(url, "_blank", "noreferrer") } });
      if (j.status !== "running" && i > 3) return;
    }
  };
  return (
    <>
      <Popover label="More" area="bottom span-left" triggerClass={cx(iconButton, onCobalt, "size-10")} trigger={<Ellipsis />} className="w-60">
        <p className="px-4 pt-1.5 pb-1 text-meta font-medium text-ink-3">Status</p>
        <div role="group" aria-label="Status" className="mb-1.5 flex flex-wrap gap-1 px-3">
          {STATUSES.map((s) => (
            <button key={s} aria-pressed={data.project.status === s} onClick={() => act(() => setProjectStatus(brand, id, { status: s }))} className={cx("h-7 rounded-full px-2.5 text-meta font-medium transition-colors duration-150", data.project.status === s ? "bg-inverse text-on-inverse" : "bg-hover text-ink-2 hover:bg-press")}>
              {statusLabel(s)}
            </button>
          ))}
        </div>
        <div className="my-1.5 border-t border-line-soft" />
        <button className={cx(popItem, "sm:hidden")} onClick={() => openPanel("chat")}><Disc className="size-4" />Ask {ed.who}</button>
        {hyperframes && <button className={popItem} onClick={() => setFrames(true)}><ScanEye className="size-4" />Check exact frames</button>}
        {!ed.isStatic && <button className={popItem} disabled={!!ed.busy("preview")} onClick={openPreview}><ExternalLink className="size-4" />Open in {hyperframes ? "HyperFrames" : "Remotion"}</button>}
        {hyperframes && <button className={popItem} disabled={!!ed.busy("build")} onClick={() => ed.action("build")}><Hammer className="size-4" />Build index.html</button>}
        <div className="my-1.5 border-t border-line-soft" />
        <button className={popItem} onClick={() => act(async () => nav(`/projects/${brand}/${(await duplicateProject(brand, id)).id}`))}><CopyPlus className="size-4" />Duplicate</button>
        <button className={cx(popItem, "text-danger")} onClick={() => act(async () => { const { key } = await deleteProject(brand, id); nav("/projects", { state: { deleted: { key, name: projectName(id) } } }); })}><Trash2 className="size-4" />Delete</button>
      </Popover>
      <Dialog open={frames} onClose={() => setFrames(false)} title="Exact frames" wide><Frames /></Dialog>
    </>
  );
}

/** Frames taken from the real composition, for the last look before an export */
function Frames() {
  const ed = useEditor();
  const { snapshots } = ed.data;
  const busy = !!ed.busy("snapshot");
  const take = async () => (await ed.action("build")) && ed.action("snapshot");
  // Opening it is asking for them
  useEffect(() => {
    if (!snapshots.length && !busy) take();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-4">
        <p className="max-w-[60ch] text-body text-ink-2">One from each {ed.noun}, drawn by the engine that exports it. Look for words that run off the edge or are hard to read.</p>
        <Button busy={busy} onClick={take}>{busy ? "Capturing" : "Capture again"}</Button>
      </div>
      {snapshots.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
          {snapshots.map((s) => <li key={s.name}><a href={s.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-[6px] ring-1 ring-line-soft"><img src={s.url} alt={s.name} className="w-full" /></a></li>)}
        </ul>
      ) : (
        <Empty title={busy ? "Capturing…" : "No frames yet"} />
      )}
    </>
  );
}
