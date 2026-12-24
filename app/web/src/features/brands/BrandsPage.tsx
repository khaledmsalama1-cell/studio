import { useMemo } from "react";
import { useSearchParams } from "react-router";
import { Plus } from "lucide-react";
import { Button, Dialog, PageHeader } from "@/shared/ui/ui";
import { TrashButton } from "@/features/trash";
import { useBrands } from "./api";
import { BrandCard } from "./BrandCard";
import { FirstBrand } from "./FirstBrand";
import { byRecent } from "./model";
import { NewBrand } from "./NewBrand";
import { Starters } from "./Starters";

/** Your brands in their own colours and type, then ready-made ones to start another from */
export default function Brands() {
  const { data } = useBrands();
  const [params, setParams] = useSearchParams();
  const adding = params.get("new"); // "website" or "idea"; links from other pages open it too
  const brands = useMemo(() => byRecent(data || []), [data]);
  if (data && !data.length) return <FirstBrand />;
  return (
    <>
      <PageHeader
        title="Brands"
        subtitle="The colours, type and voice behind everything you make"
        actions={
          <>
            <TrashButton />
            <Button variant="primary" icon={<Plus className="size-5" />} onClick={() => setParams({ new: "website" })}>Add a brand</Button>
          </>
        }
      />
      <div className="mb-16 grid gap-x-5 gap-y-7 @xl:grid-cols-2 @5xl:grid-cols-3">
        {data ? brands.map((b) => <BrandCard key={b.slug} b={b} />) : [1, 2, 3].map((i) => <div key={i} className="bone h-56 !rounded-panel" />)}
      </div>
      {data && <Starters brands={brands} title="Start another from a ready-made brand" />}
      <Dialog open={!!adding} onClose={() => setParams({})} title="Add a brand"><NewBrand start={adding === "idea" ? "idea" : "website"} /></Dialog>
    </>
  );
}
