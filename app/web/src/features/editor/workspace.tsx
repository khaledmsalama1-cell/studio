// What every part of the editor shares: the scenes, the one selected, playback, and the things you can do to them.
import { createContext, memo, useContext, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { captionChunks, sceneTimes } from "@studio/timeline.mjs";
import type { Check, Content, ProjectDetail, Scene } from "@/shared/api/types";
import { useShell } from "@/app/Layout";
import { useRun } from "@/shared/hooks/useRun";
import { SceneFrame, type Caption, type DrawText, type SceneField } from "@/shared/scene/ScenePreview";
import { useWho } from "@/features/agents";
import { runProjectStep, uploadProjectAssets } from "@/features/projects/api";
import { duplicateScene, insertScene, moveScene, patchScene, removeScene, sceneAt, setWords, toggleAccent, withMedia, wordsIn } from "./model";
import { selectionIn } from "./EditableText";
import type { useProjectEditor } from "./useProjectEditor";
import { usePlayer } from "./usePlayer";

export type Tool = "layouts" | "script" | "media" | "audio" | "brand" | "notes";
type Editor = ReturnType<typeof useProjectEditor> & { data: ProjectDetail; content: Content };

export function useWorkspace(brand: string, id: string, project: Editor) {
  const { data, content, change } = project;
  const qc = useQueryClient();
  const shell = useShell();
  const who = useWho();
  const { run, running, error: runError } = useRun();
  const [params, setParams] = useSearchParams();
  const [selected, setSelected] = useState(0);
  const [field, setField] = useState<SceneField | null>(null);
  const [adding, setAdding] = useState<SceneField | null>(null);
  const [tool, setTool] = useState<Tool | null>(() => (window.matchMedia("(min-width: 1100px)").matches ? "layouts" : null));

  const [zoom, setZoom] = useState(1);
  const [safe, setSafe] = useState(false);

  const { scenes, width, height, static: isStatic } = content;
  const sel = Math.min(selected, scenes.length - 1);
  const scene = scenes[sel];
  const p = data.project;
  const asset = (path?: string) => (path ? data.assets.find((a) => a.path === path) : undefined);
  const voice = !isStatic && data.captions ? asset(content.voiceover?.file) : undefined;
  const music = isStatic ? undefined : asset(content.music?.file);
  const capsOn = !!voice && content.captions?.enabled !== false;
  const words = voice ? data.captions!.words : undefined;

  // The same timing the build writes into the video
  const times = useMemo(() => sceneTimes(scenes, { isStatic, words, tail: content.voiceover?.tail }), [scenes, isStatic, words, content.voiceover?.tail]);
  const chunks = useMemo(() => (capsOn ? captionChunks(words!, content.captions?.wordsPerChunk || 3) : []), [capsOn, words, content.captions?.wordsPerChunk]);
  const player = usePlayer({ total: isStatic ? 0 : times.total, voice: voice && `${voice.url}?v=${voice.size}`, music: music?.url, volume: content.music?.volume });
  const { clock, playing } = player;

  const logo = asset(`assets/brand/${p.logos?.mark || p.logos?.primary}`)?.url;
  const logoOnDark = asset(`assets/brand/${p.logos?.onDark}`)?.url;
  /** How every scene of this project is drawn */
  const look = useMemo(
    () => ({ colors: p.brand.colors, fonts: p.brand.fonts, handle: p.brand.handle, brandName: p.brand.name, logo, logoOnDark, width, height, isStatic, captions: capsOn, captionTop: content.captions?.top }),
    [p.brand, logo, logoOnDark, width, height, isStatic, capsOn, content.captions?.top]
  );

  const select = (i: number) => {
    setSelected(i);
    setAdding(null);
    if (!isStatic) player.seek(times.starts[i] ?? 0);
  };
  // While it plays, the scene on screen is the one that's selected
  const live = useRef({ sel, starts: times.starts });
  live.current = { sel, starts: times.starts };
  useEffect(() => {
    if (!playing) return;
    return clock.subscribe(() => {
      const i = sceneAt(live.current.starts, clock.get());
      if (i !== live.current.sel) setSelected(i);
    });
  }, [playing, clock]);

  // Standing still, the playhead belongs to the selected scene, also after one was added, moved or deleted
  useEffect(() => {
    if (!isStatic && !playing && sceneAt(times.starts, clock.get()) !== sel) clock.set(times.starts[sel]);
  }, [isStatic, playing, times.starts, sel, clock]);

  /** Move the playhead, and with it the scene on screen */
  const seek = (t: number) => (setSelected(sceneAt(times.starts, t)), player.seek(t));

  const setScenes = (make: (scenes: Scene[]) => Scene[], key?: string) => change((c) => ({ ...c, scenes: make(c.scenes) }), key);
  const patch = (i: number, s: Partial<Scene>, key?: string) => setScenes((all) => patchScene(all, i, s), key);
  const refresh = () => qc.invalidateQueries({ queryKey: ["project", brand, id] });
  const undoable = (text: string) => shell.say({ text, action: { label: "Undo", run: project.undo } });

  /** Start typing in a place on the canvas, opening it first if it isn't there yet */
  const edit = (name: SceneField) => {
    player.pause();
    flushSync(() => setAdding(name));
    document.querySelector<HTMLElement>(`#canvas [data-field="${name}"]`)?.focus();
  };

  const upload = async (files: Iterable<File>) => {
    const form = new FormData();
    for (const f of files) form.append("file", f);
    const { saved } = await uploadProjectAssets(brand, id, form);
    await refresh();
    return saved;
  };

  return {
    ...project,
    brand, id, who, scenes, scene, sel, isStatic, width, height, times, chunks, capsOn, voice, music, look, player,
    noun: isStatic ? "slide" : "scene",
    tool, setTool, zoom, setZoom, safe, setSafe,
    /** The apps lay their buttons and captions over a full-screen vertical design; the layouts already stay clear of them */
    fullScreen: height / width > 1.5,
    view: data.handMade || params.get("view") === "post" ? ("post" as const) : ("design" as const),
    setView: (view: "design" | "post") => (player.pause(), setParams(view === "post" ? { view } : {}, { replace: true })),
    field, setField, adding, setAdding, edit,
    select, seek,
    setScenes, patch,
    /** Replace the selected scene */
    setScene: (make: (s: Scene) => Scene) => setScenes((all) => all.map((s, i) => (i === sel ? make(s) : s))),
    write: (i: number, name: string, value: string) => setScenes((all) => all.map((s, j) => (j === i ? setWords(s, name, value) : s)), `${i}:${name}`),
    /** Colour the words selected on the canvas in the brand's accent, or take the colour off again */
    colour: () => {
      const el = document.querySelector<HTMLElement>(`#canvas [data-field="${field}"]`);
      const at = el && selectionIn(el);
      if (field && at) setScenes((all) => all.map((s, i) => (i === sel ? setWords(s, field, toggleAccent(wordsIn(s, field), ...at)) : s)));
    },
    insert: (at: number, s: Scene) => (setScenes((all) => insertScene(all, at, s)), setSelected(at)),
    duplicate: () => (setScenes((all) => duplicateScene(all, sel)), setSelected(sel + 1)),
    move: (from: number, to: number) => {
      if (to < 0 || to >= scenes.length) return;
      setScenes((all) => moveScene(all, from, to));
      setSelected(to);
    },
    remove: () => {
      if (scenes.length === 1) return;
      setScenes((all) => removeScene(all, sel));
      setSelected(Math.max(0, sel - 1));
      undoable(`${isStatic ? "Slide" : "Scene"} deleted`);
    },
    undoable,
    assetUrl: (path?: string) => asset(path)?.url || null,
    media: data.assets.filter((a) => !a.path.startsWith("assets/brand/")),
    upload,
    /** Put a photo or clip behind the selected scene's words */
    place: (path: string) => setScenes((all) => all.map((s, i) => (i === sel ? withMedia(s, path) : s))),
    refresh,
    run, runError,
    busy: (kind: string) => running(kind, { brand, project: id }),
    /** Save, then run a step of the pipeline */
    action: async (step: string, body?: object) => {
      if (await project.save()) return run(() => runProjectStep(brand, id, step, body));
    },
    about: { brand, project: id },
    /** Take someone to where something on the checklist is fixed */
    go: (c: Pick<Check, "scene" | "tab" | "step">) => {
      if (c.scene == null) return;
      setParams({}, { replace: true });
      setSelected(c.scene);
    },
    ask: (text: string) => shell.compose({ text }),
  };
}

export type Workspace = ReturnType<typeof useWorkspace>;
const Ctx = createContext<Workspace | null>(null);
export const WorkspaceProvider = Ctx.Provider;
export const useEditor = () => useContext(Ctx)!;

/** A scene of this project. Remembered, so typing in one scene doesn't draw all the others again */
export const Frame = memo(function Frame({ scene, index, total, look, mediaUrl, caption, draw, open }: {
  scene: Scene; index: number; total: number; look: Workspace["look"]; mediaUrl?: string | null; caption?: Caption | null; draw?: DrawText; open?: SceneField[];
}) {
  return <SceneFrame {...look} scene={scene} index={index} total={total} mediaUrl={mediaUrl} caption={caption} draw={draw} open={open} />;
});
