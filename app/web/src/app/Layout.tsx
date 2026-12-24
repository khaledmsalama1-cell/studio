import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Outlet, matchPath, useLocation, useNavigate } from "react-router";
import type { JobSummary } from "@/shared/api/types";
import { agentState, type Draft } from "@/features/agents";
import { CreateDialog, type CreateStart } from "@/features/create";
import { SearchPalette } from "@/features/home";
import { useJobFeed } from "@/features/jobs";
import { NowPlaying } from "@/features/library";
import { useToast, type Toast } from "@/shared/ui/Toast";
import { cx } from "@/shared/ui/ui";
import { BottomBar, PAGES, Sidebar } from "./Navigation";
import { SidePanel } from "./SidePanel";
import { TaskStrip } from "./TaskStrip";

export type PanelView = "chat" | "activity";
type Shell = {
  jobs: JobSummary[];
  /** The brand picked in the sidebar, or "" for all of them. Use useStudioBrand() for more than its slug */
  brand: string;
  setBrand: (slug: string) => void;
  /** A short message over the page, with a way back if there is one */
  say: (toast: Toast) => void;
  /** Show a task: agent work as a conversation, anything else as its log */
  openJob: (job: Pick<JobSummary, "id" | "kind">) => void;
  openCreate: (start?: CreateStart) => void;
  openSearch: () => void;
  panel: PanelView | null;
  openPanel: (view: PanelView | null) => void;
  /** The conversation that's open, by its id or its first task's id; null is a new one */
  thread: string | null;
  openThread: (id: string | null) => void;
  /** Unsent messages, by conversation */
  drafts: Record<string, Draft>;
  setDraft: (key: string, draft: Draft) => void;
  /** Start a new conversation with this already written */
  compose: (draft: Draft) => void;
  /** The log shown in the panel's Activity view */
  log: string | null;
  openLog: (id: string | null) => void;
};
const ShellCtx = createContext<Shell | null>(null);
/** What every page can use from the window around it: running tasks, the agent panel, Create and Search */
export const useShell = () => useContext(ShellCtx)!;

/** State that survives a reload of the tab, or with localStorage the studio being closed */
function useKept<T>(key: string, start: T, storage: "sessionStorage" | "localStorage" = "sessionStorage") {
  const [value, setValue] = useState<T>(() => {
    try {
      return JSON.parse(window[storage].getItem(key) || "null") ?? start;
    } catch {
      return start;
    }
  });
  useEffect(() => {
    try {
      window[storage].setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value, storage]);
  return [value, setValue] as const;
}

export function Layout() {
  const jobs = useJobFeed();
  const location = useLocation();
  const navigate = useNavigate();
  const onAgentPage = location.pathname.startsWith("/agent");
  // The editor needs the whole window: it brings its own bar and tools instead of the sidebar
  const editing = !!matchPath("/projects/:brand/:id", location.pathname);

  const [panel, setPanel] = useKept<PanelView | null>("studio-panel", null);
  const [thread, setThread] = useKept<string | null>("studio-thread", null);
  const [drafts, setDrafts] = useKept<Record<string, Draft>>("studio-drafts", {});
  const [brand, setBrand] = useKept("studio-brand", "", "localStorage");
  const [log, setLog] = useState<string | null>(null);
  const { say, view: toast } = useToast();
  const [searching, setSearching] = useState(false);
  // One Create picker for the whole app: the sidebar, a day in the plan, and any ?new=1 link.
  // Research is the exception: there ?new=1 opens its own "Research an account" form.
  const [create, setCreate] = useState<CreateStart | null>(null);

  const openThread = useCallback((id: string | null) => (setThread(id), onAgentPage || setPanel("chat")), [onAgentPage, setThread, setPanel]);
  const openLog = useCallback((id: string | null) => (setLog(id), setPanel("activity")), [setPanel]);
  const setDraft = useCallback((key: string, draft: Draft) => setDrafts((all) => ({ ...all, [key]: draft })), [setDrafts]);
  const shell = useMemo<Shell>(
    () => ({
      jobs, brand, setBrand, say, panel, thread, drafts, log,
      openPanel: setPanel,
      openThread,
      openLog,
      setDraft,
      openJob: (j) => (j.kind === "claude" ? openThread(j.id) : openLog(j.id)),
      openCreate: (s) => setCreate(s || {}),
      openSearch: () => setSearching(true),
      compose: (draft) => (setDraft("new", { ...draft, filled: Date.now() }), openThread(null)),
    }),
    [jobs, brand, setBrand, say, panel, thread, drafts, log, setPanel, openThread, openLog, setDraft]
  );

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (p.get("new") === "1" && location.pathname !== "/research") {
      setCreate({ brand: p.get("brand") || undefined });
      p.delete("new");
      navigate({ pathname: location.pathname, search: p.toString() }, { replace: true });
    } else if (p.has("brand") && ["/projects", "/plan", "/templates"].includes(location.pathname)) {
      // A link to one brand's projects switches the studio to that brand
      setBrand(p.get("brand")!);
      p.delete("brand");
      navigate({ pathname: location.pathname, search: p.toString() }, { replace: true });
    }
  }, [location, navigate, setBrand]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      if (e.key === "k") (e.preventDefault(), setSearching((on) => !on));
      if (e.key === "j" && !onAgentPage) {
        e.preventDefault();
        flushSync(() => setPanel((v) => (v ? null : "chat")));
        document.querySelector<HTMLElement>("#side-panel textarea")?.focus(); // ready to type
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onAgentPage, setPanel]);

  // The tab says so when an agent is waiting, for when you're somewhere else
  const { waiting } = agentState(jobs);
  const here = PAGES.find((n) => (n.to === "/" ? location.pathname === "/" : location.pathname.startsWith(n.to)))?.label;
  useEffect(() => {
    document.title = `${waiting ? `(${waiting}) ` : ""}${here ? `${here} · ` : ""}Studio`;
  }, [here, waiting]);

  return (
    <ShellCtx.Provider value={shell}>
      <CreateDialog open={!!create} start={create || undefined} onClose={() => setCreate(null)} />
      <SearchPalette open={searching} onClose={() => setSearching(false)} />
      <a href="#main" className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-3 focus-visible:left-3 focus-visible:z-50 focus-visible:rounded-lg focus-visible:bg-raised focus-visible:px-4 focus-visible:py-2 focus-visible:text-body">Skip to content</a>
      <div className="flex h-dvh max-md:flex-col">
        {!editing && <Sidebar />}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {/* Pages respond to this box, not the window, so they reflow when the panel opens */}
          <main id="main" tabIndex={-1} className={cx("@container min-h-0 flex-1 outline-none", onAgentPage || editing ? "overflow-hidden" : "overflow-y-auto [scrollbar-gutter:stable]")}>
            {onAgentPage || editing ? (
              <Outlet />
            ) : (
              <div className="mx-auto max-w-[1440px] px-4 py-6 @2xl:px-8 @5xl:px-10 @5xl:py-9">
                <Outlet />
              </div>
            )}
          </main>
          <TaskStrip />
          <NowPlaying />
        </div>
        {panel && !onAgentPage && <SidePanel />}
        {!editing && <BottomBar />}
      </div>
      {toast}
    </ShellCtx.Provider>
  );
}

export function Section({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="mb-14">
      <div className="mb-5 flex items-baseline justify-between gap-3">
        <h2 className="text-section">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}
