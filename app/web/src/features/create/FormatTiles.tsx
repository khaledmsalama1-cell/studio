import { LoaderCircle } from "lucide-react";
import { useMeta } from "@/shared/api/queries";
import { FormatMark, formatTint } from "@/shared/ui/FormatMark";
import { cx } from "@/shared/ui/ui";
import { FORMATS, type Format } from "./model";

/** Every format as its paper shape on its own colour. One click makes one */
export function FormatTiles({ formats = FORMATS, making, onPick, className }: { formats?: Format[]; making: string; onPick: (format: string) => void; className?: string }) {
  const { data: meta } = useMeta();
  return (
    <ul className={cx("grid grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-x-3 gap-y-5", className)}>
      {formats.map((f) => {
        const size = meta?.formats.find((x) => x.id === f.id);
        return (
          <li key={f.id}>
            <button onClick={() => onPick(f.id)} disabled={!!making} title={size && `${size.width} × ${size.height}`} className="group block w-full text-left">
              <span className={cx("flex h-[116px] items-center justify-center rounded-xl transition-transform duration-150 group-active:scale-[0.98]", formatTint(f.id))}>
                {making === f.id ? <LoaderCircle className="size-6 animate-spin text-ink-2" /> : <FormatMark format={f.id} className="size-16 transition-transform duration-200 group-hover:-translate-y-1 group-hover:scale-105" />}
              </span>
              <span className="mt-2 block text-body font-semibold">{f.name}</span>
              <span className="block truncate text-meta text-ink-3">{f.note}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
