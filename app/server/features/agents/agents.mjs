// The agents the studio can hand work to (Claude Code, OpenAI Codex, Google Gemini CLI): installing them,
// signing in and picking one. Running a task is in run.mjs.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { ROOT } from "../../core/paths.mjs";
import { startJob } from "../../core/jobs.mjs";
import { getSettings, saveSettings } from "../../core/settings.mjs";
import { bad, need } from "../../core/http.mjs";
import { writeEnvKeys } from "../../core/env.mjs";
import { bin } from "../../core/scripts.mjs";

const exec = promisify(execFile);
const run = (cmd, args, opts) => exec(...bin(cmd, args), opts);

export const short = (v, n = 160) => {
  const s = typeof v === "string" ? v : JSON.stringify(v ?? "");
  return s.length > n ? s.slice(0, n) + "…" : s;
};

// Keys that choose how an agent signs in; never handed to an agent that isn't using them
const AGENT_KEYS = ["ANTHROPIC_API_KEY", "OPENAI_API_KEY", "CODEX_API_KEY", "GEMINI_API_KEY", "GOOGLE_API_KEY"];

export const AGENTS = {
  claude: {
    name: "Claude Code",
    maker: "Anthropic",
    bin: "claude",
    pkg: "@anthropic-ai/claude-code",
    signIn: "claude auth login",
    keyEnv: "ANTHROPIC_API_KEY",
    keyUrl: "https://console.anthropic.com/settings/keys",
    accountLabel: "Claude account (Pro or Max)",
    talks: true, // reads messages and answers while it works; the others run on their own until they're done
  },
  codex: {
    name: "Codex",
    maker: "OpenAI",
    bin: "codex",
    pkg: "@openai/codex",
    signIn: "codex login",
    keyEnv: "OPENAI_API_KEY",
    keyUrl: "https://platform.openai.com/api-keys",
    accountLabel: "ChatGPT account (Plus, Pro or Team)",
  },
  gemini: {
    name: "Gemini CLI",
    maker: "Google",
    bin: "gemini",
    pkg: "@google/gemini-cli",
    signIn: "gemini",
    signInNote: "then choose Sign in with Google",
    keyEnv: "GEMINI_API_KEY",
    keyUrl: "https://aistudio.google.com/apikey",
    accountLabel: "Google account",
  },
};

export const DEFAULT_AGENT = { active: "claude", auth: { claude: "account", codex: "account", gemini: "account" } };
export const agentSettings = () => {
  const a = getSettings().agent || {};
  return { active: AGENTS[a.active] ? a.active : "claude", auth: { ...DEFAULT_AGENT.auth, ...(a.auth || {}) } };
};

