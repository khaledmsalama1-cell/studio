import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { IconButton } from "./ui";

export type Toast = { text: string; action?: { label: string; run: () => void } };

/** One short message at a time, over the bottom of the window. It leaves by itself, but not while it's pointed at */
export function useToast() {
  const [toast, setToast] = useState<(Toast & { key: number }) | null>(null);
  const [held, setHeld] = useState(false);
  const say = useCallback((t: Toast) => (setHeld(false), setToast({ ...t, key: Date.now() })), []);
  useEffect(() => {
    if (!toast || held) return;
    const t = setTimeout(() => setToast(null), toast.action ? 7000 : 3500);
    return () => clearTimeout(t);
  }, [toast, held]);
  const view = (
    // Always there, so screen readers hear what appears in it
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4">
      {toast && (
        <div key={toast.key} onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)} className="toast pointer-events-auto flex min-h-12 items-center gap-1 rounded-xl bg-[#12141f] py-1.5 pr-1.5 pl-4 text-body font-medium text-white shadow-float dark:bg-raised">
          {toast.text}
          {toast.action && (
            <button onClick={() => (toast.action!.run(), setToast(null))} className="ml-2 h-9 rounded-lg px-3 font-semibold text-[#a9b8ff] transition-colors duration-150 hover:bg-white/10">
              {toast.action.label}
            </button>
          )}
          <IconButton label="Dismiss" size="sm" onClick={() => setToast(null)} className="!text-white/60 hover:!bg-white/10 hover:!text-white">
            <X />
          </IconButton>
        </div>
      )}
    </div>
  );
  return { say, view };
}
