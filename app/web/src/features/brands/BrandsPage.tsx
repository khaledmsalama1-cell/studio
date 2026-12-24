import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import type { BrandSummary } from "@/shared/api/types";
import { useRun } from "@/shared/hooks/useRun";
import { useBrandFonts } from "@/shared/scene/ScenePreview";
import { Button, Chip, Dialog, Empty, ErrorNote, Field, Input, Select, Textarea, cx } from "@/shared/ui/ui";
import { ScrollRow } from "@/shared/ui/ScrollRow";
import { askAgent } from "@/features/agents/api";
import { DeletedNotice, TrashButton } from "@/features/trash";
import { createBrand, createBrandFromStarter, useBrandStarters, useBrands } from "./api";
import type { Starter } from "./api";
import { byRecent, exploreStarters, industriesOf, recommendStarters, svgUrl } from "./model";

// Which starter industries fit the user's brands: the starter a brand came from, else words in its name and tagline
export default function Brands() {
  const { data, isLoading } = useBrands();
  const { data: st } = useBrandStarters();
  const [params, setParams] = useSearchParams();
  const mode = params.get("new");
  const [picked, setPicked] = useState<Starter | null>(null);
  const [industry, setIndustry] = useState("");
  const brands = useMemo(() => byRecent(data || []), [data]);
  const starters = st?.starters || [];
  const latest = brands[0];

  const recommended = useMemo(() => recommendStarters(brands, starters), [brands, starters]);
  const industries = useMemo(() => industriesOf(starters), [starters]);
  const explore = exploreStarters(starters, industry, new Set(recommended.map((r) => r.id)));
  const open = (s: Starter) => (setPicked(s), setParams({ new: "template" }));

  return (
    <>
      <DeletedNotice />
      {/* The page title, next to the latest brand in its own identity */}
      <section className="mb-12 grid overflow-hidden rounded-[20px] border border-line-soft bg-surface md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="flex flex-col justify-center p-6 md:p-10">
          <h1 className="text-title">Brands</h1>
          <p className="mt-3 max-w-[48ch] text-ui text-ink-2">
            A brand's colours, type, voice and audience style every reel, post and caption you make for it. Start from one of {starters.length || 100} templates, your website, or just an idea.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => (setPicked(null), setParams({ new: "template" }))}>
              Add a brand
            </Button>
            <Button onClick={() => setParams({ new: "website" })}>From your website</Button>
            <TrashButton />
          </div>
        </div>
        <LatestSpecimen b={latest} />
      </section>

      <section className="mb-12">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-section">Your brands</h2>
          <span className="text-caption text-ink-3 tabular-nums">{brands.length} {brands.length === 1 ? "brand" : "brands"} · most recent first</span>
        </div>
        {isLoading ? (
          <p className="text-ink-3">Loading…</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {brands.map((b) => (
              <BrandCard key={b.slug} b={b} />
            ))}
            <button onClick={() => (setPicked(null), setParams({ new: "template" }))} className="flex min-h-[208px] flex-col items-center justify-center gap-3 rounded-[var(--radius-panel)] border-2 border-dashed border-line text-ink-2 transition-colors duration-150 hover:border-ink-3/60 hover:text-ink">
              <span className="flex size-11 items-center justify-center rounded-full bg-surface ring-1 ring-line-soft">
                <Plus className="size-5" />
              </span>
              <span className="text-body">New brand</span>
            </button>
          </div>
        )}
      </section>

      {recommended.length > 0 && (
        <section className="mb-12">
          <div className="mb-1 flex items-end justify-between">
            <h2 className="text-section">Recommended for you</h2>
            <button onClick={() => (setPicked(null), setParams({ new: "template" }))} className="text-body text-cobalt hover:underline">
              See all {starters.length}
            </button>
          </div>
          <p className="mb-4 text-caption text-ink-3">{brands.length ? "Brand templates close to what you're already making" : "A few brand templates to start from"}</p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {recommended.map((s) => (
              <StarterCard key={s.id} s={s} onClick={() => open(s)} />
            ))}
          </div>
        </section>
      )}

      {starters.length > 0 && (
        <section className="mb-12">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-section">Explore brand templates</h2>
            <span className="text-caption text-ink-3">{industry ? `${explore.length} in ${industries.find(([id]) => id === industry)?.[1]}` : `${industries.length} industries`}</span>
          </div>
          <div className="mb-5">
            <ScrollRow className="gap-2" label="Industry">
              <Chip on={!industry} onClick={() => setIndustry("")}>One of each</Chip>
              {industries.map(([id, label]) => <Chip key={id} on={industry === id} onClick={() => setIndustry(id)}>{label}</Chip>)}
            </ScrollRow>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {explore.map((s) => (
              <StarterCard key={s.id} s={s} onClick={() => open(s)} />
            ))}
          </div>
        </section>
      )}
      {!starters.length && st && <Empty title="Brand templates aren't synced">{st.status.error || "Open Apps, find Sources and press Refresh to load them"}</Empty>}

      <NewBrandDialog open={!!mode} initialMode={mode === "create" ? "create" : mode === "website" ? "website" : "template"} initialStarter={mode === "template" ? picked : null} onClose={() => (setParams({}), setPicked(null))} />
    </>
  );
}

