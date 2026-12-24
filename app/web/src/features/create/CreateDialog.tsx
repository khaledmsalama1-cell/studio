import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Clapperboard, ExternalLink, Film, Images, LayoutGrid, LayoutTemplate, MessageSquareText, Ruler, Smartphone, X } from "lucide-react";
import type { BrandSummary, Meta, Scene } from "@/shared/api/types";
import { useRun } from "@/shared/hooks/useRun";
import { SceneFrame, Stage } from "@/shared/scene/ScenePreview";
import { Button, Chip, ErrorNote, Field, Input, LinkButton, SearchField, Select, Textarea, cx, navItem, statusLabel } from "@/shared/ui/ui";
import { ScrollRow } from "@/shared/ui/ScrollRow";
import { Disc } from "@/features/agents";
import { askAgent, useWho } from "@/features/agents/api";
import { createProject } from "@/features/projects/api";
import { useBrands } from "@/features/brands/api";
import { useMeta } from "@/shared/api/queries";
import { useSettings } from "@/features/settings/api";
import { useTemplates } from "./api";
import type { Template } from "./api";
import { ENTRIES, FORMAT_NAME, groupTemplates, ideaPrompt, matchEntries, matchTemplates, toEntry, type Cat, type Entry } from "./model";

// ---------------------------------------------------------------- catalogue
const CATS: { id: Cat; label: string; icon: ReactNode }[] = [
  { id: "for-you", label: "For you", icon: <LayoutGrid /> },
  { id: "templates", label: "Templates", icon: <LayoutTemplate /> },
  { id: "short", label: "Short videos", icon: <Smartphone /> },
  { id: "social", label: "Social posts", icon: <Images /> },
  { id: "stories", label: "Stories", icon: <Clapperboard /> },
  { id: "long", label: "Long videos", icon: <Film /> },
  { id: "custom", label: "Custom size", icon: <Ruler /> },
  { id: "idea", label: "Start from an idea", icon: <MessageSquareText /> },
];

// ---------------------------------------------------------------- dialog
/** Where Create opens, and what the new project starts with. `publishAt` puts it on the posting plan */
export type CreateStart = { cat?: Cat; entry?: string; query?: string; brand?: string; publishAt?: string };

