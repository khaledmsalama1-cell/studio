import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useShell } from "@/app/Layout";
import { Disc } from "@/features/agents";
import { askAgent, useWho } from "@/features/agents/api";
import { useRun } from "@/shared/hooks/useRun";
import { useUnsavedGuard } from "@/shared/hooks/useUnsavedGuard";
import { useBrandFonts } from "@/shared/scene/ScenePreview";
import { Button, ErrorNote, Tabs } from "@/shared/ui/ui";
import { saveBrand, useBrand } from "./api";
import { DeleteBrand, JsonTab } from "./kit/Advanced";
import { Audience, NameFields } from "./kit/Audience";
import { ColorsSection } from "./kit/Colours";
import { Cover } from "./kit/Cover";
import { FontsSection } from "./kit/Fonts";
import { LogosSection } from "./kit/Logos";
import { Overview } from "./kit/Overview";
import { MediaSection } from "./kit/Photos";
import { ResearchTab } from "./kit/Research";
import { VoiceTab } from "./kit/Voice";

const SECTIONS = [
  { id: "all", label: "Overview" },
  { id: "logos", label: "Logo" },
  { id: "colors", label: "Colours" },
  { id: "fonts", label: "Type and motion" },
  { id: "voice", label: "Voice" },
  { id: "media", label: "Photos" },
  { id: "guidelines", label: "Audience" },
  { id: "work", label: "Research" },
  { id: "json", label: "Advanced" },
];

/** One brand: how it looks, sounds and who it's for. Changes show on its own cover right away, and are saved together */
export default function BrandDetail() {
  const who = useWho();
  const { slug = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const section = SECTIONS.find((n) => n.id === params.get("s"))?.id || "all";
  const go = (s: string) => setParams(s === "all" ? {} : { s });
  const qc = useQueryClient();
  const { setBrand, openCreate, say } = useShell();
  const { data, error } = useBrand(slug);
  const [draft, setDraft] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const { run, running } = useRun();
  const original = useRef("");

  // Opening a brand is working on it: the sidebar follows
  useEffect(() => (setDraft(null), setBrand(slug)), [slug, setBrand]);
  useEffect(() => {
    if (data && (!draft || original.current === JSON.stringify(draft) || draft.slug !== data.brand.slug)) {
      setDraft(structuredClone(data.brand));
      original.current = JSON.stringify(data.brand);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);
  const dirty = !!draft && JSON.stringify(draft) !== original.current;
  const unsavedGuard = useUnsavedGuard(dirty);
  useBrandFonts(draft?.visual?.fonts);

  const set = (path: string, value: unknown) =>
    setDraft((d: any) => {
      const next = structuredClone(d);
      const keys = path.split(".");
      let o = next;
      for (const k of keys.slice(0, -1)) o = o[k] ??= {};
      o[keys.at(-1)!] = value;
      return next;
    });

  const save = async () => {
    setSaving(true);
    try {
      await saveBrand(slug, draft);
      original.current = JSON.stringify(draft);
      qc.invalidateQueries();
      say({ text: `${draft.name} is saved` });
    } catch (e) {
      say({ text: e instanceof Error ? e.message : "Couldn't save. Try again" });
    } finally {
      setSaving(false);
    }
  };

  if (error) return <ErrorNote error={error} />;
  if (!draft || !data) return <Bones />;
  const file = (role: string) => data.logos.find((l) => l.path === draft.visual?.logo?.[role])?.url;
  const logo = file("primary") || data.logos[0]?.url;
  const logoOnDark = file("onDark");
  const edit = { draft, set };

  return (
    <>
      {unsavedGuard}
      <Cover
        draft={draft}
        logo={logoOnDark || logo}
        tall={section === "all"}
        actions={
          <>
            <Button
              variant="onColor"
              icon={<Disc className="size-4" />}
              busy={!!running("claude", { brand: slug })}
              disabled={dirty}
              title={dirty ? "Save your changes first" : undefined}
              onClick={() =>
                run(() => askAgent({
                  text: "Review this brand kit: fill what's empty or generic from the research, check the contrast, and tell me what changed",
                  prompt: `Review brands/${slug}/brand.json with the brand-strategist agent. Fill anything empty or generic using the research in brands/${slug}/research/ (website scan, social insights) — never invent facts. Check colour contrast. Save the improved brand.json and summarise what changed.`,
                  title: `Refine DNA · ${draft.name}`,
                  about: { brand: slug, label: draft.name },
                }))
              }
            >
              Ask {who} to improve it
            </Button>
            <Button variant="white" icon={<Plus className="size-5" />} onClick={() => openCreate({ brand: slug })}>Make something</Button>
          </>
        }
      />
      <div className="mt-4 mb-8"><Tabs value={section} onChange={go} tabs={SECTIONS} /></div>

      {section === "all" && <Overview draft={draft} data={data} slug={slug} logo={logo} logoOnDark={logoOnDark} go={go} />}
      {section === "logos" && <LogosSection {...edit} data={data} slug={slug} />}
      {section === "colors" && <ColorsSection {...edit} data={data} logo={logo} logoOnDark={logoOnDark} />}
      {section === "fonts" && <FontsSection {...edit} data={data} logo={logo} logoOnDark={logoOnDark} />}
      {section === "voice" && <VoiceTab {...edit} />}
      {section === "media" && <MediaSection data={data} slug={slug} />}
      {section === "guidelines" && <div className="space-y-12"><NameFields {...edit} /><Audience {...edit} /></div>}
      {section === "work" && <ResearchTab slug={slug} data={data} website={draft.website} />}
      {section === "json" && <><JsonTab draft={draft} setDraft={setDraft} /><DeleteBrand slug={slug} name={draft.name} /></>}

      {dirty && (
        <div role="status" className="sticky bottom-4 z-20 mx-auto mt-8 flex w-fit max-w-full items-center gap-2 rounded-xl bg-inverse py-2 pr-2 pl-4 text-on-inverse shadow-float">
          <span className="mr-3 truncate text-body font-medium">Not saved yet</span>
          <button onClick={() => setDraft(JSON.parse(original.current))} className="h-10 rounded-lg px-3 text-body font-semibold opacity-80 transition-opacity duration-150 hover:opacity-100">Discard</button>
          <Button variant="primary" busy={saving} onClick={save}>Save changes</Button>
        </div>
      )}
    </>
  );
}

const Bones = () => (
  <>
    <div className="bone h-[320px] !rounded-panel" />
    <div className="mt-20 grid gap-5 @2xl:grid-cols-2">{[1, 2].map((i) => <div key={i} className="bone h-[232px] !rounded-xl" />)}</div>
  </>
);
