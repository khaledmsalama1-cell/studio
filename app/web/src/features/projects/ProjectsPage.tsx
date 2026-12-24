import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowDownUp, Check, ChevronDown, LayoutGrid, List, Plus } from "lucide-react";
import type { ProjectSummary } from "@/shared/api/types";
import { useShell } from "@/app/Layout";
import { BrandMark, useStudioBrand } from "@/features/brands";
import { TrashButton } from "@/features/trash";
import { ago } from "@/shared/format";
import { FormatMark } from "@/shared/ui/FormatMark";
import { Popover, popItem } from "@/shared/ui/Popover";
import { ScrollRow } from "@/shared/ui/ScrollRow";
import { Badge, Button, Chip, Empty, ErrorNote, PageHeader, SearchField, Segmented, cx, statusLabel } from "@/shared/ui/ui";
import { useProjects } from "./api";
import { DATES, FORMAT_LABEL, SORTS, STATUSES, TYPES, filterProjects } from "./model";
import { ProjectFrame } from "./ProjectFrame";
import { ProjectMenu } from "./ProjectMenu";
import { ContactSheet, ProjectTile, SheetBones } from "./ProjectTile";

export default function Projects() {
  const [params, setParams] = useSearchParams();
  const { openCreate } = useShell();
  const { brands, chosen, nameOf } = useStudioBrand();
  const { data, error } = useProjects(chosen?.slug);

  // Filters live in the address so a filtered view can be bookmarked or linked to
  const get = (k: string) => params.get(k) || "";
  const setParam = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };
  const [q, type, status, date] = [get("q"), get("type"), get("status"), get("date")];
  const sort = get("sort") || "edited";
  const view = get("view") === "list" ? "list" : "grid";
  const filtering = !!(q || type || status || date);

  const list = useMemo(() => filterProjects(data || [], { q, type, brand: "", status, date, sort }, (slug) => brands?.find((b) => b.slug === slug)?.name || ""), [data, brands, q, type, status, date, sort]);
  const made = new Set(data?.map((p) => p.format));
  const several = !chosen && (brands?.length || 0) > 1;

  return (
    <>
      <PageHeader title="Projects" subtitle={chosen && `Everything made for ${chosen.name}`} actions={<TrashButton />} />
      <ErrorNote error={error} />
      {!!data?.length && (
        <div className="mb-8 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <SearchField value={q} onChange={(v) => setParam("q", v)} placeholder="Name or words in it" className="h-10 w-full @xl:w-[260px]" />
            <Filter label="Status" value={status} onChange={(v) => setParam("status", v)} options={STATUSES.map((s) => [s, statusLabel(s)])} />
            <Filter label="Edited" value={date} onChange={(v) => setParam("date", v)} options={DATES} />
            <span className="flex-1" />
            <Filter label="Sort" sorts value={sort} onChange={(v) => setParam("sort", v === "edited" ? "" : v)} options={SORTS} />
            <Segmented label="View" value={view} onChange={(v) => setParam("view", v === "list" ? v : "")} options={[{ id: "grid", label: <LayoutGrid />, title: "Pictures" }, { id: "list", label: <List />, title: "List" }]} />
          </div>
          {made.size > 1 && (
            <ScrollRow className="gap-2" label="Format">
              <Chip on={!type} onClick={() => setParam("type", "")}>All</Chip>
              {TYPES.filter((t) => made.has(t) || t === type).map((t) => (
                <Chip key={t} on={type === t} onClick={() => setParam("type", type === t ? "" : t)} className="inline-flex items-center gap-2"><FormatMark format={t} className="size-4" />{FORMAT_LABEL[t]}</Chip>
              ))}
            </ScrollRow>
          )}
        </div>
      )}
      {!data ? (
        !error && <SheetBones />
      ) : !data.length ? (
        <Empty title={chosen ? `Nothing for ${chosen.name} yet` : "Nothing made yet"} action={<Button variant="primary" icon={<Plus className="size-5" />} onClick={() => openCreate()}>Create something</Button>}>
          Pick a format or a template and it opens in your brand's colours and type
        </Empty>
      ) : !list.length ? (
        <Empty title="Nothing matches" action={<Button onClick={() => setParams({}, { replace: true })}>Show everything</Button>}>Try other words, or fewer filters</Empty>
      ) : view === "list" ? (
        <ListView items={list} brandName={several ? nameOf : undefined} />
      ) : (
        <ContactSheet>{list.map((p) => <ProjectTile key={p.brand + p.id} p={p} brandName={several ? nameOf(p.brand) : undefined} />)}</ContactSheet>
      )}
      {filtering && list.length > 0 && <Button variant="ghost" className="mt-8" onClick={() => setParams(view === "list" ? { view } : {}, { replace: true })}>Clear filters</Button>}
    </>
  );
}

function ListView({ items, brandName }: { items: ProjectSummary[]; brandName?: (slug: string) => string }) {
  const { brands } = useStudioBrand();
  return (
    <ul>
      {items.map((p) => {
        const brand = brandName && brands?.find((b) => b.slug === p.brand);
        return (
          <li key={p.brand + p.id} className="relative flex items-center rounded-xl pr-2 transition-colors duration-100 hover:bg-hover">
            <Link to={`/projects/${p.brand}/${p.id}`} className="flex min-w-0 flex-1 items-center gap-4 rounded-xl p-2">
              <span className="flex size-14 flex-none items-center justify-center rounded-lg bg-ground"><ProjectFrame p={p} size={44} className="rounded-[3px]" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body font-semibold">{p.name}</span>
                <span className="flex items-center gap-1.5 text-caption text-ink-3"><FormatMark format={p.format} className="size-3.5" />{FORMAT_LABEL[p.format] || p.format}</span>
              </span>
              {brand && <span className="flex w-52 flex-none items-center gap-2 text-body text-ink-2 @max-4xl:hidden"><BrandMark brand={brand} className="size-6 !rounded-md !text-meta" /><span className="truncate">{brand.name}</span></span>}
              <span className="w-24 flex-none @max-2xl:hidden"><Badge status={p.status} /></span>
              <span className="w-24 flex-none text-right text-caption text-ink-3 @max-lg:hidden">{ago(p.updated)}</span>
            </Link>
            <ProjectMenu p={p} />
          </li>
        );
      })}
    </ul>
  );
}

/** A choice in a menu: a filter that can be off, or with `sorts` an order that's always one of them */
function Filter({ label, value, onChange, options, sorts }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; sorts?: boolean }) {
  const chosen = options.find(([k]) => k === value)?.[1];
  const choices: [string, string][] = sorts ? options : [["", `Any ${label === "Edited" ? "time" : label.toLowerCase()}`], ...options];
  return (
    <Popover
      label={sorts ? `Sorted by ${chosen?.toLowerCase()}` : undefined}
      area={sorts ? "bottom span-left" : undefined}
      triggerClass={cx("flex h-10 items-center gap-2 rounded-lg px-3 text-body font-medium transition-colors duration-150 hover:bg-hover hover:text-ink", value && !sorts ? "bg-hover text-ink" : "text-ink-2")}
      trigger={sorts ? <><ArrowDownUp className="size-[18px]" strokeWidth={1.75} /><span className="@max-2xl:sr-only">{chosen}</span></> : <>{chosen || label}<ChevronDown className="size-4 text-ink-3" /></>}
    >
      {choices.map(([k, l]) => (
        <button key={k} aria-pressed={value === k} onClick={() => onChange(k)} className={popItem}>
          <Check className={cx("size-4 text-cobalt", value !== k && "invisible")} strokeWidth={2.25} />
          {l}
        </button>
      ))}
    </Popover>
  );
}
