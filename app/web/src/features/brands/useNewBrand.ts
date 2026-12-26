import { useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useShell } from "@/app/Layout";
import { askAgent } from "@/features/agents/api";
import { useRun } from "@/shared/hooks/useRun";
import { createBrand, createBrandFromStarter, type Starter } from "./api";
import { siteName, siteUrl } from "./model";

/** The three ways to a brand. Each one makes it, switches the studio to it and opens it; the agent fills in the first two */
export function useNewBrand() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const { setBrand } = useShell();
  const { run } = useRun();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  /** Resolves to true once it's there */
  const make = async (create: () => Promise<{ slug: string }>, then?: (slug: string) => Parameters<typeof askAgent>[0]) => {
    setBusy(true);
    setError(null);
    try {
      const { slug } = await create();
      await qc.invalidateQueries({ queryKey: ["brands"] });
      setBrand(slug);
      nav(`/brands/${slug}`);
      if (then) await run(() => askAgent(then(slug)));
      return true;
    } catch (e) {
      setError(e);
      return false;
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    error,
    fromStarter: (starter: Starter, name: string) => make(() => createBrandFromStarter({ starter: starter.id, name: name.trim() || starter.name })),
    /** The brand-dna skill scans the site (npm run brand:extract) and turns what it finds into DNA */
    fromWebsite: async (address: string, name = "") => {
      const url = siteUrl(address);
      if (!URL.canParse(url)) return setError("That doesn't look like a website address"), false;
      const label = name.trim() || siteName(url);
      return make(() => createBrand({ name: label, url }), (slug) => ({
        text: url,
        skill: "brand-dna",
        prompt: `The website is ${url}. The brand folder brands/${slug} already exists (skip brand:new). Scan the site, pick the logo, and write a complete brands/${slug}/brand.json.`,
        title: `Brand DNA · ${label}`,
        about: { brand: slug, label },
      }));
    },
    fromIdea: (name: string, idea: string) =>
      make(() => createBrand({ name: name.trim() }), (slug) => ({
        text: idea,
        skill: "brand-create",
        prompt: `The brand folder brands/${slug} exists with the template brand.json. Here's the idea:\n${idea}\n\nProduce strategy, ONE identity direction, the logo SVGs, and brand.json. List what I should review and the alternatives you considered.`,
        title: `Create brand · ${name.trim()}`,
        about: { brand: slug, label: name.trim() },
      })),
  };
}
