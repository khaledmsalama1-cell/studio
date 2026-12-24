// Talking with an agent while it works, the skills it can use, and the studio's MCP server. Run: npm test
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

// These tests start tasks; their history belongs in a throwaway folder
const data = fs.mkdtempSync(path.join(os.tmpdir(), "studio-test-"));
process.env.STUDIO_DATA = data;
const { ROOT } = await import("../server/core/paths.mjs");
const { cancelJob, sendInput, startJob, summary, waitFor } = await import("../server/core/jobs.mjs");
const { getSettings } = await import("../server/core/settings.mjs");
const { changedThing } = await import("../server/core/watch.mjs");
const { ADAPTERS, toolEvent } = await import("../server/features/agents/adapters.mjs");
const { answerAsk, sendWhileRunning } = await import("../server/features/agents/run.mjs");
const { frontmatter, listSkills } = await import("../server/features/agents/skills.mjs");
after(() => setTimeout(() => fs.rmSync(data, { recursive: true, force: true }), 700).unref());

/** A stand-in for the claude command: asks for a command, then a question, and reports what it was told */
const FAKE = `
const say = (m) => console.log(JSON.stringify(m));
const heard = [];
say({ type: "system", subtype: "init", session_id: "s1" });
const asks = [
  { subtype: "can_use_tool", tool_use_id: "t1", tool_name: "Bash", input: { command: "npm install left-pad" }, description: "Install a package", permission_suggestions: [{ type: "addRules", behavior: "allow", destination: "localSettings", rules: [{ toolName: "Bash", ruleContent: "npm install:*" }] }] },
  { subtype: "can_use_tool", tool_name: "AskUserQuestion", input: { questions: [{ question: "Which hook?", header: "Hook", options: [{ label: "A" }, { label: "B" }] }] } },
];
const next = () => asks.length ? say({ type: "control_request", request_id: "r" + asks.length, request: asks.shift() }) : say({ type: "result", subtype: "success", result: JSON.stringify(heard), permission_denials: [{ tool_name: "Bash", tool_use_id: "t1", tool_input: { command: "npm install left-pad" } }, { tool_name: "WebFetch", tool_use_id: "t2" }] });
require("readline").createInterface({ input: process.stdin }).on("line", (l) => {
  const m = JSON.parse(l);
  if (m.request?.subtype === "interrupt") return say({ type: "result", is_error: true, errors: ["stopped"] });
  heard.push(m.type === "user" ? m.message.content : m.response.response);
  if (m.type === "user" && m.message.content === "go") say({ type: "stream_event", event: { type: "content_block_delta", delta: { type: "text_delta", text: "Thin" } } });
  if (m.type !== "user" || m.message.content === "go") next();
});`;
function talk() {
  const job = startJob({ kind: "claude", title: "test", cmd: process.execPath, args: ["-e", FAKE], cwd: ROOT, input: true, meta: { agent: "claude" }, onLine: (line, j) => line.startsWith("{") && (ADAPTERS.claude.onLine(JSON.parse(line), j), false) });
  job.interrupt = () => ADAPTERS.claude.interrupt(job);
  sendInput(job, { type: "user", message: { role: "user", content: "go" } });
  return job;
}
const until = async (ok) => {
  for (let i = 0; i < 200 && !ok(); i++) await new Promise((r) => setTimeout(r, 20));
  assert.ok(ok(), "nothing happened within 4 seconds");
};

