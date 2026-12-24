import { useState } from "react";
import { Mic, Upload } from "lucide-react";
import { count } from "@/shared/format";
import { Button, ErrorNote, Field, Segmented, Select, buttonClass, cx } from "@/shared/ui/ui";
import { runProjectStep } from "@/features/projects/api";
import { WORDS_PER_SECOND, totalWords } from "../model";
import { useMedia } from "../useMedia";
import { useEditor } from "../workspace";
import { Group } from "./ToolPanel";

type Engine = "elevenlabs" | "kokoro";
const upload = cx(buttonClass({ size: "sm" }), "cursor-pointer focus-within:outline-2 focus-within:outline-cobalt");

export function AudioTool() {
  const ed = useEditor();
  const { content, change, voice, data } = ed;
  const media = useMedia();
  const chosen = data.brandFile?.audio?.voices?.[content.voiceover?.voice || "narrator"]?.provider;
  const [engine, setEngine] = useState<Engine>(chosen === "kokoro" ? "kokoro" : "elevenlabs");
  const script = totalWords(ed.scenes);
  const stale = data.checks.find((c) => c.step === "voice" && voice);
  const tracks = ed.media.filter((a) => /\.(mp3|wav|m4a|aac|ogg)$/i.test(a.path) && a.path !== content.voiceover?.file);
  const caps = content.captions || {};
  const volume = content.music?.volume ?? 0.12;

  return (
    <>
      <Group
        title="Voiceover"
        hint={voice ? "Recording again replaces it. The scenes move to match the new voice." : script ? `The script takes about ${Math.round(script / WORDS_PER_SECOND)}s to read` : "Write what the voice says under Script first"}
      >
        {voice && <audio controls src={`${voice.url}?v=${voice.size}`} className="mb-3 h-10 w-full" />}
        {stale && <p className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-caption text-danger">{stale.text}</p>}
        <Segmented label="Voice engine" value={engine} onChange={setEngine} options={[{ id: "elevenlabs", label: "ElevenLabs" }, { id: "kokoro", label: "Kokoro, free" }]} />
        <Button variant={voice && !stale ? "secondary" : "primary"} className="mt-3 w-full" busy={!!ed.busy("voice")} disabled={!script} icon={<Mic className="size-[18px]" strokeWidth={1.75} />} onClick={() => ed.action("voice", { provider: engine })}>
          {ed.busy("voice") ? "Recording" : voice ? "Record it again" : "Record the voiceover"}
        </Button>
        <div className="mt-3"><ErrorNote error={ed.runError} /></div>
      </Group>
      <Group title="Your own recording" hint="From a microphone or any voice tool. It's transcribed, so the captions still match">
        <label className={upload}>
          <Upload className="size-4" />{media.busy ? "Adding…" : "Upload a recording"}
          <input
            type="file"
            accept="audio/*,.wav,.mp3,.m4a"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              const saved = file && (await media.add([file]));
              if (saved && (await ed.save())) ed.run(() => runProjectStep(ed.brand, ed.id, "voice", { audio: saved[0] }));
            }}
          />
        </label>
      </Group>
      <Group title="Captions" action={<Switch label="Word-by-word captions" on={caps.enabled !== false} onChange={(enabled) => change((c) => ({ ...c, captions: { ...c.captions, enabled } }))} />} hint={voice ? undefined : "They appear once there's a voiceover"}>
        {caps.enabled !== false && (
          <Field label={`${count(caps.wordsPerChunk ?? 3, "word")} at a time`} hint="Two or three feel quick, four or five calmer">
            <input type="range" min={1} max={6} value={caps.wordsPerChunk ?? 3} onChange={(e) => change((c) => ({ ...c, captions: { ...c.captions, wordsPerChunk: Number(e.target.value) } }), "caps")} className="w-full accent-cobalt" />
          </Field>
        )}
      </Group>
      <Group title="Music">
        <div className="space-y-4">
          <div className="flex gap-2">
            <Select aria-label="Track" value={content.music?.file || ""} onChange={(e) => change((c) => ({ ...c, music: { ...c.music, file: e.target.value } }))} className="min-w-0 flex-1">
              <option value="">No music</option>
              {tracks.map((a) => <option key={a.path} value={a.path}>{a.path.replace("assets/", "")}</option>)}
            </Select>
            <label className={cx(upload, "!h-10")} title="Upload a track you have a licence for">
              <Upload className="size-4" />Upload
              <input
                type="file"
                accept="audio/*"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  const saved = file && (await media.add([file]));
                  if (saved) change((c) => ({ ...c, music: { ...c.music, file: saved[0] } }));
                }}
              />
            </label>
          </div>
          {content.music?.file && (
            <Field label={`Volume ${Math.round(volume * 100)}%`} hint="Between 8 and 15% stays under the voice">
              <input type="range" min={0} max={0.5} step={0.01} value={volume} onChange={(e) => change((c) => ({ ...c, music: { ...c.music, volume: Number(e.target.value) } }), "volume")} className="w-full accent-cobalt" />
            </Field>
          )}
        </div>
      </Group>
    </>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} title={label} onClick={() => onChange(!on)} className={cx("relative h-6 w-10 flex-none rounded-full transition-colors duration-150", on ? "bg-cobalt-fill" : "bg-ink-3/45")}>
      <span className={cx("absolute top-0.5 left-0.5 size-5 rounded-full bg-white transition-transform duration-150", on && "translate-x-4")} />
    </button>
  );
}
