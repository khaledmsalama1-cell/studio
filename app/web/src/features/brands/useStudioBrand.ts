import { useShell } from "@/app/Layout";
import { useBrands } from "./api";
import { byRecent } from "./model";

/**
 * The brand the studio is set to, from the sidebar. `chosen` is empty while it shows every brand;
 * `brand` is then the one worked on last, for anything that has to be drawn in some brand's style.
 */
export function useStudioBrand() {
  const { brand: slug, setBrand } = useShell();
  const { data: brands } = useBrands();
  const chosen = brands?.find((b) => b.slug === slug);
  return { brands, chosen, brand: chosen || byRecent(brands || [])[0], setBrand, nameOf: (s: string) => brands?.find((b) => b.slug === s)?.name || s };
}
