import { useMemo, useState, type DragEvent, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Check, ChevronLeft, ChevronRight, CircleAlert, FileText, Plus } from "lucide-react";
import type { ProjectSummary } from "@/shared/api/types";
import { ago, count } from "@/shared/format";
import { useJobs } from "@/app/Layout";
import { AGENT_SHORT, useAgents } from "@/features/agents/api";
import { useBrands } from "@/features/brands/api";
import { FORMAT_LABEL, ProjectFrame } from "@/features/projects";
import { setPublishAt, useProjects } from "@/features/projects/api";
import { Button, Dialog, Empty, ErrorNote, PageHeader, Select, cx } from "@/shared/ui/ui";
import { Markdown } from "@/shared/ui/Markdown";
import { usePlanDocs, type PlanDoc } from "./api";
import { byDay, dayDate, dayKey, dayLabel, isLate, monthWeeks, timeOf, unplanned } from "./model";

type WeekLocale = Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
/** The week starts where the reader's calendar does; Monday where the browser can't say */
function firstDayOfWeek() {
  const l = new Intl.Locale(navigator.language) as WeekLocale;
  return ((l.getWeekInfo?.() || l.weekInfo)?.firstDay ?? 1) % 7;
}
const DRAG = "application/x-studio-project";

export default function PlanPage() {
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { openCreate } = useJobs();
  const who = AGENT_SHORT[useAgents().activeId];
  const { data, isLoading, error } = useProjects();
  const { data: brands } = useBrands();
  const { data: docs } = usePlanDocs();
  const [moveErr, setMoveErr] = useState<unknown>(null);
  const [doc, setDoc] = useState<PlanDoc | null>(null);

  // Month and brand live in the URL, like the filters on Projects
  const today = dayKey(new Date());
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.get("m") || "") ? params.get("m")! : today.slice(0, 7);
  const brand = params.get("brand") || "";
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };
  const first = dayDate(`${month}-01`);
  const step = (d: number) => set("m", dayKey(new Date(first.getFullYear(), first.getMonth() + d, 1)).slice(0, 7));

  const projects = useMemo(() => (data || []).filter((p) => !brand || p.brand === brand), [data, brand]);
  const days = useMemo(() => byDay(projects), [projects]);
  const waiting = useMemo(() => unplanned(projects), [projects]);
  const weeks = useMemo(() => monthWeeks(month, firstDayOfWeek()), [month]);
  const planDocs = (docs || []).filter((d) => !brand || d.brand === brand);
  const brandName = (slug: string) => brands?.find((b) => b.slug === slug)?.name || slug;

  /** Put a project on a day, keeping its time; an empty day takes it off the plan */
  const move = async (p: { brand: string; id: string; time: string }, day: string) => {
    setMoveErr(null);
    try {
      await setPublishAt(p.brand, p.id, day && p.time ? `${day}T${p.time}` : day);
      await qc.invalidateQueries();
    } catch (e) {
      setMoveErr(e);
    }
  };
  const dropOn = (day: string) => ({
    onDragOver: (e: DragEvent) => e.dataTransfer.types.includes(DRAG) && e.preventDefault(),
    onDrop: (e: DragEvent) => {
      const raw = e.dataTransfer.getData(DRAG);
      if (!raw) return;
      e.preventDefault();
      move(JSON.parse(raw), day);
    },
  });
  const askForPlan = () => {
    const slug = brand || brands?.[0]?.slug;
    nav("/claude", { state: { prompt: `/content-calendar ${slug ? `${slug} ` : ""}${first.toLocaleDateString("en", { month: "long", year: "numeric" })}` } });
  };

  return (
    <>
      <PageHeader
        title="Plan"
        subtitle="What goes out when, and what still needs work before it can"
        actions={
          <>
            {(brands?.length || 0) > 1 && (
              <Select value={brand} onChange={(e) => set("brand", e.target.value)} className="w-48" aria-label="Brand">
                <option value="">All brands</option>
                {brands!.map((b) => (
                  <option key={b.slug} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </Select>
            )}
            <Button onClick={askForPlan}>Ask {who} for a plan</Button>
          </>
        }
      />
      <ErrorNote error={error || moveErr} />
      {isLoading ? (
        <p className="text-ink-3">Loading the plan…</p>
      ) : (
        <>
          <div className="mb-4 flex items-center gap-1">
            <h2 className="mr-auto text-section">{first.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2>
            {month !== today.slice(0, 7) && (
              <Button variant="ghost" onClick={() => set("m", "")}>
                Today
              </Button>
            )}
            <Button variant="ghost" className="w-10 !px-0" onClick={() => step(-1)} aria-label="Previous month" icon={<ChevronLeft className="size-5" />} />
            <Button variant="ghost" className="w-10 !px-0" onClick={() => step(1)} aria-label="Next month" icon={<ChevronRight className="size-5" />} />
          </div>

          {/* Wide windows get the month; narrow ones a list of the days that have something */}
          <div className="mb-10 overflow-hidden rounded-[var(--radius-panel)] border border-line-soft bg-surface max-lg:hidden">
            <div className="grid grid-cols-7 border-b border-line-soft text-caption text-ink-3">
              {weeks[0].map((d) => (
                <div key={d} className="px-3 py-2">
                  {dayDate(d).toLocaleDateString(undefined, { weekday: "short" })}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-px bg-line-soft">
              {weeks.flat().map((d) => (
                <Day key={d} day={d} today={today} inMonth={d.startsWith(month)} onCreate={() => openCreate({ brand: brand || undefined, publishAt: d })} {...dropOn(d)}>
                  {days.get(d)?.map((p) => <PlanItem key={p.brand + p.id} p={p} />)}
                </Day>
              ))}
            </div>
          </div>
          <Agenda days={days} month={month} brandName={brandName} />

          <section className="mb-10" {...dropOn("")}>
            <div className="mb-4 flex items-baseline gap-3">
              <h2 className="text-section">No date yet</h2>
              {!!waiting.length && <p className="mr-auto text-caption text-ink-3 max-lg:hidden">Drag one onto a day, or pick its date</p>}
              {!!waiting.length && <span className="text-caption text-ink-3 tabular-nums max-lg:ml-auto">{count(waiting.length, "project")}</span>}
            </div>
            {waiting.length ? (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {waiting.map((p) => (
                  <li key={p.brand + p.id} draggable onDragStart={(e) => startDrag(e, p)} className="flex cursor-grab items-center gap-3 rounded-xl border border-line-soft bg-surface p-3 active:cursor-grabbing">
                    <span className="flex w-12 flex-none justify-center">
                      <ProjectFrame p={p} size={48} className="rounded-[4px]" />
                    </span>
                    <Link to={`/projects/${p.brand}/${p.id}`} draggable={false} className="group min-w-0 flex-1">
                      <span className="block truncate text-body font-medium group-hover:text-cobalt">{p.name}</span>
                      <span className="block truncate text-meta text-ink-3">{FORMAT_LABEL[p.format] || p.format} · {brandName(p.brand)}</span>
                    </Link>
                    <PickDate name={p.name} onPick={(day) => move({ brand: p.brand, id: p.id, time: "" }, day)} />
                  </li>
                ))}
              </ul>
            ) : projects.length ? (
              <p className="text-body text-ink-2">Everything in production has a date. Drop a project here to take it off the plan.</p>
            ) : (
              <Empty title="Nothing to plan yet" action={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => openCreate()}>Create something</Button>}>
                Projects wait here until you give them a date
              </Empty>
            )}
          </section>

          {!!planDocs.length && (
            <section>
              <h2 className="mb-4 text-section">Calendars and campaigns</h2>
              <ul className="divide-y divide-line-soft rounded-[var(--radius-panel)] border border-line-soft bg-surface">
                {planDocs.map((d) => (
                  <li key={d.path}>
                    <button onClick={() => setDoc(d)} className="flex w-full items-center gap-4 px-5 py-3 text-left transition-colors duration-150 hover:bg-raised">
                      <FileText className="size-[18px] flex-none text-ink-3" strokeWidth={1.5} />
                      <span className="min-w-0 flex-1 truncate text-body font-medium">{d.title}</span>
                      <span className="text-caption text-ink-3 max-sm:hidden">{d.kind === "calendar" ? "Calendar" : "Campaign"} · {brandName(d.brand)}</span>
                      <span className="text-caption text-ink-3">{ago(d.updated)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
      <Dialog open={!!doc} onClose={() => setDoc(null)} title={doc?.title || ""} wide>
        {doc && <Markdown text={doc.text.replace(/^#\s+.+$/m, "")} />}
      </Dialog>
    </>
  );
}

const startDrag = (e: DragEvent, p: ProjectSummary) => {
  e.dataTransfer.setData(DRAG, JSON.stringify({ brand: p.brand, id: p.id, time: timeOf(p) }));
  e.dataTransfer.effectAllowed = "move";
};

/** One square of the month */
function Day({ day, today, inMonth, onCreate, children, ...drop }: { day: string; today: string; inMonth: boolean; onCreate: () => void; children: ReactNode; onDragOver: (e: DragEvent) => void; onDrop: (e: DragEvent) => void }) {
  return (
    <div {...drop} className={cx("group/day flex min-h-32 min-w-0 flex-col gap-1 p-1.5", inMonth ? "bg-surface" : "bg-ground")}>
      <div className="flex h-6 items-center justify-between pl-1.5">
        <span className={cx("text-caption tabular-nums", day === today ? "-ml-1.5 flex size-6 items-center justify-center rounded-full bg-inverse font-medium text-on-inverse" : inMonth ? "text-ink-2" : "text-ink-3")}>{Number(day.slice(8))}</span>
        {day >= today && (
          <button onClick={onCreate} aria-label={`Create something for ${dayLabel(day)}`} title="Create something for this day" className="flex size-6 items-center justify-center rounded-md text-ink-3 opacity-0 transition-[opacity,color] duration-150 group-hover/day:opacity-100 hover:bg-line-soft hover:text-ink focus-visible:opacity-100">
            <Plus className="size-4" />
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

/** Posted, late, needs work or ready: `text` in full, `short` for a day in the month */
function state(p: ProjectSummary) {
  const mark = "size-3.5 flex-none";
  if (p.status === "posted") return { text: "Posted", short: "Posted", icon: <Check className={cx(mark, "text-ink-3")} strokeWidth={2} /> };
  const left = p.fixes ? `${p.fixes} to fix` : "Ready to post";
  if (isLate(p)) return { text: `Late, ${left.toLowerCase()}`, short: "Late", icon: <CircleAlert className={cx(mark, "text-danger")} strokeWidth={2} /> };
  return { text: left, short: p.fixes ? left : "Ready", icon: p.fixes ? <span className="mx-1 size-1.5 flex-none rounded-full bg-signal" /> : <Check className={cx(mark, "text-ok")} strokeWidth={2} /> };
}

function PlanItem({ p }: { p: ProjectSummary }) {
  const s = state(p);
  return (
    <Link
      to={`/projects/${p.brand}/${p.id}`}
      draggable
      onDragStart={(e) => startDrag(e, p)}
      title={[p.name, timeOf(p), s.text].filter(Boolean).join(", ")}
      className={cx("flex items-center gap-2 rounded-lg border border-line-soft bg-raised p-1.5 transition-colors duration-150 hover:border-ink-3/50", p.status === "posted" && "opacity-70")}
    >
      <span className="flex-none max-xl:hidden">
        <ProjectFrame p={p} size={32} className="rounded-[2px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-meta font-medium break-words">{p.name}</span>
        <span className="flex items-center gap-1 text-meta text-ink-3 tabular-nums">
          {s.icon}
          <span className="truncate">{timeOf(p) || s.short}</span>
        </span>
      </span>
    </Link>
  );
}

function Agenda({ days, month, brandName }: { days: Map<string, ProjectSummary[]>; month: string; brandName: (s: string) => string }) {
  const list = [...days.keys()].filter((d) => d.startsWith(month)).sort();
  if (!list.length) return <p className="mb-10 text-body text-ink-2 lg:hidden">Nothing planned this month. Give a project below a date.</p>;
  return (
    <ul className="mb-10 space-y-4 lg:hidden">
      {list.map((d) => (
        <li key={d}>
          <h3 className="mb-2 text-caption font-medium text-ink-2">{dayLabel(d)}</h3>
          <div className="space-y-2">
            {days.get(d)!.map((p) => (
              <Link key={p.brand + p.id} to={`/projects/${p.brand}/${p.id}`} className="flex items-center gap-3 rounded-xl border border-line-soft bg-surface p-3">
                <span className="flex w-10 flex-none justify-center">
                  <ProjectFrame p={p} size={40} className="rounded-[3px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body font-medium">{p.name}</span>
                  <span className="block truncate text-meta text-ink-3">
                    {timeOf(p) && `${timeOf(p)} · `}
                    {brandName(p.brand)}
                  </span>
                </span>
                <span className="flex flex-none items-center gap-1.5 text-meta text-ink-2">
                  {state(p).icon}
                  {state(p).text}
                </span>
              </Link>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The browser's own date picker behind an icon: the way to plan without dragging */
function PickDate({ name, onPick }: { name: string; onPick: (day: string) => void }) {
  return (
    <span className="relative flex size-9 flex-none items-center justify-center rounded-lg text-ink-3 transition-colors duration-150 focus-within:text-ink focus-within:ring-2 focus-within:ring-cobalt/40 hover:bg-line-soft hover:text-ink">
      <CalendarPlus className="size-[18px]" strokeWidth={1.5} aria-hidden />
      <input
        type="date"
        aria-label={`Set a date for ${name}`}
        title="Set a date"
        className="absolute inset-0 cursor-pointer opacity-0"
        onClick={(e) => e.currentTarget.showPicker()}
        onChange={(e) => e.target.value >= "2000" && onPick(e.target.value)} // a typed year goes through 0002 first
      />
    </span>
  );
}