function readEnv() {
  const env = {};
  try {
    for (const line of fs.readFileSync(path.join(ROOT, ".env"), "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && m[2]) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {}
  return env;
}

/** The environment an agent runs with: .env keys for MCP connectors, but only its own sign-in key, and only in key mode. */
export function agentEnv(id) {
  const env = readEnv();
  for (const k of AGENT_KEYS) env[k] = undefined;
  const { auth } = agentSettings();
  if (auth[id] === "key" && id !== "codex") env[AGENTS[id].keyEnv] = readEnv()[AGENTS[id].keyEnv];
  return env;
}
const cleanEnv = (id) => {
  const e = { ...process.env, ...agentEnv(id), NO_COLOR: "1" };
  for (const k of Object.keys(e)) if (e[k] === undefined) delete e[k];
  return e;
};

// ---------------------------------------------------------------- status
async function version(cmd) {
  try {
    const { stdout } = await run(cmd, ["--version"], { timeout: 15000 });
    return stdout.trim().split("\n")[0];
  } catch {
    return null;
  }
}

async function signedIn(id, mode) {
  const a = AGENTS[id];
  if (mode === "key" && id !== "codex") {
    const k = readEnv()[a.keyEnv];
    return k ? { ok: true, how: "API key", detail: `API key ${k.slice(0, 6)}…${k.slice(-4)}` } : { ok: false, detail: "No API key saved yet" };
  }
  try {
    if (id === "claude") {
      const { stdout } = await run("claude", ["auth", "status"], { timeout: 20000, env: cleanEnv("claude") });
      const s = JSON.parse(stdout);
      if (!s.loggedIn) return { ok: false, detail: "Not signed in" };
      const plan = s.subscriptionType ? `${s.subscriptionType[0].toUpperCase()}${s.subscriptionType.slice(1)} plan` : "Signed in";
      return { ok: true, how: "account", detail: s.email ? `${plan} · ${s.email}` : plan };
    }
    if (id === "codex") {
      const { stdout, stderr } = await run("codex", ["login", "status"], { timeout: 20000, env: cleanEnv("codex") });
      const out = `${stdout}${stderr}`.trim();
      if (/not logged in/i.test(out)) return { ok: false, detail: "Not signed in" };
      return { ok: true, how: /api key/i.test(out) ? "API key" : "account", detail: out.split("\n")[0] };
    }
    if (id === "gemini") {
      // Gemini CLI has no status command: Google sign-in leaves its credentials file behind
      const creds = path.join(os.homedir(), ".gemini", "oauth_creds.json");
      return fs.existsSync(creds) ? { ok: true, how: "account", detail: "Signed in with Google" } : { ok: false, detail: "Not signed in" };
    }
  } catch (e) {
    return { ok: false, detail: String(e.stderr || e.message).trim().split("\n")[0].slice(0, 160) };
  }
}

const cache = new Map();
export async function agentStatus(id, { fresh = false } = {}) {
  const hit = cache.get(id);
  if (!fresh && hit && Date.now() - hit.at < 30000) return hit.value;
  const a = AGENTS[id];
  const mode = agentSettings().auth[id];
  const v = await version(a.bin);
  const auth = v ? await signedIn(id, mode) : { ok: false, detail: "Not installed" };
  const value = { id, name: a.name, maker: a.maker, installed: !!v, version: v, mode, signedIn: auth.ok, how: auth.how || null, detail: auth.detail, signIn: a.signIn, signInNote: a.signInNote || null, keyUrl: a.keyUrl, accountLabel: a.accountLabel, talks: !!a.talks, ready: !!v && auth.ok };
  cache.set(id, { at: Date.now(), value });
  return value;
}

// ---------------------------------------------------------------- API keys
const KEY_CHECKS = {
  async claude(v) {
    const r = await fetch("https://api.anthropic.com/v1/models?limit=1", { headers: { "x-api-key": v, "anthropic-version": "2023-06-01" }, signal: AbortSignal.timeout(15000) });
    return r.ok ? null : r.status === 401 ? "Anthropic didn't accept this key" : `Anthropic answered ${r.status}`;
  },
  async codex(v) {
    const r = await fetch("https://api.openai.com/v1/models", { headers: { Authorization: `Bearer ${v}` }, signal: AbortSignal.timeout(15000) });
    return r.ok ? null : r.status === 401 ? "OpenAI didn't accept this key" : `OpenAI answered ${r.status}`;
  },
  async gemini(v) {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", { headers: { "x-goog-api-key": v }, signal: AbortSignal.timeout(15000) });
    return r.ok ? null : r.status === 400 || r.status === 403 ? "Google didn't accept this key" : `Google answered ${r.status}`;
  },
};

// ---------------------------------------------------------------- managing agents
const requireAgent = (id) => need(AGENTS[id], "Unknown agent");
const setAuth = (id, mode) => {
  const cur = agentSettings();
  saveSettings({ agent: { ...cur, auth: { ...cur.auth, [id]: mode } } });
  cache.clear();
};

/** Every agent's status and which one is active */
export async function listAgents({ fresh = false } = {}) {
  return { active: agentSettings().active, agents: await Promise.all(Object.keys(AGENTS).map((id) => agentStatus(id, { fresh }))) };
}

/** Pick the active agent and/or how agents sign in (account or key) */
export function updateAgentPrefs({ active, auth }) {
  const cur = agentSettings();
  if (active) requireAgent(active);
  if (auth) for (const [k, v] of Object.entries(auth)) need(AGENTS[k] && ["account", "key"].includes(v), "Unknown sign-in mode");
  saveSettings({ agent: { active: active || cur.active, auth: { ...cur.auth, ...(auth || {}) } } });
  cache.clear();
}

/** Codex keeps its own credentials; this is its documented way to sign in with a key */
const codexLogin = (key) =>
  new Promise((resolve, reject) => {
    const p = execFile(...bin("codex", ["login", "--with-api-key"]), { timeout: 30000, env: cleanEnv("codex") }, (e) => (e ? reject(e) : resolve()));
    p.stdin.end(key);
  });

/** Sign an agent in with an API key: checked with its own service, then kept where that agent reads it */
export async function connectAgentKey(id, value) {
  requireAgent(id);
  const key = String(value || "").replace(/[\r\n]/g, "").trim();
  need(key, "Paste a key first");
  let problem;
  try {
    problem = await KEY_CHECKS[id](key);
  } catch {
    problem = "Couldn't reach the service to check the key";
  }
  if (problem) return { ok: false, detail: problem };
  if (id === "codex") {
    try {
      await codexLogin(key);
    } catch (e) {
      return { ok: false, detail: `Codex couldn't save the key: ${String(e.stderr || e.message).trim().split("\n")[0]}` };
    }
  } else writeEnvKeys({ [AGENTS[id].keyEnv]: key });
  setAuth(id, "key");
  return { ok: true, status: await agentStatus(id, { fresh: true }) };
}

/** Forget an agent's API key and go back to account sign-in */
export async function removeAgentKey(id) {
  requireAgent(id);
  if (id === "codex") await run("codex", ["logout"], { timeout: 20000, env: cleanEnv("codex") }).catch(() => {});
  else writeEnvKeys({ [AGENTS[id].keyEnv]: "" });
  setAuth(id, "account");
}

const TEST_ASK = "Reply with one short sentence saying you're ready to make content in this studio. Don't use any tools.";
const testArgs = (id) => {
  const model = getSettings().claude.model;
  if (id === "claude") return ["-p", TEST_ASK, ...(model ? ["--model", model] : [])];
  if (id === "codex") return ["exec", "--skip-git-repo-check", "--sandbox", "read-only", TEST_ASK];
  return ["-p", TEST_ASK, "--output-format", "text", "--skip-trust"];
};
/** A tiny real task, so "connected" means the agent actually answers */
export async function testAgent(id) {
  requireAgent(id);
  const st = await agentStatus(id, { fresh: true });
  if (!st.installed) throw bad(`${st.name} isn't installed yet`);
  const t = Date.now();
  const seconds = () => Math.round((Date.now() - t) / 100) / 10;
  try {
    const { stdout } = await run(AGENTS[id].bin, testArgs(id), { cwd: ROOT, timeout: 120000, env: cleanEnv(id), maxBuffer: 8 * 1024 * 1024 });
    const lines = stdout.trim().split("\n").filter(Boolean);
    return { ok: true, reply: short(lines[lines.length - 1] || "", 240), seconds: seconds() };
  } catch (e) {
    const msg = String(e.stderr || e.stdout || e.message).trim().split("\n").filter(Boolean).slice(-2).join(" ");
    return { ok: false, reply: e.killed ? "No answer within 2 minutes" : short(msg, 300), seconds: seconds() };
  }
}

/** Install an agent from its official npm package (a job) */
export function installAgent(id) {
  requireAgent(id);
  cache.delete(id);
  return startJob({ kind: "setup", title: `Install ${AGENTS[id].name}`, cmd: "npm", args: ["install", "-g", AGENTS[id].pkg], cwd: ROOT });
}
