import { useEffect, useState, type ReactNode } from "react";
import { Check, ExternalLink, Settings2 } from "lucide-react";
import type { JobSummary, ProjectDetail as PD } from "@/shared/api/types";
import { count } from "@/shared/format";
import { Button, LinkButton, cx } from "@/shared/ui/ui";
import { Popover, popItem } from "@/shared/ui/Popover";
import { useSettings } from "@/features/settings/api";
import { getJob } from "@/features/jobs/api";
import { findPreviewUrl, WORDS_PER_SECOND } from "./model";

type StepState = "todo" | "done" | "old";
const ENGINES: Record<string, string> = { elevenlabs: "ElevenLabs", kokoro: "Kokoro, free and local" };

/** The production steps in one row. They're a real sequence, so they're numbered */
export function Pipeline({ isStatic, engine, data, spokenWords, busy, onVoice, onBuild, onFrames, onRender, onPreview, brandVoice }: {
  isStatic: boolean; engine: string; data: PD; spokenWords: number; busy: (k: string) => boolean;
  onVoice: (b: object) => void; onBuild: () => void; onFrames: () => void; onRender: (v: string[]) => void; onPreview: () => Promise<JobSummary | null | undefined>; brandVoice?: { provider?: string; voice_id?: string };
}) {
  const [provider, setProvider] = useState(brandVoice?.provider || "elevenlabs");
  const { data: settings } = useSettings({ staleTime: 60_000 });
  const [variants, setVariants] = useState<string[]>([]);
  useEffect(() => {
    if (settings) setVariants(settings.studio.variants);
  }, [settings]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const hf = engine === "hyperframes";
  const secs = spokenWords / WORDS_PER_SECOND;
  // A step is out of date when the publish checklist says so. The one to do next has the only primary button
  const needs = (step: string) => data.checks.some((c) => c.step === step);
  const next = needs("voice") ? "voice" : needs("render") ? "render" : null;
  const state = (step: string, made: boolean): StepState => (!made ? "todo" : needs(step) ? "old" : "done");
  const options = "flex size-8 flex-none items-center justify-center rounded-lg text-ink-3 transition-colors duration-150 hover:bg-hover hover:text-ink";
  const steps: { key: string; title: string; status: string; state: StepState; body: ReactNode }[] = [];
  if (!isStatic)
    steps.push({
      key: "voice",
      title: "Voiceover",
      status: data.captions ? `${count(data.captions.words.length, "word")}, ${(data.captions.words.at(-1)?.end ?? 0).toFixed(1)}s` : `About ${Math.round(secs)}s to read`,
      state: state("voice", !!data.captions),
      body: (
        <>
          <Popover label={`Voice engine: ${ENGINES[provider] || provider}`} area="bottom span-left" triggerClass={options} trigger={<Settings2 className="size-4" strokeWidth={1.75} />}>
            {Object.entries(ENGINES).map(([id, name]) => (
              <button key={id} aria-pressed={provider === id} onClick={() => setProvider(id)} className={popItem}>
                <Check className={cx("size-4", provider !== id && "invisible")} />
                {name}
              </button>
            ))}
          </Popover>
          <Button size="sm" variant={next === "voice" ? "primary" : "secondary"} busy={busy("voice")} disabled={!spokenWords} onClick={() => onVoice({ provider })}>
            {data.captions ? "Redo" : "Record"}
          </Button>
        </>
      ),
    });
  if (hf)
    steps.push({
      key: "build",
      title: "Build",
      status: data.timing ? `${count(data.timing.scenes.length, "scene")}${isStatic ? "" : `, ${data.timing.total.toFixed(1)}s`}` : "Lays out the scenes",
      state: state("build", !!data.timing),
      body: (
        <>
          <Button size="sm" variant="ghost" busy={busy("snapshot")} disabled={!data.timing} onClick={onFrames}>Frames</Button>
          <Button size="sm" busy={busy("build")} onClick={onBuild}>Build</Button>
        </>
      ),
    });
  if (!isStatic)
    steps.push({
      key: "preview",
      title: "Preview",
      status: previewUrl ? "It's open" : hf ? "Scrub the timeline" : "Opens Remotion",
      state: previewUrl ? "done" : "todo",
      body: previewUrl ? (
        <LinkButton href={previewUrl} size="sm" icon={<ExternalLink className="size-4" />}>Open</LinkButton>
      ) : (
        <Button
          size="sm"
          busy={busy("preview")}
          onClick={async () => {
            const job = await onPreview();
            if (!job) return;
            for (let i = 0; i < 60; i++) {
              await new Promise((r) => setTimeout(r, 1000));
              const j = await getJob(job.id);
              const url = findPreviewUrl(j.log);
              if (url) return setPreviewUrl(url);
              if (j.status !== "running" && i > 3) return;
            }
          }}
        >
          Open
        </Button>
      ),
    });
  steps.push({
    key: "render",
    title: "Export",
    status: data.outputs.length ? count(data.outputs.filter((o) => o.kind !== "file").length, "file") : isStatic ? "One image per slide" : `Video${variants.length ? ` in ${variants.length + 1} sizes` : ""}`,
    state: state("render", data.outputs.length > 0),
    body: (
      <>
        {!isStatic && (
          <Popover label="Extra sizes" area="bottom span-left" triggerClass={options} trigger={<Settings2 className="size-4" strokeWidth={1.75} />}>
            <p className="px-4 pt-1 pb-1 text-meta text-ink-3">Also export as</p>
            {[["1x1", "Square, 1:1"], ["4x5", "Feed, 4:5"], ["16x9", "Landscape, 16:9"]].map(([v, name]) => (
              <label key={v} className={cx(popItem, "cursor-pointer")}>
                <input type="checkbox" className="size-4 accent-cobalt" checked={variants.includes(v)} onChange={(e) => setVariants(e.target.checked ? [...variants, v] : variants.filter((x) => x !== v))} />
                {name}
              </label>
            ))}
          </Popover>
        )}
        <Button size="sm" variant={next === "render" ? "primary" : "secondary"} busy={busy("render")} onClick={() => onRender(variants)}>Export</Button>
      </>
    ),
  });

  return (
    <ol className={cx("grid gap-px overflow-hidden rounded-[var(--radius-panel)] border border-line-soft bg-line-soft", steps.length > 1 && "@xl:grid-cols-2", steps.length === 4 ? "@5xl:grid-cols-4" : steps.length === 3 && "@4xl:grid-cols-3")}>
      {steps.map((s, i) => (
        <li key={s.key} className="flex min-h-16 items-center gap-3 bg-surface py-2 pr-3 pl-4">
          <span className={cx("flex size-6 flex-none items-center justify-center rounded-full text-meta font-medium tabular-nums", s.state === "done" ? "bg-ok-soft text-ok" : s.state === "old" ? "bg-danger-soft text-danger" : "bg-ground text-ink-2")}>{s.state === "done" ? <Check className="size-3.5" strokeWidth={2} /> : i + 1}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-body font-medium">{s.title}</span>
            <span className={cx("block truncate text-meta", s.state === "old" ? "text-danger" : "text-ink-3")}>{s.state === "old" ? "Out of date" : s.status}</span>
          </span>
          <span className="flex flex-none items-center gap-1">{s.body}</span>
        </li>
      ))}
    </ol>
  );
}
