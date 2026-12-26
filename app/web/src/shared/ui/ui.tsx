import { forwardRef, useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Link } from "react-router";
import { LoaderCircle, Search, X } from "lucide-react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export { cx };

type Look = { variant?: "primary" | "secondary" | "ghost" | "danger" | "white" | "onColor"; size?: "sm" | "md" | "lg"; icon?: ReactNode; className?: string };
export const buttonClass = ({ variant = "secondary", size = "md", className }: Look) =>
  cx(
    "inline-flex flex-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-[color,background-color,transform,opacity] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100",
    size === "sm" ? "h-8 px-3 text-caption" : size === "lg" ? "h-12 px-6 text-ui" : "h-10 px-4 text-body",
    variant === "primary" && "bg-cobalt-fill text-white hover:bg-cobalt-fill-hover",
    variant === "secondary" && "bg-hover text-ink hover:bg-press",
    variant === "ghost" && "text-ink-2 hover:bg-hover hover:text-ink",
    variant === "danger" && "bg-danger-soft text-danger hover:bg-danger/20",
    // On cobalt
    variant === "white" && "bg-white text-[#12141f] hover:bg-white/90",
    // Sits on a brand-coloured surface: takes that surface's text colour
    variant === "onColor" && "border border-current/35 bg-current/10 text-inherit hover:bg-current/20",
    className
  );
export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & Look & { busy?: boolean }>(function Button({ variant, busy, icon, size, className, children, disabled, ...rest }, ref) {
  return (
    <button ref={ref} disabled={disabled || busy} className={buttonClass({ variant, size, className })} {...rest}>
      {busy ? <LoaderCircle className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  );
});

/** A link that looks like a button: `to` for a page in the studio, `href` for a file or website */
export function LinkButton({ to, href, icon, children, ...look }: Look & { to?: string; href?: string; children: ReactNode }) {
  const inner = <>{icon}{children}</>;
  if (to) return <Link to={to} className={buttonClass(look)}>{inner}</Link>;
  return <a href={href} {...(/^https?:/.test(href || "") && { target: "_blank", rel: "noreferrer" })} className={buttonClass(look)}>{inner}</a>;
}

/** A button that is only an icon. The label is what it does, for the tooltip and screen readers */
export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string; on?: boolean; size?: "sm" | "md" }>(function IconButton({ label, on, size = "md", className, ...rest }, ref) {
  return <button ref={ref} type="button" aria-label={label} title={label} className={cx(iconButton, size === "sm" ? "size-8" : "size-10", on && "bg-hover text-ink", className)} {...rest} />;
});
export const iconButton = "inline-flex flex-none items-center justify-center rounded-lg text-ink-2 transition-[color,background-color,transform] duration-150 hover:bg-hover hover:text-ink active:scale-[0.94] disabled:pointer-events-none disabled:opacity-35 [&>svg]:size-5 [&>svg]:stroke-[1.75]";

