import { useEffect, useState } from "react";
import type { BrandSummary } from "@/shared/api/types";
import { Disc } from "@/features/agents";
import { useWho } from "@/features/agents/api";
import { STATIC } from "@/features/projects";
import { count } from "@/shared/format";
import { FormatMark } from "@/shared/ui/FormatMark";
import { Button, Dialog, Field, Textarea, cx } from "@/shared/ui/ui";
import type { Template } from "./api";
import { FORMATS } from "./model";
import { TemplateScene, useTemplateSize } from "./TemplateTile";
import type { useCreate } from "./useCreate";

/** A closer look at a template before using it: every scene in your brand, and what it could be about */
export function TemplateDialog({ t, brand, onClose, onDone, creating, publishAt }: { t: Template | null; brand: BrandSummary; onClose: () => void; onDone?: () => void; creating: ReturnType<typeof useCreate>; publishAt?: string }) {
  return (
    <Dialog open={!!t} onClose={onClose} title={t?.name || ""} wide>
      {t && <Look key={t.id} t={t} brand={brand} creating={creating} publishAt={publishAt} onDone={() => (onClose(), onDone?.())} />}
    </Dialog>
  );
}

function Look({ t, brand, creating: { create, making }, publishAt, onDone }: { t: Template; brand: BrandSummary; creating: ReturnType<typeof useCreate>; publishAt?: string; onDone: () => void }) {
  const who = useWho();
  const { w, h } = useTemplateSize(t);
  const [i, setI] = useState(0);
  const [topic, setTopic] = useState("");
  const total = t.scenes!.length;
  const noun = STATIC.has(t.format!) ? "slide" : "scene";
  const use = async (about?: string) => (await create({ format: t.format!, template: t, brand: brand.slug, publishAt, topic: about })) && onDone();
  // The arrow keys turn the pages, except while writing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step && !(e.target as Element).closest("textarea")) setI((n) => Math.min(total - 1, Math.max(0, n + step)));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [total]);
  const tall = 380;
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_300px] md:gap-8">
      <div className="min-w-0">
        <div className="flex h-[min(420px,48vh)] items-center justify-center rounded-xl bg-desk p-5">
          <div className="overflow-hidden rounded-[6px] shadow-lift" style={{ width: `min(100%, calc(min(${tall}px, 48vh - 40px) * ${w / h}))` }}>
            <TemplateScene t={t} i={i} brand={brand} />
          </div>
        </div>
        {total > 1 && (
          <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto p-1 [scrollbar-width:none]">
            {t.scenes!.map((_, n) => (
              <button key={n} onClick={() => setI(n)} aria-label={`${noun[0].toUpperCase()}${noun.slice(1)} ${n + 1}`} aria-current={n === i} className={cx("flex-none overflow-hidden rounded-[5px] ring-2 transition-shadow duration-150", n === i ? "ring-cobalt" : "ring-transparent hover:ring-line")} style={{ width: 64 * (w / h) }}>
                <TemplateScene t={t} i={n} brand={brand} />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-col">
        <p className="flex items-center gap-2 text-caption text-ink-2">
          <FormatMark format={t.format!} className="size-4" />
          {[FORMATS.find((f) => f.id === t.format)?.name, total > 1 && count(total, noun)].filter(Boolean).join(", ")}
          <span className="text-ink-3 tabular-nums">{w} × {h}</span>
        </p>
        <p className="mt-2 mb-6 text-ui text-ink-2">{t.description}</p>
        <Field label="What's it about?" hint={`Optional. ${who} rewrites every ${noun} for it in ${brand.name}'s voice`}>
          <Textarea rows={3} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Why we changed our opening hours" />
        </Field>
        <div className="mt-auto flex flex-col gap-2 pt-6">
          {topic.trim() && (
            <Button variant="primary" size="lg" busy={!!making} icon={<Disc className="size-4 !border-signal" />} onClick={() => use(topic)}>Have {who} write it</Button>
          )}
          <Button variant={topic.trim() ? "secondary" : "primary"} size="lg" busy={!!making && !topic.trim()} onClick={() => use()}>Use this template</Button>
        </div>
      </div>
    </div>
  );
}
