// Posting plan rules, kept out of components so they can be tested on their own. Days are local "YYYY-MM-DD" strings.
const two = (n: number) => String(n).padStart(2, "0");
export const dayKey = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
/** A day key as a local date (new Date("2026-12-28") would be midnight UTC, the day before in the Americas) */
export const dayDate = (key: string) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, Number(key.slice(8, 10)));

/** The weeks a month is drawn as, filled up with the days around it. `month` is "2026-12"; `firstDay` 0 is Sunday */
export function monthWeeks(month: string, firstDay = 1): string[][] {
  const d = dayDate(`${month}-01`);
  d.setDate(1 - ((d.getDay() - firstDay + 7) % 7));
  const weeks: string[][] = [];
  while (!weeks.length || dayKey(d).startsWith(month)) {
    const week: string[] = [];
    for (let i = 0; i < 7; i++, d.setDate(d.getDate() + 1)) week.push(dayKey(d));
    weeks.push(week);
  }
  return weeks;
}

type Planned = { publishAt: string | null; postedAt?: string | null; status: string; updated: number };
/** The day a project sits on: when it's planned for, or when it was posted */
export const dayOf = (p: Planned) => (p.publishAt || (p.status === "posted" && p.postedAt) || "").slice(0, 10);
export const timeOf = (p: Planned) => p.publishAt?.slice(11, 16) || "";

/** Projects on the plan by day, each day in time order (no time set comes first) */
export function byDay<P extends Planned>(projects: P[]) {
  const days = new Map<string, P[]>();
  for (const p of [...projects].sort((a, b) => timeOf(a).localeCompare(timeOf(b)))) {
    const day = p.status === "archived" ? "" : dayOf(p);
    if (day) days.set(day, [...(days.get(day) || []), p]);
  }
  return days;
}
/** Work that has no date yet, latest first */
export const unplanned = <P extends Planned>(projects: P[]) => projects.filter((p) => !p.publishAt && p.status !== "posted" && p.status !== "archived").sort((a, b) => b.updated - a.updated);

/** Its time has passed and it isn't posted. A day without a time is late once the day is over */
export function isLate(p: Planned, now = new Date()) {
  if (!p.publishAt || p.status === "posted" || p.status === "archived") return false;
  const day = p.publishAt.slice(0, 10);
  const clock = `${two(now.getHours())}:${two(now.getMinutes())}`;
  return day < dayKey(now) || (day === dayKey(now) && !!timeOf(p) && timeOf(p) < clock);
}

/** On the plan and not out yet, soonest first */
export const nextUp = <P extends Planned>(projects: P[]) => projects.filter((p) => p.publishAt && p.status !== "posted" && p.status !== "archived").sort((a, b) => a.publishAt!.localeCompare(b.publishAt!));

/** "Today", "Tomorrow", or "Mon 28 Dec" */
export function dayLabel(day: string, now = new Date()) {
  if (day === dayKey(now)) return "Today";
  if (day === dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))) return "Tomorrow";
  return dayDate(day).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}