/** Two or three views of the same thing, one at a time */
export function Segmented<T extends string>({ value, onChange, options, label, onColor }: { value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode; title?: string }[]; label: string; onColor?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className={cx("inline-flex flex-none gap-0.5 rounded-lg p-[3px]", onColor ? "bg-black/20" : "bg-hover")}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          aria-label={o.title}
          title={o.title}
          onClick={() => onChange(o.id)}
          className={cx(
            "flex h-8 items-center gap-2 rounded-[7px] px-3 text-body sm:px-3.5 font-medium transition-[color,background-color] duration-150 [&>svg]:size-[18px] [&>svg]:stroke-[1.75]",
            onColor ? (value === o.id ? "bg-white text-[#12141f]" : "text-white/85 hover:text-white") : value === o.id ? "bg-raised text-ink shadow-[0_1px_2px_rgb(18_20_31/0.12)]" : "text-ink-2 hover:text-ink"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A row in a side menu */
export const navItem = (on: boolean) =>
  cx(
    "flex h-10 flex-none items-center gap-3 rounded-lg px-3 text-left text-body whitespace-nowrap transition-colors duration-150 [&>svg]:size-5 [&>svg]:flex-none [&>svg]:stroke-[1.75]",
    on ? "bg-hover font-semibold text-ink" : "font-medium text-ink-2 hover:bg-hover hover:text-ink"
  );

/** A filter or suggestion. Pills choose what you see; square-cornered buttons do something */
export function Chip({ on, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return <button type="button" aria-pressed={on} className={cx("h-9 flex-none rounded-full px-4 text-body font-medium whitespace-nowrap transition-colors duration-150", on ? "bg-inverse text-on-inverse" : "bg-hover text-ink-2 hover:bg-press hover:text-ink", className)} {...rest} />;
}

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block text-caption font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-meta text-ink-3">{hint}</span>}
    </label>
  );
}

// Full width and 40px tall, unless the caller passes its own w-* or h-* class
const size = (c = "", box = "w-full h-10") => box.split(" ").filter((d) => !new RegExp(`(^|\\s)!?${d.slice(0, 2)}`).test(c)).join(" ");
const control = "rounded-lg border border-line bg-raised px-3 text-body text-ink placeholder:text-ink-3 transition-[border-color,box-shadow] duration-150 hover:border-ink-3 focus:border-cobalt focus:outline-none focus:ring-3 focus:ring-cobalt/20 disabled:opacity-50";
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} dir="auto" data-first={p.autoFocus || undefined} className={cx(control, size(className), className)} {...p} />;
});
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} dir="auto" className={cx(control, size(className, "w-full"), "py-2 leading-relaxed", className)} {...p} />;
});
export const SearchField = forwardRef<HTMLInputElement, { value: string; onChange: (v: string) => void; placeholder: string; className?: string }>(function SearchField({ value, onChange, placeholder, className }, ref) {
  return (
    <label className={cx("flex items-center gap-3 rounded-lg", size(className, "h-11"), "border border-line bg-raised px-3.5 text-ink-3 transition-[border-color,box-shadow] duration-150 focus-within:border-cobalt focus-within:ring-3 focus-within:ring-cobalt/20 hover:border-ink-3", className)}>
      <Search className="size-[18px] flex-none" strokeWidth={1.75} />
      <input ref={ref} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="h-full min-w-0 flex-1 bg-transparent text-body text-ink placeholder:text-ink-3 focus:outline-none focus-visible:outline-none" />
      {value && (
        <button type="button" onClick={() => onChange("")} className="-mr-1.5 rounded-md p-1.5 hover:text-ink" aria-label="Clear search">
          <X className="size-4" />
        </button>
      )}
    </label>
  );
});
export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx(control, size(className), "pr-7", className)} {...p}>
      {children}
    </select>
  );
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: string; count?: number }[] }) {
  const row = useRef<HTMLDivElement>(null);
  // On a phone the open tab may be past the edge. Not scrollIntoView: that would move the page too
  useEffect(() => {
    const on = row.current?.querySelector<HTMLElement>("[aria-selected=true]");
    if (on) row.current!.scrollLeft = on.offsetLeft - 48;
  }, [value]);
  return (
    <div ref={row} role="tablist" className="relative flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--line-soft)] [scrollbar-width:none]">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cx("flex h-11 items-center gap-2 border-b-[3px] px-3 text-body font-medium whitespace-nowrap transition-colors duration-150", value === t.id ? "border-cobalt-fill text-ink" : "border-transparent text-ink-2 hover:text-ink")}
        >
          {t.label}
          {t.count != null && <span className="text-meta text-ink-3 tabular-nums">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Dialog({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // The browser picks the close button. React focused the autoFocus field before the dialog was on screen, which does nothing
      d.querySelector<HTMLElement>("[data-first]")?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cx("m-auto w-[calc(100%-32px)] rounded-panel bg-surface overscroll-contain p-0 text-ink shadow-float backdrop:bg-[rgb(18_20_31/0.55)]", wide ? "max-w-4xl" : "max-w-lg")}
    >
      {open && (
        <div className="p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 className="text-section">{title}</h2>
            <IconButton label="Close" size="sm" onClick={onClose} className="-mt-0.5 -mr-1">
              <X />
            </IconButton>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function Panel({ children, className, title, actions }: { children: ReactNode; className?: string; title?: ReactNode; actions?: ReactNode }) {
  return (
    <section className={cx("rounded-panel border border-line-soft bg-surface p-5", className)}>
      {(title || actions) && (
        <header className="-mt-1 mb-4 flex min-h-9 items-center justify-between gap-3">
          <h3 className="text-ui">{title}</h3>
          <div className="flex items-center gap-2">{actions}</div>
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, actions, children }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {children}
        <h1 className="text-title">{title}</h1>
        {subtitle && <p className="mt-2 max-w-[65ch] text-ui text-ink-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-panel bg-ground px-6 py-14 text-center">
      <p className="font-display text-section">{title}</p>
      {children && <p className="mx-auto mt-2 max-w-[50ch] text-body text-ink-2">{children}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

// Status is a dot and a word; only "running" gets the tally light
const DOT: Record<string, string> = {
  draft: "bg-ink-3/50",
  "in-review": "border-[1.5px] border-ink-2",
  ready: "bg-ok",
  posted: "bg-cobalt",
  archived: "bg-line",
  done: "bg-ok",
  failed: "bg-danger",
  cancelled: "bg-ink-3/50",
  interrupted: "bg-ink-3/50",
};
/** An id as people read it: "in-review" is "In review" */
export const statusLabel = (s: string) => s[0].toUpperCase() + s.slice(1).replace(/-/g, " ");
export function Badge({ status, children }: { status: string; children?: ReactNode }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 text-meta whitespace-nowrap", status === "failed" ? "text-danger" : "text-ink-2")}>
      {status === "running" ? <span className="live-dot !size-1.5 !shadow-none" /> : <span className={cx("size-1.5 rounded-full", DOT[status] || "bg-ink-3/50")} />}
      {children ?? statusLabel(status)}
    </span>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-caption text-danger">{error instanceof Error ? error.message : String(error)}</p>;
}
