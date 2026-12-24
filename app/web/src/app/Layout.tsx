import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { Blocks, ChevronUp, Clapperboard, Plus, Headphones, LayoutGrid, ListChecks, MessageSquareText, Monitor, Moon, Palette, Radar, Settings, Sun, type LucideIcon } from "lucide-react";
import { useTheme } from "@/shared/theme";
import { useAgents, AGENT_SHORT } from "@/features/agents";
import { NowPlaying } from "@/features/library";
import { useJobFeed } from "@/features/jobs";
import type { JobSummary } from "@/shared/api/types";
import { JobLog, Duration } from "@/features/jobs";
import { CreateDialog, type CreateStart } from "@/features/create";
import { cx, navItem } from "@/shared/ui/ui";

type Ctx = { jobs: JobSummary[]; openJob: (id: string) => void; openCreate: (start?: CreateStart & { brand?: string }) => void };
const JobsCtx = createContext<Ctx>({ jobs: [], openJob: () => {}, openCreate: () => {} });
export const useJobs = () => useContext(JobsCtx);

const NAV = [
  { to: "/", label: "Today", icon: LayoutGrid, end: true },
  { to: "/brands", label: "Brands", icon: Palette },
  { to: "/projects", label: "Projects", icon: Clapperboard },
  { to: "/library", label: "Library", icon: Headphones },
  { to: "/research", label: "Research", icon: Radar },
  { to: "/claude", label: "Ask Claude", icon: MessageSquareText },
  { to: "/apps", label: "Apps", icon: Blocks },
  { to: "/jobs", label: "Activity", icon: ListChecks },
];

export function Layout() {
  const jobs = useJobFeed();
  const [open, setOpen] = useState<string | null>(null);
  const [dock, setDock] = useState(false);
  const openJob = (id: string) => {
    setOpen(id);
    setDock(true);
  };
  // One Create picker for the whole app: rail button, Home shortcuts, and any ?new=1 link.
  // Research is the exception: there ?new=1 opens its own "Research an account" form.
  const [create, setCreate] = useState<(CreateStart & { brand?: string }) | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (p.get("new") === "1" && location.pathname !== "/research") {
      setCreate({ brand: p.get("brand") || undefined });
      p.delete("new");
      navigate({ pathname: location.pathname, search: p.toString() }, { replace: true });
    }
  }, [location, navigate]);
  const here = location.pathname.startsWith("/settings") ? "Settings" : NAV.find((n) => (n.end ? n.to === location.pathname : location.pathname.startsWith(n.to)))?.label;
  useEffect(() => {
    document.title = here ? `${here} · Studio` : "Studio";
  }, [here]);
  return (
    <JobsCtx.Provider value={{ jobs, openJob, openCreate: (s) => setCreate(s || {}) }}>
      <CreateDialog open={!!create} start={create || undefined} defaultBrand={create?.brand} onClose={() => setCreate(null)} />
      <a href="#main" className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-3 focus-visible:left-3 focus-visible:z-50 focus-visible:rounded-lg focus-visible:bg-raised focus-visible:px-4 focus-visible:py-2 focus-visible:text-body">Skip to content</a>
      <div className="flex h-full">
        <Rail onCreate={() => setCreate({})} />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <main id="main" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto outline-none [scrollbar-gutter:stable]">
            <div className="mx-auto max-w-[1320px] px-4 py-6 md:px-8 md:py-8">
              <Outlet />
            </div>
          </main>
          <NowPlaying />
          <Dock jobs={jobs} open={open} setOpen={setOpen} expanded={dock} setExpanded={setDock} />
        </div>
      </div>
    </JobsCtx.Provider>
  );
}

/** The studio mark. The dark block follows the text colour so it stays visible in dark mode. */
export function Logo({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cx("flex-none text-ink", className)} aria-hidden>
      <rect x="3" y="3" width="11" height="26" rx="3" fill="#2747E8" />
      <rect x="18" y="3" width="11" height="12" rx="3" fill="currentColor" />
      <circle cx="23.5" cy="23" r="5.5" fill="#F5C518" />
    </svg>
  );
}

