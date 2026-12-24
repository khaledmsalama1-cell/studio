import { Check, ChevronDown } from "lucide-react";
import { Popover, popItem } from "@/shared/ui/Popover";
import { useBrands } from "./api";
import { BrandMark } from "./BrandMark";

/** Which brand something is for, where it can differ from the one the studio is on */
export function BrandPicker({ value, onPick, label }: { value: string; onPick: (slug: string) => void; label: string }) {
  const { data: brands } = useBrands();
  const brand = brands?.find((b) => b.slug === value);
  if (!brand) return null;
  return (
    <Popover
      label={label}
      className="w-[260px]"
      triggerClass="flex h-10 min-w-0 items-center gap-2 rounded-lg bg-hover pr-2.5 pl-1.5 text-body font-semibold transition-colors duration-150 hover:bg-press"
      trigger={
        <>
          <BrandMark brand={brand} className="size-7 !rounded-md" />
          <span className="truncate">{brand.name}</span>
          <ChevronDown className="size-4 flex-none text-ink-3" />
        </>
      }
    >
      {brands!.map((b) => (
        <button key={b.slug} type="button" className={popItem} onClick={() => onPick(b.slug)}>
          <BrandMark brand={b} />
          <span className="min-w-0 flex-1 truncate">{b.name}</span>
          {b.slug === value && <Check className="size-4 text-cobalt" strokeWidth={2.25} />}
        </button>
      ))}
    </Popover>
  );
}