/** The most recent brand, drawn as a specimen: display type, tagline, palette, logo */
function LatestSpecimen({ b }: { b?: BrandSummary }) {
  useBrandFonts(b?.fonts);
  if (!b) return <div className="hidden min-h-[240px] bg-ground md:block" />;
  const c = b.colors as Record<string, string>;
  const disp = { fontFamily: `"${b.fonts.display?.family}", system-ui`, fontWeight: b.fonts.display?.weight || 700 };
  return (
    <Link to={`/brands/${b.slug}`} className="group relative flex min-h-[240px] items-end overflow-hidden p-7 pt-28 md:pt-32" style={{ background: c.primary, color: c.secondary }}>
      <span className="pointer-events-none absolute top-0 right-7 text-[120px] leading-none md:text-[140px] select-none" style={{ ...disp, color: c.accent, letterSpacing: "-0.06em" }} aria-hidden>
        Aa
      </span>
      {b.logo && (
        <span className="absolute top-6 left-7 flex size-11 items-center justify-center rounded-lg" style={{ background: c.background }}>
          <img src={b.logo} alt="" className="size-8 object-contain" />
        </span>
      )}
      <div className="relative w-full">
        <p className="text-meta opacity-80">Latest · {b.name}</p>
        <p className="mt-1 mb-4 max-w-[24ch] text-[24px] leading-[1.1]" style={{ ...disp, letterSpacing: "-0.02em" }}>
          {b.tagline || b.name}
        </p>
        <div className="flex h-2.5 overflow-hidden rounded-full shadow-[0_0_0_1px_rgb(255_255_255/0.18)]">
          {["primary", "secondary", "accent", "background", "ink", "muted"].map((k) => (
            <span key={k} className="flex-1" style={{ background: c[k] }} />
          ))}
        </div>
        <p className="mt-3 text-meta underline-offset-2 opacity-80 group-hover:underline group-hover:opacity-100">Open the brand</p>
      </div>
    </Link>
  );
}

export function BrandCard({ b }: { b: BrandSummary }) {
  useBrandFonts(b.fonts);
  const c = b.colors;
  return (
    <Link to={`/brands/${b.slug}`} className="group block overflow-hidden rounded-[var(--radius-panel)] border border-line-soft bg-surface transition-colors duration-150 hover:border-ink-3/50">
      {/* The brand speaking for itself: its own ground, type and accent */}
      <div className="relative flex h-36 items-end p-5" style={{ background: c.primary || "#222", color: c.secondary || "#fff" }}>
        {b.logo && <img src={b.logo} alt="" className="absolute top-4 right-4 size-10 object-contain" />}
        <div className="min-w-0 pr-12">
          <div className="line-clamp-2 text-[26px] leading-[1.05] text-balance" style={{ fontFamily: `"${b.fonts.display?.family}", system-ui`, fontWeight: b.fonts.display?.weight || 700 }}>
            {b.name}
          </div>
          {b.tagline && <div className="mt-2 line-clamp-1 text-caption opacity-80" style={{ fontFamily: `"${b.fonts.body?.family}", system-ui` }}>{b.tagline}</div>}
        </div>
      </div>
      <div className="flex h-2">
        {["primary", "secondary", "accent", "background", "ink", "muted"].map((k) => (
          <div key={k} className="flex-1" style={{ background: (c as Record<string, string>)[k] }} />
        ))}
      </div>
      <div className="flex items-center justify-between px-5 py-3 text-caption text-ink-2">
        <span>
          {b.projects} {b.projects === 1 ? "project" : "projects"} · {b.research} research
        </span>
        <span className="text-ink-3">{b.fonts.display?.family}</span>
      </div>
    </Link>
  );
}

