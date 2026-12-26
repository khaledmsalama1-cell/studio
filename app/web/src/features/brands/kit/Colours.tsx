import { useEffect, useState } from "react";
import { useShell } from "@/app/Layout";
import { Button, Input, cx } from "@/shared/ui/ui";
import type { BrandResp } from "../api";
import { contrastRatio, readable } from "../model";
import { LookPreview } from "./LookPreview";
import type { Edit } from "./types";

const ROLES = [
  ["primary", "Main colour, behind hooks and endings"],
  ["secondary", "Text on primary"],
  ["accent", "Highlights, marked words, buttons"],
  ["background", "Behind light scenes"],
  ["ink", "Text on background"],
  ["muted", "Quiet details"],
] as const;
type Role = (typeof ROLES)[number][0];
// What's written on what: [name, text, ground, least contrast]
const PAIRS: [string, Role, Role, number][] = [
  ["Text on background", "ink", "background", 4.5],
  ["Text on primary", "secondary", "primary", 4.5],
  ["Accent on background", "accent", "background", 3],
  ["Accent on primary", "accent", "primary", 3],
];

export function ColorsSection({ draft, set, data, logo, logoOnDark }: Edit & { data: BrandResp; logo?: string; logoOnDark?: string }) {
  const { say } = useShell();
  const c = draft.visual?.colors || {};
  const [role, setRole] = useState<Role>("primary");
  const found = data.site?.colors ? [...data.site.colors.brandCandidates, ...data.site.colors.neutrals.slice(0, 4)] : [];
  const change = (r: Role, hex: string) => set(`visual.colors.${r}`, hex);
  return (
    <div className="grid gap-x-12 gap-y-10 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div>
        <h2 className="mb-3 text-section">Palette</h2>
        <ul className="-mx-3">
          {ROLES.map(([k, hint]) => <ColorRow key={k} label={k} hint={hint} value={c[k] || "#000000"} on={!!found.length && role === k} onFocus={() => setRole(k)} onChange={(v) => change(k, v)} />)}
        </ul>
        {found.length > 0 && (
          <div className="mt-6">
            <p className="mb-2.5 text-caption text-ink-2">From {new URL(data.site!.source).hostname}. Click one to make it the {role}</p>
            <div className="flex flex-wrap gap-2">
              {found.map((x) => (
                <button key={x.hex} title={`${x.hex} as ${role}`} aria-label={`${x.hex} as ${role}`} onClick={() => change(role, x.hex.toUpperCase())} className="size-9 rounded-lg ring-1 ring-line ring-inset transition-transform duration-150 hover:scale-110 active:scale-95" style={{ background: x.hex }} />
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="min-w-0 @4xl:sticky @4xl:top-6 @4xl:self-start">
        <LookPreview draft={draft} logo={logo} logoOnDark={logoOnDark} />
        <h2 className="mt-8 mb-3 text-ui">Can it be read?</h2>
        <ul className="grid grid-cols-1 gap-x-6 gap-y-1 @xl:grid-cols-2">
          {PAIRS.map(([label, fg, bg, min]) => {
            const r = contrastRatio(c[fg], c[bg]);
            const fine = r != null && r >= min;
            return (
              <li key={label} className="flex min-h-12 items-center gap-3">
                <span aria-hidden className="flex size-9 flex-none items-center justify-center rounded-lg text-body font-semibold ring-1 ring-line-soft ring-inset" style={{ background: c[bg], color: c[fg] }}>Aa</span>
                <span className="min-w-0 flex-1 text-caption">
                  <span className="block font-medium">{label}</span>
                  <span className={cx("tabular-nums", fine ? "text-ink-3" : "text-danger")}>{r ? `${r.toFixed(1)} to 1` : "Not set"}{!fine && `, needs ${min}`}</span>
                </span>
                {!fine && r != null && (
                  <Button size="sm" onClick={() => (change(fg, readable(c[fg], c[bg], min)), say({ text: `${fg[0].toUpperCase() + fg.slice(1)} adjusted so it can be read`, action: { label: "Undo", run: () => change(fg, c[fg]) } }))}>Fix</Button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function ColorRow({ label, hint, value, on, onFocus, onChange }: { label: string; hint: string; value: string; on: boolean; onFocus: () => void; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <li onFocus={onFocus} onClick={onFocus} className={cx("flex items-center gap-3.5 rounded-xl px-3 py-2 transition-colors duration-150", on ? "bg-ground" : "hover:bg-ground/60")}>
      <label className="relative size-12 flex-none cursor-pointer overflow-hidden rounded-lg ring-1 ring-line ring-inset focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cobalt" style={{ background: value }}>
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute inset-0 size-full cursor-pointer opacity-0" aria-label={`${label} colour`} />
      </label>
      <div className="min-w-0 flex-1">
        <div className="text-body font-semibold capitalize">{label}</div>
        <div className="text-caption text-ink-3">{hint}</div>
      </div>
      <Input
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (/^#[0-9a-f]{6}$/i.test(e.target.value)) onChange(e.target.value.toUpperCase());
        }}
        onBlur={() => setText(value)}
        className="h-10 w-[104px] tabular-nums"
        aria-label={`${label} hex`}
      />
    </li>
  );
}
