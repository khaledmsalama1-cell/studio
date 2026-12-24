import { useEffect, useState } from "react";
import { Check, Download, ExternalLink, Film, Hammer, Mic, ScanEye } from "lucide-react";
import type { JobSummary, ProjectDetail as PD } from "@/shared/api/types";
import { count } from "@/shared/format";
import { Button, LinkButton, Select, cx } from "@/shared/ui/ui";
import { useSettings } from "@/features/settings/api";
import { getJob } from "@/features/jobs/api";
import { findPreviewUrl, WORDS_PER_SECOND } from "./model";

/** The production steps. They're a real sequence, so they're numbered */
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
  const old = (step: string) => (needs(step) ? " · out of date" : "");
  const steps = [
    !isStatic && {
      key: "voice",
      title: "Voiceover",
      status: data.captions ? `${count(data.captions.words.length, "word")} · ${(data.captions.words.at(-1)?.end ?? 0).toFixed(1)}s${old("voice")}` : `${count(spokenWords, "word")} to read, about ${Math.round(secs)}s`,
      done: !!data.captions && !needs("voice"),
      body: (
        <div className="flex gap-2">
          <Select value={provider} onChange={(e) => setProvider(e.target.value)} className="h-8 text-caption" aria-label="Voice engine">
            <option value="elevenlabs">ElevenLabs</option>
            <option value="kokoro">Kokoro (free)</option>
          </Select>
          <Button size="sm" variant={next === "voice" ? "primary" : "secondary"} icon={<Mic className="size-4" />} busy={busy("voice")} disabled={!spokenWords} onClick={() => onVoice({ provider })}>
            {data.captions ? "Redo" : "Record"}
          </Button>
        </div>
      ),
    },
    hf && {
      key: "build",
      title: "Build",
      status: data.timing ? `${count(data.timing.scenes.length, "scene")}${isStatic ? "" : ` · ${data.timing.total.toFixed(1)}s`}` : "Lays scenes on the timeline",
      done: !!data.timing,
      body: (
        <div className="flex gap-2">
          <Button size="sm" icon={<Hammer className="size-4" />} busy={busy("build")} onClick={onBuild}>
            Build
          </Button>
          <Button size="sm" variant="ghost" icon={<ScanEye className="size-4" />} busy={busy("snapshot")} disabled={!data.timing} onClick={onFrames}>
            Frames
          </Button>
        </div>
      ),
    },
    !isStatic && {
      key: "preview",
      title: "Preview",
      status: previewUrl ? "Studio is open" : hf ? "Scrub the timeline in HyperFrames Studio" : "Opens Remotion Studio",
      done: !!previewUrl,
      body: previewUrl ? (
        <LinkButton href={previewUrl} size="sm" icon={<ExternalLink className="size-4" />}>Open studio</LinkButton>
      ) : (
        <Button
          size="sm"
          icon={<Film className="size-4" />}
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
    },
    {
      key: "render",
      title: isStatic ? "Export images" : "Render",
      status: data.outputs.length ? `${count(data.outputs.filter((o) => o.kind !== "file").length, "file")} in out/${old("render")}` : isStatic ? "PNG per slide" : "MP4 + thumbnail",
      done: data.outputs.length > 0 && !needs("render"),
      body: (
        <div className="flex flex-wrap items-center gap-2">
          {!isStatic &&
            ["1x1", "4x5", "16x9"].map((v) => (
              <label key={v} className="flex items-center gap-1 text-meta text-ink-2">
                <input type="checkbox" className="accent-cobalt" checked={variants.includes(v)} onChange={(e) => setVariants(e.target.checked ? [...variants, v] : variants.filter((x) => x !== v))} />
                {v.replace("x", ":")}
              </label>
            ))}
          <Button size="sm" variant={next === "render" ? "primary" : "secondary"} icon={<Download className="size-4" />} busy={busy("render")} onClick={() => onRender(variants)}>
            {isStatic ? "Export" : "Render"}
          </Button>
        </div>
      ),
    },
  ].filter(Boolean) as { key: string; title: string; status: string; done: boolean; body: React.ReactNode }[];

  return (
    <ol className={cx("grid gap-px overflow-hidden rounded-[var(--radius-panel)] border border-line-soft bg-line-soft sm:grid-cols-2", steps.length === 4 ? "xl:grid-cols-4" : steps.length === 3 ? "xl:grid-cols-3" : "")}>
      {steps.map((s, i) => (
        <li key={s.key} className="flex flex-col gap-3 bg-surface p-4">
          <div className="flex items-center gap-2.5">
            <span className={cx("flex size-6 flex-none items-center justify-center rounded-full text-meta font-medium tabular-nums", s.done ? "bg-ok-soft text-ok" : "bg-line-soft text-ink-2")}>{s.done ? <Check className="size-3.5" strokeWidth={2} /> : i + 1}</span>
            <span className="font-medium">{s.title}</span>
          </div>
          <p className="text-caption text-ink-2">{s.status}</p>
          <div className="mt-auto">{s.body}</div>
        </li>
      ))}
    </ol>
  );
}
