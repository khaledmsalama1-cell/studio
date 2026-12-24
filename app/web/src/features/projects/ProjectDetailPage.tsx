import { useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check as Tick, CircleAlert, Copy, Trash2 } from "lucide-react";
import type { Check, Scene } from "@/shared/api/types";
import { count } from "@/shared/format";
import { useShell } from "@/app/Layout";
import { useRun } from "@/shared/hooks/useRun";
import { SceneFrame, Stage } from "@/shared/scene/ScenePreview";
import { Button, ErrorNote, Select, Tabs, cx, statusLabel } from "@/shared/ui/ui";
import { Disc } from "@/features/agents";
import { askAgent, useWho } from "@/features/agents/api";
import { runProjectStep, setProjectStatus } from "./api";
import { useProjectEditor } from "./useProjectEditor";
import { FORMAT_LABEL, STATUSES, TYPE_LABEL, addScene, duplicateScene, moveScene, patchScene, plainText, projectName, removeScene, reviewPrompt, totalWords } from "./model";
import { AssetsTab, AudioTab, FramesTab } from "./MediaTabs";
import { Pipeline } from "./Pipeline";
import { ProjectMenu } from "./ProjectMenu";
import { PublishTab } from "./PublishTab";
import { AddScene, SceneFields } from "./SceneFields";
import { Conflict } from "./Conflict";
import { TextDoc } from "./TextDoc";

type Tab = "brief" | "caption" | "audio" | "assets" | "frames" | "publish";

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
  const who = useWho();
  const { compose } = useShell();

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
  const about = { ...meta, label: projectName(id) };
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
      <nav aria-label="Where this is" className="mb-1.5 flex items-center gap-2 text-caption text-ink-3">
        <Link to="/projects" className="hover:text-ink">Projects</Link><span aria-hidden>/</span><Link to={`/projects?brand=${brand}`} className="hover:text-ink">{p.brand.name}</Link>
      </nav>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-title">{projectName(id)}</h1>
          <p className="mt-1.5 text-body text-ink-2 tabular-nums">
            {[FORMAT_LABEL[p.format] || p.format, `${W} × ${H}`, isStatic ? count(scenes.length, "slide") : data.timing && `${data.timing.total.toFixed(1)}s`, p.engine === "remotion" && "Remotion"].filter(Boolean).join(", ")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span role="status" className={cx("mr-1 text-caption text-ink-3", !dirty && !saveError && !conflict && "max-sm:hidden")}>{saveError || conflict ? "Not saved" : dirty ? "Saving…" : "Saved"}</span>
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
        <Conflict what="This project" resolve={resolve} />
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

      {/* The desk: scenes in order, the one you're on, and what it says */}
      <div ref={strip} className="mt-6 mb-10 grid scroll-mt-6 gap-x-6 gap-y-5 @3xl:grid-cols-[minmax(0,1fr)_minmax(320px,380px)] @5xl:grid-cols-[208px_minmax(0,1fr)_380px]">
        <div className="min-w-0 @3xl:col-span-2 @5xl:col-span-1">
          <ol role="listbox" aria-label={isStatic ? "Slides" : "Scenes"} className="flex gap-1 overflow-x-auto @5xl:max-h-[600px] @5xl:flex-col @5xl:overflow-x-hidden @5xl:overflow-y-auto">
            {scenes.map((s, i) => {
              const t = !isStatic && data.timing?.scenes[i];
              return (
                <li key={i} className="flex-none">
                  <button role="option" aria-selected={i === sel} onClick={() => setSel(i)} className={cx("flex w-[176px] items-center gap-3 rounded-lg p-2 text-left transition-colors duration-150 @5xl:w-full", i === sel ? "bg-ground" : "hover:bg-hover")}>
                    <span className={cx("flex-none overflow-hidden rounded-[4px] ring-1", W > H ? "w-[72px]" : W === H ? "w-[52px]" : "w-[44px]", i === sel ? "ring-2 ring-ink" : "ring-line-soft")}>
                      <Stage width={W} height={H}>{frame(s, i)}</Stage>
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-caption font-medium">{plainText(s) || TYPE_LABEL[s.type]}</span>
                      <span className="block truncate text-meta text-ink-3 tabular-nums">{TYPE_LABEL[s.type]}{t && `, ${t.duration.toFixed(1)}s`}</span>
                    </span>
                  </button>
                </li>
              );
            })}
            <li className="flex-none self-center @5xl:self-start">
              <AddScene onAdd={(type) => (setScenes(addScene(scenes, type)), setSel(scenes.length))} label={isStatic ? "Add a slide" : "Add a scene"} />
            </li>
          </ol>
        </div>

        {scene && (
          <>
            <figure className="flex min-w-0 flex-col items-center justify-center rounded-[var(--radius-panel)] bg-ground p-5">
              <div className="overflow-hidden rounded-lg shadow-float" style={{ width: `min(100%, ${Math.round((W / H) * (W > H ? 480 : 560))}px)` }}>
                <Stage width={W} height={H}>{frame(scene, sel)}</Stage>
              </div>
              <figcaption className="mt-4 text-center text-meta text-ink-3">A close preview. Frames shows the exact export</figcaption>
            </figure>
            <section aria-label={`${isStatic ? "Slide" : "Scene"} ${sel + 1}`} className="min-w-0">
              <div className="mb-4 flex flex-wrap items-center gap-0.5">
                <h2 className="mr-auto text-section">{isStatic ? "Slide" : "Scene"} {sel + 1} of {scenes.length}</h2>
                <Button size="sm" variant="ghost" className="px-2" onClick={() => move(sel, -1)} disabled={sel === 0} icon={<ArrowLeft className="size-4" />} aria-label="Move earlier" title="Move earlier" />
                <Button size="sm" variant="ghost" className="px-2" onClick={() => move(sel, 1)} disabled={sel === scenes.length - 1} icon={<ArrowRight className="size-4" />} aria-label="Move later" title="Move later" />
                <Button size="sm" variant="ghost" className="px-2" onClick={() => (setScenes(duplicateScene(scenes, sel)), setSel(sel + 1))} icon={<Copy className="size-4" />} aria-label="Duplicate" title="Duplicate" />
                <Button size="sm" variant="ghost" className="px-2" disabled={scenes.length === 1} onClick={() => (setScenes(removeScene(scenes, sel)), setSel(Math.max(0, sel - 1)))} icon={<Trash2 className="size-4" />} aria-label="Delete" title="Delete" />
              </div>
              <SceneFields scene={scene} onChange={(s) => patch(sel, s)} isStatic={isStatic} voiced={!!data.captions} assets={data.assets.map((a) => a.path).filter((a) => !a.startsWith("assets/brand/"))} />
              <Button className="mt-5" size="sm" icon={<Disc className="size-3.5" />} onClick={() => compose({ text: `In ${isStatic ? "slide" : "scene"} ${sel + 1}, ` })}>Ask {who} to change it</Button>
            </section>
          </>
        )}
      </div>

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
            onReview={async () => (await save()) && run(() => askAgent({ text: "Review it before I post it", prompt: reviewPrompt(data.dir), about }))}
          />
        )}
      </div>
    </>
  );
}
