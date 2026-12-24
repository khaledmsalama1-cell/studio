import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import type { BrandSummary } from "@/shared/api/types";
import { useRun } from "@/shared/hooks/useRun";
import { useBrandFonts } from "@/shared/scene/ScenePreview";
import { Button, Chip, Dialog, Empty, ErrorNote, Field, Input, PageHeader, Select, Textarea, cx } from "@/shared/ui/ui";
import { ScrollRow } from "@/shared/ui/ScrollRow";
import { askAgent, useWho } from "@/features/agents/api";
import { count } from "@/shared/format";
import { DeletedNotice, TrashButton } from "@/features/trash";
import { createBrand, createBrandFromStarter, useBrandStarters, useBrands } from "./api";
import type { Starter } from "./api";
import { byRecent, exploreStarters, industriesOf, recommendStarters, svgUrl } from "./model";

/** Your brands in their own colours and type, then templates to start another from */
export default function Brands() {
  const { data, isLoading } = useBrands();
  const { data: st } = useBrandStarters();
  const [params, setParams] = useSearchParams();
  const mode = params.get("new");
  const [picked, setPicked] = useState<Starter | null>(null);
  const [industry, setIndustry] = useState("");
  const brands = useMemo(() => byRecent(data || []), [data]);
  const starters = st?.starters || [];
  const industries = useMemo(() => industriesOf(starters), [starters]);
  // Closest to the brands you have first, then one of each industry
  const shown = useMemo(() => {
    if (industry) return exploreStarters(starters, industry, new Set());
    const close = recommendStarters(brands, starters);
    return [...close, ...exploreStarters(starters, "", new Set(close.map((s) => s.id)))];
  }, [brands, starters, industry]);
  const add = (s: Starter | null) => (setPicked(s), setParams({ new: "template" }));
  const agent = useWho();

  return (
    <>
      <DeletedNotice />
      <PageHeader
        title="Brands"
        subtitle="The colours, type, voice and audience behind everything you make"
        actions={
          <>
            <TrashButton />
            <Button onClick={() => setParams({ new: "website" })}>From your website</Button>
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => add(null)}>Add a brand</Button>
          </>
        }
      />
      {!isLoading && !brands.length && (
        <Empty title="No brands yet" action={<Button variant="primary" onClick={() => setParams({ new: "website" })}>Start from your website</Button>}>
          {agent} can read your website and set one up, or pick a template below and change what you like
        </Empty>
      )}
      <div className="grid gap-5 @xl:grid-cols-2 @5xl:grid-cols-3">
        {brands.map((b) => (
          <BrandCard key={b.slug} b={b} />
        ))}
      </div>

      {starters.length > 0 && (
        <section className="mt-14">
          <h2 className="text-section">Start from a template</h2>
          <p className="mt-1 mb-4 text-body text-ink-2">{count(starters.length, "complete brand")} to make your own: name, logo, colours, fonts, voice and content ideas</p>
          <ScrollRow className="mb-5 gap-2" label="Industry">
            <Chip on={!industry} onClick={() => setIndustry("")}>For you</Chip>
            {industries.map(([id, label]) => <Chip key={id} on={industry === id} onClick={() => setIndustry(id)}>{label}</Chip>)}
          </ScrollRow>
          <div className="grid gap-4 @xl:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4">
            {shown.map((s) => (
              <StarterCard key={s.id} s={s} onClick={() => add(s)} />
            ))}
          </div>
        </section>
      )}
      {!starters.length && st && <div className="mt-14"><Empty title="Brand templates aren't synced">{st.status.error || "Open Apps, find Sources and press Refresh to load them"}</Empty></div>}

      <NewBrandDialog open={!!mode} initialMode={mode === "create" ? "create" : mode === "website" ? "website" : "template"} initialStarter={mode === "template" ? picked : null} onClose={() => (setParams({}), setPicked(null))} />
    </>
  );
}

