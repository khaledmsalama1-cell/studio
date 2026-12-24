import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Plus, Radar } from "lucide-react";
import type { BrandSummary } from "@/shared/api/types";
import { Section, useShell } from "@/app/Layout";
import { AGENT_SHORT, Composer, EMPTY, useAbout, useAgents, useSend, type Draft } from "@/features/agents";
import { BrandCard } from "@/features/brands";
import { NextUp } from "@/features/plan";
import { ContactSheet, ProjectTile } from "@/features/projects";
import { PLATFORM_LABEL } from "@/features/research";
import { ago, count, fmt } from "@/shared/format";
import { Button, Empty, ErrorNote } from "@/shared/ui/ui";
import { useOverview, type Overview } from "./api";

export default function Home() {
  const { data } = useOverview();
  const { openCreate } = useShell();
  const nav = useNavigate();
  const nameOf = (slug: string) => data?.brands.find((b) => b.slug === slug)?.name || slug;
  if (!data) return null;
  if (!data.brands.length) return <FirstRun />;

  return (
    <>
      <div className="mb-14 grid grid-cols-1 gap-x-14 gap-y-10 @5xl:grid-cols-[minmax(0,1fr)_340px]">
        <FrontDoor brand={data.brands[0]} />
        {data.upcoming.length > 0 && (
          <section>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 className="text-section">Next to post</h2>
              <Link to="/plan" className="text-body text-cobalt hover:underline">Plan</Link>
            </div>
            <NextUp projects={data.upcoming.slice(0, 4)} />
          </section>
        )}
      </div>

      <Section title="Recent work" actions={<Link to="/projects" className="text-body text-cobalt hover:underline">All {data.projectCount > data.projects.length ? count(data.projectCount, "project") : "projects"}</Link>}>
        {data.projects.length ? (
          <ContactSheet>
            {data.projects.slice(0, 12).map((p) => <ProjectTile key={p.brand + p.id} p={p} brandName={data.brands.length > 1 ? nameOf(p.brand) : undefined} />)}
          </ContactSheet>
        ) : (
          <Empty title="Nothing made yet" action={<Button icon={<Plus className="size-4" />} onClick={() => openCreate()}>Create something</Button>}>
            Ask for something above, or pick a format. It's styled from your brand and kept here
          </Empty>
        )}
      </Section>

      <Section title="Brands" actions={<Link to="/brands?new=template" className="text-body text-cobalt hover:underline">Add a brand</Link>}>
        <div className="grid gap-4 @xl:grid-cols-2 @5xl:grid-cols-3">{data.brands.slice(0, 6).map((b) => <BrandCard key={b.slug} b={b} />)}</div>
      </Section>

      {data.research.length > 0 && <Research research={data.research} open={() => nav("/research")} />}
    </>
  );
}

/** Ask for anything, or start from an empty format */
function FrontDoor({ brand }: { brand: BrandSummary }) {
  const { openCreate } = useShell();
  const { activeId } = useAgents();
  const { usual } = useAbout();
  const { send, error, pending } = useSend();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const about = draft.about === undefined ? usual : draft.about;
  const formats = [
    { id: "reel", label: "Reel", w: 9, h: 16 },
    { id: "carousel", label: "Carousel", w: 4, h: 5, stack: true },
    { id: "post", label: "Post", w: 4, h: 5 },
    { id: "story", label: "Story", w: 9, h: 16 },
    { id: "landscape", label: "YouTube", w: 16, h: 9 },
  ];
  return (
    <section className="max-w-[820px]">
      <h1 className="mb-6 text-title @2xl:text-display">What should {AGENT_SHORT[activeId]} make today?</h1>
      <Composer big draft={draft} setDraft={setDraft} about={about} pending={pending} agentId={activeId} placeholder="A reel about why fresh beans matter, or type / for skills" onSend={async () => (await send(draft, about)) && setDraft(EMPTY)} />
      <div className="mt-2 empty:hidden"><ErrorNote error={error} /></div>
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <span className="mr-1.5 text-caption text-ink-3">Or start one yourself</span>
        {formats.map((f) => (
          <button key={f.id} onClick={() => openCreate({ entry: f.id })} className="flex h-10 items-center gap-2 rounded-lg px-2.5 text-body text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink">
            <FormatGlyph brand={brand} {...f} />
            {f.label}
          </button>
        ))}
        <button onClick={() => openCreate()} className="h-10 rounded-lg px-2.5 text-body text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink">More</button>
      </div>
    </section>
  );
}

