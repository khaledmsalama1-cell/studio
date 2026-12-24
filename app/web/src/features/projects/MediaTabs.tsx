// The project's media tabs: voice and music, uploaded files, and exact frames.
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ScanEye, Upload } from "lucide-react";
import type { ProjectDetail as PD } from "@/shared/api/types";
import { bytes } from "@/shared/format";
import { useRun } from "@/shared/hooks/useRun";
import { Button, Empty, ErrorNote, Field, Input, Panel, Select } from "@/shared/ui/ui";
import { runProjectStep, uploadProjectAssets } from "./api";

export function AudioTab({ content, setContent, data }: { content: PD["content"]; setContent: (c: PD["content"]) => void; data: PD }) {
  const vo = data.assets.find((a) => a.path === content.voiceover?.file);
  const audioFiles = data.assets.filter((a) => /\.(mp3|wav|m4a|aac|ogg)$/i.test(a.path) && a.path !== content.voiceover?.file);
  return (
    <div className="grid gap-6 @3xl:grid-cols-2">
      <Panel title="Voiceover">
        {vo ? <audio controls src={`${vo.url}?v=${vo.size}`} className="mb-4 w-full" /> : <p className="mb-4 text-body text-ink-2">No voiceover yet. Record it from step 1 above, or use your own recording below.</p>}
        {data.captions && (
          <div className="mb-4 max-h-40 overflow-y-auto rounded-lg bg-raised p-3 text-body leading-relaxed">
            {data.captions.words.map((w, i) => (
              <span key={i} title={`${w.start.toFixed(2)}s`}>
                {w.text}{" "}
              </span>
            ))}
          </div>
        )}
        <RecordingUpload data={data} />
      </Panel>
      <Panel title="Captions & music">
        <div className="space-y-4">
          <label className="flex items-center gap-2 text-body">
            <input type="checkbox" className="size-4 accent-cobalt" checked={content.captions?.enabled !== false} onChange={(e) => setContent({ ...content, captions: { ...content.captions, enabled: e.target.checked } })} />
            Burn in word-by-word captions
          </label>
          <Field label="Words per caption" hint="2–3 feels punchy, 4–5 reads calmer">
            <Input type="number" min={1} max={8} value={content.captions?.wordsPerChunk ?? 3} onChange={(e) => setContent({ ...content, captions: { ...content.captions, wordsPerChunk: Number(e.target.value) } })} className="w-28" />
          </Field>
          <Field label="Music track" hint="Upload a licensed track under Media">
            <Select value={content.music?.file || ""} onChange={(e) => setContent({ ...content, music: { ...content.music, file: e.target.value } })}>
              <option value="">No music</option>
              {audioFiles.map((a) => (
                <option key={a.path}>{a.path}</option>
              ))}
            </Select>
          </Field>
          <Field label={`Music volume ${Math.round((content.music?.volume ?? 0.12) * 100)}%`} hint="Keep it well under the voice: 8–15%">
            <input type="range" min={0} max={0.5} step={0.01} value={content.music?.volume ?? 0.12} onChange={(e) => setContent({ ...content, music: { ...content.music, volume: Number(e.target.value) } })} className="w-full accent-cobalt" />
          </Field>
          <p className="text-caption text-ink-3">Changes apply on the next build or render.</p>
        </div>
      </Panel>
    </div>
  );
}

function RecordingUpload({ data }: { data: PD }) {
  const { run } = useRun();
  const qc = useQueryClient();
  const [err, setErr] = useState<unknown>(null);
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-line p-3 text-caption text-ink-2 transition-colors duration-150 hover:border-ink-3/60">
      <Upload className="size-4 flex-none" />
      <span>Use your own recording (any voice tool). It's transcribed for caption timing.</span>
      <input
        type="file"
        accept="audio/*,.wav,.mp3,.m4a"
        className="sr-only"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setErr(null);
          try {
            const fd = new FormData();
            fd.append("file", f);
            const { saved } = await uploadProjectAssets(data.brand, data.id, fd);
            qc.invalidateQueries({ queryKey: ["project", data.brand, data.id] });
            await run(() => runProjectStep(data.brand, data.id, "voice", { audio: saved[0] }));
          } catch (x) {
            setErr(x);
          }
        }}
      />
      <ErrorNote error={err} />
    </label>
  );
}

export function AssetsTab({ data }: { data: PD }) {
  const qc = useQueryClient();
  const [err, setErr] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const list = data.assets.filter((a) => !a.path.startsWith("assets/brand/"));
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setErr(null);
    try {
      const fd = new FormData();
      for (const f of Array.from(files)) fd.append("file", f);
      await uploadProjectAssets(data.brand, data.id, fd);
      qc.invalidateQueries({ queryKey: ["project", data.brand, data.id] });
    } catch (e) {
      setErr(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <label
        className="flex cursor-pointer flex-col items-center gap-2 rounded-[var(--radius-panel)] border-2 border-dashed border-line bg-surface px-6 py-8 text-center transition-colors duration-150 hover:border-ink-3/60"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => (e.preventDefault(), upload(e.dataTransfer.files))}
      >
        <Upload className="size-6 text-ink-3" />
        <span className="font-medium">{busy ? "Uploading…" : "Drop photos, clips or music here"}</span>
        <span className="text-caption text-ink-2">Use only media you own or have a licence for.</span>
        <input type="file" multiple accept="image/*,video/*,audio/*" className="sr-only" onChange={(e) => upload(e.target.files)} />
      </label>
      <ErrorNote error={err} />
      {list.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
          {list.map((a) => (
            <a key={a.path} href={a.url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-lg border border-line-soft bg-surface">
              <div className="flex aspect-square items-center justify-center bg-ground">
                {/\.(png|jpe?g|webp|gif|svg)$/i.test(a.path) ? <img src={a.url} alt="" className="size-full object-cover" /> : /\.(mp4|mov|webm)$/i.test(a.path) ? <video src={a.url} muted className="size-full object-cover" /> : <span className="text-caption text-ink-3">audio</span>}
              </div>
              <div className="truncate px-2.5 py-2 text-meta" title={a.path}>
                {a.path.replace("assets/", "")} <span className="text-ink-3">{bytes(a.size)}</span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export function FramesTab({ data, busy, onRun }: { data: PD; busy: boolean; onRun: () => void }) {
  if (data.project.engine !== "hyperframes") return <Empty title="Frame checks are for HyperFrames projects">Use Preview to open Remotion Studio instead.</Empty>;
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="max-w-[65ch] text-body text-ink-2">Exact rendered frames, one from each scene. Look for text running off the edge, captions covering text, or low contrast before you render.</p>
        <Button icon={<ScanEye className="size-4" />} busy={busy} disabled={!data.timing} onClick={onRun}>
          {data.snapshots.length ? "Capture again" : "Capture frames"}
        </Button>
      </div>
      {!data.timing ? (
        <Empty title="Build first">Frames are captured from the built composition.</Empty>
      ) : data.snapshots.length === 0 ? (
        <Empty title="No frames captured yet" />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
          {data.snapshots.map((s) => (
            <a key={s.name} href={s.url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-md border border-line-soft">
              <img src={s.url} alt={s.name} className="w-full" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
