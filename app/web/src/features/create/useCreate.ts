import { useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useShell } from "@/app/Layout";
import { askAgent } from "@/features/agents/api";
import { useStudioBrand } from "@/features/brands";
import { STATIC } from "@/features/projects";
import { createProject } from "@/features/projects/api";
import { useSettings } from "@/features/settings/api";
import { useRun } from "@/shared/hooks/useRun";
import type { Template } from "./api";
import { FORMATS, writePrompt } from "./model";

export type NewDesign = {
  format: string;
  /** Left out, it's named after its format or template. It can be renamed in the editor */
  name?: string;
  template?: Template;
  size?: { w: number; h: number };
  brand?: string;
  engine?: string;
  publishAt?: string;
  /** Something for the agent to write it about, as soon as it exists */
  topic?: string;
};

/** Makes a design and opens it: one click, no form. `making` is the one being made, to show on what was clicked */
export function useCreate() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const { say } = useShell();
  const { brand: current } = useStudioBrand();
  const { data: settings } = useSettings({ staleTime: 60_000 });
  const { run } = useRun();
  const [making, setMaking] = useState("");

  /** Resolves to true once it's open */
  const create = async ({ format, name, template, size, brand = current?.slug, engine = settings?.studio.engine, publishAt, topic }: NewDesign) => {
    if (making || !brand) return false;
    const label = name?.trim() || template?.name || FORMATS.find((f) => f.id === format)?.name || "Design";
    const video = !STATIC.has(format);
    setMaking(template?.id || (size ? "custom" : format));
    try {
      const p = await createProject({ brand, format, name: label, engine: !video ? undefined : size ? "hyperframes" : engine, publishAt, width: size?.w, height: size?.h, template: template?.id, topic });
      for (const key of ["projects", "brands"]) qc.invalidateQueries({ queryKey: [key] });
      nav(`/projects/${p.brand}/${p.id}`);
      if (topic?.trim())
        await run(() => askAgent({
          text: topic.trim(),
          prompt: writePrompt({ dir: `projects/${p.brand}/${p.id}`, topic, format: label, template: template?.name, video }),
          title: `Write · ${label}`,
          about: { brand: p.brand, project: p.id, label },
        }));
      return true;
    } catch (e) {
      say({ text: e instanceof Error ? e.message : "That didn't work. Try again" });
      return false;
    } finally {
      setMaking("");
    }
  };
  return { create, making };
}
