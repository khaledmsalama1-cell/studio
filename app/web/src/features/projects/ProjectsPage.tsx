import { useMemo, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowDownUp, Check, ChevronDown, Folder, LayoutGrid, List, Plus } from "lucide-react";
import type { BrandSummary, ProjectSummary } from "@/shared/api/types";
import { ago } from "@/shared/format";
import { useJobs } from "@/app/Layout";
import { SceneFrame, Stage } from "@/shared/scene/ScenePreview";
import { ProjectTile } from "./ProjectTile";
import { FORMAT_LABEL, STATIC } from "./model";
import { Badge, Button, Empty, PageHeader, SearchField, cx, statusLabel } from "@/shared/ui/ui";
import { Popover, popItem } from "@/shared/ui/Popover";
import { ScrollRow } from "@/shared/ui/ScrollRow";
import { useBrands } from "@/features/brands/api";
import { useProjects } from "./api";
import { countByBrand, DATES, filterProjects, recentProjects, SORTS, STATUSES, TYPES } from "./model";

export default function Projects() {
  const [params, setParams] = useSearchParams();
  const { openCreate } = useJobs();
  const { data, isLoading } = useProjects(undefined);
  const { data: brands } = useBrands();

  // Filters live in the URL so a filtered view can be bookmarked or linked from a brand
  const get = (k: string) => params.get(k) || "";
  const setParam = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };
  const q = get("q");
  const type = get("type");
  const brand = get("brand");
  const status = get("status");
  const date = get("date");
  const sort = get("sort") || "edited";
  const view = get("view") || "grid";
  const filtering = !!(q || type || brand || status || date);
  const brandOf = (slug: string) => brands?.find((b) => b.slug === slug);

  const list = useMemo(() => filterProjects(data || [], { q, type, brand, status, date, sort }, (slug) => brands?.find((b) => b.slug === slug)?.name || ""), [data, brands, q, type, brand, status, date, sort]);
  const recents = useMemo(() => recentProjects(data || []), [data]);
  const counts = useMemo(() => countByBrand(data || []), [data]);

  return (
    <>
      <PageHeader
        title="Projects"
        actions={<Button icon={<Plus className="size-4" />} onClick={() => openCreate({ brand: brand || undefined })}>New project</Button>}
      />
      <section className="mb-10">
        <SearchField value={q} onChange={(v) => setParam("q", v)} placeholder="Search by name, brand or on-screen text" className="max-w-[560px]" />
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <FilterMenu label="Type" value={type} onChange={(v) => setParam("type", v)} options={TYPES.map((t) => [t, FORMAT_LABEL[t] || t])} />
          <FilterMenu label="Brand" value={brand} onChange={(v) => setParam("brand", v)} options={(brands || []).map((b) => [b.slug, b.name])} />
          <FilterMenu label="Status" value={status} onChange={(v) => setParam("status", v)} options={STATUSES.map((s) => [s, statusLabel(s)])} />
          <FilterMenu label="Date modified" value={date} onChange={(v) => setParam("date", v)} options={DATES} />
          {filtering && (
            <button onClick={() => setParams(view !== "grid" ? { view } : {}, { replace: true })} className="h-9 rounded-full px-4 text-caption text-cobalt transition-colors duration-150 hover:bg-line-soft">
              Clear all
            </button>
          )}
          <div className="ml-auto flex items-center gap-1">
            <FilterMenu label="Sort" icon={<ArrowDownUp className="size-[18px]" strokeWidth={1.5} />} bare required value={sort} onChange={(v) => setParam("sort", v === "edited" ? "" : v)} options={SORTS} />
            <IconToggle on={view === "grid"} onClick={() => setParam("view", "")} label="Grid view" icon={<LayoutGrid className="size-[18px]" strokeWidth={1.5} />} />
            <IconToggle on={view === "list"} onClick={() => setParam("view", "list")} label="List view" icon={<List className="size-[18px]" strokeWidth={1.5} />} />
          </div>
        </div>
      </section>

      {isLoading ? (
        <p className="text-ink-3">Loading projects…</p>
      ) : !data?.length ? (
        <Empty title="No projects yet" action={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => openCreate()}>Create your first project</Button>}>
          A project is one reel, carousel, post or story, styled from one of your brands
        </Empty>
      ) : (
        <>
          {/* With few projects this would only repeat the grid below */}
          {!filtering && list.length > recents.length && (
            <section className="mb-12">
              <h2 className="mb-4 text-section">Recents</h2>
              <ScrollRow className="gap-5">
                {recents.map((p) => (
                  <div key={p.brand + p.id} className="w-[220px] flex-none">
                    <ProjectTile p={p} brand={brandOf(p.brand)} />
                  </div>
                ))}
              </ScrollRow>
            </section>
          )}
          {!filtering && !!brands?.length && (
            <section className="mb-12">
              <h2 className="mb-4 text-section">Folders</h2>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
                {brands.map((b) => (
                  <button key={b.slug} onClick={() => setParam("brand", b.slug)} className="flex items-center gap-4 rounded-xl border border-line-soft bg-surface p-3 text-left transition-colors duration-150 hover:border-ink-3/50">
                    <BrandFolder b={b} />
                    <span className="min-w-0">
                      <span className="block truncate text-body font-medium">{b.name}</span>
                      <span className="block text-meta text-ink-3 tabular-nums">
                        {counts.get(b.slug) || 0} {counts.get(b.slug) === 1 ? "project" : "projects"}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
          <section>
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="text-section">{brand ? brandOf(brand)?.name || brand : filtering ? "Results" : "All"}</h2>
              <span className="text-caption text-ink-3 tabular-nums">
                {list.length} {list.length === 1 ? "project" : "projects"}
              </span>
            </div>
            {list.length === 0 ? (
              <Empty title="No projects match" action={<Button onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}>
                Try a different type, brand or date, or search for something else
              </Empty>
            ) : view === "list" ? (
              <ListView items={list} brands={brands || []} />
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-5 gap-y-8">
                {list.map((p) => (
                  <ProjectTile key={p.brand + p.id} p={p} brand={brandOf(p.brand)} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}

/** A folder per brand, in the brand's own colours */
function BrandFolder({ b }: { b: BrandSummary }) {
  return (
    <span className="relative h-11 w-14 flex-none">
      <span className="absolute top-0 left-0 h-3 w-6 rounded-t-[5px]" style={{ background: b.colors.accent }} />
      <span className="absolute inset-x-0 top-1.5 bottom-0 flex items-center justify-center rounded-[6px]" style={{ background: b.colors.primary }}>
        {b.logo ? <img src={b.logo} alt="" className="size-5 object-contain" /> : <Folder className="size-5" style={{ color: b.colors.secondary }} />}
      </span>
    </span>
  );
}

function ListView({ items, brands }: { items: ProjectSummary[]; brands: BrandSummary[] }) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-panel)] border border-line-soft bg-surface">
      <table className="w-full min-w-[720px] text-left text-body">
        <thead className="border-b border-line-soft text-caption text-ink-2">
          <tr>
            <th className="px-5 py-3 font-medium">Name</th>
            <th className="px-3 py-3 font-medium">Type</th>
            <th className="px-3 py-3 font-medium">Brand</th>
            <th className="px-3 py-3 font-medium">Status</th>
            <th className="px-3 py-3 text-right font-medium">Size</th>
            <th className="px-5 py-3 text-right font-medium">Edited</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line-soft">
          {items.map((p) => {
            const b = brands.find((x) => x.slug === p.brand);
            const w = p.width || 1080;
            const h = p.height || 1920;
            const th = w > h ? 24 : 40;
            return (
              <tr key={p.brand + p.id} className="transition-colors duration-100 hover:bg-raised">
                <td className="px-5 py-2.5">
                  <Link to={`/projects/${p.brand}/${p.id}`} className="flex items-center gap-3">
                    <span className="flex size-12 flex-none items-center justify-center rounded-md bg-ground">
                      <span className="overflow-hidden rounded-[3px]" style={{ height: th, width: Math.round((th * w) / h) }}>
                        {p.thumbnail ? (
                          <img src={p.thumbnail} alt="" className="size-full object-cover" />
                        ) : p.firstScene ? (
                          <Stage width={w} height={h}>
                            <SceneFrame scene={p.firstScene} colors={p.colors} fonts={p.fonts} width={w} height={h} index={0} total={p.scenes} isStatic={STATIC.has(p.format)} />
                          </Stage>
                        ) : null}
                      </span>
                    </span>
                    <span className="truncate font-medium hover:text-cobalt">{p.name}</span>
                  </Link>
                </td>
                <td className="px-3 py-2.5 text-ink-2">{FORMAT_LABEL[p.format] || p.format}</td>
                <td className="px-3 py-2.5">
                  <span className="flex items-center gap-2 text-ink-2">
                    <span className="size-3 rounded-full" style={{ background: b?.colors.primary, boxShadow: `inset 0 0 0 3px ${b?.colors.accent}` }} />
                    {b?.name || p.brand}
                  </span>
                </td>
                <td className="px-3 py-2.5">
                  <Badge status={p.status} />
                </td>
                <td className="px-3 py-2.5 text-right text-caption text-ink-3 tabular-nums">
                  {w}×{h}
                </td>
                <td className="px-5 py-2.5 text-right text-caption text-ink-3">{ago(p.updated)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function FilterMenu({ label, value, onChange, options, icon, bare, required }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; icon?: ReactNode; bare?: boolean; required?: boolean }) {
  const chosen = options.find(([k]) => k === value)?.[1];
  const choices: [string, string][] = required ? options : [["", `Any ${label.toLowerCase()}`], ...options];
  return (
    <Popover
      label={bare ? `${label}: ${chosen}` : undefined}
      area={bare ? "bottom span-left" : undefined}
      triggerClass={cx("flex h-9 items-center gap-2 text-caption transition-colors duration-150", bare ? "rounded-lg px-2.5 text-ink-2 hover:bg-line-soft hover:text-ink" : cx("rounded-full border bg-raised px-4", value ? "border-ink font-medium" : "border-line hover:border-ink-3/60"))}
      trigger={
        <>
          {icon}
          {!bare && (chosen || label)}
          {!bare && <ChevronDown className="size-4 text-ink-3 transition-transform duration-150 group-has-[:popover-open]/pop:rotate-180" />}
        </>
      }
    >
      {choices.map(([k, l]) => (
        <button key={k} aria-pressed={value === k} onClick={() => onChange(k)} className={popItem}>
          <Check className={cx("size-4", value !== k && "invisible")} />
          {l}
        </button>
      ))}
    </Popover>
  );
}

function IconToggle({ on, onClick, label, icon }: { on: boolean; onClick: () => void; label: string; icon: ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} aria-pressed={on} className={cx("flex size-9 items-center justify-center rounded-lg transition-colors duration-150", on ? "bg-raised text-ink shadow-[inset_0_0_0_1px_var(--line-soft)]" : "text-ink-3 hover:bg-line-soft hover:text-ink")}>
      {icon}
    </button>
  );
}
