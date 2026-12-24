import { Link } from "react-router";
import type { ProjectSummary } from "@/shared/api/types";
import { count } from "@/shared/format";
import { FORMAT_LABEL, ProjectFrame } from "@/features/projects";
import { cx } from "@/shared/ui/ui";
import { dayLabel, isLate, timeOf } from "./model";

/** What goes out next, with what's still missing */
export function NextUp({ projects, brandName }: { projects: ProjectSummary[]; brandName: (slug: string) => string }) {
  return (
    <ul className="divide-y divide-line-soft rounded-[var(--radius-panel)] border border-line-soft bg-surface">
      {projects.map((p) => {
        const late = isLate(p);
        return (
          <li key={p.brand + p.id}>
            <Link to={`/projects/${p.brand}/${p.id}`} className="flex items-center gap-4 px-5 py-3 transition-colors duration-150 hover:bg-raised">
              <span className="flex w-10 flex-none justify-center">
                <ProjectFrame p={p} size={40} className="rounded-[3px]" />
              </span>
              {/* On a phone the date goes under the name, so neither is cut short */}
              <span className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4">
                <span className="block min-w-0 flex-1">
                  <span className="block truncate text-body font-medium">{p.name}</span>
                  <span className="block truncate text-meta text-ink-3">{FORMAT_LABEL[p.format] || p.format} · {brandName(p.brand)}</span>
                </span>
                <span className="flex flex-none flex-wrap items-baseline gap-x-2 max-sm:mt-1 sm:block sm:text-right">
                  <span className={cx("block text-caption tabular-nums", late ? "text-danger" : "text-ink-2")}>
                    {late && "Was due "}
                    {dayLabel(p.publishAt!.slice(0, 10))}
                    {timeOf(p) && `, ${timeOf(p)}`}
                  </span>
                  <span className="block text-meta text-ink-3">{p.fixes ? `${count(p.fixes, "thing")} to fix` : "Ready to post"}</span>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
