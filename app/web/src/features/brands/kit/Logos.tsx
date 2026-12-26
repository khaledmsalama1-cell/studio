import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { ErrorNote, buttonClass } from "@/shared/ui/ui";
import { uploadBrandLogo, type BrandResp } from "../api";
import type { Edit } from "./types";

export function LogosSection({ draft, set, data, slug }: Edit & { data: BrandResp; slug: string }) {
  const qc = useQueryClient();
  const c = draft.visual?.colors || {};
  const [upErr, setUpErr] = useState<unknown>(null);
  const upload = async (file: File, role: string) => {
    setUpErr(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("role", role);
    try {
      const { path } = await uploadBrandLogo(slug, fd);
      set(`visual.logo.${role}`, path);
      qc.invalidateQueries({ queryKey: ["brand", slug] });
    } catch (e) {
      setUpErr(e);
    }
  };
  const roles = [
    ["primary", "Logo", "On light scenes and at the end of videos", c.background],
    ["mark", "Icon", "In the corner, and as a profile picture", c.background],
    ["onDark", "Logo for dark", "On your primary colour", c.primary],
  ] as const;
  return (
    <div className="space-y-4">
      <div className="grid gap-5 @xl:grid-cols-3">
        {roles.map(([role, label, hint, bg]) => {
          const url = data.logos.find((l) => l.path === draft.visual?.logo?.[role])?.url;
          return (
            <label
              key={role}
              className="group cursor-pointer rounded-xl focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-cobalt"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => (e.preventDefault(), e.dataTransfer.files[0] && upload(e.dataTransfer.files[0], role))}
            >
              <div className="lifts flex aspect-[4/3] items-center justify-center rounded-xl p-10 ring-1 ring-line-soft" style={{ background: bg }}>
                {url ? <img src={url} alt="" className="max-h-full max-w-full object-contain" /> : <Upload className="size-7" strokeWidth={1.5} style={{ color: role === "onDark" ? c.secondary : c.muted }} />}
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="block text-body font-semibold">{label}</span>
                  <span className="block text-caption text-ink-3">{hint}</span>
                </span>
                <span className={buttonClass({ size: "sm" })}>{url ? "Replace" : "Add"}</span>
              </div>
              <input type="file" accept=".svg,.png,.jpg,.jpeg,.webp" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], role)} />
            </label>
          );
        })}
      </div>
      <p className="pt-2 text-caption text-ink-3">Drop a file on any of them. SVG works best, and a PNG with a transparent background is fine too</p>
      <ErrorNote error={upErr} />
    </div>
  );
}
