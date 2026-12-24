import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { PlayButton } from "@/features/library";
import { bytes } from "@/shared/format";
import { ErrorNote } from "@/shared/ui/ui";
import { uploadBrandAssets, type BrandResp } from "../api";

/** Pictures, footage and music every project of the brand can use */
export function MediaSection({ data, slug }: { data: BrandResp; slug: string }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<unknown>(null);
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setErr(null);
    try {
      const fd = new FormData();
      for (const f of Array.from(files)) fd.append("file", f);
      await uploadBrandAssets(slug, fd);
      qc.invalidateQueries({ queryKey: ["brand", slug] });
    } catch (e) {
      setErr(e);
    } finally {
      setBusy(false);
    }
  };
  const groups = [
    ["image", "Photos"],
    ["video", "Footage"],
    ["audio", "Music"],
  ] as const;
  return (
    <div className="space-y-8">
      <label
        className="flex cursor-pointer flex-col items-center gap-1.5 rounded-panel border-2 border-dashed border-line px-6 py-10 text-center transition-colors duration-150 focus-within:border-cobalt hover:border-ink-3 hover:bg-ground"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => (e.preventDefault(), upload(e.dataTransfer.files))}
      >
        <Upload className="mb-1 size-6 text-ink-3" strokeWidth={1.75} />
        <span className="text-ui font-semibold">{busy ? "Uploading…" : "Drop photos, footage or music, or click to choose"}</span>
        <span className="text-body text-ink-2">Every design of this brand can use them. Only add what you own or have a licence for</span>
        <input type="file" multiple accept="image/*,video/*,audio/*" className="sr-only" onChange={(e) => upload(e.target.files)} />
      </label>
      <ErrorNote error={err} />
      {groups.map(([kind, title]) => {
        const list = data.media.filter((m) => m.kind === kind);
        return !list.length ? null : (
          <section key={kind}>
            <h2 className="mb-3 text-section">{title}</h2>
            {kind === "audio" ? (
              <ul className="divide-y divide-line-soft rounded-panel border border-line-soft bg-surface">
                {list.map((m) => (
                  <li key={m.path} className="flex items-center gap-4 px-5 py-3">
                    <PlayButton src={m.url} title={m.path.split("/").pop() || ""} subtitle="Brand music" />
                    <span className="min-w-0 flex-1 truncate text-body">{m.path.split("/").pop()}</span>
                    <span className="text-meta text-ink-3">{bytes(m.size)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-wrap gap-3">
                {list.map((m) => (
                  <a key={m.path} href={m.url} target="_blank" rel="noreferrer" title={m.path.split("/").pop()} className="group">
                    {kind === "image" ? <img src={m.url} alt={m.path.split("/").pop()} loading="lazy" className="lifts h-44 max-w-full rounded-[6px] object-cover" /> : <video src={`${m.url}#t=0.5`} preload="metadata" muted className="lifts h-44 max-w-full rounded-[6px]" />}
                  </a>
                ))}
              </div>
            )}
          </section>
        );
      })}
      {!!data.site?.downloads.length && (
        <section>
          <div className="mb-3">
            <h2 className="text-section">From the website scan</h2>
            <p className="text-caption text-ink-3">Images found on {new URL(data.site.source).hostname}. Check you have the rights before using them</p>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3">
            {data.site.downloads.map((d) => (
              <a key={d.path} href={d.url} target="_blank" rel="noreferrer" className="aspect-square overflow-hidden rounded-lg border border-line-soft bg-raised">
                <img src={d.url} alt="" loading="lazy" className="size-full object-contain" />
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