/** Main navigation. In a narrow window it keeps only its icons */
function Rail({ onCreate }: { onCreate: () => void }) {
  const { activeId } = useAgents();
  const row = (to: string, label: string, Icon: LucideIcon, end?: boolean) => (
    <NavLink key={to} to={to} end={end} title={label} className={({ isActive }) => cx(navItem(isActive), "max-lg:h-10 max-lg:justify-center max-lg:px-0")}>
      <Icon />
      <span className="max-lg:sr-only">{label}</span>
    </NavLink>
  );
  return (
    <nav aria-label="Main" className="relative flex w-14 flex-none flex-col gap-0.5 overflow-y-auto border-r border-line-soft bg-surface px-2 py-5 [scrollbar-width:none] lg:w-[240px] lg:px-4">
      <div className="mb-6 flex items-center gap-2.5 max-lg:justify-center lg:px-2">
        <Logo />
        <span className="font-display text-ui font-medium tracking-[-0.01em] max-lg:sr-only">Studio</span>
      </div>
      <button onClick={onCreate} title="Create" className="mb-4 flex h-10 flex-none items-center gap-2.5 rounded-lg bg-cobalt-fill px-3 text-body font-medium text-white transition-[background-color,transform] duration-150 hover:bg-cobalt-fill-hover active:scale-[0.98] max-lg:justify-center max-lg:px-0">
        <Plus className="size-[18px]" strokeWidth={2} />
        <span className="max-lg:sr-only">Create</span>
      </button>
      {NAV.map(({ to, label, icon, end }) => row(to, to === "/claude" ? `Ask ${AGENT_SHORT[activeId]}` : label, icon, end))}
      <div className="mt-auto flex flex-col gap-3 pt-4">
        <ThemeSwitch />
        {row("/settings", "Settings", Settings)}
      </div>
    </nav>
  );
}

function ThemeSwitch() {
  const [pref, setPref] = useTheme();
  const opts = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "Match system", icon: Monitor },
  ] as const;
  return (
    <div role="radiogroup" aria-label="Theme" className="mx-1 flex flex-none rounded-lg bg-ground p-0.5 max-lg:hidden">
      {opts.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          role="radio"
          aria-checked={pref === id}
          title={label}
          onClick={() => setPref(id)}
          className={cx("flex h-7 flex-1 items-center justify-center rounded-md px-2 transition-colors duration-150", pref === id ? "bg-raised text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-ink-3 hover:text-ink")}
        >
          <Icon className="size-4" strokeWidth={1.5} />
          <span className="sr-only">{label}</span>
        </button>
      ))}
    </div>
  );
}

/** The render queue: always visible at the bottom, like an editing suite. */
function Dock({ jobs, open, setOpen, expanded, setExpanded }: { jobs: JobSummary[]; open: string | null; setOpen: (id: string | null) => void; expanded: boolean; setExpanded: (v: boolean) => void }) {
  const running = jobs.filter((j) => j.status === "running");
  const recent = jobs.slice(0, 12);
  const latest = running[0] || jobs[0];
  return (
    <div className="flex-none border-t border-line-soft bg-surface">
      <button onClick={() => setExpanded(!expanded)} className="flex h-11 w-full items-center gap-3 px-4 text-left text-caption transition-colors duration-150 hover:bg-line-soft md:px-6" aria-expanded={expanded}>
        {running.length ? <span className="live-dot flex-none" /> : <span className="size-2 flex-none rounded-full bg-line" />}
        <span className="font-medium">{running.length ? `${running.length} running` : "Nothing running"}</span>
        {latest && (
          <span className="min-w-0 truncate text-ink-3">
            <span className="text-ink-2">{latest.title}</span> · {latest.status === "running" ? latest.lastLine || "starting…" : latest.status}
          </span>
        )}
        <ChevronUp className={cx("ml-auto size-4 flex-none text-ink-3 transition-transform", expanded && "rotate-180")} />
      </button>
      {expanded && (
        <div className="flex h-[min(46vh,420px)] border-t border-line-soft">
          <ul className="w-[300px] flex-none overflow-y-auto border-r border-line-soft py-1 max-md:w-[42%]">
            {recent.length === 0 && <li className="px-4 py-3 text-caption text-ink-3">Voiceovers, renders, research and Claude tasks show up here while they run.</li>}
            {recent.map((j) => (
              <li key={j.id}>
                <button onClick={() => setOpen(j.id)} className={cx("flex w-full items-center gap-2.5 px-4 py-2 text-left text-caption hover:bg-line-soft", open === j.id && "bg-line-soft")}>
                  {j.status === "running" ? <span className="live-dot flex-none" /> : <span className={cx("size-2 flex-none rounded-full", j.status === "done" ? "bg-ok" : j.status === "failed" ? "bg-danger" : "bg-line")} />}
                  <span className="min-w-0 flex-1 truncate">{j.title}</span>
                  <Duration job={j} />
                </button>
              </li>
            ))}
          </ul>
          <div className="min-w-0 flex-1">{open ? <JobLog id={open} compact /> : <p className="p-4 text-caption text-ink-3">Pick a task to see its output</p>}</div>
        </div>
      )}
    </div>
  );
}

export function Section({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="mb-12">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 className="text-section">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}
