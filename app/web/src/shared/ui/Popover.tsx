import { useId, useRef, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { cx } from "./ui";

/** One choice in a popover */
export const popItem = "flex w-full items-center gap-2.5 px-4 py-2 text-left text-body transition-colors duration-100 hover:bg-hover disabled:cursor-not-allowed disabled:hover:bg-transparent";

/**
 * A button that opens a floating panel. The browser's popover keeps it above everything (no scrolling parent can
 * clip it), closes it on Esc or an outside click, and gives focus back. Choosing anything inside closes it, except in
 * a part marked data-keep, and the up and down arrows move between choices.
 */
export function Popover({ trigger, triggerClass, label, area = "bottom span-right", className, onOpen, children }: {
  trigger: ReactNode; triggerClass: string; label?: string; area?: "bottom span-right" | "bottom span-left" | "top span-right" | "top span-left"; className?: string; onOpen?: () => void; children: ReactNode;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const anchor = `--pop-${id.replace(/\W/g, "")}`;
  const onKeyDown = (e: KeyboardEvent) => {
    const el = panel.current;
    if (!el || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    if (!el.matches(":popover-open")) return el.showPopover();
    const items = [...el.querySelectorAll<HTMLElement>("button:not(:disabled), a")];
    const i = items.indexOf(document.activeElement as HTMLElement);
    items[(e.key === "ArrowDown" ? i + 1 : Math.max(i, 0) - 1 + items.length) % items.length]?.focus();
  };
  const onPick = (e: MouseEvent) => {
    const picked = (e.target as Element).closest("button, a");
    if (picked && !picked.closest("[data-keep]")) panel.current?.hidePopover();
  };
  return (
    <span className="group/pop contents" onKeyDown={onKeyDown}>
      <button type="button" popoverTarget={id} aria-label={label} title={label} className={triggerClass} style={{ anchorName: anchor } as CSSProperties}>
        {trigger}
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        onClick={onPick}
        onBeforeToggle={(e) => e.newState === "open" && onOpen?.()}
        className={cx("pop max-h-[min(420px,70vh)] min-w-[200px] overflow-y-auto rounded-xl border border-line-soft bg-raised p-0 py-1.5 text-ink shadow-float", area.startsWith("top") ? (area.endsWith("left") ? "origin-bottom-right" : "origin-bottom-left") : area.endsWith("left") ? "origin-top-right" : "origin-top-left", className)}
        style={{ positionAnchor: anchor, positionArea: area } as CSSProperties}
      >
        {children}
      </div>
    </span>
  );
}
