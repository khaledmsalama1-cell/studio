import { useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check as Tick, CircleAlert, Copy, Trash2 } from "lucide-react";
import type { Check, Scene } from "@/shared/api/types";
import { count } from "@/shared/format";
import { useRun } from "@/shared/hooks/useRun";
import { SceneFrame, Stage } from "@/shared/scene/ScenePreview";
import { Button, ErrorNote, Panel, Select, Tabs, cx, statusLabel } from "@/shared/ui/ui";
import { AGENT_SHORT, askAgent, useAgents } from "@/features/agents/api";
import { runProjectStep, setProjectStatus } from "./api";
import { useProjectEditor } from "./useProjectEditor";
import { FORMAT_LABEL, STATUSES, TYPE_LABEL, addScene, duplicateScene, moveScene, patchScene, projectName, removeScene, reviewPrompt, totalWords } from "./model";
import { AskTab } from "./AskTab";
import { AssetsTab, AudioTab, FramesTab } from "./MediaTabs";
import { Pipeline } from "./Pipeline";
import { ProjectMenu } from "./ProjectMenu";
import { PublishTab } from "./PublishTab";
import { AddScene, SceneFields } from "./SceneFields";
import { TextDoc } from "./TextDoc";

type Tab = "brief" | "caption" | "audio" | "assets" | "frames" | "publish" | "ask";

export default function ProjectDetail() {
  const { brand = "", id = "" } = useParams();
  // Keyed, so opening another project never carries over this one's edits
  return <Editor key={`${brand}/${id}`} brand={brand} id={id} />;
}

