import { Plus, Trash2 } from "lucide-react";
import { PLATFORM_LABEL } from "@/features/research";
import { Button, Field, Input, Textarea } from "@/shared/ui/ui";
import { Section } from "./Section";
import { Lines } from "./Lines";
import type { Edit } from "./types";

export function NameFields({ draft, set }: Edit) {
  return (
    <Section title="Name and basics">
      <div className="grid gap-4 @xl:grid-cols-2">
        <Field label="Brand name">
          <Input value={draft.name || ""} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="Website">
          <Input value={draft.website || ""} onChange={(e) => set("website", e.target.value)} />
        </Field>
        <Field label="Tagline" className="@xl:col-span-2">
          <Input value={draft.tagline || ""} onChange={(e) => set("tagline", e.target.value)} />
        </Field>
        <Field label="Language" hint="Used for voiceover and captions, e.g. en, ar, es">
          <Input value={draft.language || ""} onChange={(e) => set("language", e.target.value)} />
        </Field>
      </div>
    </Section>
  );
}

export function Audience({ draft, set }: Edit) {
  const e = draft.essence || {};
  const listOf = (key: string) => (draft[key] || []) as any[];
  const update = (key: string, i: number, patch: object) => set(key, listOf(key).map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const remove = (key: string, i: number) => set(key, listOf(key).filter((_, j) => j !== i));
  return (
    <div className="grid gap-x-12 gap-y-12 @3xl:grid-cols-2">
      <Section title="Essence" className="@3xl:col-span-2">
        <div className="grid gap-4 @2xl:grid-cols-2">
          <Field label="Mission">
            <Textarea rows={2} value={e.mission || ""} onChange={(x) => set("essence.mission", x.target.value)} />
          </Field>
          <Field label="Positioning" hint="For [audience] who [need], [brand] is the [category] that [benefit], unlike [alternative]">
            <Textarea rows={2} value={e.positioning || ""} onChange={(x) => set("essence.positioning", x.target.value)} />
          </Field>
          <Field label="Values">
            <Lines rows={3} value={e.values} onChange={(x) => set("essence.values", x)} />
          </Field>
          <Field label="Personality">
            <Lines rows={3} value={e.personality} onChange={(x) => set("essence.personality", x)} />
          </Field>
        </div>
      </Section>

      <Section title="Who it's for" actions={<Button size="sm" variant="ghost" icon={<Plus className="size-4" />} onClick={() => set("audience", [...listOf("audience"), { name: "New persona", pains: [], desires: [] }])}>Add persona</Button>}>
        <div className="space-y-5">
          {listOf("audience").map((p, i) => (
            <div key={i} className="space-y-3 border-b border-line-soft pb-5 last:border-0 last:pb-0">
              <div className="flex gap-2">
                <Input value={p.name || ""} onChange={(x) => update("audience", i, { name: x.target.value })} className="font-medium" />
                <Button variant="ghost" onClick={() => remove("audience", i)} icon={<Trash2 className="size-4" />} aria-label="Remove persona" />
              </div>
              <Textarea rows={2} value={p.description || ""} placeholder="Who they are" onChange={(x) => update("audience", i, { description: x.target.value })} />
              <div className="grid gap-3 @xl:grid-cols-2">
                <Field label="Pains">
                  <Lines rows={3} value={p.pains} onChange={(x) => update("audience", i, { pains: x })} />
                </Field>
                <Field label="Wants">
                  <Lines rows={3} value={p.desires} onChange={(x) => update("audience", i, { desires: x })} />
                </Field>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Products" actions={<Button size="sm" variant="ghost" icon={<Plus className="size-4" />} onClick={() => set("products", [...listOf("products"), { name: "New product", benefits: [], proof: [] }])}>Add product</Button>}>
        <div className="space-y-5">
          {listOf("products").map((p, i) => (
            <div key={i} className="space-y-3 border-b border-line-soft pb-5 last:border-0 last:pb-0">
              <div className="flex gap-2">
                <Input value={p.name || ""} onChange={(x) => update("products", i, { name: x.target.value })} className="font-medium" />
                <Input value={p.price || ""} placeholder="Price" onChange={(x) => update("products", i, { price: x.target.value })} className="w-32" />
                <Button variant="ghost" onClick={() => remove("products", i)} icon={<Trash2 className="size-4" />} aria-label="Remove product" />
              </div>
              <Textarea rows={2} value={p.description || ""} placeholder="What it is" onChange={(x) => update("products", i, { description: x.target.value })} />
              <div className="grid gap-3 @xl:grid-cols-2">
                <Field label="Benefits">
                  <Lines rows={3} value={p.benefits} onChange={(x) => update("products", i, { benefits: x })} />
                </Field>
                <Field label="Proof" hint="Reviews, stats and awards. Only real ones">
                  <Lines rows={3} value={p.proof} onChange={(x) => update("products", i, { proof: x })} />
                </Field>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Content pillars" actions={<Button size="sm" variant="ghost" icon={<Plus className="size-4" />} onClick={() => set("content_pillars", [...listOf("content_pillars"), { name: "", description: "" }])}>Add pillar</Button>}>
        <div className="space-y-3">
          {listOf("content_pillars").map((p, i) => (
            <div key={i} className="flex gap-2">
              <Input value={p.name || ""} placeholder="Name" onChange={(x) => update("content_pillars", i, { name: x.target.value })} className="w-44 font-medium" />
              <Input value={p.description || ""} placeholder="What it covers" onChange={(x) => update("content_pillars", i, { description: x.target.value })} />
              <Button variant="ghost" onClick={() => remove("content_pillars", i)} icon={<Trash2 className="size-4" />} aria-label="Remove pillar" />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Calls to action, hashtags and accounts">
        <div className="space-y-4">
          <Field label="CTAs" hint="The first one is used by default in new projects">
            <Lines rows={3} value={draft.ctas} onChange={(x) => set("ctas", x)} />
          </Field>
          <div className="grid gap-4 @xl:grid-cols-2">
            <Field label="Always-use hashtags">
              <Lines rows={3} value={draft.hashtags?.core} onChange={(x) => set("hashtags", { ...draft.hashtags, core: x })} />
            </Field>
            <Field label="Rotating hashtags">
              <Lines rows={3} value={draft.hashtags?.rotating} onChange={(x) => set("hashtags", { ...draft.hashtags, rotating: x })} />
            </Field>
          </div>
          <div className="grid gap-3 @xl:grid-cols-2">
            {["instagram", "tiktok", "youtube", "linkedin", "facebook"].map((p) => (
              <Field key={p} label={PLATFORM_LABEL[p] || p}>
                <Input value={draft.platforms?.[p]?.handle || ""} placeholder="@handle" onChange={(x) => set(`platforms.${p}`, { ...draft.platforms?.[p], handle: x.target.value })} />
              </Field>
            ))}
          </div>
        </div>
      </Section>
    </div>
  );
}
