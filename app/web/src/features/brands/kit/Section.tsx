import type { ReactNode } from "react";
import { cx } from "@/shared/ui/ui";

/** One subject on a brand's tab: a heading and its fields */
export function Section({ title, actions, className, children }: { title: string; actions?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cx("min-w-0", className)}>
      <div className="mb-4 flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-section">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}
