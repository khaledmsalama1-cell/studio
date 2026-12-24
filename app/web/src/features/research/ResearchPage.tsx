import { Link } from "react-router";
import { BrandMark, useStudioBrand } from "@/features/brands";
import { ago, count, fmt } from "@/shared/format";
import { Empty, ErrorNote, PageHeader } from "@/shared/ui/ui";
import { useResearchList } from "./api";
import { LookUp } from "./LookUp";
import { PLATFORM_LABEL } from "./model";

/** Look an account up, and compare the ones already looked up */
export default function Research() {
  const { brands, chosen } = useStudioBrand();
  const { data, error } = useResearchList(chosen?.slug);
  return (
    <>
      <PageHeader title="Research" subtitle="See which hooks, lengths and posting times work, for any public account" />
      <LookUp />
      <ErrorNote error={error} />
      {!data ? (
        !error && <div className="mt-10 space-y-2">{[1, 2, 3].map((i) => <div key={i} className="bone h-14 !rounded-xl" />)}</div>
      ) : !data.length ? (
        <div className="mt-10"><Empty title={chosen ? `No research for ${chosen.name} yet` : "No research yet"}>Start with your own account, then two or three you'd like to do as well as. Each becomes a report you can write from</Empty></div>
      ) : (
        <table className="mt-10 -mx-3 w-[calc(100%+24px)] text-left text-body">
          <thead className="text-caption text-ink-3">
            <tr className="[&>th]:px-3 [&>th]:pb-2 [&>th]:font-medium">
              <th>Account</th>
              {!chosen && <th className="@max-4xl:hidden">For</th>}
              <th className="text-right">Typical views</th>
              <th className="text-right @max-2xl:hidden">Posts a week</th>
              <th className="text-right @max-lg:hidden">Looked at</th>
              <th className="text-right @max-2xl:hidden">Updated</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => {
              const brand = brands?.find((b) => b.slug === r.brand);
              return (
                <tr key={r.brand + r.key} className="relative transition-colors duration-100 hover:bg-hover [&>td]:px-3 [&>td]:py-3 [&>td:first-child]:rounded-l-xl [&>td:last-child]:rounded-r-xl">
                  <td>
                    {/* The whole row opens it */}
                    <Link to={`/research/${r.brand}/${r.key}`} className="block font-semibold after:absolute after:inset-0">{r.name}</Link>
                    <span className="text-caption text-ink-3">{[PLATFORM_LABEL[r.platform] || r.platform, r.provider === "studio" ? "posts made here" : `@${r.handle}`].join(", ")}</span>
                  </td>
                  {!chosen && <td className="@max-4xl:hidden">{brand && <span className="flex items-center gap-2 text-ink-2"><BrandMark brand={brand} className="size-6 !rounded-md !text-meta" />{brand.name}</span>}</td>}
                  <td className="text-right font-display text-ui tabular-nums">{fmt(r.median_views)}</td>
                  <td className="text-right text-ink-2 tabular-nums @max-2xl:hidden">{fmt(r.posts_per_week)}</td>
                  <td className="text-right text-ink-2 @max-lg:hidden">{count(r.posts, "post")}</td>
                  <td className="text-right text-ink-3 @max-2xl:hidden">{ago(r.scraped_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}
