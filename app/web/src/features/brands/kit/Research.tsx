import { useState } from "react";
import { Link } from "react-router";
import { Globe, Radar } from "lucide-react";
import { useWho } from "@/features/agents/api";
import { PLATFORM_LABEL } from "@/features/research";
import { useResearchList } from "@/features/research/api";
import { ago, count, fmt } from "@/shared/format";
import { useRun } from "@/shared/hooks/useRun";
import { Markdown } from "@/shared/ui/Markdown";
import { Button, Empty, ErrorNote, Input, LinkButton } from "@/shared/ui/ui";
import { Section } from "./Section";
import { extractBrandFromSite, type BrandResp } from "../api";

/** Where the brand's facts came from: its website, and what works on social */
export function ResearchTab({ slug, data, website }: { slug: string; data: BrandResp; website?: string }) {
  const who = useWho();
  const { data: research } = useResearchList(slug);
  const { run, running, error } = useRun();
  const [url, setUrl] = useState(website || "");
  return (
    <div className="space-y-8">
      <div className="grid gap-x-12 gap-y-12 @3xl:grid-cols-2">
        <Section title="Website scan">
          {data.site ? (
            <p className="mb-4 text-body text-ink-2">
              Scanned {data.site.pages} pages of {new URL(data.site.source).hostname} {ago(data.site.fetchedAt)}.
            </p>
          ) : (
            <p className="mb-4 text-body text-ink-2">Not scanned yet. Scanning collects colours, fonts, logo candidates, page copy and images.</p>
          )}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => extractBrandFromSite(slug, { url: /^https?:/.test(url) ? url : `https://${url}` }));
            }}
          >
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="brand.com" />
            <Button type="submit" icon={<Globe className="size-4" />} busy={!!running("extract", { brand: slug })}>
              {data.site ? "Scan again" : "Scan"}
            </Button>
          </form>
          <ErrorNote error={error} />
          {!!data.site?.downloads.length && (
            <div className="mt-4 grid grid-cols-4 gap-2">
              {data.site.downloads.slice(0, 8).map((d) => (
                <a key={d.path} href={d.url} target="_blank" rel="noreferrer" className="aspect-square overflow-hidden rounded-md border border-line-soft bg-raised">
                  <img src={d.url} alt="" className="size-full object-contain" />
                </a>
              ))}
            </div>
          )}
        </Section>
        <Section title="Social insights" actions={<LinkButton to={`/research?new=1&brand=${slug}`} size="sm" variant="ghost" icon={<Radar className="size-4" />}>Research an account</LinkButton>}>
          {data.insights ? (
            <div className="max-h-[420px] overflow-y-auto">
              <Markdown text={data.insights} />
            </div>
          ) : (
            <p className="text-body text-ink-2">
              No insights yet. Research the brand's accounts and 2–5 competitors, then ask {who} to write insights from the reports.
            </p>
          )}
        </Section>
      </div>

      <div>
        <h2 className="mb-3 text-section">Accounts researched</h2>
        {!research?.length ? (
          <Empty title="No accounts researched">Pull recent posts from Instagram, TikTok, YouTube or Facebook to see what performs.</Empty>
        ) : (
          <div className="divide-y divide-line-soft rounded-panel border border-line-soft bg-surface">
            {research.map((r) => (
              <Link key={r.key} to={`/research/${r.brand}/${r.key}`} className="flex items-center gap-4 px-5 py-3 hover:bg-hover">
                <span className="w-24 text-caption text-ink-3">{PLATFORM_LABEL[r.platform]}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{r.name}</span>
                <span className="text-caption text-ink-2">{count(r.posts, "post")} · median {fmt(r.median_views)} views</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
