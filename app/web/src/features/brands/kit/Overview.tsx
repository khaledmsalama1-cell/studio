import type { ReactNode } from "react";
import { Image as ImageIcon, Plus, Shapes } from "lucide-react";
import { ContactSheet, ProjectTile, SheetBones } from "@/features/projects";
import { useProjects } from "@/features/projects/api";
import { useShell } from "@/app/Layout";
import { count } from "@/shared/format";
import { Markdown } from "@/shared/ui/Markdown";
import { Button, Chip, LinkButton, cx } from "@/shared/ui/ui";
import type { BrandResp } from "../api";
import { gaps } from "../model";
import { LookPreview } from "./LookPreview";
import { NarratorPlay } from "./NarratorPlay";

const COLOURS = ["primary", "secondary", "accent", "background", "ink", "muted"];

/** Everything the brand is, on one board. Each part opens where it's changed */
export function Overview({ draft, data, slug, logo, logoOnDark, go }: { draft: any; data: BrandResp; slug: string; logo?: string; logoOnDark?: string; go: (section: string) => void }) {
  const { openCreate } = useShell();
  const { data: projects } = useProjects(slug);
  const c = draft.visual?.colors || {};
  const f = draft.visual?.fonts || {};
  const disp = { fontFamily: `"${f.display?.family}", system-ui`, fontWeight: f.display?.weight || 700 } as const;
  const body = { fontFamily: `"${f.body?.family}", system-ui` } as const;
  const narrator = draft.audio?.voices?.narrator;
  const images = data.media.filter((m) => m.kind === "image");
  const missing = gaps(draft, { logo: !!logo, photos: images.length > 0 });

  return (
    <div className="space-y-12">
      {missing.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-panel bg-ground px-5 py-4">
          <p className="mr-2 text-body font-medium">Still to add</p>
          {missing.map((m) => <Chip key={m.label} onClick={() => go(m.section)}>{m.label}</Chip>)}
        </div>
      )}

      <section className="grid gap-x-5 gap-y-8 @2xl:grid-cols-6">
        <Tile label="Colours" note="Six, each with a job" className="@2xl:col-span-3" tall onClick={() => go("colors")}>
          <span className="grid size-full grid-cols-[2fr_1fr_1fr_1fr] grid-rows-2">
            {COLOURS.map((k) => (
              <span key={k} className={cx("flex flex-col justify-end p-3 text-meta capitalize", k === "primary" && "row-span-2", k === "accent" && "col-span-2")} style={{ background: c[k], color: ["background", "secondary"].includes(k) ? c.ink : c.background }}>
                {k}
              </span>
            ))}
          </span>
        </Tile>
        <Tile label="Type" note={[f.display?.family, f.body?.family].filter(Boolean).join(" and ") || "Not chosen yet"} className="@2xl:col-span-3" tall onClick={() => go("fonts")}>
          <span className="flex size-full flex-col justify-between p-5" style={{ background: c.background, color: c.ink }}>
            <span className="line-clamp-2 text-[40px] leading-[1.02] tracking-[-0.02em] @4xl:text-[52px]" style={disp}>{f.display?.family || "Headline"}</span>
            <span className="line-clamp-2 max-w-[44ch] text-ui" style={body}><bdi>{draft.voice?.examples?.[0] || "The quick brown fox jumps over the lazy dog"}</bdi></span>
          </span>
        </Tile>
        <Tile label="Logo" note={data.logos.length ? count(data.logos.length, "file") : "None yet"} className="@2xl:col-span-2" onClick={() => go("logos")}>
          <span className="grid size-full grid-cols-2">
            {[c.background, c.primary].map((ground, i) => (
              <span key={i} className="flex items-center justify-center" style={{ background: ground }}>{logo ? <img src={(i && logoOnDark) || logo} alt="" className="h-14 w-[70%] object-contain" /> : <Shapes className="size-7" strokeWidth={1.5} style={{ color: c.muted }} />}</span>
            ))}
          </span>
        </Tile>
        <Tile
          label="Voice"
          note={(draft.voice?.tone || []).slice(0, 3).join(", ") || "No tone yet"}
          className="@2xl:col-span-2"
          onClick={() => go("voice")}
          over={narrator?.voice_id && <NarratorPlay draft={draft} />}
        >
          <span className="block size-full p-5" style={{ background: c.accent, color: c.ink }}>
            <span className="line-clamp-4 text-ui leading-snug font-medium" style={body}><bdi>{draft.voice?.examples?.[0] || "Add a line that sounds exactly like the brand"}</bdi></span>
          </span>
        </Tile>
        <Tile label="Photos" note={data.media.length ? count(data.media.length, "file") : "None yet"} className="@2xl:col-span-2" onClick={() => go("media")}>
          {images.length ? (
            <span className="flex size-full gap-0.5">{images.slice(0, 3).map((m) => <img key={m.path} src={m.url} alt="" className="h-full min-w-0 flex-1 object-cover" />)}</span>
          ) : (
            <span className="flex size-full items-center justify-center" style={{ background: c.background }}><ImageIcon className="size-7" style={{ color: c.muted }} strokeWidth={1.5} /></span>
          )}
        </Tile>
      </section>

      <section>
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-section">{projects?.length ? "Made with it" : "What it makes"}</h2>
          {projects?.length ? <LinkButton to={`/projects?brand=${slug}`} variant="ghost" size="sm">All {count(projects.length, "project")}</LinkButton> : null}
        </div>
        {!projects ? <SheetBones rows={1} /> : projects.length ? (
          <ContactSheet rows={1}>{projects.slice(0, 12).map((p) => <ProjectTile key={p.id} p={p} />)}</ContactSheet>
        ) : (
          <div className="grid items-center gap-8 @3xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <LookPreview draft={draft} logo={logo} logoOnDark={logoOnDark} />
            <div>
              <p className="max-w-[40ch] text-ui text-ink-2">Every design starts in these colours, type and words. Nothing has been made with {draft.name} yet.</p>
              <Button variant="primary" className="mt-5" icon={<Plus className="size-5" />} onClick={() => openCreate({ brand: slug })}>Make the first one</Button>
            </div>
          </div>
        )}
      </section>

      {data.insights && (
        <section>
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 className="text-section">What works on social</h2>
            <Button size="sm" variant="ghost" onClick={() => go("work")}>All research</Button>
          </div>
          <div className="max-h-[320px] max-w-[75ch] overflow-y-auto"><Markdown text={data.insights} /></div>
        </section>
      )}
    </div>
  );
}

function Tile({ label, note, onClick, className, tall, over, children }: { label: string; note: string; onClick: () => void; className?: string; tall?: boolean; over?: ReactNode; children: ReactNode }) {
  return (
    <div className={cx("group relative min-w-0", className)}>
      <button onClick={onClick} className="block w-full text-left">
        <span className={cx("lifts block overflow-hidden rounded-xl ring-1 ring-line-soft", tall ? "h-[232px]" : "h-[168px]")}>{children}</span>
        <span className="mt-2.5 block text-body font-semibold">{label}</span>
        <span className="block truncate text-caption text-ink-3">{note}</span>
      </button>
      {over && <div className="absolute top-[116px] right-3">{over}</div>}
    </div>
  );
}