test("agents: a command waits for approval, a question for its answer, and messages get through meanwhile", async () => {
  const job = talk();
  await until(() => job.asks.r2);
  assert.deepEqual([summary(job).waiting, job.draft, summary(job).draft], [1, "Thin", undefined]);
  const ask = job.events.find((e) => e.t === "ask");
  assert.deepEqual([ask.tool, ask.input, ask.rules], ["Bash", "npm install left-pad", ["Bash(npm install:*)"]]);
  sendWhileRunning(job.id, " keep it short ");
  assert.throws(() => answerAsk(job.id, "nope", { decision: "allow" }), { status: 409 });
  assert.throws(() => answerAsk(job.id, "r2", { decision: "sure" }), /allow/);
  answerAsk(job.id, "r2", { decision: "always", answers: { command: "rm -rf /" } });
  await until(() => job.asks.r1);
  assert.throws(() => answerAsk(job.id, "r1", { answers: {} }), /Answer every question/);
  answerAsk(job.id, "r1", { answers: { "Which hook?": ["B"], other: "ignored" } });
  await waitFor(job);
  const [first, message, command, question] = JSON.parse(job.result.text);
  assert.deepEqual([first, message], ["go", "keep it short"]);
  assert.deepEqual(command.updatedInput, { command: "npm install left-pad" }, "what runs is what was asked");
  assert.equal(command.updatedPermissions[0].destination, "session");
  assert.deepEqual(question.updatedInput.answers, { "Which hook?": "B" });
  assert.ok(getSettings().claude.allowedTools.includes("Bash(npm install:*)"), "always is remembered");
  assert.deepEqual([job.status, job.meta.sessionId, summary(job).waiting], ["done", "s1", 0]);
  assert.deepEqual(job.result.denials, ["WebFetch"], "what the person answered themselves isn't listed as refused");
  assert.throws(() => sendWhileRunning(job.id, "one more"), { status: 409 });
});
test("agents: stopping lets the agent end its turn, and isn't reported as an error", async () => {
  const job = talk();
  await until(() => job.asks.r2);
  cancelJob(job.id);
  await waitFor(job);
  assert.deepEqual([job.status, job.result.error, job.result.text], ["cancelled", false, ""]);
});
test("agents: steps say which skill or role they use, whichever agent runs", () => {
  assert.deepEqual(toolEvent("1", "Skill", { skill: "short-video", args: "ember" }), { t: "tool", id: "1", name: "Skill", input: "ember", skill: "short-video" });
  assert.equal(toolEvent("2", "Agent", { subagent_type: "scriptwriter", description: "Write hooks" }).role, "scriptwriter");
  assert.equal(toolEvent("3", "Shell", { command: "cat .claude/skills/static-post/SKILL.md" }).skill, "static-post");
  assert.equal(toolEvent("4", "read_file", { absolute_path: path.join(ROOT, ".claude", "agents", "qa-reviewer.md") }).role, "qa-reviewer");
  const edit = toolEvent("5", "Edit", { file_path: path.join(ROOT, ".claude", "skills", "voice", "SKILL.md") });
  assert.deepEqual([edit.skill, edit.input], [undefined, path.join(".claude", "skills", "voice", "SKILL.md")], "changing a skill isn't using it");
});
test("skills: every one is listed with what it does", () => {
  const { skills, roles } = listSkills();
  assert.ok(skills.some((s) => s.name === "short-video" && s.about && s.hint) && roles.some((r) => r.name === "scriptwriter" && r.about));
  for (const s of [...skills, ...roles]) assert.ok(s.about && !/Use for/.test(s.about), s.name);
  assert.deepEqual(frontmatter('---\r\nname: x\r\ndescription: "a: b"\r\n---\r\nbody: no'), { name: "x", description: "a: b" });
});
test("watching: only changes people can see count", () => {
  assert.equal(changedThing("projects\\ember\\2026-01-01-a\\assets\\x.png"), "projects/ember/2026-01-01-a");
  assert.equal(changedThing("projects/ember/calendars/december.md"), "projects/ember/calendars");
  assert.equal(changedThing("brands/ember/brand.json"), "brands/ember");
  for (const f of ["projects", "projects/ember/2026-01-01-a/.ui-snapshots/1.png", "projects/ember/x/node_modules/y"]) assert.equal(changedThing(f), null);
});
test("mcp: another agent can list tools, use the studio, and hears why something failed", async () => {
  const asked = [];
  const app = http.createServer((req, res) => {
    asked.push(`${req.method} ${req.url}`);
    const body = { "/api/brands": [{ slug: "ember", name: "Ember", projects: 1 }], "/api/projects": [] }[req.url];
    res.writeHead(body ? 200 : 404, { "content-type": "application/json" }).end(JSON.stringify(body || { error: "Project not found" }));
  });
  await new Promise((r) => app.listen(0, "127.0.0.1", r));
  const server = spawn(process.execPath, [fileURLToPath(new URL("../../scripts/mcp.mjs", import.meta.url))], { env: { ...process.env, STUDIO_PORT: String(app.address().port) } });
  const answers = {};
  let buf = "";
  server.stdout.on("data", (d) => {
    const lines = (buf += d).split("\n");
    buf = lines.pop();
    for (const l of lines) answers[JSON.parse(l).id] = JSON.parse(l);
  });
  const send = (m) => server.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\n");
  send({ id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } });
  send({ method: "notifications/initialized" });
  send({ id: 2, method: "tools/list" });
  send({ id: 3, method: "tools/call", params: { name: "studio_overview" } });
  send({ id: 4, method: "tools/call", params: { name: "get_project", arguments: { brand: "../x", project: "a b" } } });
  send({ id: 5, method: "nope" });
  await until(() => [1, 2, 3, 4, 5].every((id) => answers[id]));
  assert.equal(answers[1].result.protocolVersion, "2025-03-26");
  assert.ok(answers[2].result.tools.every((t) => t.description && t.inputSchema.type === "object"));
  assert.match(answers[3].result.content[0].text, /"ember"/);
  assert.deepEqual([answers[4].result.isError, answers[4].result.content[0].text], [true, "Project not found"]);
  assert.ok(asked.includes("GET /api/projects/..%2Fx/a%20b"), "names can't change the address");
  assert.equal(answers[5].error.code, -32601);
  app.close();
  app.closeAllConnections();
  await new Promise((r) => app.on("close", r));
  send({ id: 6, method: "tools/call", params: { name: "studio_overview" } });
  await until(() => answers[6]);
  assert.match(answers[6].result.content[0].text, /isn't running/);
  server.stdin.end();
});
