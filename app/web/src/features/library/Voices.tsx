import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useShell } from "@/app/Layout";
import { BrandPicker, useStudioBrand } from "@/features/brands";
import { setBrandNarrator } from "@/features/brands/api";
import { count } from "@/shared/format";
import { Button, ErrorNote, Field, LinkButton, SearchField, Textarea } from "@/shared/ui/ui";
import { sampleVoice, useLibraryVoices, type Voice } from "./api";
import { findVoices, voiceNote } from "./model";
import { PlayButton } from "./player";

/** Every voice, reading the same line, and one click to make one the brand's narrator */
export function Voices() {
  const qc = useQueryClient();
  const { say } = useShell();
  const { data } = useLibraryVoices();
  const studio = useStudioBrand();
  const [picked, setPicked] = useState("");
  const brand = studio.brands?.find((b) => b.slug === picked) || studio.brand;
  const [line, setLine] = useState("Fresh beans taste like fruit. Old beans taste like cardboard. That's the whole secret.");
  const [samples, setSamples] = useState<Record<string, string>>({});
  const [q, setQ] = useState("");

  const failed = (e: unknown) => say({ text: e instanceof Error ? e.message : "That didn't work. Try again" });
  const sample = async (v: Voice) => {
    try {
      const { url } = await sampleVoice({ provider: v.provider, voiceId: v.voice_id, text: line });
      setSamples((s) => ({ ...s, [`${v.voice_id}:${line}`]: url }));
      return url;
    } catch (e) {
      failed(e);
      return null;
    }
  };
  const use = async (v: { provider: string; voice_id: string }, says: string, undo = true) => {
    if (!brand) return;
    try {
      const before = await setBrandNarrator(brand.slug, v);
      for (const key of ["library-voices", "brand"]) qc.invalidateQueries({ queryKey: [key] });
      say({ text: says, action: undo ? { label: "Undo", run: () => use({ provider: v.provider, voice_id: "", ...before }, "Changed back", false) } : undefined });
    } catch (e) {
      failed(e);
    }
  };

  const eleven = data?.elevenlabs;
  const own = Array.isArray(eleven) ? findVoices(eleven, q) : [];
  const group = (title: string, voices: Voice[], note?: string) =>
    voices.length > 0 && (
      <Group title={title} note={note}>
        <ul className="-mx-3 grid grid-cols-1 gap-x-6 @3xl:grid-cols-2">
          {voices.map((v) => {
            const narrates = data?.usage[v.voice_id]?.filter((u) => u.role === "narrator") || [];
            const others = narrates.filter((u) => u.brand !== brand?.slug);
            return (
              <li key={v.provider + v.voice_id} className="flex min-h-16 items-center gap-3.5 rounded-xl px-3 py-2 transition-colors duration-100 hover:bg-hover">
                <PlayButton src={samples[`${v.voice_id}:${line}`]} title={v.name} subtitle={voiceNote(v)} onBeforePlay={() => sample(v)} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body font-semibold">{v.name}</span>
                  <span className="block truncate text-caption text-ink-3">{[voiceNote(v), others.length && `reads for ${others.length > 1 ? count(others.length, "brand") : others[0].name}`].filter(Boolean).join(", ")}</span>
                </span>
                {narrates.some((u) => u.brand === brand?.slug) ? (
                  <span className="flex items-center gap-1.5 px-2 text-caption font-semibold text-ok"><Check className="size-4" strokeWidth={2.25} />Narrator</span>
                ) : (
                  brand && <Button size="sm" onClick={() => use(v, `${v.name} now reads for ${brand.name}`)} aria-label={`Use ${v.name} for ${brand.name}`}>Use</Button>
                )}
              </li>
            );
          })}
        </ul>
      </Group>
    );

  return (
    <div className="space-y-10">
      <div className="grid items-start gap-x-8 gap-y-5 @3xl:grid-cols-[minmax(0,1fr)_auto]">
        <Field label="What they read" hint={`${line.length} of 300 characters. Each voice reads a line once and keeps it, so hearing it again is free`}>
          <Textarea rows={2} value={line} onChange={(e) => setLine(e.target.value)} maxLength={300} />
        </Field>
        <div className="flex flex-wrap items-end gap-4">
          {brand && (
            <div>
              <p className="mb-1.5 text-caption font-semibold">Narrator for</p>
              <BrandPicker value={brand.slug} onPick={setPicked} label="Choose whose narrator to set" />
            </div>
          )}
          <SearchField value={q} onChange={setQ} placeholder="Name, accent or style" className="h-10 w-[230px]" />
        </div>
      </div>

      {eleven === null && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-panel bg-ground px-5 py-4">
          <p className="min-w-0 flex-1 basis-64 text-body"><span className="font-semibold">Your own ElevenLabs voices can be here too.</span> <span className="text-ink-2">Designed, cloned or from their library. Playing one uses your characters</span></p>
          <LinkButton to="/settings">Connect ElevenLabs</LinkButton>
        </div>
      )}
      {eleven && "error" in eleven && <ErrorNote error={eleven.error} />}
      {group("Your voices", own.filter((v) => v.category !== "premade"), "From ElevenLabs. Playing one uses your characters")}
      {group("ElevenLabs defaults", own.filter((v) => v.category === "premade"))}
      {!data && <div className="grid gap-x-6 gap-y-2 @3xl:grid-cols-2">{[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="bone h-14 !rounded-xl" />)}</div>}
      {group("Free voices", findVoices(data?.kokoro || [], q), "They run on this computer. The first one takes a little longer")}
      {data && q && !own.length && !findVoices(data.kokoro, q).length && <p className="text-body text-ink-2">No voice matches “{q}”</p>}
      <p className="max-w-[70ch] text-caption text-ink-3">Recorded it yourself, or in another tool? Open the design and add the recording under Sound. The captions follow it</p>
    </div>
  );
}

function Group({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-section">{title}</h2>
      {note && <p className="mt-1 text-body text-ink-2">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}
