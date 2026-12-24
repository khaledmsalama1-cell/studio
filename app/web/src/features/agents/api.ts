// Agents data layer: which agents exist, their status, chats, and connecting them.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, startJob } from "@/shared/api/client";
import { buildPrompt, chatTitle, type About } from "./model";

export type AgentId = "claude" | "codex" | "gemini";
export type AgentStatus = {
  id: AgentId;
  name: string;
  maker: string;
  installed: boolean;
  version: string | null;
  mode: "account" | "key";
  signedIn: boolean;
  how: string | null;
  detail: string;
  signIn: string;
  signInNote: string | null;
  keyUrl: string;
  accountLabel: string;
  /** Can ask, and be told things, while it works */
  talks: boolean;
  ready: boolean;
};
export type AgentList = { active: AgentId; agents: AgentStatus[] };

/** Short name for buttons and headings: "Ask Codex", "What should Gemini make today?" */
export const AGENT_SHORT: Record<AgentId, string> = { claude: "Claude", codex: "Codex", gemini: "Gemini" };

/** The agents the studio can use, which one is active, and a way to switch. `watch` re-checks every few seconds. */
export function useAgents({ watch = false }: { watch?: boolean } = {}) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["agents"],
    queryFn: () => api.get<AgentList>(`/api/agents${watch ? "?fresh=1" : ""}`),
    staleTime: 30_000,
    refetchInterval: watch ? 4000 : false,
  });
  const setActive = async (id: AgentId) => {
    await api.put("/api/agents", { active: id });
    await qc.invalidateQueries({ queryKey: ["agents"] });
    qc.invalidateQueries({ queryKey: ["doctor"] });
  };
  const active = q.data?.agents.find((a) => a.id === q.data?.active);
  return { ...q, active, activeId: (q.data?.active || "claude") as AgentId, setActive };
}

/** The active agent's short name, for "Ask Claude" */
export const useWho = () => AGENT_SHORT[useAgents().activeId];

export type Thread = { id: string; title: string; started: number; updated: number; status: string; sessionId: string | null; jobs: string[]; agent?: AgentId };

/** Kept up to date by the job feed (features/jobs/useJob.ts) */
export const useConversations = () => useQuery({ queryKey: ["conversations"], queryFn: () => api.get<Thread[]>("/api/conversations") });

/** A step-by-step workflow (`.claude/skills`) or a specialist (`.claude/agents`) the agent can use */
export type Skill = { name: string; about: string; when: string; hint: string };
export const useSkills = () => useQuery({ queryKey: ["skills"], queryFn: () => api.get<{ skills: Skill[]; roles: Skill[] }>("/api/skills"), staleTime: 60_000 });

/** `text` is what the conversation shows; `prompt` replaces it for the agent when it needs more detail than that */
export type AgentTask = { text: string; prompt?: string; skill?: string | null; about?: About | null; sessionId?: string; title?: string };
/** Hand a task to the active agent (or the conversation's own agent when sessionId is given) */
export const askAgent = ({ text, prompt, skill, about, sessionId, title }: AgentTask) =>
  startJob("/api/chat", {
    prompt: buildPrompt({ text: prompt || text, skill, about }),
    sessionId,
    title: title || chatTitle(text, skill),
    meta: { text, skill: skill || undefined, about: about?.label, brand: about?.brand, project: about?.project, research: about?.research },
  });
/** Say something while the agent works */
export const tellAgent = (jobId: string, text: string) => api.post(`/api/chat/${jobId}/message`, { text });
export type Answer = { decision: "allow" | "always" | "deny"; answers?: Record<string, string[]> };
export const answerAgent = (jobId: string, askId: string, body: Answer) => api.post(`/api/chat/${jobId}/answer/${askId}`, body);
export const installAgent = (id: AgentId) => startJob(`/api/agents/${id}/install`, {});
export const testAgent = (id: AgentId) => api.post<{ ok: boolean; reply: string; seconds: number }>(`/api/agents/${id}/test`, {});
export const connectAgentKey = (id: AgentId, body: { value: string }) => api.post<{ ok: boolean; detail?: string }>(`/api/agents/${id}/key`, body);
export const removeAgentKey = (id: AgentId) => api.del(`/api/agents/${id}/key`);
