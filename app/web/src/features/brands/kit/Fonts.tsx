import { useEffect, useMemo, useState } from "react";
import { Field, Input, Segmented, Select, Textarea } from "@/shared/ui/ui";
import { useBrandStarters, type BrandResp } from "../api";
import { fontNames } from "../model";
import { LookPreview } from "./LookPreview";
import type { Edit } from "./types";

const ENERGY = [
  { id: "calm", label: "Calm" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
];

export function FontsSection({ draft, set, data, logo, logoOnDark }: Edit & { data: BrandResp; logo?: string; logoOnDark?: string }) {
  const { data: starters } = useBrandStarters();
  const names = useMemo(() => fontNames(starters?.starters || []), [starters]);
  const f = draft.visual?.fonts || {};
  const onSite = data.site?.fonts ? [...new Set([...data.site.fonts.google, ...data.site.fonts.cssFamilies.map((x) => x.family)])].slice(0, 6) : [];
  return (
    <div className="grid gap-x-12 gap-y-10 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-10">
        <section>
          <h2 className="mb-4 text-section">Type</h2>
          <datalist id="font-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
          <div className="space-y-6">
            {(["display", "body"] as const).map((role) => (
              <div key={role} className="grid grid-cols-[minmax(0,1fr)_120px] gap-3">
                <Field label={role === "display" ? "Headlines" : "Everything else"}>
                  <FamilyInput value={f[role]?.family || ""} names={names} onPick={(family) => set(`visual.fonts.${role}`, { ...f[role], family, google: true })} />
                </Field>
                <Field label="Weight">
                  <Select value={f[role]?.weight || (role === "display" ? 700 : 400)} onChange={(e) => set(`visual.fonts.${role}`, { ...f[role], weight: Number(e.target.value) })}>
                    {[300, 400, 500, 600, 700, 800, 900].map((w) => <option key={w}>{w}</option>)}
                  </Select>
                </Field>
                <p className={role === "display" ? "col-span-2 line-clamp-2 text-[34px] leading-[1.1]" : "col-span-2 line-clamp-3 text-ui"} style={{ fontFamily: `"${f[role]?.family}", system-ui`, fontWeight: f[role]?.weight }}>
                  <bdi>{role === "display" ? draft.tagline || draft.name : draft.voice?.examples?.[0] || "The quick brown fox jumps over the lazy dog"}</bdi>
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-caption text-ink-3">Any Google Fonts family works.{onSite.length > 0 && ` Your website uses ${onSite.join(", ")}`}</p>
        </section>
        <section>
          <h2 className="mb-4 text-section">Motion and pictures</h2>
          <div className="space-y-5">
            <div>
              <p className="mb-1.5 text-caption font-semibold">Energy</p>
              <Segmented label="Energy" value={draft.visual?.motion?.energy || "medium"} onChange={(e) => set("visual.motion.energy", e)} options={ENERGY} />
              <p className="mt-1.5 text-meta text-ink-3">How fast and far things move in videos</p>
            </div>
            <Field label={`Rounded corners, ${draft.visual?.radius ?? 24} px`}>
              <input type="range" min={0} max={80} value={draft.visual?.radius ?? 24} onChange={(e) => set("visual.radius", Number(e.target.value))} className="block w-full max-w-[320px] accent-cobalt" />
            </Field>
            <Field label="Photo style" hint="Followed when your agent picks or describes pictures">
              <Textarea rows={3} value={draft.visual?.imagery || ""} onChange={(e) => set("visual.imagery", e.target.value)} />
            </Field>
          </div>
        </section>
      </div>
      <div className="min-w-0 @4xl:sticky @4xl:top-6 @4xl:self-start"><LookPreview draft={draft} logo={logo} logoOnDark={logoOnDark} /></div>
    </div>
  );
}

/** Takes a family once it's a known one or you're done typing, not every letter on the way there */
function FamilyInput({ value, names, onPick }: { value: string; names: string[]; onPick: (family: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const take = (t: string) => t.trim() && t.trim() !== value && onPick(t.trim());
  return (
    <Input
      list="font-names"
      value={text}
      onChange={(e) => (setText(e.target.value), names.includes(e.target.value) && take(e.target.value))}
      onBlur={() => (text.trim() ? take(text) : setText(value))}
      onKeyDown={(e) => e.key === "Enter" && take(text)}
    />
  );
}
