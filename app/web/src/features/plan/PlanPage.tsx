import { useMemo, useState, type DragEvent, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Check, ChevronLeft, ChevronRight, CircleAlert, FileText, Plus } from "lucide-react";
import type { ProjectSummary } from "@/shared/api/types";
import { useShell } from "@/app/Layout";
import { Disc } from "@/features/agents";
import { useWho } from "@/features/agents/api";
import { useStudioBrand } from "@/features/brands";
import { FORMAT_LABEL, ProjectFrame } from "@/features/projects";
import { setPublishAt, useProjects } from "@/features/projects/api";
import { ago } from "@/shared/format";
import { FormatMark } from "@/shared/ui/FormatMark";
import { Markdown } from "@/shared/ui/Markdown";
import { ScrollRow } from "@/shared/ui/ScrollRow";
import { Button, Dialog, Empty, ErrorNote, IconButton, PageHeader, cx } from "@/shared/ui/ui";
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
  const qc = useQueryClient();
  const { openCreate, compose, say } = useShell();
  const who = useWho();
  const { brand, chosen, brands, nameOf } = useStudioBrand();
  const { data, error } = useProjects(chosen?.slug);
  const { data: docs } = usePlanDocs();
  const [doc, setDoc] = useState<PlanDoc | null>(null);

  // The month lives in the address, so a link can open one
  const today = dayKey(new Date());
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.get("m") || "") ? params.get("m")! : today.slice(0, 7);
  const setMonth = (m: string) => setParams(m && m !== today.slice(0, 7) ? { m } : {}, { replace: true });
  const first = dayDate(`${month}-01`);
  const step = (d: number) => setMonth(dayKey(new Date(first.getFullYear(), first.getMonth() + d, 1)).slice(0, 7));

  const days = useMemo(() => byDay(data || []), [data]);
  const waiting = useMemo(() => unplanned(data || []), [data]);
  const weeks = useMemo(() => monthWeeks(month, firstDayOfWeek()), [month]);
  const planDocs = (docs || []).filter((d) => !chosen || d.brand === chosen.slug);
  const several = !chosen && (brands?.length || 0) > 1;

  /** Put a project on a day, keeping its time; an empty day takes it off the plan. It can be undone */
  const move = async (p: ProjectSummary, day: string, undoing = false) => {
    const was = p.publishAt || "";
    const next = day.length > 10 ? day : day && timeOf(p) ? `${day}T${timeOf(p)}` : day;
    if (next === was) return;
    try {
      await setPublishAt(p.brand, p.id, next);
      await qc.invalidateQueries({ queryKey: ["projects"] });
      if (!undoing) say({ text: next ? `“${p.name}” goes out ${dayLabel(next.slice(0, 10)).replace(/^To/, "to")}` : `“${p.name}” is off the plan`, action: { label: "Undo", run: () => move({ ...p, publishAt: next }, was, true) } });
    } catch (e) {
      say({ text: e instanceof Error ? e.message : "The date couldn't be saved" });
    }
  };
  const dropOn = (day: string) => ({
    onDragOver: (e: DragEvent) => e.dataTransfer.types.includes(DRAG) && e.preventDefault(),
    onDrop: (e: DragEvent) => {
      const p = data?.find((x) => `${x.brand}/${x.id}` === e.dataTransfer.getData(DRAG));
      if (p) (e.preventDefault(), move(p, day));
    },
  });
  const askForPlan = () => compose({ text: `Plan ${first.toLocaleDateString("en", { month: "long", year: "numeric" })}, four posts a week`, skill: "content-calendar", about: brand && { brand: brand.slug, label: brand.name } });

  return (
    <>
      <PageHeader
        title={first.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
        actions={
          <>
            <Button variant="ghost" icon={<Disc className="size-4" />} onClick={askForPlan}>Ask {who} for a plan</Button>
            <span className="flex items-center">
              <IconButton label="Previous month" onClick={() => step(-1)}><ChevronLeft /></IconButton>
              <Button disabled={month === today.slice(0, 7)} onClick={() => setMonth("")}>Today</Button>
              <IconButton label="Next month" onClick={() => step(1)}><ChevronRight /></IconButton>
            </span>
          </>
        }
      />
      <ErrorNote error={error} />
      {!data ? (
        !error && <div className="bone h-[620px] !rounded-panel" />
      ) : !data.length ? (
        <Empty title="Nothing to plan yet" action={<Button variant="primary" icon={<Plus className="size-5" />} onClick={() => openCreate()}>Create something</Button>}>What you make waits here until you give it a day</Empty>
      ) : (
        <>
          {/* What still needs a day sits over the calendar, so it's one drag away */}
          <section {...dropOn("")} className="mb-6 rounded-panel bg-ground p-4">
            <h2 className="mb-3 flex items-baseline gap-2 text-body tracking-normal [font-stretch:100%]">
              {waiting.length ? "Needs a day" : "Everything has a day"}
              <span className="font-normal text-ink-3">{waiting.length ? <span className="@max-3xl:hidden">Drag one onto the calendar</span> : "Drop something here to take it off the plan"}</span>
            </h2>
            {waiting.length > 0 && (
              <ScrollRow className="gap-2.5" label="Needs a day">
                {waiting.map((p) => (
                  <div key={p.brand + p.id} draggable onDragStart={(e) => startDrag(e, p)} className="flex w-[264px] flex-none cursor-grab items-center gap-3 rounded-xl bg-raised p-2.5 shadow-[0_1px_2px_rgb(18_20_31/0.08)] active:cursor-grabbing">
                    <span className="flex w-11 flex-none justify-center"><ProjectFrame p={p} size={48} className="rounded-[3px]" /></span>
                    <Link to={`/projects/${p.brand}/${p.id}`} draggable={false} className="group min-w-0 flex-1">
                      <span className="block truncate text-body font-semibold group-hover:text-cobalt">{p.name}</span>
                      <span className="flex items-center gap-1.5 text-meta text-ink-3"><FormatMark format={p.format} className="size-3.5" /><span className="truncate">{[FORMAT_LABEL[p.format] || p.format, several && nameOf(p.brand)].filter(Boolean).join(", ")}</span></span>
                    </Link>
                    <PickDate name={p.name} onPick={(day) => move(p, day)} />
                  </div>
                ))}
              </ScrollRow>
            )}
          </section>

          {/* Wide windows get the month; narrow ones a list of the days that have something */}
          <div className="mb-14 @max-3xl:hidden">
            <div className="grid grid-cols-7 pb-2 text-caption font-medium text-ink-3">
              {weeks[0].map((d) => <div key={d} className="px-2.5">{dayDate(d).toLocaleDateString(undefined, { weekday: "short" })}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-px overflow-hidden rounded-panel border border-line-soft bg-line-soft">
              {weeks.flat().map((d) => (
                <Day key={d} day={d} today={today} inMonth={d.startsWith(month)} onCreate={() => openCreate({ publishAt: d })} {...dropOn(d)}>
                  {days.get(d)?.map((p) => <PlanItem key={p.brand + p.id} p={p} />)}
                </Day>
              ))}
            </div>
          </div>
          <Agenda days={days} month={month} nameOf={several ? nameOf : undefined} />
        </>
      )}
      {!!planDocs.length && (
        <section>
          <h2 className="mb-3 text-section">Written plans</h2>
          <ul className="grid grid-cols-1 gap-x-8 @3xl:grid-cols-2">
            {planDocs.map((d) => (
              <li key={d.path} className="border-t border-line-soft">
                <button onClick={() => setDoc(d)} className="flex w-full items-center gap-3 py-3 text-left hover:text-cobalt">
                  <FileText className="size-5 flex-none text-ink-3" strokeWidth={1.75} />
                  <span className="min-w-0 flex-1 truncate text-body font-medium">{d.title}</span>
                  <span className="flex-none text-caption text-ink-3">{several && `${nameOf(d.brand)}, `}{ago(d.updated)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Dialog open={!!doc} onClose={() => setDoc(null)} title={doc?.title || ""} wide>
        {doc && <Markdown text={doc.text.replace(/^#\s+.+$/m, "")} />}
      </Dialog>
    </>
  );
}

const startDrag = (e: DragEvent, p: ProjectSummary) => {
  e.dataTransfer.setData(DRAG, `${p.brand}/${p.id}`);
  e.dataTransfer.effectAllowed = "move";
};

/** One square of the month. It lights up while something is held over it */
function Day({ day, today, inMonth, onCreate, children, onDragOver, onDrop }: { day: string; today: string; inMonth: boolean; onCreate: () => void; children: ReactNode; onDragOver: (e: DragEvent) => void; onDrop: (e: DragEvent) => void }) {
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => (onDragOver(e), e.defaultPrevented && setOver(true))}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
      onDrop={(e) => (setOver(false), onDrop(e))}
      className={cx("group/day flex min-h-[118px] min-w-0 flex-col gap-1.5 p-1.5 transition-colors duration-100", over ? "bg-cobalt-soft" : inMonth ? "bg-surface" : "bg-ground")}
    >
      <div className="flex h-7 items-center justify-between">
        <span className={cx("flex size-7 items-center justify-center rounded-full text-body tabular-nums", day === today ? "bg-cobalt-fill font-semibold text-white" : inMonth && day >= today ? "font-medium text-ink" : "text-ink-3")}>{Number(day.slice(8))}</span>
        {day >= today && (
          <button onClick={onCreate} aria-label={`Create something for ${dayLabel(day)}`} title="Create something for this day" className="flex size-7 items-center justify-center rounded-lg text-ink-2 opacity-0 transition-[opacity,color,background-color] duration-150 group-hover/day:opacity-100 hover:bg-hover hover:text-ink focus-visible:opacity-100">
            <Plus className="size-[18px]" />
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
  if (p.status === "posted") return { text: "Posted", short: "Posted", icon: <Check className={cx(mark, "text-ink-3")} strokeWidth={2.25} /> };
  const left = p.fixes ? `${p.fixes} to fix` : "Ready to post";
  if (isLate(p)) return { text: `Late, ${left.toLowerCase()}`, short: "Late", icon: <CircleAlert className={cx(mark, "text-danger")} strokeWidth={2.25} /> };
  return { text: left, short: p.fixes ? left : "Ready", icon: p.fixes ? null : <Check className={cx(mark, "text-ok")} strokeWidth={2.25} /> };
}

function PlanItem({ p }: { p: ProjectSummary }) {
  const s = state(p);
  return (
    <Link
      to={`/projects/${p.brand}/${p.id}`}
      draggable
      onDragStart={(e) => startDrag(e, p)}
      title={[p.name, timeOf(p), s.text].filter(Boolean).join(", ")}
      className={cx("flex items-start gap-2 rounded-lg bg-hover p-1.5 transition-colors duration-150 hover:bg-press", p.status === "posted" && "opacity-65")}
    >
      <span className="flex-none @max-5xl:hidden"><ProjectFrame p={p} size={38} className="rounded-[2px]" /></span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-meta font-semibold break-words">{p.name}</span>
        <span className="mt-0.5 flex items-center gap-1 text-meta text-ink-2 tabular-nums">
          <FormatMark format={p.format} className="size-3.5 @5xl:hidden" />
          {s.icon}
          <span className="truncate">{timeOf(p) || s.short}</span>
        </span>
      </span>
    </Link>
  );
}

function Agenda({ days, month, nameOf }: { days: Map<string, ProjectSummary[]>; month: string; nameOf?: (s: string) => string }) {
  const list = [...days.keys()].filter((d) => d.startsWith(month)).sort();
  if (!list.length) return <p className="mb-10 text-body text-ink-2 @3xl:hidden">Nothing goes out this month. Give something above a day</p>;
  return (
    <ul className="mb-12 space-y-6 @3xl:hidden">
      {list.map((d) => (
        <li key={d}>
          <h3 className="mb-1 text-ui">{dayLabel(d)}</h3>
          {days.get(d)!.map((p) => (
            <Link key={p.brand + p.id} to={`/projects/${p.brand}/${p.id}`} className="-mx-2 flex items-center gap-3 rounded-xl p-2 active:bg-hover">
              <span className="flex w-11 flex-none justify-center"><ProjectFrame p={p} size={48} className="rounded-[3px]" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body font-semibold">{p.name}</span>
                <span className="flex items-center gap-1.5 text-caption text-ink-2">{state(p).icon}<span className="truncate">{[timeOf(p), state(p).text, nameOf?.(p.brand)].filter(Boolean).join(", ")}</span></span>
              </span>
            </Link>
          ))}
        </li>
      ))}
    </ul>
  );
}

/** The browser's own date picker behind an icon: the way to plan without dragging */
function PickDate({ name, onPick }: { name: string; onPick: (day: string) => void }) {
  return (
    <span className="relative flex size-9 flex-none items-center justify-center rounded-lg text-ink-2 transition-colors duration-150 focus-within:text-ink focus-within:ring-2 focus-within:ring-cobalt/40 hover:bg-hover hover:text-ink">
      <CalendarPlus className="size-5" strokeWidth={1.75} aria-hidden />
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