const SWATCHES = ["primary", "secondary", "accent", "background", "ink", "muted"];
export function BrandCard({ b }: { b: BrandSummary }) {
  useBrandFonts(b.fonts);
  const c = b.colors as Record<string, string>;
  return (
    <Link to={`/brands/${b.slug}`} className="group block">
      {/* The brand speaking for itself: its own ground, type and accent */}
      <div className="relative flex h-52 flex-col justify-end overflow-hidden rounded-[var(--radius-panel)] p-6 ring-1 ring-line-soft transition-shadow duration-150 ring-inset group-hover:ring-ink-3/60" style={{ background: c.primary || "#222", color: c.secondary || "#fff" }}>
        {b.logo && <img src={b.logo} alt="" className="absolute top-5 left-6 size-10 object-contain object-left" />}
        <div className="line-clamp-2 text-[32px] leading-[1.05] tracking-[-0.01em] text-balance" style={{ fontFamily: `"${b.fonts.display?.family}", system-ui`, fontWeight: b.fonts.display?.weight || 700 }}>
          {b.name}
        </div>
        {b.tagline && <div className="mt-2 line-clamp-1 text-body opacity-80" style={{ fontFamily: `"${b.fonts.body?.family}", system-ui` }}>{b.tagline}</div>}
        <div className="absolute top-6 right-6 flex gap-1">
          {SWATCHES.map((k) => (
            <span key={k} className="size-3 rounded-full ring-1 ring-current/25" style={{ background: c[k] }} />
          ))}
        </div>
      </div>
      <p className="mt-2.5 text-caption text-ink-2">
        {[count(b.projects, "project"), b.research > 0 && count(b.research, "report"), b.fonts.display?.family].filter(Boolean).join(" · ")}
      </p>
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
  const who = useWho();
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
        // The brand-dna skill scans the site (npm run brand:extract) and turns the raw signals into DNA
        await run(() => askAgent({
          text: fullUrl,
          skill: "brand-dna",
          prompt: `The website is ${fullUrl}. The brand folder brands/${slug} already exists (skip brand:new). Scan the site, pick the logo, and write a complete brands/${slug}/brand.json.`,
          title: `Brand DNA · ${brandName}`,
          about: { brand: slug, label: brandName },
        }));
      } else if (mode === "create") {
        await run(() => askAgent({
          text: idea,
          skill: "brand-create",
          prompt: `The brand folder brands/${slug} exists with the template brand.json. Here's the idea:\n${idea}\n\nProduce strategy, ONE identity direction, the logo SVGs, and brand.json. List what I should review and the alternatives you considered.`,
          title: `Create brand · ${brandName}`,
          about: { brand: slug, label: brandName },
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
    ["create", "From an idea"],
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
            <div className="grid gap-6 @xl:grid-cols-[240px_1fr]">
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
            <Field label="Website" hint={`${who} scans up to 5 pages for colours, fonts, logo, products and tone, then writes the brand DNA`}>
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
              {mode === "template" ? "Use this brand" : mode === "website" ? "Scan the site" : `Start with ${who}`}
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
      <span className="relative flex h-36 flex-col justify-end overflow-hidden rounded-xl p-4 ring-1 ring-line-soft transition-shadow duration-150 ring-inset group-hover:ring-ink-3/60" style={{ background: c.primary, color: c.secondary }}>
        <span className="absolute top-3.5 left-4 flex size-9 items-center justify-center rounded-lg" style={{ background: c.background }}>
          <img src={svgUrl(s.logoSvg)} alt="" className="size-7" />
        </span>
        <span className="truncate text-[22px] leading-tight" style={{ fontFamily: `"${s.fonts.display?.family}", system-ui`, fontWeight: s.fonts.display?.weight || 700 }}>
          {s.name}
        </span>
        <span className="mt-0.5 line-clamp-1 text-meta opacity-80" style={{ fontFamily: `"${s.fonts.body?.family}", system-ui` }}>
          {s.tagline}
        </span>
      </span>
      <span className="mt-2 block truncate text-meta text-ink-2">{s.industryLabel}</span>
    </>
  );
  const cls = "group block min-w-0 text-left";
  return onClick ? <button type="button" onClick={onClick} className={cls}>{body}</button> : <div className={cls}>{body}</div>;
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
