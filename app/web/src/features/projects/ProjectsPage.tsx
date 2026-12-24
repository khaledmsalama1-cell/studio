import { useMemo, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowDownUp, Check, ChevronDown, LayoutGrid, List, Plus } from "lucide-react";
import type { BrandSummary, ProjectSummary } from "@/shared/api/types";
import { ago, count } from "@/shared/format";
import { useShell } from "@/app/Layout";
import { ContactSheet, ProjectTile } from "./ProjectTile";
import { ProjectFrame } from "./ProjectFrame";
import { FORMAT_LABEL } from "./model";
import { Badge, Button, Chip, Empty, PageHeader, SearchField, cx, statusLabel } from "@/shared/ui/ui";
import { Popover, popItem } from "@/shared/ui/Popover";
import { ScrollRow } from "@/shared/ui/ScrollRow";
import { useBrands } from "@/features/brands/api";
import { DeletedNotice, TrashButton } from "@/features/trash";
import { useProjects } from "./api";
import { countByBrand, DATES, filterProjects, SORTS, STATUSES, TYPES } from "./model";

export default function Projects() {
  const [params, setParams] = useSearchParams();
  const { openCreate } = useShell();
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
  const counts = useMemo(() => countByBrand(data || []), [data]);
  // Brands without projects would only make the row longer
  const shelves = (brands || []).filter((b) => counts.get(b.slug) || b.slug === brand);

  return (
    <>
      <PageHeader
        title="Projects"
        actions={
          <>
            <TrashButton />
            <Button icon={<Plus className="size-4" />} onClick={() => openCreate({ brand: brand || undefined })}>New project</Button>
          </>
        }
      />
      <DeletedNotice />
      {!!data?.length && (
        <div className="mb-8 space-y-3">
          {shelves.length > 1 && (
            <ScrollRow className="gap-2" label="Brands">
              <Chip on={!brand} onClick={() => setParam("brand", "")}>All brands</Chip>
              {shelves.map((b) => (
                <Chip key={b.slug} on={brand === b.slug} onClick={() => setParam("brand", b.slug)} className="inline-flex items-center gap-2">
                  <span aria-hidden className="size-3 rounded-full" style={{ background: b.colors.primary, boxShadow: `inset 0 0 0 3px ${b.colors.accent}` }} />
                  {b.name}
                  <span className="text-ink-3 tabular-nums">{counts.get(b.slug) || 0}</span>
                </Chip>
              ))}
            </ScrollRow>
          )}
          <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
            <SearchField value={q} onChange={(v) => setParam("q", v)} placeholder="Name, brand or on-screen text" className="mr-2 h-9 w-full @xl:w-[260px]" />
            <FilterMenu label="Type" value={type} onChange={(v) => setParam("type", v)} options={TYPES.map((t) => [t, FORMAT_LABEL[t] || t])} />
            <FilterMenu label="Status" value={status} onChange={(v) => setParam("status", v)} options={STATUSES.map((s) => [s, statusLabel(s)])} />
            <FilterMenu label="Edited" value={date} onChange={(v) => setParam("date", v)} options={DATES} />
            {filtering && (
              <button onClick={() => setParams(view !== "grid" ? { view } : {}, { replace: true })} className="h-9 rounded-lg px-3 text-caption text-cobalt transition-colors duration-150 hover:bg-hover">
                Clear
              </button>
            )}
            <div className="ml-auto flex items-center gap-1">
              <span className="mr-2 text-caption text-ink-3 tabular-nums">{count(list.length, "project")}</span>
              <FilterMenu label="Sort" icon={<ArrowDownUp className="size-[18px]" strokeWidth={1.5} />} bare required value={sort} onChange={(v) => setParam("sort", v === "edited" ? "" : v)} options={SORTS} />
              <IconToggle on={view === "grid"} onClick={() => setParam("view", "")} label="Contact sheet" icon={<LayoutGrid className="size-[18px]" strokeWidth={1.5} />} />
              <IconToggle on={view === "list"} onClick={() => setParam("view", "list")} label="List" icon={<List className="size-[18px]" strokeWidth={1.5} />} />
            </div>
          </div>
        </div>
      )}

      {isLoading ? null : !data?.length ? (
        <Empty title="No projects yet" action={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => openCreate()}>Create your first project</Button>}>
          A project is one reel, carousel, post or story, styled from one of your brands
        </Empty>
      ) : list.length === 0 ? (
        <Empty title="No projects match" action={<Button onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}>
          Try a different type, brand or date, or search for something else
        </Empty>
      ) : view === "list" ? (
        <ListView items={list} brands={brands || []} />
      ) : (
        <ContactSheet>
          {list.map((p) => <ProjectTile key={p.brand + p.id} p={p} brandName={!brand && shelves.length > 1 ? brandOf(p.brand)?.name || p.brand : undefined} />)}
        </ContactSheet>
      )}
    </>
  );
}

function ListView({ items, brands }: { items: ProjectSummary[]; brands: BrandSummary[] }) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-panel)] border border-line-soft">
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
            return (
              <tr key={p.brand + p.id} className="transition-colors duration-100 hover:bg-hover">
                <td className="px-5 py-2.5">
                  <Link to={`/projects/${p.brand}/${p.id}`} className="flex items-center gap-3">
                    <span className="flex size-12 flex-none items-center justify-center rounded-md bg-ground">
                      <ProjectFrame p={p} size={40} className="rounded-[3px]" />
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
      triggerClass={cx("flex h-9 items-center gap-2 text-caption transition-colors duration-150", bare ? "rounded-lg px-2.5 text-ink-2 hover:bg-hover hover:text-ink" : cx("rounded-lg px-3 hover:bg-hover", value ? "bg-hover font-medium text-ink" : "text-ink-2"))}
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
    <button onClick={onClick} aria-label={label} aria-pressed={on} className={cx("flex size-9 items-center justify-center rounded-lg transition-colors duration-150", on ? "bg-hover text-ink" : "text-ink-3 hover:bg-hover hover:text-ink")}>
      {icon}
    </button>
  );
}
