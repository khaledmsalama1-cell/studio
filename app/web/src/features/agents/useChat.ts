import { useMemo, useState } from "react";
import { useLocation } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useShell } from "@/app/Layout";
import { useBrands } from "@/features/brands/api";
import { AGENT_SHORT, askAgent, tellAgent, useAgents, useConversations, useSkills, type AgentId } from "./api";
import { pageAbout, threadOf, type About } from "./model";

/** A message being written. `about` left out means "whatever the page shows"; null means nothing in particular */
export type Draft = { text: string; skill?: string | null; about?: About | null; /** When it was filled in for the person, so the box takes the focus */ filled?: number };
export const EMPTY: Draft = { text: "" };

/** What a new request is about when nobody said: the open page, or else the brand worked on last */
export function useAbout() {
  const { pathname } = useLocation();
  const { data: brands } = useBrands();
  return useMemo(() => {
    const page = pageAbout(pathname, (slug) => brands?.find((b) => b.slug === slug)?.name);
    const latest = [...(brands || [])].sort((a, b) => b.updated - a.updated)[0];
    return { page, usual: page || (latest ? { brand: latest.slug, label: latest.name } : null) };
  }, [pathname, brands]);
}

/** Sending: starts a conversation, continues the one that's open, or adds to the work in progress */
export function useSend() {
  const qc = useQueryClient();
  const { openThread } = useShell();
  const { data: known } = useSkills();
  const [error, setError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);
  /** Resolves to true when it went out */
  const send = async (draft: Draft, about: About | null, { sessionId, liveJob, thread }: { sessionId?: string | null; liveJob?: string; thread?: string | null } = {}) => {
    // "/campaign spring launch" picks the skill, as it does in a terminal
    const [, typed, rest] = draft.text.match(/^\/([\w-]+)\s*([\s\S]*)$/) || [];
    const slash = !draft.skill && known?.skills.some((s) => s.name === typed);
    const text = (slash ? rest : draft.text).trim();
    const skill = slash ? typed : draft.skill;
    if (!text && !skill) return false;
    setError(null);
    setPending(true);
    try {
      if (liveJob) await tellAgent(liveJob, text);
      else {
        const { job } = await askAgent({ text, skill, about, sessionId: sessionId || undefined });
        await qc.invalidateQueries({ queryKey: ["conversations"] });
        if (!thread) openThread(job.id);
      }
      return true;
    } catch (e) {
      setError(e);
      return false;
    } finally {
      setPending(false);
    }
  };
  return { send, error, pending };
}

/** The open conversation: who answers, what's running, and the message being written in it */
export function useChat() {
  const { jobs, thread: id, drafts, setDraft } = useShell();
  const { data: threads } = useConversations();
  const agents = useAgents();
  const { send, error, pending } = useSend();
  const { page, usual } = useAbout();

  const thread = threadOf(threads, id);
  const jobIds = thread?.jobs || (id ? [id] : []);
  const live = jobs.find((j) => j.status === "running" && jobIds.includes(j.id));
  const agentId = (thread?.agent || (id && jobs.find((j) => j.id === id)?.meta.agent) || agents.activeId) as AgentId;
  const agent = agents.data?.agents.find((a) => a.id === agentId);
  const key = thread?.id || id || "new";
  const draft = drafts[key] || EMPTY;
  const about = draft.about === undefined ? (id ? page : usual) : draft.about;

  return {
    id,
    threads: threads || [],
    thread,
    jobIds,
    live,
    agentId,
    agent,
    who: AGENT_SHORT[agentId],
    draft,
    about,
    setDraft: (d: Draft) => setDraft(key, d),
    error,
    pending,
    submit: async () => {
      if (await send(draft, about, { sessionId: thread?.sessionId, liveJob: live?.id, thread: id })) setDraft(key, EMPTY);
    },
  };
}
