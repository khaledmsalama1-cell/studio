import { useRef } from "react";
import { Link } from "react-router";
import { ChevronDown, Play } from "lucide-react";
import { Button, ErrorNote, Field, Input, Select, Textarea, cx } from "@/shared/ui/ui";
import { Section } from "./Section";
import { useVoices } from "../api";
import { Lines } from "./Lines";
import { NarratorPlay } from "./NarratorPlay";
import type { Edit } from "./types";

/** How the brand writes, and who reads it out */
export function VoiceTab({ draft, set }: Edit) {
  const v = draft.voice || {};
  const narrator = draft.audio?.voices?.narrator || {};
  const { data: voices } = useVoices();
  const audio = useRef<HTMLAudioElement | null>(null);
  const play = (url?: string) => {
    if (!url) return;
    audio.current?.pause();
    audio.current = new Audio(url);
    audio.current.play();
  };
  const provider = narrator.provider || "elevenlabs";
  const el = Array.isArray(voices?.elevenlabs) ? voices.elevenlabs : null;
  const chosen = el?.find((x) => x.voice_id === narrator.voice_id);
  const setN = (k: string, val: unknown) => set("audio.voices.narrator", { ...narrator, [k]: val });

  return (
    <div className="grid gap-x-12 gap-y-12 @3xl:grid-cols-2">
      <Section title="How the brand writes">
        <div className="space-y-4">
          <Field label="Tone" hint="One word per line">
            <Lines rows={3} value={v.tone} onChange={(x) => set("voice.tone", x)} />
          </Field>
          <div className="grid gap-4 @xl:grid-cols-2">
            <Field label="Do">
              <Lines value={v.do} onChange={(x) => set("voice.do", x)} />
            </Field>
            <Field label="Don't">
              <Lines value={v.dont} onChange={(x) => set("voice.dont", x)} />
            </Field>
            <Field label="Words we use">
              <Lines value={v.vocabulary?.use} onChange={(x) => set("voice.vocabulary", { ...v.vocabulary, use: x })} />
            </Field>
            <Field label="Words we avoid">
              <Lines value={v.vocabulary?.avoid} onChange={(x) => set("voice.vocabulary", { ...v.vocabulary, avoid: x })} />
            </Field>
          </div>
          <Field label="Example lines" hint="Sentences that sound exactly like the brand. The scriptwriter copies their rhythm">
            <Lines rows={4} value={v.examples} onChange={(x) => set("voice.examples", x)} />
          </Field>
        </div>
      </Section>

      <div className="space-y-12">
        <Section title="Narrator voice">
          <div className="space-y-4">
            <Field label="Voice engine">
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["elevenlabs", "ElevenLabs", "Best quality, paid"],
                  ["kokoro", "Kokoro", "Free, runs on this computer"],
                ].map(([id, name, note]) => (
                  <button key={id} aria-pressed={provider === id} onClick={() => setN("provider", id)} className={cx("rounded-lg border p-3 text-left transition-colors duration-150", provider === id ? "border-ink bg-raised ring-1 ring-ink" : "border-line bg-raised hover:border-ink-3")}>
                    <span className="block text-body font-medium">{name}</span>
                    <span className="block text-meta text-ink-3">{note}</span>
                  </button>
                ))}
              </div>
            </Field>
            {provider === "elevenlabs" ? (
              voices?.elevenlabs === null ? (
                <p className="rounded-lg bg-ground px-3 py-2 text-caption">
                  Add your ElevenLabs API key in <Link to="/settings" className="font-medium underline">Settings</Link> to pick from your voices, paste a voice ID below, or use Kokoro, which is free
                </p>
              ) : voices?.elevenlabs && "error" in voices.elevenlabs ? (
                <ErrorNote error={voices.elevenlabs.error} />
              ) : (
                <Field label="Voice" hint={chosen ? Object.values(chosen.labels || {}).join(", ") : "Your ElevenLabs voices, including ones added from the library"}>
                  <div className="flex gap-2">
                    <Select value={narrator.voice_id || ""} onChange={(e) => setN("voice_id", e.target.value)}>
                      <option value="">Choose a voice…</option>
                      {el?.map((x) => (
                        <option key={x.voice_id} value={x.voice_id}>
                          {x.name} {x.category === "cloned" ? "(clone)" : ""}
                        </option>
                      ))}
                    </Select>
                    <Button variant="secondary" disabled={!chosen?.preview_url} onClick={() => play(chosen?.preview_url)} icon={<Play className="size-4" />} aria-label="Play sample" />
                  </div>
                </Field>
              )
            ) : (
              <Field label="Voice" hint="It reads your first example line">
                <div className="flex items-center gap-3">
                  <Select value={narrator.voice_id || "af_heart"} onChange={(e) => setN("voice_id", e.target.value)}>
                    {voices?.kokoro.map((x) => <option key={x.voice_id} value={x.voice_id}>{x.name}</option>)}
                  </Select>
                  <NarratorPlay key={narrator.voice_id} draft={draft} />
                </div>
              </Field>
            )}
            {provider === "elevenlabs" && (
              <details open={!el && !!narrator.voice_id} className="group rounded-xl bg-ground px-4 [&[open]]:pb-4">
                <summary className="flex h-11 cursor-pointer list-none items-center justify-between text-body font-medium">Voice ID and delivery<ChevronDown className="size-4 text-ink-3 transition-transform duration-150 group-open:rotate-180" /></summary>
                <div className="space-y-4 pt-1">
                <Field label="Voice ID">
                  <Input value={narrator.voice_id || ""} onChange={(e) => setN("voice_id", e.target.value)} className="font-mono text-caption" />
                </Field>
                <Field label="Model">
                  <Select value={narrator.model_id || "eleven_multilingual_v2"} onChange={(e) => setN("model_id", e.target.value)}>
                    <option value="eleven_multilingual_v2">Multilingual v2 (best quality)</option>
                    <option value="eleven_v3">v3 (most expressive)</option>
                    <option value="eleven_flash_v2_5">Flash v2.5 (fast, cheap drafts)</option>
                  </Select>
                </Field>
                <div className="space-y-4">
                  {[
                    ["stability", "Steadiness", "Low = expressive, high = even"],
                    ["similarity_boost", "Likeness", "How closely to match the voice"],
                    ["style", "Style", "Higher = more acted"],
                  ].map(([k, label, hint]) => (
                    <Field key={k} label={`${label} ${(narrator.settings?.[k] ?? 0.5).toFixed(2)}`} hint={hint}>
                      <input type="range" min={0} max={1} step={0.05} value={narrator.settings?.[k] ?? 0.5} onChange={(e) => setN("settings", { ...narrator.settings, [k]: Number(e.target.value) })} className="w-full accent-cobalt" />
                    </Field>
                  ))}
                </div>
                </div>
              </details>
            )}
            <Field label="Who the voice is" hint="Age, accent and energy. Used when your agent casts or designs a voice">
              <Textarea rows={2} value={narrator.description || ""} onChange={(e) => setN("description", e.target.value)} />
            </Field>
          </div>
        </Section>
        <Section title="Music">
          <Field label="Mood" hint="Put licensed tracks in the brand's assets/music folder">
            <Textarea rows={2} value={draft.audio?.music || ""} onChange={(e) => set("audio.music", e.target.value)} />
          </Field>
        </Section>
      </div>
    </div>
  );
}