/** A tiny format silhouette in the brand's colours: the shape tells you the aspect ratio */
function FormatGlyph({ brand, w, h, stack }: { brand: BrandSummary; w: number; h: number; stack?: boolean }) {
  const { primary, secondary, accent } = brand.colors;
  const scale = 22 / Math.max(w, h);
  const [width, height] = [Math.round(w * scale), Math.round(h * scale)];
  return (
    <span aria-hidden className="relative flex-none" style={{ width: width + (stack ? 4 : 0), height }}>
      {stack && <span className="absolute top-[2px] left-1 rounded-[3px] opacity-45" style={{ width, height: height - 4, background: primary }} />}
      <span className="absolute top-0 left-0 flex flex-col justify-end gap-[2px] rounded-[3px] p-[3px] ring-1 ring-line-soft" style={{ width, height, background: primary }}>
        <span className="h-[2px] w-full rounded-full" style={{ background: secondary }} />
        <span className="h-[2px] w-1/2 rounded-full" style={{ background: accent }} />
      </span>
    </span>
  );
}

function Research({ research, open }: { research: Overview["research"]; open: () => void }) {
  return (
    <Section title="Latest research" actions={<button onClick={open} className="text-body text-cobalt hover:underline">All research</button>}>
      <ul className="divide-y divide-line-soft border-y border-line-soft">
        {research.map((r) => (
          <li key={r.brand + r.key}>
            <Link to={`/research/${r.brand}/${r.key}`} className="flex items-center gap-4 py-3 transition-colors duration-150 hover:bg-hover">
              <Radar className="size-[18px] flex-none text-ink-3" strokeWidth={1.5} />
              <span className="min-w-0 flex-1 truncate font-medium">
                {r.name} <span className="font-normal text-ink-3">{PLATFORM_LABEL[r.platform] || r.platform}</span>
              </span>
              <span className="hidden text-caption text-ink-2 tabular-nums @xl:inline">
                {count(r.posts, "post")}, typically {fmt(r.median_views)} views
              </span>
              <span className="w-20 flex-none text-right text-caption text-ink-3">{ago(r.scraped_at)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** Before there's a brand: everything is made from one, so that comes first */
function FirstRun() {
  const nav = useNavigate();
  const { compose } = useShell();
  const ways = [
    { title: "I have a website", text: "Colours, fonts, logo and tone are read from it", go: () => compose({ text: "My website is ", skill: "brand-dna" }) },
    { title: "I have an idea", text: "Work out the name, look and voice together", go: () => compose({ text: "Here's the idea: ", skill: "brand-create" }) },
    { title: "Show me one", text: "Start from one of the ready-made brands", go: () => nav("/brands?new=template") },
  ];
  return (
    <section className="max-w-[820px] pt-[8vh]">
      <h1 className="text-title @2xl:text-display">First, your brand</h1>
      <p className="mt-3 max-w-[56ch] text-ui text-ink-2">Everything the studio makes is styled from a brand: its colours, fonts, voice and audience. How do you want to start?</p>
      <ul className="mt-8 divide-y divide-line-soft border-y border-line-soft">
        {ways.map((w) => (
          <li key={w.title}>
            <button onClick={w.go} className="w-full py-4 text-left transition-colors duration-150 hover:bg-hover">
              <span className="block text-section font-display">{w.title}</span>
              <span className="block text-body text-ink-2">{w.text}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
