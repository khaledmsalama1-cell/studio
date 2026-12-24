import type { ReactNode } from "react";
import { Link } from "react-router";
import type { ProjectSummary } from "@/shared/api/types";
import { Badge, cx } from "@/shared/ui/ui";
import { FORMAT_LABEL } from "./model";
import { ProjectFrame } from "./ProjectFrame";

/** Projects laid out like prints on a table: one height, each in its real shape */
export function ContactSheet({ children }: { children: ReactNode }) {
  return <ul className="flex flex-wrap gap-x-4 gap-y-7 [--print:176px] @2xl:gap-x-5 @2xl:[--print:232px]">{children}</ul>;
}

/** One print on the sheet */
export function ProjectTile({ p, brandName }: { p: ProjectSummary; brandName?: string }) {
  return (
    <li className="group relative max-w-full" style={{ width: `calc(var(--print) * ${(p.width || 1080) / (p.height || 1920)})` }}>
      <Link to={`/projects/${p.brand}/${p.id}`} className="block">
        <ProjectFrame p={p} className={cx("w-full rounded-[6px] ring-1 ring-line-soft transition-[box-shadow,opacity] duration-150 group-hover:ring-2 group-hover:ring-ink", p.status === "archived" && "opacity-55")} />
        <span className="mt-2.5 line-clamp-2 text-body font-medium">{p.name}</span>
      </Link>
      <span className="mt-0.5 block truncate text-meta text-ink-3">{[FORMAT_LABEL[p.format] || p.format, brandName].filter(Boolean).join(", ")}</span>
      {p.status !== "draft" && <Badge status={p.status} />}
    </li>
  );
}
