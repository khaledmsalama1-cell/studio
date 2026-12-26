import { type ReactNode, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Bot, Check, Lock, Plug, ShieldCheck, SlidersHorizontal, Sun, Terminal } from "lucide-react";
import { AGENT_SHORT, useAgents } from "@/features/agents";
import { ErrorNote, PageHeader, cx, navItem } from "@/shared/ui/ui";
import { ScrollRow } from "@/shared/ui/ScrollRow";
import { CONNECTIONS, ConnectionsSection } from "./sections/ConnectionsSection";
import { PermissionsSection } from "./sections/PermissionsSection";
import { OutsideSection } from "./sections/OutsideSection";
import { DefaultsSection } from "./sections/DefaultsSection";
import { AppearanceSection } from "./sections/AppearanceSection";
import { SystemSection } from "./sections/SystemSection";
import { AgentsSection } from "./sections/AgentsSection";
import type { Saver, SectionId } from "./types";
import { saveSettings, useDoctor, useSettings } from "./api";

const SECTIONS = [
  { id: "agents", label: "Agents", icon: Bot },
  { id: "connections", label: "Connections", icon: Plug },
  { id: "claude", label: "Permissions", icon: Lock },
  { id: "outside", label: "Outside the app", icon: Terminal },
  { id: "defaults", label: "Studio defaults", icon: SlidersHorizontal },
  { id: "appearance", label: "Appearance", icon: Sun },
  { id: "system", label: "System", icon: ShieldCheck },
] satisfies { id: SectionId; label: string; icon: unknown }[];

export default function SettingsPage() {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const section = (SECTIONS.find((s) => s.id === params.get("s"))?.id || "agents") as SectionId;
  const go = (s: SectionId) => setParams({ s }, { replace: true });
  const { data } = useSettings();
  const doctor = useDoctor();
  const [saved, setSaved] = useState(0);
  const [err, setErr] = useState<unknown>(null);

  const save: Saver = async (body) => {
    setErr(null);
    try {
      await saveSettings(body);
      setSaved(Date.now());
      await qc.invalidateQueries({ queryKey: ["settings"] });
      qc.invalidateQueries({ queryKey: ["doctor"] });
      qc.invalidateQueries({ queryKey: ["voices"] });
    } catch (e) {
      setErr(e);
    }
  };

  const connected = data ? CONNECTIONS.filter((c) => data.env[c.key]).length : 0;
  const toFix = doctor.data?.filter((r) => !r.ok).length || 0;
  const agents = useAgents();
  const badge: Partial<Record<SectionId, ReactNode>> = {
    agents: agents.active && <span className={cx("text-meta", agents.active.ready ? "text-ink-3" : "text-danger")}>{AGENT_SHORT[agents.activeId]}</span>,
    connections: data && <span className="text-meta text-ink-3 tabular-nums">{connected}/{CONNECTIONS.length}</span>,
    system: toFix > 0 && <span className="text-meta text-ink-3 tabular-nums">{toFix} to fix</span>,
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Changes save as you make them" actions={<SavedNote at={saved} />} />
      <div className="grid gap-8 @5xl:grid-cols-[208px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="min-w-0 @5xl:sticky @5xl:top-0 @5xl:self-start"><ScrollRow className="gap-1 @5xl:flex-col @5xl:gap-0.5">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => go(id)}
              aria-current={section === id ? "page" : undefined}
              className={navItem(section === id)}
            >
              <Icon />
              <span className="flex-1 text-left">{label}</span>
              {badge[id]}
            </button>
          ))}
        </ScrollRow></nav>
        <div className="max-w-[880px] min-w-0">
          <ErrorNote error={err} />
          {!data ? (
            <div className="bone h-48 !rounded-panel" />
          ) : section === "agents" ? (
            <AgentsSection />
          ) : section === "connections" ? (
            <ConnectionsSection data={data} save={save} />
          ) : section === "claude" ? (
            <PermissionsSection data={data} save={save} />
          ) : section === "outside" ? (
            <OutsideSection />
          ) : section === "defaults" ? (
            <DefaultsSection data={data} save={save} doctor={doctor.data} go={go} />
          ) : section === "appearance" ? (
            <AppearanceSection />
          ) : (
            <SystemSection doctor={doctor.data} fetching={doctor.isFetching} refetch={() => doctor.refetch()} go={go} />
          )}
        </div>
      </div>
    </>
  );
}

function SavedNote({ at }: { at: number }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!at) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 1800);
    return () => clearTimeout(t);
  }, [at]);
  return (
    <span aria-live="polite" className={cx("flex items-center gap-1.5 text-caption text-ok transition-opacity duration-300", show ? "opacity-100" : "opacity-0")}>
      <Check className="size-4" /> Saved
    </span>
  );
}
