import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, X } from "lucide-react";
import { useMeta } from "@/shared/api/queries";
import type { BrandSummary } from "@/shared/api/types";
import { Disc } from "@/features/agents";
import { askAgent, useWho } from "@/features/agents/api";
import { BrandPicker, useStudioBrand } from "@/features/brands";
import { ContactSheet } from "@/features/projects";
import { useSettings } from "@/features/settings/api";
import { useRun } from "@/shared/hooks/useRun";
import { FormatMark } from "@/shared/ui/FormatMark";
import { Popover, popItem } from "@/shared/ui/Popover";
import { Button, IconButton, Input, SearchField, Segmented, Select } from "@/shared/ui/ui";
import { useTemplates, type Template } from "./api";
import { FormatTiles } from "./FormatTiles";
import { FORMATS, SIZES, findTemplates, ideaPrompt, isIdea, matchFormats, matchSizes, mixTemplates, sizeOk } from "./model";
import { TemplateDialog } from "./TemplateDialog";
import { TemplateTile } from "./TemplateTile";
import { useCreate } from "./useCreate";

/** What Create starts with. `publishAt` puts the new design on the posting plan */
export type CreateStart = { query?: string; brand?: string; publishAt?: string };

/** One screen for starting anything: pick a format and it opens, or type to find a template or have it written */
export function CreateDialog({ open, onClose, start }: { open: boolean; onClose: () => void; start?: CreateStart }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !ref.current?.open) {
      ref.current?.showModal();
      // Ready to type, but without calling up a phone's keyboard
      if (matchMedia("(pointer: fine)").matches) ref.current?.querySelector("input")?.focus();
    }
    if (!open && ref.current?.open) ref.current.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label="Create"
      className="m-auto h-[min(820px,calc(100dvh-32px))] w-[min(1040px,calc(100%-24px))] overflow-hidden rounded-panel bg-surface p-0 text-ink shadow-float backdrop:bg-[rgb(18_20_31/0.55)]"
    >
      {open && <Create start={start || {}} onClose={onClose} />}
    </dialog>
  );
}

