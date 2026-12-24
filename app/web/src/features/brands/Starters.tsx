import { useMemo, useState } from "react";
import type { BrandSummary } from "@/shared/api/types";
import { count } from "@/shared/format";
import { Button, Chip, Dialog, Empty, ErrorNote, Field, Input } from "@/shared/ui/ui";
import { ScrollRow } from "@/shared/ui/ScrollRow";
import { useBrandStarters, type Starter } from "./api";
import { exploreStarters, industriesOf, recommendStarters } from "./model";
import { StarterCard } from "./StarterCard";
import { useNewBrand } from "./useNewBrand";

/** Ready-made brands to start from: the closest to what you have first, or one industry at a time */
export function Starters({ brands, title }: { brands: BrandSummary[]; title: string }) {
  const { data } = useBrandStarters();
  const [industry, setIndustry] = useState("");
  const [picked, setPicked] = useState<Starter | null>(null);
  const starters = data?.starters || [];
  const industries = useMemo(() => industriesOf(starters), [starters]);
  const shown = useMemo(() => {
    if (industry) return exploreStarters(starters, industry, new Set());
    const close = recommendStarters(brands, starters);
    return [...close, ...exploreStarters(starters, "", new Set(close.map((s) => s.id)))];
  }, [brands, starters, industry]);
  if (!data) return null;
  if (!starters.length) return <Empty title="Ready-made brands aren't here yet">{data.status.error || "Refresh the sources on the Apps page to get them"}</Empty>;
  return (
    <section>
      <h2 className="text-section">{title}</h2>
      <p className="mt-1 mb-4 max-w-[65ch] text-body text-ink-2">{count(starters.length, "complete brand")} with a logo, colours, type, voice and ideas for what to post. Put your own name on one</p>
      <ScrollRow className="mb-5 gap-2" label="Industry">
        <Chip on={!industry} onClick={() => setIndustry("")}>For you</Chip>
        {industries.map(([id, label]) => <Chip key={id} on={industry === id} onClick={() => setIndustry(industry === id ? "" : id)}>{label}</Chip>)}
      </ScrollRow>
      <div className="grid gap-x-4 gap-y-5 @xl:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4">
        {shown.map((s) => <StarterCard key={s.id} s={s} onPick={() => setPicked(s)} />)}
      </div>
      <Dialog open={!!picked} onClose={() => setPicked(null)} title="Make it yours">{picked && <Name starter={picked} />}</Dialog>
    </section>
  );
}

function Name({ starter }: { starter: Starter }) {
  const [name, setName] = useState("");
  const { fromStarter, busy, error } = useNewBrand();
  return (
    <form onSubmit={(e) => (e.preventDefault(), fromStarter(starter, name))} className="space-y-5">
      <StarterCard s={{ ...starter, name: name.trim() || starter.name }} onPick={() => {}} />
      <Field label="Your brand's name" hint="It replaces theirs in the logo, handle and hashtag. Everything else can be changed later">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={starter.name} autoFocus />
      </Field>
      <ErrorNote error={error} />
      <Button type="submit" variant="primary" size="lg" busy={busy} className="w-full">Use this brand</Button>
    </form>
  );
}
