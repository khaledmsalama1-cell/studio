import { useState } from "react";
import { Link } from "react-router";
import type { BrandSummary, ProjectSummary } from "@/shared/api/types";
import { Section } from "@/app/Layout";
import { AGENT_SHORT, Composer, EMPTY, useAbout, useAgents, useSend, type Draft } from "@/features/agents";
import { FirstBrand, useStudioBrand } from "@/features/brands";
import { TemplateDialog, TemplateTile, mixTemplates, useCreate, useTemplates, type Template } from "@/features/create";
import { NextUp, nextUp } from "@/features/plan";
import { ContactSheet, ProjectTile, SheetBones } from "@/features/projects";
import { useProjects } from "@/features/projects/api";
import { ErrorNote, cx } from "@/shared/ui/ui";
import { FormatSheets } from "./FormatSheets";

const more = "text-body font-medium text-cobalt hover:underline";

/** Ask for something, start something, or carry on */
export default function Home() {
  const { brands, brand, chosen } = useStudioBrand();
  const { data } = useProjects(chosen?.slug);
  if (brands && !brand) return <FirstBrand />;

  const projects = data?.filter((p) => p.status !== "archived");
  const next = nextUp(projects || []).slice(0, 4);
  return (
    <>
      <Start brand={brand} />
      {projects?.length !== 0 && (
        <div className={cx("grid gap-x-12", next.length > 0 && "@5xl:grid-cols-[minmax(0,1fr)_320px]")}>
          <Section title="Carry on" actions={<Link to="/projects" className={more}>All projects</Link>}>
            {projects ? <Recent projects={projects} all={!chosen} /> : <SheetBones rows={1} />}
          </Section>
          {next.length > 0 && (
            <Section title="Next to post" actions={<Link to="/plan" className={more}>Plan</Link>}>
              <NextUp projects={next} />
            </Section>
          )}
        </div>
      )}
      {brand && <Templates brand={brand} />}
    </>
  );
}

/** The front door: tell the agent what's needed, or take a blank sheet */
function Start({ brand }: { brand?: BrandSummary }) {
  const { activeId } = useAgents();
  const { usual } = useAbout();
  const { send, error, pending } = useSend();
  const { create, making } = useCreate();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const about = draft.about === undefined ? usual : draft.about;
  const ideas = ["A week of posts", "Turn our best review into a quote card", "A launch carousel"];
  return (
    <section className="on-cobalt relative mb-12 rounded-panel bg-cobalt-fill px-4 pt-7 text-white @2xl:px-10 @2xl:pt-10">
      <h1 className="text-[28px] @2xl:text-display">What will you make{brand ? ` for ${brand.name}` : ""}?</h1>
      <div className="mt-5 max-w-[760px] text-ink @2xl:mt-6">
        <Composer big draft={draft} setDraft={setDraft} about={about} pending={pending} agentId={activeId} placeholder={`Tell ${AGENT_SHORT[activeId]} what you need: a reel about why fresh beans matter`} onSend={async () => (await send(draft, about)) && setDraft(EMPTY)} />
        <div className="mt-2 empty:hidden"><ErrorNote error={error} /></div>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-1 text-body text-white/75 @max-2xl:hidden">
        Try
        {ideas.map((x) => (
          <button key={x} onClick={() => setDraft({ ...draft, text: x, filled: Date.now() })} className="h-8 rounded-lg px-2 font-medium text-white underline decoration-white/35 underline-offset-4 transition-colors duration-150 hover:bg-white/12 hover:decoration-transparent">{x}</button>
        ))}
      </p>
      <FormatSheets making={making} onPick={(format) => create({ format })} />
    </section>
  );
}

function Recent({ projects, all }: { projects: ProjectSummary[]; all: boolean }) {
  const { nameOf, brands } = useStudioBrand();
  return <ContactSheet rows={2}>{projects.slice(0, 14).map((p) => <ProjectTile key={p.brand + p.id} p={p} brandName={all && (brands?.length || 0) > 1 ? nameOf(p.brand) : undefined} />)}</ContactSheet>;
}

function Templates({ brand }: { brand: BrandSummary }) {
  const { data } = useTemplates();
  const creating = useCreate();
  const [look, setLook] = useState<Template | null>(null);
  const list = mixTemplates(data?.templates || [], 14);
  if (!list.length) return null;
  return (
    <Section title={`Templates in ${brand.name}'s style`} actions={<Link to="/templates" className={more}>All templates</Link>}>
      <ContactSheet rows={2}>{list.map((t) => <TemplateTile key={t.id} t={t} brand={brand} onPick={() => setLook(t)} />)}</ContactSheet>
      <TemplateDialog t={look} brand={brand} creating={creating} onClose={() => setLook(null)} />
    </Section>
  );
}
