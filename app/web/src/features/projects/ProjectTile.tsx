import type { ReactNode } from "react";
import { Link } from "react-router";
import type { ProjectSummary } from "@/shared/api/types";
import { FormatMark } from "@/shared/ui/FormatMark";
import { Badge, cx } from "@/shared/ui/ui";
import { FORMAT_LABEL } from "./model";
import { ProjectFrame } from "./ProjectFrame";
import { ProjectMenu } from "./ProjectMenu";

/** Work laid out like prints on a table: one height, each in its real shape. `rows` stops it after that many */
export function ContactSheet({ children, rows }: { children: ReactNode; rows?: 1 | 2 }) {
  return <ul style={rows && { maxHeight: `calc((var(--print) + 92px) * ${rows} - 28px)` }} className={cx("flex flex-wrap gap-x-4 gap-y-7 [--print:176px] @2xl:gap-x-5 @2xl:[--print:224px]", rows && "-m-1 overflow-hidden p-1")}>{children}</ul>;
}
/** The shapes of prints that are still loading */
export const SheetBones = ({ rows }: { rows?: 1 | 2 }) => (
  <ContactSheet rows={rows}>{[0.56, 0.8, 0.56, 1.78, 0.8, 1, 0.56, 0.56, 1.78, 0.8, 0.56, 1].map((r, i) => <li key={i} className="bone h-(--print) !rounded-[6px]" style={{ width: `calc(var(--print) * ${r})` }} />)}</ContactSheet>
);

/** One print on the sheet */
export function ProjectTile({ p, brandName }: { p: ProjectSummary; brandName?: string }) {
  return (
    <li className="group relative max-w-full" style={{ width: `calc(var(--print) * ${(p.width || 1080) / (p.height || 1920)})` }}>
      <Link to={`/projects/${p.brand}/${p.id}`} className="block">
        <ProjectFrame p={p} className={cx("lifts w-full rounded-[6px] ring-1 ring-line-soft", p.status === "archived" && "opacity-55")} />
        <span className="mt-2.5 line-clamp-2 pr-7 text-body font-medium">{p.name}</span>
      </Link>
      <span className="mt-0.5 flex items-center gap-1.5 text-meta text-ink-3">
        <FormatMark format={p.format} className="size-3.5" />
        <span className="truncate">{[FORMAT_LABEL[p.format] || p.format, brandName].filter(Boolean).join(", ")}</span>
      </span>
      {p.status !== "draft" && <Badge status={p.status} />}
      <span className="absolute top-[calc(var(--print)+4px)] -right-1"><ProjectMenu p={p} /></span>
    </li>
  );
}
