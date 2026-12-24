import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { Plus, Radar, Search } from "lucide-react";
import { useShell } from "@/app/Layout";
import { Disc, useWho } from "@/features/agents";
import { useBrands } from "@/features/brands/api";
import { FORMAT_LABEL } from "@/features/projects";
import { useProjects } from "@/features/projects/api";
import { PLATFORM_LABEL } from "@/features/research";
import { useResearchList } from "@/features/research/api";
import { cx } from "@/shared/ui/ui";
import { searchStudio, type SearchResult } from "./model";

type Hit = { key: string; label: string; meta: string; icon: ReactNode; go: () => void };

/** Find a brand, project or report from anywhere with Ctrl K, or turn what was typed into work */
export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal();
    if (!open && ref.current?.open) ref.current.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label="Search" className="mx-auto mt-[12vh] w-[min(600px,calc(100%-24px))] overflow-hidden rounded-[var(--radius-panel)] border border-line-soft bg-raised p-0 text-ink shadow-float backdrop:bg-black/40">
      {open && <Palette onClose={onClose} />}
    </dialog>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const nav = useNavigate();
  const { openCreate, compose } = useShell();
  const who = useWho();
  // Everything is local and small, so it's searched here
  const { data: projects } = useProjects();
  const { data: brands } = useBrands();
  const { data: research } = useResearchList();

  const hits = useMemo<Hit[]>(() => {
    const text = q.trim();
    // Nothing typed yet: what was worked on last
    const found = text ? searchStudio(text, { brands, projects, research }) : (projects || []).slice(0, 6).map((p): SearchResult => ({ kind: "project", key: p.brand + p.id, label: p.name, to: `/projects/${p.brand}/${p.id}`, project: p }));
    return [
      ...found.map((r) => ({ key: r.key, label: r.label, ...look(r), go: () => nav(r.to) })),
      ...(text
        ? [
            { key: "create", label: `Create “${text}”`, meta: "Pick a format", icon: <Plus className="size-[18px] text-ink-3" strokeWidth={1.75} />, go: () => openCreate({ query: text }) },
            { key: "ask", label: `Ask ${who}: ${text}`, meta: "New conversation", icon: <Disc className="size-4" />, go: () => compose({ text }) },
          ]
        : []),
    ];
  }, [q, projects, brands, research, nav, openCreate, compose, who]);
  useEffect(() => setActive(0), [q]);
  const go = (h?: Hit) => h && (onClose(), h.go());

  return (
    <>
      <label className="flex h-14 items-center gap-3 px-5">
        <Search className="size-5 flex-none text-ink-3" strokeWidth={1.5} />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
            if (step && hits.length) (e.preventDefault(), setActive((active + step + hits.length) % hits.length));
            if (e.key === "Enter") (e.preventDefault(), go(hits[active]));
          }}
          placeholder="Search projects, brands and research"
          aria-label="Search projects, brands and research"
          role="combobox"
          aria-expanded
          aria-controls="search-results"
          aria-activedescendant={hits.length ? `hit-${active}` : undefined}
          className="h-full min-w-0 flex-1 bg-transparent text-ui placeholder:text-ink-3 focus:outline-none focus-visible:outline-none"
        />
      </label>
      {hits.length > 0 && (
        <ul id="search-results" role="listbox" aria-label={q ? "Results" : "Recent projects"} className="max-h-[50vh] overflow-y-auto border-t border-line-soft p-1.5">
          {hits.map((h, i) => (
            <li key={h.key} id={`hit-${i}`} role="option" aria-selected={i === active} onMouseMove={() => setActive(i)} onClick={() => go(h)} className={cx("flex h-11 cursor-pointer items-center gap-3 rounded-lg px-3.5", i === active && "bg-hover")}>
              <span className="flex size-5 flex-none items-center justify-center">{h.icon}</span>
              <span className="min-w-0 flex-1 truncate text-body">{h.label}</span>
              <span className="flex-none text-meta text-ink-3">{h.meta}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** How a result looks: its meta line and a small swatch or icon */
function look(r: SearchResult): { meta: string; icon: ReactNode } {
  if (r.kind === "brand") return { meta: "Brand", icon: <span className="size-[18px] rounded-full" style={{ background: r.brand.colors.primary, boxShadow: `inset 0 0 0 4px ${r.brand.colors.accent}` }} /> };
  if (r.kind === "project") return { meta: `${FORMAT_LABEL[r.project.format] || r.project.format}, ${r.project.brand}`, icon: <span className="h-[18px] w-3 rounded-[3px]" style={{ background: r.project.colors.primary }} /> };
  return { meta: `Research, ${PLATFORM_LABEL[r.research.platform] || r.research.platform}`, icon: <Radar className="size-[18px] text-ink-3" strokeWidth={1.5} /> };
}
