import { cx, statusLabel } from "@/shared/ui/ui";
import { STATUSES } from "./model";

/** Where a project is on its way out, at the top of its menu */
export function StatusChoice({ value, onPick }: { value: string; onPick: (status: string) => void }) {
  return (
    <>
      <p className="px-4 pt-1.5 pb-1 text-meta font-medium text-ink-3">Status</p>
      <div role="group" aria-label="Status" className="mb-1.5 flex flex-wrap gap-1 px-3">
        {STATUSES.map((s) => (
          <button key={s} aria-pressed={value === s} onClick={() => onPick(s)} className={cx("h-7 rounded-full px-2.5 text-meta font-medium transition-colors duration-150", value === s ? "bg-inverse text-on-inverse" : "bg-hover text-ink-2 hover:bg-press")}>
            {statusLabel(s)}
          </button>
        ))}
      </div>
    </>
  );
}
