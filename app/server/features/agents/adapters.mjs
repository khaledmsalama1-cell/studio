// How each agent is started and understood. Whatever an agent prints becomes the same chat events, so the UI
// doesn't care who answered:
//   text · tool { id, name, input, skill?, role? } · tool_result · user (a message sent while it worked)
//   ask (waiting for the person) · answer · result
// Events from a role the agent brought in carry `parent`, the id of the tool step that started it.
import { ROOT } from "../../core/paths.mjs";
import { addDraft, addEvent, sendInput } from "../../core/jobs.mjs";
import { getSettings } from "../../core/settings.mjs";
import { short } from "./agents.mjs";

const WHERE = "You are running inside the Studio web UI. The person reads your messages in a chat panel beside their work.";
const FINISH = "Finish the task end to end with the repo's npm scripts and skills. End with the paths of every file you created or changed.";
// For agents that `talk` (agents.mjs), and for the ones that don't
const TALKS = `${WHERE}
They can answer questions (AskUserQuestion) and approve commands while you work, but may have stepped away: ask only
when the answer changes what you make, all at once and early, and otherwise decide sensibly. ${FINISH}`;
const ALONE = `${WHERE}
They can reply in a follow-up turn, but cannot answer questions or approve anything mid-task. Make sensible decisions,
and if something truly needs their input, stop and ask clearly in your final message. ${FINISH}`;

// Permissions come from Settings → Permissions. Claude takes the exact rules; Codex and Gemini
// can't limit commands by name, so they get the closest sandbox / approval mode.
function permissionArgs(id) {
  const { claude: p } = getSettings();
  const tools = p.allowedTools || [];
  const plan = p.permissionMode === "plan";
  const edit = tools.includes("Edit");
  const commands = tools.some((t) => t.startsWith("Bash("));
  const web = tools.includes("WebFetch") || tools.includes("WebSearch");
  if (id === "claude") {
    const a = ["--permission-mode", p.permissionMode];
    if (tools.length) a.push("--allowedTools", ...tools);
    if (p.model) a.push("--model", p.model);
    return a;
  }
  if (id === "codex") {
    // workspace-write keeps every file change and command inside the studio folder
    const a = ["--sandbox", plan || !edit ? "read-only" : "workspace-write"];
    if (web && !plan) a.push("-c", "sandbox_workspace_write.network_access=true");
    return a;
  }
  // Gemini: plan = read-only; commands need yolo, since headless mode can't ask
  return ["--approval-mode", plan ? "plan" : commands ? "yolo" : edit ? "auto_edit" : "default", "--skip-trust"];
}

const inRepo = (s) => (typeof s === "string" ? s.replaceAll(`${ROOT}\\`, "").replaceAll(`${ROOT}/`, "").replaceAll(`${ROOT.replaceAll("\\", "/")}/`, "") : s);
const READS = new Set(["Read", "Shell", "read_file", "read_many_files", "run_shell_command"]);
/** One step of work. Says which skill or role it uses: Claude has tools for those, the others read their files */
export function toolEvent(id, name, input = {}, parent) {
  const about = inRepo(input.command || input.file_path || input.absolute_path || input.path || input.pattern || input.query || input.url || input.description || input);
  const ev = { t: "tool", id, name, input: short(about, 200), ...(parent && { parent }) };
  if (name === "Skill") return { ...ev, skill: String(input.skill || "").split(":").pop(), input: short(input.args || "", 200) };
  if (name === "Task" || name === "Agent") return { ...ev, role: input.subagent_type || "general-purpose", input: short(input.description || "", 200) };
  const file = READS.has(name) && String(about).match(/\.claude[\\/](skills|agents)[\\/]([\w-]+)/);
  return file ? { ...ev, [file[1] === "skills" ? "skill" : "role"]: file[2] } : ev;
}

/** "Bash(npm install:*)": the rules Claude suggests for not being asked again */
const rulesIn = (suggestions) =>
  (suggestions || []).filter((s) => s.type === "addRules" && s.behavior === "allow").flatMap((s) => s.rules.map((r) => (r.ruleContent ? `${r.toolName}(${r.ruleContent})` : r.toolName)));

