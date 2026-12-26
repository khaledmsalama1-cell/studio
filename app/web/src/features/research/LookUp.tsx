import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { ChevronDown } from "lucide-react";
import { useShell } from "@/app/Layout";
import { BrandPicker, useStudioBrand } from "@/features/brands";
import { useSettings } from "@/features/settings/api";
import { useRun } from "@/shared/hooks/useRun";
import { Button, ErrorNote, Field, Input, Segmented, Select, cx } from "@/shared/ui/ui";
import { getResearchList, startResearch } from "./api";
import { PLATFORM_LABEL, PROVIDER_NOTE, findReport, needsSource, platformOf } from "./model";

const PLATFORMS = Object.keys(PROVIDER_NOTE).map((id) => ({ id, label: PLATFORM_LABEL[id] }));

/** Type an account, get its report. Opens the report when the posts are in */
export function LookUp() {
  const [params, setParams] = useSearchParams();
  const { brand: current, setBrand: setStudioBrand } = useStudioBrand();
  const [platform, setPlatform] = useState("tiktok");
  const [target, setTarget] = useState("");
  const [picked, setPicked] = useState("");
  const brand = picked || current?.slug;
  const [limit, setLimit] = useState(30);
  const [provider, setProvider] = useState("auto");
  const [tab, setTab] = useState("shorts");
  const [more, setMore] = useState(false);
  const { data: settings } = useSettings();
  const { run, error, pending } = useRun();
  const { jobs } = useShell();
  const nav = useNavigate();
  const [started, setStarted] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);

  // Links from other pages: ?new=1&brand=…
  useEffect(() => {
    if (params.get("new") !== "1") return;
    if (params.get("brand")) setStudioBrand(params.get("brand")!);
    field.current?.focus();
    setParams({}, { replace: true });
  }, [params, setParams, setStudioBrand]);

  const job = jobs.find((x) => x.id === started);
  useEffect(() => {
    if (!job || job.status === "running") return;
    setStarted(null);
    if (job.status === "done") getResearchList(brand).then((list) => {
      const r = findReport(list, platform, target);
      if (r) nav(`/research/${r.brand}/${r.key}`);
    });
  }, [job, brand, target, platform, nav]);

  const missing = needsSource({ platform, target, provider, env: settings?.env });
  return (
    <form
      className="rounded-panel bg-ground p-4 @2xl:p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const j = await run(() => startResearch({ platform, target, brand, limit, provider, tab: platform === "youtube" ? tab : undefined }));
        if (j) setStarted(j.id);
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="max-w-full overflow-x-auto [scrollbar-width:none]"><Segmented label="Platform" value={platform} onChange={setPlatform} options={PLATFORMS} /></div>
        <Input
          ref={field}
          required
          value={target}
          onChange={(e) => (setTarget(e.target.value), platformOf(e.target.value) && setPlatform(platformOf(e.target.value)!))}
          aria-label="Account or links to posts"
          placeholder={platform === "facebook" ? "Page name, or links to posts" : "@account, or links to posts"}
          className="h-11 min-w-0 flex-1 basis-56"
        />
        <Button type="submit" variant="primary" size="md" className="h-11" busy={pending || !!started}>{started ? "Getting posts…" : "Look it up"}</Button>
      </div>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-x-6 gap-y-1">
        <p className="max-w-[80ch] flex-1 basis-64 pt-1.5 text-caption text-ink-2">
          {missing ? (
            <>Whole {PLATFORM_LABEL[platform]} accounts need an Apify token or Meta access, added in <Link to="/settings" className="font-semibold text-ink underline">Settings</Link>. Links to single posts work without</>
          ) : (
            PROVIDER_NOTE[platform].auto
          )}
        </p>
        <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-caption font-semibold text-ink-2 hover:bg-hover hover:text-ink">
          Options <ChevronDown className={cx("size-4 transition-transform duration-150", more && "rotate-180")} />
        </button>
      </div>
      {more && (
        <div className="mt-3 flex flex-wrap items-end gap-4">
          {brand && (
            <div>
              <p className="mb-1.5 text-caption font-semibold">Keep it with</p>
              <BrandPicker value={brand} onPick={setPicked} label="Choose the brand this is for" />
            </div>
          )}
          <Field label="Posts to get"><Input type="number" min={5} max={200} value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="w-28" /></Field>
          {platform === "youtube" && (
            <Field label="Which videos">
              <Select value={tab} onChange={(e) => setTab(e.target.value)} className="w-40">
                <option value="shorts">Shorts</option>
                <option value="videos">Long videos</option>
                <option value="all">Both</option>
              </Select>
            </Field>
          )}
          <Field label="Where from">
            <Select value={provider} onChange={(e) => setProvider(e.target.value)} className="w-44">
              <option value="auto">Whatever works</option>
              <option value="ytdlp">yt-dlp (free)</option>
              <option value="apify">Apify</option>
              {(platform === "instagram" || platform === "facebook") && <option value="graph">Meta Graph API</option>}
            </Select>
          </Field>
          <p className="basis-full text-caption text-ink-3">Public posts only. Most platforms don't allow collecting them automatically, so keep the numbers low</p>
        </div>
      )}
      <ErrorNote error={error} />
    </form>
  );
}