export function CreateDialog({ open, onClose, start }: { open: boolean; onClose: () => void; start?: CreateStart }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { data: meta } = useMeta();
  const { data: brands } = useBrands();
  const [brandSlug, setBrandSlug] = useState("");
  const [cat, setCat] = useState<Cat>("for-you");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Entry | null>(null);
  const [custom, setCustom] = useState({ w: 1080, h: 1350, kind: "post" });
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // Open where the caller pointed: a brand, a format's details, a category, or a search
      if (start?.brand) setBrandSlug(start.brand);
      setPicked(ENTRIES.find((e) => e.id === start?.entry) || null);
      setQuery(start?.query || "");
      setCat(start?.cat || "for-you");
      if (!start?.entry) setTimeout(() => search.current?.focus(), 30);
    }
    if (!open && d.open) d.close();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    if (!brandSlug && brands?.length) setBrandSlug(brands[0].slug);
  }, [brands, brandSlug]);

  const brand = brands?.find((b) => b.slug === brandSlug) || brands?.[0];
  const presets = Object.fromEntries((meta?.formats || []).map((f) => [f.id, f]));
  const q = query.trim().toLowerCase();
  const { data: tplData } = useTemplates({ enabled: open });
  const templates = tplData?.templates || [];
  const tplHits = matchTemplates(templates, q);
  const list = matchEntries(q, cat);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label="Create a project"
      className="m-auto h-[min(860px,calc(100vh-32px))] w-[min(1240px,calc(100%-32px))] overflow-hidden rounded-[20px] border border-line-soft bg-surface p-0 text-ink shadow-float backdrop:bg-black/50"
    >
      {open && (
        <div className="flex h-full flex-col">
          {/* Header: title + one search field that also accepts a free-form idea */}
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-line-soft px-6 py-5 md:px-8">
            <h2 className="text-section max-md:flex-1">Create</h2>
            <SearchField ref={search} value={query} onChange={(v) => (setQuery(v), setPicked(null))} placeholder="What do you want to make?" className="min-w-[240px] flex-1 max-md:order-1 max-md:basis-full" />
            {!!brands?.length && (
              <label className="flex items-center gap-2 text-caption text-ink-2 max-md:order-1">
                Styled for
                <Select value={brandSlug} onChange={(e) => setBrandSlug(e.target.value)} className="h-9 w-48 text-caption">
                  {brands.map((b) => (
                    <option key={b.slug} value={b.slug}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </label>
            )}
            <button onClick={onClose} className="rounded-md p-1.5 text-ink-3 transition-colors duration-150 hover:bg-hover hover:text-ink" aria-label="Close">
              <X className="size-5" />
            </button>
          </div>

          <div className="flex min-h-0 flex-1">
            <nav aria-label="Categories" className="flex w-14 flex-none flex-col gap-0.5 overflow-y-auto border-r border-line-soft p-2 md:w-[240px] md:p-4">
              {CATS.map((c) => (
                <button
                  key={c.id}
                  title={c.label}
                  onClick={() => (setCat(c.id), setQuery(""), setPicked(null))}
                  className={cx(navItem(cat === c.id && !q), "max-md:justify-center max-md:px-0")}
                >
                  {c.icon}
                  <span className="max-md:sr-only">{c.label}</span>
                </button>
              ))}
            </nav>

            <div className="min-w-0 flex-1 overflow-y-auto px-6 py-6 md:px-8">
              {!brand ? (
                <p className="text-ink-2">{brands ? "Add a brand first. Every project is styled from one." : "Loading…"}</p>
              ) : picked ? (
                <Details entry={picked} brand={brand} brands={brands || []} setBrand={setBrandSlug} preset={presets[picked.preset]} custom={picked.id === "custom" ? custom : null} remotion={!!meta?.remotionInstalled} onBack={() => setPicked(null)} onDone={onClose} idea={query} publishAt={start?.publishAt} />
              ) : cat === "custom" && !q ? (
                <CustomSize brand={brand} value={custom} onChange={setCustom} onNext={() => setPicked({ ...ENTRIES.find((e) => e.preset === custom.kind)!, id: "custom", name: `Custom ${custom.w} × ${custom.h}`, preset: custom.kind })} />
              ) : cat === "idea" && !q ? (
                <IdeaStart brand={brand} onDone={onClose} />
              ) : cat === "templates" && !q ? (
                <TemplatesView templates={templates} error={tplData?.status.error || null} brand={brand} presets={presets} onPick={setPicked} onDone={onClose} />
              ) : (
                <>
                  <h3 className="mb-4 text-section">{q ? (list.length ? `Results for “${query}”` : "No ready-made format for that") : CATS.find((c) => c.id === cat)?.label === "For you" ? `Popular for ${brand.name}` : CATS.find((c) => c.id === cat)?.label}</h3>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-x-5 gap-y-7">
                    {list.map((e) => (
                      <Tile key={e.id} entry={e} brand={brand} preset={presets[e.preset]} onPick={() => setPicked(e)} />
                    ))}
                  </div>
                  {q && tplHits.length > 0 && (
                    <div className="mt-8">
                      <h3 className="mb-4 text-section">Templates</h3>
                      <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-x-5 gap-y-7">
                        {tplHits.map((t) => {
                          const e = toEntry(t);
                          return <Tile key={e.id} entry={e} brand={brand} preset={presets[e.preset]} onPick={() => setPicked(e)} />;
                        })}
                      </div>
                    </div>
                  )}
                  {q && <SizeHits query={q} onPick={(w, h) => (setCustom({ w, h, kind: "post" }), setPicked({ ...ENTRIES.find((e) => e.preset === "post")!, id: "custom", name: `Custom ${w} × ${h}`, note: "Custom size" }))} />}
                  {q && <AskTile query={query} brand={brand} onDone={onClose} />}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

// ---------------------------------------------------------------- tiles: real frames in the brand's identity
export function Thumb({ entry, brand, w, h, height = 150 }: { entry: Entry; brand: BrandSummary; w: number; h: number; height?: number }) {
  const width = Math.round((height * w) / h);
  const scene = entry.sample(brand);
  const isStatic = entry.look === "stack" || entry.look === "flat" || entry.look === "story";
  const frame = (s: Scene, i = 0) => (
    <Stage width={w} height={h}>
      <SceneFrame scene={s} colors={brand.colors} fonts={brand.fonts} width={w} height={h} logo={brand.logo} brandName={brand.name} index={i} total={entry.look === "stack" ? 5 : 1} isStatic={isStatic} captions={false} />
    </Stage>
  );
  const box = { width, height };
  if (entry.look === "stack")
    return (
      <div className="relative" style={{ width: width + 28, height }}>
        <div className="absolute top-3 left-7 overflow-hidden rounded-[6px] opacity-70 shadow-[0_2px_8px_rgb(0_0_0/0.12)]" style={{ width: width - 8, height: height - 12 }}>
          {frame({ type: "point", kicker: "02", text: "The second idea" }, 1)}
        </div>
        <div className="absolute top-0 left-0 overflow-hidden rounded-[6px] shadow-[0_6px_16px_rgb(0_0_0/0.16)]" style={box}>
          {frame(scene)}
        </div>
      </div>
    );
  return (
    <div className={cx("relative overflow-hidden shadow-[0_6px_16px_rgb(0_0_0/0.16)]", entry.look === "phone" || entry.look === "story" ? "rounded-[10px] ring-[3px] ring-[#15171a]" : "rounded-[6px]")} style={box}>
      {frame(scene)}
      {entry.look === "story" && (
        <div className="absolute inset-x-1.5 top-1.5 flex gap-0.5">
          {[1, 0.5, 0.5].map((o, i) => (
            <span key={i} className="h-[2px] flex-1 rounded-full bg-white" style={{ opacity: o }} />
          ))}
        </div>
      )}
      {(entry.look === "phone" || entry.look === "screen") && (
        <span className="absolute right-1.5 bottom-1.5 flex size-5 items-center justify-center rounded-full bg-black/55">
          <span className="ml-[2px] h-0 w-0 border-y-[4px] border-l-[6px] border-y-transparent border-l-white" />
        </span>
      )}
    </div>
  );
}

function Tile({ entry, brand, preset, onPick }: { entry: Entry; brand: BrandSummary; preset?: Meta["formats"][number]; onPick: () => void }) {
  const w = preset?.width || 1080;
  const h = preset?.height || 1920;
  return (
    <button onClick={onPick} className="group flex flex-col self-start text-left">
      <div className="flex h-[210px] items-center justify-center rounded-xl bg-ground transition-[background-color] duration-150 group-hover:bg-hover group-focus-visible:ring-2 group-focus-visible:ring-cobalt">
        <Thumb entry={entry} brand={brand} w={w} h={h} height={w > h ? 104 : 150} />
      </div>
      <div className="mt-2.5 text-body font-medium">{entry.name}</div>
      <div className="text-meta text-ink-3">
        {entry.note} · <span className="whitespace-nowrap tabular-nums">{w} × {h}</span>
      </div>
    </button>
  );
}

function AskTile({ query, brand, onDone }: { query: string; brand: BrandSummary; onDone: () => void }) {
  const who = useWho();
  const { run } = useRun();
  return (
    <button
      onClick={() => {
        onDone();
        run(() => askAgent({ text: query, prompt: ideaPrompt(query), about: { brand: brand.slug, label: brand.name } }));
      }}
      className="mt-8 flex w-full items-center gap-4 rounded-xl border border-dashed border-line p-4 text-left transition-colors duration-150 hover:border-ink-3/60"
    >
      <span className="flex size-10 flex-none items-center justify-center rounded-lg bg-cobalt-soft text-cobalt">
        <Disc className="size-5" />
      </span>
      <span>
        <span className="block text-body font-medium">Ask {who} to make “{query}”</span>
        <span className="block text-caption text-ink-3">{who} picks the formats for {brand.name}, creates the projects and writes the scripts</span>
      </span>
    </button>
  );
}

// ---------------------------------------------------------------- step 2: details
function Details({ entry, brand, brands, setBrand, preset, custom, remotion, onBack, onDone, idea, publishAt }: {
  entry: Entry; brand: BrandSummary; brands: BrandSummary[]; setBrand: (s: string) => void; preset?: Meta["formats"][number]; custom: { w: number; h: number } | null; remotion: boolean; onBack: () => void; onDone: () => void; idea: string; publishAt?: string;
}) {
  const who = useWho();
  const w = custom?.w || preset?.width || 1080;
  const h = custom?.h || preset?.height || 1920;
  const video = !preset?.static;
  const [name, setName] = useState("");
  // A search like "reel" or "pinterest" is a format, not a topic; only a real description carries over
  const [about, setAbout] = useState(idea.trim().split(/\s+/).length >= 3 ? idea.trim() : "");
  const { data: settings } = useSettings({ staleTime: 60_000 });
  const [engine, setEngine] = useState("hyperframes");
  useEffect(() => {
    if (settings) setEngine(settings.studio.engine);
  }, [settings]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const nav = useNavigate();
  const qc = useQueryClient();
  const { run } = useRun();
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => nameRef.current?.focus(), []);
  const thumbH = w > h ? 260 : 420;

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await createProject({ brand: brand.slug, format: entry.preset, name: name || entry.name, engine: video ? engine : "hyperframes", publishAt, ...(custom ? { width: w, height: h } : {}), ...(entry.template ? { template: entry.template, topic: about.trim() || undefined } : {}) });
      qc.invalidateQueries();
      if (about.trim())
        await run(() => askAgent({
          text: about.trim(),
          prompt: entry.template
            ? `projects/${r.brand}/${r.id} was created from the "${entry.name}" template. Keep its scene structure, but rewrite every scene's on-screen text${video ? " and voiceover line" : ""} for this topic in the brand's voice, using the scriptwriter agent: ${about.trim()}. Fill brief.md. ${video ? "Don't record the voiceover or render yet." : "Then render it."}`
            : `Write the ${entry.name.toLowerCase()} in projects/${r.brand}/${r.id}: fill brief.md, then write content.json with the scriptwriter agent (3 hook options in the brief first). Topic: ${about.trim()}. ${video ? "Don't record the voiceover or render yet." : "Then render it."}`,
          title: `Write · ${name || entry.name}`,
          about: { brand: r.brand, project: r.id, label: name || entry.name },
        }));
      onDone();
      nav(`/projects/${r.brand}/${r.id}`);
    } catch (x) {
      setError(x);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <button onClick={onBack} className="mb-6 inline-flex items-center gap-1.5 text-caption text-ink-2 transition-colors duration-150 hover:text-ink">
        <ArrowLeft className="size-4" /> All formats
      </button>
      <div className="grid items-start gap-10 lg:grid-cols-[auto_1fr]">
        <div className="flex justify-center rounded-xl bg-ground p-8">
          <Thumb entry={entry} brand={brand} w={w} h={h} height={Math.min(thumbH, 420)} />
        </div>
        <form onSubmit={create} className="max-w-[520px] space-y-5">
          <div>
            <h3 className="text-section">{entry.name}</h3>
            <p className="mt-1 text-body text-ink-2">
              {entry.note} · <span className="tabular-nums">{w} × {h}</span> · {video ? "video with voiceover and captions" : "exported as PNG"}
            </p>
            {publishAt && <p className="mt-1 text-body text-ink-2">Goes on the plan for {new Date(`${publishAt}T00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</p>}
          </div>
          <Field label="Name">
            <Input ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} placeholder={entry.name} />
          </Field>
          <Field label="What's it about?" hint={`Optional. ${who} writes the script from this as soon as the project opens`}>
            <Textarea rows={3} value={about} onChange={(e) => setAbout(e.target.value)} placeholder="3 signs your coffee beans are stale" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Brand">
              <Select value={brand.slug} onChange={(e) => setBrand(e.target.value)}>
                {brands.map((b) => (
                  <option key={b.slug} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </Field>
            {video && (
              <Field label="Video engine" hint={engine === "remotion" && !remotion ? "Run npm run setup:remotion once first" : undefined}>
                <Select value={engine} onChange={(e) => setEngine(e.target.value)}>
                  <option value="hyperframes">HyperFrames</option>
                  <option value="remotion">Remotion</option>
                </Select>
              </Field>
            )}
          </div>
          <ErrorNote error={error} />
          <div className="flex gap-2 pt-1">
            <Button type="submit" variant="primary" busy={busy} className="h-11 px-6">
              {about.trim() ? "Create and write" : "Create project"}
            </Button>
            <Button type="button" variant="ghost" onClick={onBack}>
              Back
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- custom size + idea
const SIZES = [
  ["Instagram portrait", 1080, 1350],
  ["Vertical video", 1080, 1920],
  ["Square", 1080, 1080],
  ["Landscape HD", 1920, 1080],
  ["X / Twitter post", 1600, 900],
  ["LinkedIn banner", 1584, 396],
  ["YouTube thumbnail", 1280, 720],
  ["Pinterest pin", 1000, 1500],
] as const;

function SizeHits({ query, onPick }: { query: string; onPick: (w: number, h: number) => void }) {
  const words = query.split(/\s+/).filter((w) => w.length > 2);
  const hits = SIZES.filter(([label]) => words.some((w) => label.toLowerCase().includes(w)));
  if (!hits.length) return null;
  return (
    <div className="mt-8">
      <h3 className="mb-3 text-section">Sizes</h3>
      <div className="flex flex-wrap gap-2">
        {hits.map(([label, w, h]) => (
          <button key={label} onClick={() => onPick(w, h)} className="rounded-lg border border-line-soft bg-raised px-3 py-2 text-caption transition-colors duration-150 hover:border-ink-3/60">
            {label} <span className="text-ink-3 tabular-nums">{w} × {h}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function CustomSize({ brand, value, onChange, onNext }: { brand: BrandSummary; value: { w: number; h: number; kind: string }; onChange: (v: { w: number; h: number; kind: string }) => void; onNext: () => void }) {
  const valid = value.w >= 200 && value.w <= 4096 && value.h >= 200 && value.h <= 4096;
  const ratio = value.w / value.h;
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_320px]">
      <div className="max-w-[560px] space-y-6">
        <div>
          <h3 className="text-section">Custom size</h3>
          <p className="text-caption text-ink-3">Any canvas from 200 to 4096 pixels. Check the Frames tab after building, since layouts are tuned for the standard sizes</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Width (px)">
            <Input type="number" min={200} max={4096} value={value.w} onChange={(e) => onChange({ ...value, w: Number(e.target.value) })} className="tabular-nums" />
          </Field>
          <Field label="Height (px)">
            <Input type="number" min={200} max={4096} value={value.h} onChange={(e) => onChange({ ...value, h: Number(e.target.value) })} className="tabular-nums" />
          </Field>
        </div>
        <Field label="Kind">
          <div className="grid grid-cols-2 gap-2">
            {[
              ["post", "Still image", "Exported as PNG"],
              ["reel", "Video", "Voiceover and captions"],
            ].map(([k, label, note]) => (
              <button key={k} type="button" onClick={() => onChange({ ...value, kind: k })} className={cx("rounded-lg border p-3 text-left transition-colors duration-150", value.kind === k ? "border-ink bg-raised ring-1 ring-ink" : "border-line bg-raised hover:border-ink-3/60")}>
                <span className="block text-body font-medium">{label}</span>
                <span className="block text-meta text-ink-3">{note}</span>
              </button>
            ))}
          </div>
        </Field>
        <div>
          <span className="mb-2 block text-caption font-medium text-ink-2">Common sizes</span>
          <div className="flex flex-wrap gap-2">
            {SIZES.map(([label, w, h]) => (
              <button key={label} type="button" onClick={() => onChange({ ...value, w, h })} className={cx("rounded-lg border px-3 py-1.5 text-caption transition-colors duration-150", value.w === w && value.h === h ? "border-ink bg-raised" : "border-line-soft hover:border-ink-3/60")}>
                {label} <span className="text-ink-3 tabular-nums">{w}×{h}</span>
              </button>
            ))}
          </div>
        </div>
        <Button variant="primary" className="h-11 px-6" disabled={!valid} onClick={onNext}>
          Continue
        </Button>
      </div>
      <div className="flex h-[320px] items-center justify-center rounded-xl bg-ground">
        {valid && (
          <div className="flex items-center justify-center rounded-[6px] border-2 border-dashed border-ink-3/50 text-meta text-ink-3 tabular-nums" style={{ width: ratio >= 1 ? 240 : 240 * ratio, height: ratio >= 1 ? 240 / ratio : 240, background: brand.colors.primary, color: brand.colors.secondary }}>
            {value.w} × {value.h}
          </div>
        )}
      </div>
    </div>
  );
}

function IdeaStart({ brand, onDone }: { brand: BrandSummary; onDone: () => void }) {
  const who = useWho();
  const [idea, setIdea] = useState("");
  const { run } = useRun();
  const examples = useMemo(() => [`A week of reels for ${brand.name}`, "A launch carousel for our new product", "Turn our best review into a quote card and a reel"], [brand.name]);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!idea.trim()) return;
        onDone();
        run(() => askAgent({ text: idea, prompt: ideaPrompt(idea), about: { brand: brand.slug, label: brand.name } }));
      }}
      className="max-w-[640px] space-y-5"
    >
      <div>
        <h3 className="text-section">Start from an idea</h3>
        <p className="text-caption text-ink-3">Describe what you need. {who} picks the formats, creates the projects for {brand.name} and writes the scripts</p>
      </div>
      <Textarea rows={5} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="Three reels and a carousel for our winter sale" autoFocus />
      <div className="flex flex-wrap gap-2">
        {examples.map((x) => (
          <Chip key={x} onClick={() => setIdea(x)}>{x}</Chip>
        ))}
      </div>
      <Button type="submit" variant="primary" className="h-11 px-6" disabled={!idea.trim()} icon={<Disc className="size-3.5 !border-signal" />}>
        Hand it to {who}
      </Button>
    </form>
  );
}

// ---------------------------------------------------------------- templates (studio-templates registry)
function TemplatesView({ templates, error, brand, presets, onPick, onDone }: { templates: Template[]; error: string | null; brand: BrandSummary; presets: Record<string, Meta["formats"][number]>; onPick: (e: Entry) => void; onDone: () => void }) {
  const who = useWho();
  const [format, setFormat] = useState("");
  const [category, setCategory] = useState("");
  const { run } = useRun();
  const { studio, external, formats, categories, list } = groupTemplates(templates, format, category);
  if (!templates.length)
    return (
      <div className="max-w-[560px]">
        <h3 className="text-section">No templates synced yet</h3>
        <p className="mt-1 text-body text-ink-2">{error || "Templates come from the studio-templates repo. Open Apps, find Sources and press Refresh."}</p>
      </div>
    );
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-section">Templates for {brand.name}</h3>
        <span className="text-caption text-ink-3 tabular-nums">{list.length} of {studio.length} · from studio-templates</span>
      </div>
      <div className="mb-6 space-y-3">
        <ScrollRow className="gap-2" label="Format">
          <Chip on={!format} onClick={() => (setFormat(""), setCategory(""))}>All</Chip>
          {formats.map((f) => (
            <Chip key={f} on={format === f} onClick={() => (setFormat(f), setCategory(""))}>
              {FORMAT_NAME[f] || f}
            </Chip>
          ))}
        </ScrollRow>
        <Select value={category} onChange={(e) => setCategory(e.target.value)} className="!w-56" aria-label="Topic">
          <option value="">All topics</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {statusLabel(c)}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-x-5 gap-y-7">
        {list.map((t) => {
          const e = toEntry(t);
          return <Tile key={e.id} entry={e} brand={brand} preset={presets[e.preset]} onPick={() => onPick(e)} />;
        })}
      </div>
      {!format && !category && external.length > 0 && (
        <div className="mt-10">
          <h3 className="mb-1 text-section">Starters from other engines</h3>
          <p className="mb-4 text-caption text-ink-3">Official Remotion templates and HyperFrames examples. Open one, or ask {who} to set it up for this brand</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3">
            {external.map((t) => (
              <div key={t.id} className="flex flex-col gap-2 rounded-xl border border-line-soft bg-surface p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body font-medium">{t.name}</span>
                  <span className="text-meta text-ink-3 capitalize">{t.engine}</span>
                </div>
                <p className="line-clamp-2 text-caption text-ink-2">{t.description}</p>
                <div className="mt-auto flex gap-2 pt-1">
                  <LinkButton href={t.url} size="sm" variant="ghost" icon={<ExternalLink className="size-4" />}>Open</LinkButton>
                  <Button
                    size="sm"
                    onClick={() => {
                      onDone();
                      run(() => askAgent({ text: `Set up the ${t.name} starter`, about: { brand: brand.slug, label: brand.name }, prompt: `Set up the ${t.name} starter (${t.url}) for this brand. ${t.engine === "remotion" ? "Add it as a new composition in engines/remotion driven by the brand's props, keeping the shared engine working." : "Create a new HyperFrames project from it and apply the brand's colours and fonts."} Tell me how to use it when you're done.` }));
                    }}
                  >
                    Ask {who} to set it up
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