function Create({ start, onClose }: { start: CreateStart; onClose: () => void }) {
  const { brands, brand: current } = useStudioBrand();
  const [slug, setSlug] = useState(start.brand || "");
  const brand = brands?.find((b) => b.slug === slug) || current;
  const { data: meta } = useMeta();
  const { data: settings } = useSettings({ staleTime: 60_000 });
  const { data } = useTemplates();
  const [engine, setEngine] = useState("");
  const [q, setQ] = useState(start.query || "");
  const [look, setLook] = useState<Template | null>(null);
  const creating = useCreate();
  const { create, making } = creating;
  const { publishAt } = start;

  const make = async (d: Parameters<typeof create>[0]) => (await create({ brand: brand?.slug, publishAt, engine: engine || undefined, ...d })) && onClose();
  const templates = data?.templates || [];
  const formats = matchFormats(q);
  const found = findTemplates(templates, { q });
  const sizes = matchSizes(q);

  return (
    <div className="flex h-full flex-col">
      <header className="flex flex-none flex-wrap items-center gap-3 px-5 pt-5 pb-4 md:px-7">
        <h2 className="text-section">{publishAt ? `Create for ${new Date(`${publishAt.slice(0, 10)}T00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}` : "Create"}</h2>
        <span className="ml-auto flex min-w-0 items-center gap-2">
          {brand && <BrandPicker value={brand.slug} onPick={setSlug} label={`For ${brand.name}. Change brand`} />}
          <IconButton label="Close" onClick={onClose}><X /></IconButton>
        </span>
        <SearchField value={q} onChange={setQ} placeholder="Find a format or template, or say what you need" className="w-full h-12 [&_input]:text-ui" />
      </header>
      {!brand ? (
        <p className="px-7 text-body text-ink-2">{brands && <>Everything is styled from a brand, so <Link to="/brands?new=website" onClick={onClose} className="text-cobalt underline">add yours first</Link></>}</p>
      ) : (
        <div className="@container min-h-0 flex-1 space-y-9 overflow-y-auto overscroll-contain px-5 pt-1 pb-7 md:px-7">
          {!q.trim() ? (
            <>
              <FormatTiles making={making} onPick={(format) => make({ format })} />
              <CustomSize busy={making === "custom"} onMake={(format, size, name) => make({ format, size, name })} />
              {templates.length > 0 && (
                <section>
                  <div className="mb-4 flex items-baseline justify-between gap-3">
                    <h3 className="text-ui">Start from a template</h3>
                    <Link to="/templates" onClick={onClose} className="flex items-center gap-1 text-body font-medium text-cobalt hover:underline">All templates <ArrowRight className="size-4" /></Link>
                  </div>
                  <ContactSheet>{mixTemplates(templates, 10).map((t) => <TemplateTile key={t.id} t={t} brand={brand} onPick={() => setLook(t)} />)}</ContactSheet>
                </section>
              )}
            </>
          ) : (
            <>
              {(isIdea(q) || !(formats.length || found.length || sizes.length)) && <WriteIt idea={q} brand={brand} making={making} onMake={(format) => make({ format, topic: q, name: q.trim().slice(0, 48) })} onDone={onClose} />}
              {formats.length > 0 && <FormatTiles formats={formats} making={making} onPick={(format) => make({ format })} />}
              {sizes.length > 0 && (
                <section>
                  <h3 className="mb-3 text-ui">Sizes</h3>
                  <div className="flex flex-wrap gap-2">
                    {sizes.map((s) => (
                      <Button key={s.name} disabled={!!making} onClick={() => make({ format: "post", size: s, name: s.name })}>
                        {s.name} <span className="font-normal text-ink-3 tabular-nums">{s.w} × {s.h}</span>
                      </Button>
                    ))}
                  </div>
                </section>
              )}
              {found.length > 0 && (
                <section>
                  <h3 className="mb-4 text-ui">Templates</h3>
                  <ContactSheet>{found.map((t) => <TemplateTile key={t.id} t={t} brand={brand} onPick={() => setLook(t)} />)}</ContactSheet>
                </section>
              )}
            </>
          )}
          {settings && meta && (
            <label className="flex items-center gap-2 text-caption text-ink-3">
              Videos are made with
              <Select value={engine || settings.studio.engine} onChange={(e) => setEngine(e.target.value)} className="h-8 w-auto !border-transparent !bg-transparent font-medium !text-ink-2 text-caption">
                <option value="hyperframes">HyperFrames</option>
                <option value="remotion" disabled={!meta.remotionInstalled}>Remotion{meta.remotionInstalled ? "" : ", not installed"}</option>
              </Select>
            </label>
          )}
          <TemplateDialog t={look} brand={brand} creating={creating} publishAt={publishAt} onClose={() => setLook(null)} onDone={onClose} />
        </div>
      )}
    </div>
  );
}

/** What was typed reads like an idea: the agent can write it in a format, or choose the formats itself */
function WriteIt({ idea, brand, making, onMake, onDone }: { idea: string; brand: BrandSummary; making: string; onMake: (format: string) => void; onDone: () => void }) {
  const who = useWho();
  const { run } = useRun();
  return (
    <section className="rounded-panel bg-signal-soft p-5">
      <h3 className="flex items-center gap-2 text-ui"><Disc className="size-4" />Have {who} make it</h3>
      <p className="mt-1 mb-4 line-clamp-2 text-body text-ink-2">“{idea.trim()}”, written for {brand.name}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" disabled={!!making} onClick={() => (onDone(), run(() => askAgent({ text: idea, prompt: ideaPrompt(idea), about: { brand: brand.slug, label: brand.name } })))}>
          Let {who} pick the formats
        </Button>
        {FORMATS.slice(0, 5).map((f) => (
          <Button key={f.id} className="!bg-raised hover:!bg-raised/70" busy={making === f.id} disabled={!!making} icon={<FormatMark format={f.id} className="size-4" />} onClick={() => onMake(f.id)}>{f.name}</Button>
        ))}
      </div>
    </section>
  );
}

/** Any other canvas, in one line */
function CustomSize({ busy, onMake }: { busy: boolean; onMake: (format: string, size: { w: number; h: number }, name: string) => void }) {
  const [w, setW] = useState("1200");
  const [h, setH] = useState("628");
  const [kind, setKind] = useState<"post" | "reel">("post");
  const ok = sizeOk(+w) && sizeOk(+h);
  const side = (label: string, value: string, set: (v: string) => void) => (
    <label className="flex items-center gap-2 text-caption text-ink-2">
      {label}
      <Input inputMode="numeric" value={value} onChange={(e) => set(e.target.value.replace(/\D/g, "").slice(0, 4))} aria-invalid={!sizeOk(+value)} className="w-[76px] tabular-nums" />
    </label>
  );
  return (
    <form onSubmit={(e) => (e.preventDefault(), ok && onMake(kind, { w: +w, h: +h }, SIZES.find((s) => s.w === +w && s.h === +h)?.name || `${w} by ${h}`))} className="flex flex-wrap items-center gap-x-3 gap-y-3 rounded-xl bg-ground px-4 py-3">
      <span className="mr-1 text-body font-semibold">Custom size</span>
      {side("Width", w, setW)}
      {side("Height", h, setH)}
      <Popover label="Common sizes" className="w-[260px]" triggerClass="h-10 rounded-lg px-3 text-body font-medium text-cobalt transition-colors duration-150 hover:bg-hover" trigger="Common sizes">
        {SIZES.map((s) => (
          <button key={s.name} type="button" className={popItem} onClick={() => (setW(String(s.w)), setH(String(s.h)))}>
            <span className="flex-1">{s.name}</span>
            <span className="text-caption text-ink-3 tabular-nums">{s.w} × {s.h}</span>
          </button>
        ))}
      </Popover>
      <span className="ml-auto flex items-center gap-3">
        <Segmented label="Kind" value={kind} onChange={setKind} options={[{ id: "post", label: "Image" }, { id: "reel", label: "Video" }]} />
        <Button type="submit" busy={busy} disabled={!ok} title={ok ? undefined : "Both sides need to be between 200 and 4096 pixels"}>Create</Button>
      </span>
    </form>
  );
}
