import { LoaderCircle } from "lucide-react";
import { FORMATS } from "@/features/create";
import { useMeta } from "@/shared/api/queries";
import { FormatMark } from "@/shared/ui/FormatMark";
import { cx } from "@/shared/ui/ui";

// Every sheet has the same area, so its shape is the only thing that differs
const AREA = 15_500;

/** Blank paper in every format's real shape, standing at the edge of the desk. Taking one starts a design */
export function FormatSheets({ making, onPick }: { making: string; onPick: (format: string) => void }) {
  const { data: meta } = useMeta();
  return (
    <ul aria-label="Start with a blank design" className="-mx-4 mt-6 flex h-[178px] items-end gap-3 overflow-x-auto overflow-y-hidden rounded-b-panel px-4 pt-3 [scrollbar-width:none] @2xl:-mx-10 @2xl:mt-7 @2xl:px-10">
      {meta && FORMATS.map((f) => {
        const { width = 1080, height = 1920 } = meta.formats.find((x) => x.id === f.id) || {};
        const k = Math.sqrt(AREA / (width * height));
        return (
          <li key={f.id} className="relative flex-none">
            {/* A carousel is more than one sheet */}
            {f.id === "carousel" && <span aria-hidden className="absolute inset-x-0 top-2 -right-2 bottom-0 rounded-t-lg bg-white/45" />}
            <button
              onClick={() => onPick(f.id)}
              disabled={!!making}
              title={`New ${f.name.toLowerCase()}, ${width} × ${height}`}
              style={{ width: width * k, height: height * k }}
              className={cx("relative -mb-3 flex flex-col gap-2 rounded-t-lg bg-white p-3 text-left text-[#12141f] transition-transform duration-200 hover:-translate-y-2.5 focus-visible:-translate-y-2.5", making && making !== f.id && "opacity-60")}
            >
              {making === f.id ? <LoaderCircle className="size-6 animate-spin" /> : <FormatMark format={f.id} className="size-6" />}
              <span className="text-body leading-none font-bold">{f.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