type Mode = "template" | "website" | "create";
function NewBrandDialog({ open, onClose, initialMode, initialStarter = null }: { open: boolean; onClose: () => void; initialMode: Mode; initialStarter?: Starter | null }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [idea, setIdea] = useState("");
  const [starter, setStarter] = useState<Starter | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const qc = useQueryClient();
  const { run } = useRun();
  useEffect(() => {
    if (open) (setMode(initialMode), setStarter(initialStarter), setName(""), setError(null));
  }, [open, initialMode, initialStarter]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "template") {
        if (!starter) return;
        const { slug } = await createBrandFromStarter({ starter: starter.id, name: name.trim() || starter.name });
        qc.invalidateQueries();
        onClose();
        nav(`/brands/${slug}`);
        return;
      }
      const fullUrl = url && !/^https?:\/\//.test(url) ? `https://${url}` : url;
      const brandName = name || (fullUrl ? new URL(fullUrl).hostname.replace(/^www\./, "").split(".")[0] : "");
      const { slug } = await createBrand({ name: brandName, url: fullUrl || undefined });
      qc.invalidateQueries();
      if (mode === "website" && fullUrl) {
        // Claude's brand-dna skill scans the site (npm run brand:extract) and turns the raw signals into DNA
        await run(() => askAgent({
          prompt: `Use the brand-dna skill for ${fullUrl}. The brand folder brands/${slug} already exists (skip brand:new). Scan the site, pick the logo, and write a complete brands/${slug}/brand.json.`,
          title: `Brand DNA · ${brandName}`,
          meta: { brand: slug },
        }));
      } else if (mode === "create") {
        await run(() => askAgent({
          prompt: `Use the brand-create skill for brands/${slug}.\n\nThe brand folder brands/${slug} exists with the template brand.json. Here's the idea:\n${idea}\n\nYou can't ask me questions mid-task: make reasonable choices for discovery, then produce strategy, ONE identity direction, the logo SVGs, and brand.json. List what I should review and the alternatives you considered.`,
          title: `Create brand · ${brandName}`,
          meta: { brand: slug },
        }));
      }
      onClose();
      nav(`/brands/${slug}`);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const tabs: [Mode, string][] = [
    ["template", "From a template"],
    ["website", "From a website"],
    ["create", "Create with Claude"],
  ];
  return (
    <Dialog open={open} onClose={onClose} title="Add a brand" wide={mode === "template"}>
      <div className="mb-5 grid grid-cols-3 gap-2 rounded-lg bg-ground p-1">
        {tabs.map(([m, label]) => (
          <button key={m} type="button" onClick={() => setMode(m)} className={cx("rounded-md py-2 text-body font-medium transition-colors duration-150", mode === m ? "bg-raised shadow-[0_1px_2px_rgb(0_0_0/0.06)]" : "text-ink-2 hover:text-ink")}>
            {label}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-4">
        {mode === "template" ? (
          starter ? (
            <div className="grid gap-6 sm:grid-cols-[240px_1fr]">
              <StarterCard s={starter} />
              <div className="space-y-4">
                <button type="button" onClick={() => setStarter(null)} className="text-caption text-ink-2 transition-colors duration-150 hover:text-ink">
                  Back to all brand templates
                </button>
                <p className="text-body text-ink-2">
                  You'll get {starter.name}'s full kit as a new brand you can edit: colours, fonts, logo, voice, audience, products and content pillars.
                </p>
                <Field label="Your brand's name" hint="The name, handle, hashtag and logo initials are swapped for this">
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={starter.name} autoFocus />
                </Field>
              </div>
            </div>
          ) : (
            <StarterGallery onPick={(s) => (setStarter(s), setName(""))} />
          )
        ) : mode === "website" ? (
          <>
            <Field label="Website" hint="Claude scans up to 5 pages for colours, fonts, logo, products and tone, then writes the brand DNA">
              <Input required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="yourbrand.com" autoFocus />
            </Field>
            <Field label="Brand name" hint="Optional. Taken from the site if empty">
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
          </>
        ) : (
          <>
            <Field label="Working name">
              <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Name or placeholder" autoFocus />
            </Field>
            <Field label="The idea" hint="What you sell, to whom, the feeling you want, brands you admire">
              <Textarea required value={idea} onChange={(e) => setIdea(e.target.value)} rows={5} />
            </Field>
          </>
        )}
        <ErrorNote error={error} />
        {(mode !== "template" || starter) && (
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" busy={busy}>
              {mode === "template" ? "Use this brand" : mode === "website" ? "Scan and build DNA" : "Start with Claude"}
            </Button>
          </div>
        )}
      </form>
    </Dialog>
  );
}

/** A brand starter shown in its own identity */
function StarterCard({ s, onClick }: { s: Starter; onClick?: () => void }) {
  useBrandFonts(s.fonts);
  const c = s.colors;
  const body = (
    <>
      <div className="relative flex h-[124px] flex-col justify-end p-4" style={{ background: c.primary, color: c.secondary }}>
        <span className="absolute top-3 right-3 flex size-10 items-center justify-center rounded-lg" style={{ background: c.background }}>
          <img src={svgUrl(s.logoSvg)} alt="" className="size-8" />
        </span>
        <div className="truncate text-[21px] leading-tight" style={{ fontFamily: `"${s.fonts.display?.family}", system-ui`, fontWeight: s.fonts.display?.weight || 700 }}>
          {s.name}
        </div>
        <div className="mt-1 line-clamp-1 text-meta opacity-80" style={{ fontFamily: `"${s.fonts.body?.family}", system-ui` }}>
          {s.tagline}
        </div>
      </div>
      <div className="flex h-1.5">
        {["primary", "secondary", "accent", "background", "ink", "muted"].map((k) => (
          <span key={k} className="flex-1" style={{ background: c[k] }} />
        ))}
      </div>
      <div className="flex items-center justify-between px-3 py-2 text-meta text-ink-3">
        <span className="truncate">{s.industryLabel}</span>
        <span className="truncate">{s.fonts.display?.family}</span>
      </div>
    </>
  );
  const cls = "block overflow-hidden rounded-xl border border-line-soft bg-surface text-left";
  return onClick ? (
    <button type="button" onClick={onClick} className={cx(cls, "transition-colors duration-150 hover:border-ink-3/50")}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function StarterGallery({ onPick }: { onPick: (s: Starter) => void }) {
  const { data, isLoading } = useBrandStarters();
  const [q, setQ] = useState("");
  const [industry, setIndustry] = useState("");
  const starters = data?.starters || [];
  const industries = [...new Map(starters.map((s) => [s.industry, s.industryLabel])).entries()];
  const t = q.trim().toLowerCase();
  const list = starters.filter((s) => (!industry || s.industry === industry) && (!t || `${s.name} ${s.tagline} ${s.industryLabel}`.toLowerCase().includes(t)));
  if (isLoading) return <p className="text-ink-3">Loading brand templates…</p>;
  if (!starters.length) return <p className="text-body text-ink-2">{data?.status.error || "No brand templates synced yet. Open Apps, find Sources and press Refresh."}</p>;
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 100 brand templates" className="!w-60" aria-label="Search brand templates" />
        <Select value={industry} onChange={(e) => setIndustry(e.target.value)} className="w-auto" aria-label="Industry">
          <option value="">All industries</option>
          {industries.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </Select>
        <span className="ml-auto self-center text-caption text-ink-3 tabular-nums">{list.length} brands</span>
      </div>
      <div className="grid max-h-[56vh] grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3 overflow-y-auto pr-1">
        {list.map((s) => (
          <StarterCard key={s.id} s={s} onClick={() => onPick(s)} />
        ))}
      </div>
    </div>
  );
}
