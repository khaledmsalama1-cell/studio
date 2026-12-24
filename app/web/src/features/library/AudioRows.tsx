import { Link } from "react-router";
import { Download } from "lucide-react";
import { ago } from "@/shared/format";
import { iconButton } from "@/shared/ui/ui";
import type { Media } from "./api";
import { SOURCE, origin } from "./model";
import { PlayButton, clock } from "./player";

export function AudioRows({ items }: { items: Media[] }) {
  return (
    <ul className="-mx-3">
      {items.map((m) => (
        <li key={m.id} className="flex items-center gap-4 rounded-xl px-3 py-2 transition-colors duration-100 hover:bg-hover">
          <PlayButton src={m.url} title={origin(m)} subtitle={m.name} />
          <span className="min-w-0 flex-1">
            {m.project ? <Link to={`/projects/${m.brand}/${m.project}`} className="block truncate text-body font-semibold hover:underline">{m.projectName}</Link> : <span className="block truncate text-body font-semibold">{m.name}</span>}
            <span className="block truncate text-caption text-ink-3">{[SOURCE[m.source], m.folder].filter(Boolean).join(", ")}</span>
          </span>
          <span className="text-caption text-ink-3 tabular-nums">{m.duration != null && clock(m.duration)}</span>
          <span className="w-24 text-right text-caption text-ink-3 @max-lg:hidden">{ago(m.mtime)}</span>
          <a href={`${m.url}&download`} className={`${iconButton} size-10`} aria-label={`Download ${m.name}`} title="Download"><Download /></a>
        </li>
      ))}
    </ul>
  );
}
