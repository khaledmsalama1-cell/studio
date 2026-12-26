import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx } from "./ui";

/** A row that scrolls sideways without a scrollbar. Where there's more to see, that edge fades and shows an arrow. */
export function ScrollRow({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ back: false, forward: false });
  const update = () => {
    const el = row.current;
    if (!el) return;
    const back = el.scrollLeft > 4;
    const forward = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setMore((m) => (m.back === back && m.forward === forward ? m : { back, forward }));
  };
  useEffect(update); // the items may have changed
  useEffect(() => {
    const ro = new ResizeObserver(update);
    ro.observe(row.current!);
    // Start with the chosen one in view. Not scrollIntoView: that would move the page too
    const on = row.current!.querySelector<HTMLElement>("[aria-current], [aria-pressed=true], [aria-selected=true]");
    if (on) row.current!.scrollTo({ left: on.offsetLeft - 72, behavior: "instant" });
    return () => ro.disconnect();
  }, []);
  const arrow = (d: 1 | -1) => (
    <button
      type="button"
      // Tabbing to an item already scrolls it into view, so the arrows are for the mouse only
      tabIndex={-1}
      aria-hidden
      onClick={() => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.8 })}
      className={cx("absolute top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-line-soft bg-raised text-ink-2 shadow-float transition-colors duration-150 hover:text-ink", d < 0 ? "left-0" : "right-0")}
    >
      {d < 0 ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
    </button>
  );
  return (
    <div className="relative min-w-0">
      <div
        ref={row}
        role={label ? "group" : undefined}
        aria-label={label}
        onScroll={update}
        className={cx("-m-1 flex overflow-x-auto scroll-smooth p-1 [scrollbar-width:none] motion-reduce:scroll-auto", className)}
        style={more.back || more.forward ? { maskImage: `linear-gradient(to right, ${more.back ? "transparent" : "#000"}, #000 72px, #000 calc(100% - 72px), ${more.forward ? "transparent" : "#000"})` } : undefined}
      >
        {children}
      </div>
      {more.back && arrow(-1)}
      {more.forward && arrow(1)}
    </div>
  );
}
