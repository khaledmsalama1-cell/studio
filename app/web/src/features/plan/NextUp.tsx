import { Link } from "react-router";
import type { ProjectSummary } from "@/shared/api/types";
import { count } from "@/shared/format";
import { ProjectFrame } from "@/features/projects";
import { cx } from "@/shared/ui/ui";
import { dayLabel, isLate, timeOf } from "./model";

/** What goes out next, with what's still missing */
export function NextUp({ projects }: { projects: ProjectSummary[] }) {
  return (
    <ul className="divide-y divide-line-soft border-y border-line-soft">
      {projects.map((p) => {
        const late = isLate(p);
        const day = dayLabel(p.publishAt!.slice(0, 10));
        return (
          <li key={p.brand + p.id}>
            <Link to={`/projects/${p.brand}/${p.id}`} className="flex items-center gap-4 py-2.5 transition-colors duration-150 hover:bg-hover">
              <span className="flex w-11 flex-none justify-center">
                <ProjectFrame p={p} size={44} className="rounded-[3px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body font-medium">{p.name}</span>
                <span className={cx("block text-caption tabular-nums", late ? "text-danger" : "text-ink-2")}>
                  {late ? `Was due ${day === "Today" ? "today" : day}` : day}
                  {timeOf(p) && `, ${timeOf(p)}`}
                </span>
              </span>
              <span className="flex-none text-meta text-ink-3">{p.fixes ? `${count(p.fixes, "thing")} to fix` : "Ready"}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
