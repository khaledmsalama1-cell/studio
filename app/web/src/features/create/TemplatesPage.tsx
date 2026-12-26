import { useState } from "react";
import { useSearchParams } from "react-router";
import { ExternalLink } from "lucide-react";
import { askAgent, useWho } from "@/features/agents/api";
import { FirstBrand, useStudioBrand } from "@/features/brands";
import { ContactSheet, SheetBones } from "@/features/projects";
import { useRun } from "@/shared/hooks/useRun";
import { FormatMark } from "@/shared/ui/FormatMark";
import { ScrollRow } from "@/shared/ui/ScrollRow";
import { Button, Chip, Empty, LinkButton, PageHeader, SearchField, Select, statusLabel } from "@/shared/ui/ui";
import { useTemplates, type Template } from "./api";
import { FORMATS, findTemplates, topicsOf } from "./model";
import { TemplateDialog } from "./TemplateDialog";
import { TemplateTile } from "./TemplateTile";
import { useCreate } from "./useCreate";

/** Every template, already in your colours and type */
export default function Templates() {
  const { brand, brands } = useStudioBrand();
  const { data, isLoading } = useTemplates();
  const creating = useCreate();
  const [look, setLook] = useState<Template | null>(null);
  // In the address, so a filtered view can be linked to and the back button works
  const [params, setParams] = useSearchParams();
  const get = (k: string) => params.get(k) || "";
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };
  const [format, topic, q] = [get("format"), get("topic"), get("q")];
  const all = data?.templates || [];
  const list = findTemplates(all, { format, topic, q });
  const starters = all.filter((t) => t.kind === "external");

  // Templates are drawn in a brand's colours, so there's nothing to show before there is one
  if (brands && !brand) return <FirstBrand />;
  return (
    <>
      <PageHeader title="Templates" subtitle={brand && `Drawn in ${brand.name}'s colours and type. Pick one and change the words`} />
      {isLoading || !brand ? (
        <SheetBones />
      ) : !all.length ? (
        <Empty title="No templates yet" action={<LinkButton to="/apps">Open Apps</LinkButton>}>{data?.status.error || "They come from the studio-templates collection. Refresh the sources on the Apps page to get them"}</Empty>
      ) : (
        <>
          <div className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-3">
            <SearchField value={q} onChange={(v) => set("q", v)} placeholder="Search templates" className="h-10 w-full @2xl:w-[240px]" />
            <Select value={topic} onChange={(e) => set("topic", e.target.value)} aria-label="Topic" className="w-full @2xl:w-[190px]">
              <option value="">Any topic</option>
              {topicsOf(all).map((t) => <option key={t} value={t}>{statusLabel(t)}</option>)}
            </Select>
            <ScrollRow className="gap-2" label="Format">
              <Chip on={!format} onClick={() => set("format", "")}>All</Chip>
              {FORMATS.map((f) => (
                <Chip key={f.id} on={format === f.id} onClick={() => set("format", format === f.id ? "" : f.id)} className="inline-flex items-center gap-2">
                  <FormatMark format={f.id} className="size-4" />{f.plural}
                </Chip>
              ))}
            </ScrollRow>
          </div>
          {list.length ? (
            <ContactSheet>{list.map((t) => <TemplateTile key={t.id} t={t} brand={brand} onPick={() => setLook(t)} />)}</ContactSheet>
          ) : (
            <Empty title="No template like that" action={<Button onClick={() => setParams({}, { replace: true })}>Show all templates</Button>}>Try another word, topic or format</Empty>
          )}
          {!format && !topic && !q && starters.length > 0 && <Starters list={starters} brand={brand} />}
          <TemplateDialog t={look} brand={brand} creating={creating} onClose={() => setLook(null)} />
        </>
      )}
    </>
  );
}

/** Ready-made projects from the engines themselves. They're code, so the agent sets them up */
function Starters({ list, brand }: { list: Template[]; brand: { slug: string; name: string } }) {
  const who = useWho();
  const { run, pending } = useRun();
  return (
    <section className="mt-16">
      <h2 className="text-section">Starters from the video engines</h2>
      <p className="mt-1 mb-5 max-w-[65ch] text-body text-ink-2">Official Remotion and HyperFrames projects with their own motion. {who} can set one up for {brand.name}</p>
      <ul className="grid grid-cols-1 gap-x-8 @2xl:grid-cols-2">
        {list.map((t) => (
          <li key={t.id} className="flex items-center gap-3 border-t border-line-soft py-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body font-semibold">{t.name} <span className="font-normal text-ink-3 capitalize">{t.engine}</span></span>
              <span className="line-clamp-1 text-caption text-ink-2">{t.description}</span>
            </span>
            <LinkButton href={t.url} size="sm" variant="ghost" icon={<ExternalLink className="size-4" />}>Look</LinkButton>
            <Button
              size="sm"
              disabled={pending}
              onClick={() => run(() => askAgent({ text: `Set up the ${t.name} starter`, about: { brand: brand.slug, label: brand.name }, prompt: `Set up the ${t.name} starter (${t.url}) for this brand. ${t.engine === "remotion" ? "Add it as a new composition in engines/remotion driven by the brand's props, keeping the shared engine working." : "Create a new HyperFrames project from it and apply the brand's colours and fonts."} Tell me how to use it when you're done.` }))}
            >
              Set it up
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
