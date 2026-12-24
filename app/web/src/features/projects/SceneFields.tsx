import { Plus } from "lucide-react";
import type { Scene } from "@/shared/api/types";
import { count } from "@/shared/format";
import { Field, Input, Select, Textarea, cx } from "@/shared/ui/ui";
import { Popover, popItem } from "@/shared/ui/Popover";
import { changeSceneType, speakingSeconds, TYPE_LABEL, words } from "./model";

export function AddScene({ onAdd, label }: { onAdd: (t: Scene["type"]) => void; label: string }) {
  return (
    <Popover
      triggerClass="flex h-10 flex-none items-center gap-2 rounded-lg px-2.5 text-body text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink"
      trigger={
        <>
          <Plus className="size-[18px]" strokeWidth={1.75} />
          {label}
        </>
      }
    >
      {(Object.keys(TYPE_LABEL) as Scene["type"][]).map((t) => (
        <button key={t} onClick={() => onAdd(t)} className={popItem}>
          {TYPE_LABEL[t]}
        </button>
      ))}
    </Popover>
  );
}

export function SceneFields({ scene, onChange, isStatic, voiced, assets }: { scene: Scene; onChange: (s: Partial<Scene>) => void; isStatic: boolean; voiced: boolean; assets: string[] }) {
  const t = scene.type;
  const textWords = words(scene.text);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 @xl:grid-cols-2">
        <Field label="Scene type">
          <Select value={t} onChange={(e) => onChange(changeSceneType(scene, e.target.value as Scene["type"]))}>
            {(Object.keys(TYPE_LABEL) as Scene["type"][]).map((k) => (
              <option key={k} value={k}>
                {TYPE_LABEL[k]}
              </option>
            ))}
          </Select>
        </Field>
        {t !== "media" && (
          <Field label="Background">
            <Select value={scene.bg || ""} onChange={(e) => onChange({ bg: (e.target.value || undefined) as Scene["bg"] })}>
              <option value="">Automatic</option>
              <option value="primary">Primary</option>
              <option value="secondary">Secondary</option>
              <option value="accent">Accent</option>
              <option value="bg">Light background</option>
            </Select>
          </Field>
        )}
      </div>
      {t === "point" && (
        <Field label="Kicker" hint="Small label above, e.g. 01 or a step number">
          <Input value={scene.kicker || ""} onChange={(e) => onChange({ kicker: e.target.value })} />
        </Field>
      )}
      {t === "stat" && (
        <Field label="Number">
          <Input value={scene.value || ""} onChange={(e) => onChange({ value: e.target.value })} placeholder="4.9★, 48h, 10K+" />
        </Field>
      )}
      {t === "media" && (
        <div className="grid gap-4 @xl:grid-cols-[1fr_120px]">
          <Field label="Photo or video" hint={assets.length ? "Upload more under Media below" : "Upload under Media below"}>
            <Select value={scene.src || ""} onChange={(e) => onChange({ src: e.target.value })}>
              <option value="">Choose a file…</option>
              {assets.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </Select>
          </Field>
          {/\.(mp4|mov|webm)$/i.test(scene.src || "") && (
            <Field label="Start at (s)">
              <Input type="number" min={0} step={0.1} value={scene.trim ?? ""} onChange={(e) => onChange({ trim: e.target.value ? Number(e.target.value) : undefined })} />
            </Field>
          )}
        </div>
      )}
      <Field label={t === "media" ? "Text over the image" : "On-screen text"} hint={<span className={cx(!isStatic && textWords > 7 && "text-danger")}>{textWords} {textWords === 1 ? "word" : "words"}{!isStatic && ", keep video text to 7 or fewer"}. Wrap a word in *asterisks* to colour it.</span>}>
        <Textarea rows={2} value={scene.text || ""} onChange={(e) => onChange({ text: e.target.value })} />
      </Field>
      {t === "list" && (
        <Field label="Items" hint="One per line">
          <Textarea rows={4} value={(scene.items || []).join("\n")} onChange={(e) => onChange({ items: e.target.value.split("\n") })} />
        </Field>
      )}
      {t === "quote" && (
        <Field label="Who said it">
          <Input value={scene.author || ""} onChange={(e) => onChange({ author: e.target.value })} />
        </Field>
      )}
      {t !== "list" && t !== "quote" && (
        <Field label="Supporting line">
          <Input value={scene.sub || ""} onChange={(e) => onChange({ sub: e.target.value })} />
        </Field>
      )}
      {t === "cta" && (
        <Field label="Button">
          <Input value={scene.button || ""} onChange={(e) => onChange({ button: e.target.value })} placeholder="Shop now" />
        </Field>
      )}
      {!isStatic && (
        <Field label="Voiceover line" hint={`${count(words(scene.say), "word")}, about ${speakingSeconds(scene.say).toFixed(1)}s spoken. Scenes cut on the first word of this line.`}>
          <Textarea rows={3} value={scene.say || ""} onChange={(e) => onChange({ say: e.target.value })} />
        </Field>
      )}
      {!isStatic && !voiced && (
        <Field label="Length in seconds" hint="Until there's a voiceover, which sets it instead">
          <Input type="number" min={0.5} step={0.5} value={scene.duration ?? 3} onChange={(e) => onChange({ duration: Number(e.target.value) })} className="w-32" />
        </Field>
      )}
    </div>
  );
}
