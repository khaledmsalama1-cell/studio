import type { BrandSummary } from "@/shared/api/types";
import { cx } from "@/shared/ui/ui";

/** A brand at a glance: its mark on its own colour */
export function BrandMark({ brand, className = "size-8" }: { brand: BrandSummary; className?: string }) {
  return (
    <span aria-hidden className={cx("flex flex-none items-center justify-center overflow-hidden rounded-lg text-body font-bold ring-1 ring-line-soft ring-inset", className)} style={{ background: brand.colors.primary || "#333", color: brand.colors.secondary || "#fff" }}>
      {brand.logo ? <img src={brand.logo} alt="" className="size-[72%] object-contain" /> : brand.name[0]}
    </span>
  );
}