function Editor({ brand, id }: { brand: string; id: string }) {
  const qc = useQueryClient();
  const { data, error, content, setContent, dirty, saveError, save, conflict, resolve } = useProjectEditor(brand, id);
  const [sel, setSel] = useState(0);
  const [tab, setTab] = useState<Tab>("brief");
  const steps = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const { run, running, error: runErr } = useRun();
  const who = AGENT_SHORT[useAgents().activeId];

  const action = async (name: string, body?: object) => {
    if (await save()) return run(() => runProjectStep(brand, id, name, body));
  };

  if (error) return <ErrorNote error={error} />;
  if (!data || !content) return <p className="text-ink-3">Loading…</p>;

  const p = data.project;
  const isStatic = !!content.static;
  const W = content.width;
  const H = content.height;
  const logo = data.assets.find((a) => a.path === `assets/brand/${p.logos?.mark || p.logos?.primary}`)?.url;
  const scenes = content.scenes;
  const scene = scenes[Math.min(sel, scenes.length - 1)];
  const capsOn = !isStatic && !!data.captions && content.captions?.enabled !== false;
  const meta = { brand, project: id };
  const busy = (k: string) => !!running(k, meta);

  const setScenes = (next: Scene[]) => setContent({ ...content, scenes: next });
  const patch = (i: number, s: Partial<Scene>) => setScenes(patchScene(scenes, i, s));
  const move = (i: number, d: number) => {
    const r = moveScene(scenes, i, d);
    if (r) (setScenes(r.scenes), setSel(r.index));
  };
  const spokenWords = totalWords(scenes);
  const assetUrl = (src?: string) => (src ? data.assets.find((a) => a.path === src)?.url : null);
  const fixes = data.checks.filter((c) => c.level === "fix").length;
  const done = p.status === "posted" || p.status === "archived";
  const show = (el: { current: HTMLElement | null }) => el.current?.scrollIntoView({ block: "start" });
  /** Take the user to where a check is fixed */
  const go = (c: Pick<Check, "scene" | "tab" | "step">) => {
    if (c.step === "sync") return action("sync");
    if (c.step) return show(steps);
    if (c.tab) return setTab(c.tab);
    setSel(c.scene || 0);
    show(strip);
  };

  const frame = (s: Scene, i: number) => (
    <SceneFrame scene={s} colors={p.brand.colors} fonts={p.brand.fonts} width={W} height={H} logo={logo} handle={p.brand.handle} brandName={p.brand.name} index={i} total={scenes.length} isStatic={isStatic} captions={capsOn} mediaUrl={assetUrl(s.src)} />
  );

  return (
    <>
      <div className="mb-2 flex items-center gap-2 text-caption text-ink-3">
        <Link to="/projects" className="hover:text-ink">Projects</Link><span aria-hidden>/</span><Link to={`/brands/${brand}`} className="hover:text-ink">{p.brand.name}</Link>
      </div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-title">{projectName(id)}</h1>
          <p className="mt-1.5 text-body text-ink-2 tabular-nums">
            {FORMAT_LABEL[p.format] || p.format} · {W} × {H} · {isStatic ? count(scenes.length, "slide") : p.engine === "remotion" ? "Remotion" : "HyperFrames"}
            {data.timing && !isStatic && ` · ${data.timing.total.toFixed(1)}s`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-caption text-ink-3">{saveError || conflict ? "Not saved" : dirty ? "Saving…" : "Saved"}</span>
          {!done && (
            <Button variant="ghost" onClick={() => (setTab("publish"), show(tabs))} icon={fixes ? <CircleAlert className="size-[18px] text-danger" strokeWidth={1.5} /> : <Tick className="size-[18px] text-ok" strokeWidth={2} />}>
              {fixes ? `${count(fixes, "thing")} to fix` : "Ready to post"}
            </Button>
          )}
          <Select
            value={p.status}
            onChange={async (e) => {
              await setProjectStatus(brand, id, { status: e.target.value });
              qc.invalidateQueries();
            }}
            className="w-36"
            aria-label="Status"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </Select>
          <ProjectMenu brand={brand} id={id} leave={save} />
        </div>
      </div>

      {conflict && (
        <div role="alert" className="mb-6 flex flex-wrap items-center gap-3 rounded-[var(--radius-panel)] border border-line bg-signal-soft px-5 py-3 text-body">
          <span className="min-w-0 flex-1">This project was changed somewhere else while you were editing, so your latest edits aren't saved</span>
          <Button size="sm" onClick={() => resolve("theirs")}>Use the other version</Button>
          <Button size="sm" onClick={() => resolve("mine")}>Keep my edits</Button>
        </div>
      )}
      <div ref={steps} className="scroll-mt-6">
      <Pipeline
        isStatic={isStatic}
        engine={p.engine}
        data={data}
        spokenWords={spokenWords}
        busy={busy}
        onVoice={(body) => action("voice", body)}
        onBuild={() => action("build")}
        onFrames={() => (setTab("frames"), action("snapshot"))}
        onRender={(variants) => (setTab("publish"), action("render", { variants }))}
        onPreview={() => action("preview")}
        brandVoice={data.brandFile?.audio?.voices?.[content.voiceover?.voice || "narrator"]}
      />
      </div>
      <ErrorNote error={saveError || runErr} />

      {/* The film strip */}
      <div ref={strip} className="mt-6 scroll-mt-6 mb-6 flex gap-3 overflow-x-auto rounded-[var(--radius-panel)] bg-stage p-3" role="listbox" aria-label="Scenes">
        {scenes.map((s, i) => {
          const t = data.timing?.scenes[i];
          return (
            <button key={i} role="option" aria-selected={i === sel} onClick={() => setSel(i)} className={cx("flex-none text-left", W > H ? "w-[200px]" : W === H ? "w-[140px]" : "w-[112px]")}>
              <div className={cx("overflow-hidden rounded-[5px] ring-2 transition-shadow duration-150", i === sel ? "ring-white" : "ring-transparent hover:ring-white/40")}>
                <Stage width={W} height={H}>{frame(s, i)}</Stage>
              </div>
              <div className="mt-1.5 flex justify-between gap-1 px-0.5 text-meta text-white/60">
                <span className="truncate">
                  {i + 1}. {TYPE_LABEL[s.type]}
                </span>
                {t && !isStatic && <span className="tabular-nums">{t.duration.toFixed(1)}s</span>}
              </div>
            </button>
          );
        })}
        <AddScene onAdd={(type) => (setScenes(addScene(scenes, type)), setSel(scenes.length))} tall={W <= H} />
      </div>

      {/* Selected scene: big frame + fields */}
      {scene && (
        <div className="mb-8 grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
          <div className="mx-auto w-full max-w-[380px]">
            <div className="overflow-hidden rounded-lg shadow-lg">
              <Stage width={W} height={H}>{frame(scene, sel)}</Stage>
            </div>
            <p className="mt-2 text-center text-meta text-ink-3">Preview approximates the render. Check exact frames under Frames.</p>
          </div>
          <Panel
            title={`Scene ${sel + 1} of ${scenes.length}`}
            actions={
              <>
                <Button size="sm" variant="ghost" onClick={() => move(sel, -1)} disabled={sel === 0} icon={<ArrowLeft className="size-4" />} aria-label="Move earlier" title="Move earlier" />
                <Button size="sm" variant="ghost" onClick={() => move(sel, 1)} disabled={sel === scenes.length - 1} icon={<ArrowRight className="size-4" />} aria-label="Move later" title="Move later" />
                <Button size="sm" variant="ghost" onClick={() => (setScenes(duplicateScene(scenes, sel)), setSel(sel + 1))} icon={<Copy className="size-4" />} aria-label="Duplicate" title="Duplicate" />
                <Button size="sm" variant="ghost" disabled={scenes.length === 1} onClick={() => (setScenes(removeScene(scenes, sel)), setSel(Math.max(0, sel - 1)))} icon={<Trash2 className="size-4" />} aria-label="Delete scene" title="Delete scene" />
              </>
            }
          >
            <SceneFields scene={scene} onChange={(s) => patch(sel, s)} isStatic={isStatic} assets={data.assets.map((a) => a.path).filter((a) => !a.startsWith("assets/brand/"))} />
          </Panel>
        </div>
      )}

      <div ref={tabs} className="scroll-mt-6">
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "brief", label: "Brief" },
          { id: "caption", label: "Post caption" },
          ...(!isStatic ? [{ id: "audio" as Tab, label: "Voice & music" }] : []),
          { id: "assets", label: "Media", count: data.assets.filter((a) => !a.path.startsWith("assets/brand/")).length },
          { id: "frames", label: "Frames", count: data.snapshots.length || undefined },
          { id: "publish", label: "Publish", count: data.outputs.length || undefined },
          { id: "ask", label: `Ask ${who}` },
        ]}
      />
      </div>
      <div className="mt-6">
        {tab === "brief" && <TextDoc brand={brand} id={id} file="brief" initial={data.brief} />}
        {tab === "caption" && <TextDoc brand={brand} id={id} file="caption" initial={data.caption} />}
        {tab === "audio" && <AudioTab content={content} setContent={setContent} data={data} />}
        {tab === "assets" && <AssetsTab data={data} />}
        {tab === "frames" && <FramesTab data={data} busy={busy("snapshot")} onRun={() => action("snapshot")} />}
        {tab === "publish" && (
          <PublishTab
            data={data}
            go={go}
            who={who}
            reviewing={busy("claude")}
            onReview={() => (setTab("ask"), run(() => askAgent({ prompt: reviewPrompt(data.dir), title: `Review · ${projectName(id)}`, meta }), { openDock: false }))}
          />
        )}
        {tab === "ask" && <AskTab data={data} save={save} who={who} />}
      </div>
    </>
  );
}
