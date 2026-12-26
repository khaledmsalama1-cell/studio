// Running a task: starting it, talking to it while it works, and answering what it asks.
import { ROOT } from "../../core/paths.mjs";
import { addEvent, getJob, sendInput, startJob } from "../../core/jobs.mjs";
import { getSettings, saveSettings } from "../../core/settings.mjs";
import { bad, need } from "../../core/http.mjs";
import { AGENTS, agentEnv, agentSettings } from "./agents.mjs";
import { ADAPTERS } from "./adapters.mjs";

const userMessage = (text) => ({ type: "user", message: { role: "user", content: text }, parent_tool_use_id: null });

/** Start a task with the active agent (or the agent a conversation started with) */
export function runAgent({ prompt, sessionId, title, meta = {}, agent }) {
  const id = AGENTS[agent] ? agent : agentSettings().active;
  const ad = ADAPTERS[id];
  const { talks } = AGENTS[id];
  const job = startJob({
    kind: "claude", // all agent conversations share one history
    env: agentEnv(id),
    title: title || prompt.split("\n")[0].slice(0, 70),
    cmd: AGENTS[id].bin,
    args: ad.args(prompt, sessionId),
    cwd: ROOT,
    input: talks,
    meta: { ...meta, prompt, agent: id, sessionId: sessionId || null },
    onLine(line, job) {
      if (!line.startsWith("{")) return;
      let m;
      try {
        m = JSON.parse(line);
      } catch {
        return;
      }
      ad.onLine(m, job);
      return false; // structured lines don't go to the raw log
    },
  });
  if (talks) {
    job.interrupt = () => ad.interrupt(job);
    sendInput(job, userMessage(prompt));
  }
  return job;
}

const running = (id) => {
  const job = getJob(id);
  if (!job) throw bad("Conversation not found", 404);
  if (job.status !== "running") throw bad("It already finished. Send this as a new message", 409);
  return job;
};

/** Add something while the agent works; it reads it before its next step */
export function sendWhileRunning(jobId, text) {
  need(text?.trim(), "Write a message first");
  const job = running(jobId);
  if (!AGENTS[job.meta.agent]?.talks) throw bad(`${AGENTS[job.meta.agent]?.name || "This agent"} can't read messages while it works. Send it when it's done`, 409);
  if (!sendInput(job, userMessage(text.trim()))) throw bad("It just finished. Send this as a new message", 409);
  addEvent(job, { t: "user", text: text.trim() });
}

const REFUSED = {
  AskUserQuestion: "They skipped the question. Decide yourself and carry on.",
  ExitPlanMode: "They don't want to start on this plan yet. Stop here and ask what to change.",
  other: "They said no to this. Don't try it again: find another way, or say what you need.",
};
/**
 * Answer what the agent asked. For a question, `answers` maps each question to the chosen answer;
 * for permission, `decision` is "allow", "always" or "deny". What gets run is what was asked, never what the page sent.
 */
export function answerAsk(jobId, askId, { decision, answers }) {
  const job = running(jobId);
  const ask = job.asks[askId];
  if (!ask) throw bad("This was already answered", 409);
  let response;
  let text = "";
  if (decision === "deny") {
    response = { behavior: "deny", message: REFUSED[ask.tool] || REFUSED.other };
  } else if (ask.tool === "AskUserQuestion") {
    const given = ask.input.questions.map((q) => [q.question, [answers?.[q.question]].flat().filter((a) => typeof a === "string" && a.trim()).join(", ")]);
    need(given.every(([, a]) => a), "Answer every question first");
    response = { behavior: "allow", updatedInput: { ...ask.input, answers: Object.fromEntries(given) } };
    text = given.map(([, a]) => a).join(" · ");
  } else {
    need(["allow", "always"].includes(decision), "Choose allow or don't allow");
    response = { behavior: "allow", updatedInput: ask.input };
    // Agreeing to a plan means "now do it", with what Settings → Permissions allows outside Plan first
    if (ask.tool === "ExitPlanMode") response.updatedPermissions = [{ type: "setMode", mode: getSettings().claude.allowedTools.includes("Edit") ? "acceptEdits" : "default", destination: "session" }];
    if (decision === "always" && ask.rules.length) {
      response.updatedPermissions = ask.suggestions.map((s) => ({ ...s, destination: "session" }));
      const { claude } = getSettings();
      saveSettings({ claude: { ...claude, allowedTools: [...new Set([...claude.allowedTools, ...ask.rules])] } }); // shows up in Settings → Permissions
      text = ask.rules.join(", ");
    }
  }
  delete job.asks[askId];
  sendInput(job, { type: "control_response", response: { subtype: "success", request_id: askId, response } });
  addEvent(job, { t: "answer", id: askId, decision: decision || "allow", text });
}
