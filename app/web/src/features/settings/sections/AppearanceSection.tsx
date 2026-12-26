import { Check, Laptop, Moon, Sun } from "lucide-react";
import { type ThemePref, useTheme } from "@/shared/theme";
import { cx } from "@/shared/ui/ui";
import { Section } from "../controls";

export function AppearanceSection() {
  const [pref, setPref] = useTheme();
  const opts: { id: ThemePref; label: string; icon: typeof Sun }[] = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "Match system", icon: Laptop },
  ];
  return (
    <Section title="Theme">
      <div role="radiogroup" aria-label="Theme" className="grid gap-4 @xl:grid-cols-3">
        {opts.map((o) => {
          const on = pref === o.id;
          return (
            <button key={o.id} role="radio" aria-checked={on} onClick={() => setPref(o.id)} className="group text-left">
              <div className={cx("overflow-hidden rounded-xl border transition-[border-color,box-shadow] duration-150", on ? "border-ink shadow-[0_0_0_1px_var(--color-ink)]" : "border-line-soft group-hover:border-ink-3/50")}>
                {o.id === "system" ? (
                  <div className="flex">
                    <Mini dark={false} half />
                    <Mini dark half />
                  </div>
                ) : (
                  <Mini dark={o.id === "dark"} />
                )}
              </div>
              <span className="mt-2 flex items-center gap-2 text-body">
                <o.icon className="size-4 text-ink-2" strokeWidth={1.5} />
                {o.label}
                {on && <Check className="ml-auto size-4 text-cobalt" />}
              </span>
            </button>
          );
        })}
      </div>
    </Section>
  );
}
/** A tiny drawing of the studio in light or dark */
export function Mini({ dark, half }: { dark: boolean; half?: boolean }) {
  const c = dark ? { sheet: "#17181a", rail: "#0e0f10", line: "#2e2f32", ink: "#ececed" } : { sheet: "#ffffff", rail: "#17181b", line: "#dfe1e4", ink: "#17191c" };
  return (
    <div className={cx("flex h-28 overflow-hidden", half ? "w-1/2" : "w-full")} style={{ background: c.sheet }}>
      <div className="flex w-6 flex-none flex-col items-center gap-1.5 py-2" style={{ background: c.rail }}>
        <span className="size-3 rounded-sm bg-[#3b5bf5]" />
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-1 w-2.5 rounded-sm bg-white/25" />
        ))}
        <span className="mt-auto size-2.5 rounded-full border-[1.5px] border-[#f5c518]" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-3">
        <span className="h-2 w-2/5 rounded-sm" style={{ background: c.ink }} />
        <span className="h-4 rounded border" style={{ borderColor: c.line }} />
        <div className="flex flex-1 items-end gap-1.5">
          <span className="h-full w-5 rounded-[2px] bg-[#3b2416]" />
          <span className="h-4/5 w-6 rounded-[2px] bg-[#c0621e]" />
          {!half && <span className="h-3/5 w-10 rounded-[2px] bg-[#1f3a4a]" />}
        </div>
      </div>
    </div>
  );
}
