import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { CornerDownLeft, Plus, Search, Telescope } from "lucide-react";
import { useShell } from "@/app/Layout";
import { PAGES } from "@/app/Navigation";
import { Disc, useWho } from "@/features/agents";
import { BrandMark, useStudioBrand } from "@/features/brands";
import { FORMATS, useCreate } from "@/features/create";
import { FORMAT_LABEL, ProjectFrame } from "@/features/projects";
import { useProjects } from "@/features/projects/api";
import { PLATFORM_LABEL } from "@/features/research";
import { useResearchList } from "@/features/research/api";
import { FormatMark } from "@/shared/ui/FormatMark";
import { cx } from "@/shared/ui/ui";
import { searchStudio, type SearchResult } from "./model";

type Hit = { key: string; group: string; label: string; meta?: string; icon: ReactNode; go: () => void };

/** Everything from the keyboard with Ctrl K: open work, start something, go to a page, or hand it to the agent */
export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal();
    if (!open && ref.current?.open) ref.current.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label="Search" className="mx-auto mt-[12vh] w-[min(640px,calc(100%-24px))] overflow-hidden rounded-panel bg-raised p-0 text-ink shadow-float !transition-none backdrop:bg-[rgb(18_20_31/0.55)]">
      {open && <Palette onClose={onClose} />}
    </dialog>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const nav = useNavigate();
  const { openCreate, compose } = useShell();
  const { create } = useCreate();
  const who = useWho();
  const { brands, nameOf } = useStudioBrand();
  // Everything is local and small, so it's searched here, across every brand
  const { data: projects } = useProjects();
  const { data: research } = useResearchList();
  const list = useRef<HTMLUListElement>(null);

  const text = q.trim();
  const hits = useMemo<Hit[]>(() => {
    const t = text.toLowerCase();
    const found: SearchResult[] = text ? searchStudio(text, { brands, projects, research }) : (projects || []).slice(0, 5).map((p) => ({ kind: "project", key: p.brand + p.id, label: p.name, to: `/projects/${p.brand}/${p.id}`, project: p }));
    const formats = text ? FORMATS.filter((f) => `new ${f.name} ${f.keywords}`.toLowerCase().includes(t)) : FORMATS.slice(0, 4);
    const pages = text ? PAGES.filter((p) => p.label.toLowerCase().startsWith(t)) : [];
    return [
      ...found.map((r) => ({ key: r.key, group: text ? "Open" : "Recent", label: r.label, ...look(r, nameOf), go: () => nav(r.to) })),
      ...pages.map((p) => ({ key: p.to, group: "Go to", label: p.label, icon: <CornerDownLeft className="size-[18px] text-ink-3" strokeWidth={1.75} />, go: () => nav(p.to) })),
      ...formats.map((f) => ({ key: f.id, group: "Create", label: `New ${f.name.toLowerCase()}`, meta: f.note, icon: <FormatMark format={f.id} />, go: () => create({ format: f.id }) })),
      ...(text
        ? [
            { key: "find", group: "Create", label: `Find a template for “${text}”`, icon: <Plus className="size-5 text-ink-3" strokeWidth={1.75} />, go: () => openCreate({ query: text }) },
            { key: "ask", group: who, label: `Ask ${who} “${text}”`, icon: <Disc className="size-[18px]" />, go: () => compose({ text }) },
          ]
        : []),
    ];
  }, [text, projects, brands, research, nameOf, nav, create, openCreate, compose, who]);
  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    list.current?.querySelector(`#hit-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active]);
  const go = (h?: Hit) => h && (onClose(), h.go());

  return (
    <>
      <label className="flex h-16 items-center gap-3.5 px-5">
        <Search className="size-[22px] flex-none text-ink-3" strokeWidth={1.75} />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
            if (step && hits.length) (e.preventDefault(), setActive((active + step + hits.length) % hits.length));
            if (e.key === "Enter") (e.preventDefault(), go(hits[active]));
          }}
          placeholder="Find work, start something, or go to a page"
          aria-label="Search"
          role="combobox"
          aria-expanded
          aria-controls="search-results"
          aria-activedescendant={hits.length ? `hit-${active}` : undefined}
          className="h-full min-w-0 flex-1 bg-transparent text-[18px] placeholder:text-ink-3 focus:outline-none focus-visible:outline-none"
        />
      </label>
      <ul ref={list} id="search-results" role="listbox" aria-label={text ? "Results" : "Suggestions"} className="max-h-[56vh] overflow-y-auto border-t border-line-soft px-2 pt-1 pb-2">
        {hits.map((h, i) => (
          <li key={h.group + h.key} role="presentation">
            {h.group !== hits[i - 1]?.group && <p aria-hidden className="px-3 pt-3 pb-1 text-meta font-medium text-ink-3">{h.group}</p>}
            <div id={`hit-${i}`} role="option" aria-selected={i === active} onMouseMove={() => i !== active && setActive(i)} onClick={() => go(h)} className={cx("flex h-12 cursor-pointer items-center gap-3 rounded-lg px-3", i === active && "bg-hover")}>
              <span className="flex size-8 flex-none items-center justify-center">{h.icon}</span>
              <span className="min-w-0 flex-1 truncate text-body font-medium">{h.label}</span>
              {h.meta && <span className="max-w-[40%] flex-none truncate text-caption text-ink-3">{h.meta}</span>}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** How a result looks: a picture of it, and what it is */
function look(r: SearchResult, nameOf: (slug: string) => string): { meta: string; icon: ReactNode } {
  if (r.kind === "brand") return { meta: "Brand", icon: <BrandMark brand={r.brand} className="size-7 !rounded-md !text-caption" /> };
  if (r.kind === "project") return { meta: `${FORMAT_LABEL[r.project.format] || r.project.format}, ${nameOf(r.project.brand)}`, icon: <ProjectFrame p={r.project} size={32} className="rounded-[2px]" /> };
  return { meta: `Research, ${PLATFORM_LABEL[r.research.platform] || r.research.platform}`, icon: <Telescope className="size-5 text-ink-3" strokeWidth={1.75} /> };
}