export const ADAPTERS = {
  claude: {
    // The prompt goes in as the first message, see run.mjs
    args: (_, sessionId) => ["-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--include-partial-messages", "--permission-prompt-tool", "stdio", "--append-system-prompt", TALKS, ...(sessionId ? ["--resume", sessionId] : []), ...permissionArgs("claude")],
    onLine(m, job) {
      if (m.session_id && !job.meta.sessionId) job.meta.sessionId = m.session_id;
      const parent = m.parent_tool_use_id || undefined;
      if (m.type === "stream_event") {
        if (!parent && m.event?.delta?.type === "text_delta") addDraft(job, m.event.delta.text);
      } else if (m.type === "assistant") {
        for (const c of m.message?.content || []) {
          if (c.type === "text" && c.text.trim()) addEvent(job, { t: "text", text: c.text, ...(parent && { parent }) });
          // Questions show up as an "ask" with their choices, not as a step
          if (c.type === "tool_use" && c.name !== "AskUserQuestion") addEvent(job, toolEvent(c.id, c.name, c.input, parent));
        }
      } else if (m.type === "user") {
        for (const c of Array.isArray(m.message?.content) ? m.message.content : []) {
          if (c.type !== "tool_result") continue;
          const text = Array.isArray(c.content) ? c.content.map((x) => x.text || "").join("\n") : c.content;
          addEvent(job, { t: "tool_result", id: c.tool_use_id, error: !!c.is_error, text: short(inRepo(text || ""), 600) });
        }
      } else if (m.type === "control_request" && m.request?.subtype === "can_use_tool") {
        const r = m.request;
        job.asks[m.request_id] = { tool: r.tool_name, input: r.input, suggestions: r.permission_suggestions, rules: rulesIn(r.permission_suggestions) };
        const { input } = toolEvent(r.tool_use_id, r.tool_name, r.input);
        addEvent(job, { t: "ask", id: m.request_id, step: r.tool_use_id, tool: r.tool_name, ...(r.tool_name === "AskUserQuestion" ? { questions: r.input.questions } : { input, why: r.description || "", rules: job.asks[m.request_id].rules }), ...(r.tool_name === "ExitPlanMode" && { plan: r.input.plan }) });
      } else if (m.type === "control_cancel_request") {
        delete job.asks[m.request_id];
        addEvent(job, { t: "answer", id: m.request_id, decision: "gone" });
      } else if (m.type === "result") {
        const stopped = job.status === "cancelled";
        // What the person refused themselves isn't news to them; what the settings refused is
        const denied = (m.permission_denials || []).filter((d) => !job.events.some((e) => e.t === "ask" && e.step === d.tool_use_id));
        job.result = { text: stopped ? "" : m.result || (m.errors || []).join("\n"), cost: m.total_cost_usd, turns: m.num_turns, error: m.is_error && !stopped, denials: denied.map((d) => d.tool_name + (d.tool_input?.command ? `: ${d.tool_input.command}` : "")) };
        addEvent(job, { t: "result", ...job.result });
        job.proc?.stdin.end(); // the turn is over; a follow-up resumes the conversation
      }
    },
    interrupt: (job) => sendInput(job, { type: "control_request", request_id: `stop-${job.id}`, request: { subtype: "interrupt" } }),
  },
  codex: {
    // `codex exec [options] resume <id> <prompt>` continues a conversation
    args: (prompt, sessionId) => ["exec", "--json", "--skip-git-repo-check", ...permissionArgs("codex"), ...(sessionId ? ["resume", sessionId] : []), `${ALONE}\n\n${prompt}`],
    onLine(m, job) {
      const it = m.item || {};
      if (m.type === "thread.started" && !job.meta.sessionId) job.meta.sessionId = m.thread_id;
      else if (m.type === "item.started" && it.type === "command_execution") addEvent(job, toolEvent(it.id, "Shell", { command: it.command }));
      else if (m.type === "item.completed") {
        if (it.type === "agent_message" && it.text?.trim()) (addEvent(job, { t: "text", text: it.text }), (job.meta.last = it.text));
        else if (it.type === "command_execution") addEvent(job, { t: "tool_result", id: it.id, error: it.exit_code != null && it.exit_code !== 0, text: short(it.aggregated_output || "", 600) });
        else if (it.type === "file_change") {
          addEvent(job, toolEvent(it.id, "Edit", { path: (it.changes || []).map((c) => c.path).join(", ") }));
          addEvent(job, { t: "tool_result", id: it.id, error: it.status === "failed", text: "" });
        } else if (it.type === "mcp_tool_call") {
          addEvent(job, { t: "tool", id: it.id, name: `${it.server}.${it.tool}`, input: short(it.arguments, 200) });
          addEvent(job, { t: "tool_result", id: it.id, error: it.status === "failed", text: short(it.result || it.error || "", 600) });
        } else if (it.type === "web_search") addEvent(job, toolEvent(it.id, "WebSearch", { query: it.query }));
        else if (it.type === "error") addEvent(job, { t: "text", text: `Codex: ${it.message}` });
      } else if (m.type === "turn.completed") {
        job.result = { text: job.meta.last || "", error: false };
        addEvent(job, { t: "result", ...job.result });
      } else if (m.type === "turn.failed" || m.type === "error") {
        job.result = { text: m.error?.message || m.message || "Codex stopped with an error", error: true };
        addEvent(job, { t: "result", ...job.result });
      }
    },
  },
  gemini: {
    args: (prompt, sessionId) => ["-p", `${ALONE}\n\n${prompt}`, "--output-format", "stream-json", ...(sessionId ? ["--resume", sessionId] : []), ...permissionArgs("gemini")],
    onLine(m, job) {
      // Text arrives in pieces; it becomes one message once something else happens
      const flush = () => {
        if (job.draft.trim()) (job.meta.last = job.draft), addEvent(job, { t: "text", text: job.draft });
      };
      if (m.type === "init" && m.session_id && !job.meta.sessionId) job.meta.sessionId = m.session_id;
      else if (m.type === "message" && m.role === "assistant") addDraft(job, m.content || "");
      else if (m.type === "tool_use") {
        flush();
        addEvent(job, toolEvent(m.tool_id, m.tool_name, m.parameters));
      } else if (m.type === "tool_result") addEvent(job, { t: "tool_result", id: m.tool_id, error: m.status !== "success", text: short(m.output || m.error?.message || "", 600) });
      else if (m.type === "error") (flush(), addEvent(job, { t: "text", text: `Gemini: ${m.message || short(m)}` }));
      else if (m.type === "result") {
        flush();
        job.result = { text: job.meta.last || "", error: m.status !== "success", turns: m.stats?.tool_calls };
        if (job.result.error && m.error?.message) job.result.text = m.error.message;
        addEvent(job, { t: "result", ...job.result });
      }
    },
  },
};
