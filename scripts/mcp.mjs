#!/usr/bin/env node
// The studio for agents that work somewhere else: Claude Desktop, Cursor, VS Code, or Claude Code in another folder.
// They start this file themselves and talk to it over MCP (JSON lines on stdin and stdout). It passes everything on to the
// running studio app, so what they do shows up there live. Set it up: Settings → Outside the app, or
//   claude mcp add studio --scope user -- node <this folder>/scripts/mcp.mjs
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { ROOT } from "./lib/util.mjs";

const APP = `http://127.0.0.1:${process.env.STUDIO_PORT || 4317}`;
const WAIT = 45_000; // most clients give up on a tool after a minute

async function api(method, url, body) {
  let res;
  try {
    res = await fetch(APP + url, { method, headers: { "content-type": "application/json" }, body: body && JSON.stringify(body) });
  } catch {
    throw new Error(`The studio isn't running. Start it with "npm run app" in ${ROOT}, then try again`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `The studio answered ${res.status}`);
  return data;
}
const at = (brand, project) => `/api/projects/${encodeURIComponent(brand)}/${encodeURIComponent(project)}`;
const text = { type: "string" };
const object = (properties, required = []) => ({ type: "object", properties, required, additionalProperties: false });
const WHICH = { brand: { ...text, description: "Brand slug" }, project: { ...text, description: "Project id, e.g. 2026-12-28-launch" } };

/** How a task is going: its last lines, and what to do next */
async function progress(id, ms) {
  const until = Date.now() + ms;
  for (;;) {
    const j = await api("GET", `/api/jobs/${encodeURIComponent(id)}`);
    if (j.status !== "running" || Date.now() > until) return { task: id, status: j.status, output: j.log.slice(-12), ...(j.status === "running" && { next: "Still going. Call check_task with this task id" }) };
    await new Promise((r) => setTimeout(r, 1500));
  }
}

const TOOLS = {
  studio_overview: {
    description: "The brands in the studio and the projects being worked on, with dates and what's left to fix. Start here.",
    input: object({}),
    async run() {
      const [brands, projects] = await Promise.all([api("GET", "/api/brands"), api("GET", "/api/projects")]);
      return {
        brands: brands.map((b) => ({ brand: b.slug, name: b.name, tagline: b.tagline, projects: b.projects })),
        projects: projects.filter((p) => p.status !== "archived").slice(0, 40).map((p) => ({ brand: p.brand, project: p.id, format: p.format, status: p.status, goes_out: p.publishAt, left_to_fix: p.fixes })),
      };
    },
  },
  get_brand: {
    description: "A brand's DNA: colours, fonts, tone of voice, audience, products and the words to avoid. Read it before writing anything for the brand.",
    input: object({ brand: WHICH.brand }, ["brand"]),
    run: async ({ brand }) => (await api("GET", `/api/brands/${encodeURIComponent(brand)}`)).brand,
  },
  get_project: {
    description: "One project: its scenes, brief, post captions, what's left to fix, and its rendered files.",
    input: object(WHICH, ["brand", "project"]),
    async run({ brand, project }) {
      const p = await api("GET", at(brand, project));
      return { folder: path.join(ROOT, p.dir), open_in_app: `${APP}/projects/${brand}/${project}`, format: p.project.format, status: p.project.status, goes_out: p.project.publishAt, scenes: p.content.scenes, brief: p.brief, caption: p.caption, to_fix: p.checks.map((c) => `${c.level}: ${c.text}`), files: p.outputs.map((o) => path.join(ROOT, p.dir, "out", o.name)) };
    },
  },
  create_project: {
    description: "Start a video or post. Formats: reel, promo, landscape (videos), carousel, post, square, story (images).",
    input: object({ brand: WHICH.brand, format: text, name: { ...text, description: "Short working title" }, topic: text, publish_at: { ...text, description: "2026-12-28 or 2026-12-28T18:00, local time" } }, ["brand", "format", "name"]),
    run: ({ publish_at, ...rest }) => api("POST", "/api/projects", { ...rest, publishAt: publish_at }),
  },
  write_project: {
    description: "Change a project. Give only what changes. Scenes are replaced as a whole: read them first with get_project and keep the same fields (type, text = on screen, at most 7 words, say = spoken line).",
    input: object({ ...WHICH, scenes: { type: "array", items: { type: "object" } }, brief: text, caption: { ...text, description: 'caption.md: one "## Platform" section per post' }, publish_at: { ...text, description: "Empty takes it off the plan" }, status: { type: "string", enum: ["draft", "in-review", "ready", "posted", "archived"] } }, ["brand", "project"]),
    async run({ brand, project, scenes, brief, caption, publish_at, status }) {
      const url = at(brand, project);
      const now = await api("GET", url); // rev and was keep it from overwriting an edit made in between
      if (scenes) await api("PUT", `${url}/content?rev=${now.rev}`, { ...now.content, scenes });
      if (brief !== undefined) await api("PUT", `${url}/brief`, { text: brief, was: now.brief });
      if (caption !== undefined) await api("PUT", `${url}/caption`, { text: caption, was: now.caption });
      if (publish_at !== undefined) await api("PUT", `${url}/plan`, { publishAt: publish_at });
      if (status) await api("PUT", `${url}/status`, { status });
      return { saved: true, to_fix: (await api("GET", url)).checks.map((c) => `${c.level}: ${c.text}`) };
    },
  },
  run_step: {
    description: "Make the next version: voice (record the script), build (put scenes on the timeline), render (export the files). Videos need them in that order; images only build and render. Voice may cost ElevenLabs credits.",
    input: object({ ...WHICH, step: { type: "string", enum: ["voice", "build", "render"] } }, ["brand", "project", "step"]),
    run: async ({ brand, project, step }) => progress((await api("POST", `${at(brand, project)}/run/${encodeURIComponent(step)}`, {})).job.id, WAIT),
  },
  check_task: {
    description: "How a task started with run_step is going.",
    input: object({ task: text }, ["task"]),
    run: ({ task }) => progress(task, WAIT),
  },
  get_workflow: {
    description: "The studio's own step-by-step workflows (reels, carousels, campaigns, calendars, brand DNA and more). Without a name it lists them. Follow the matching one.",
    input: object({ name: text }),
    async run({ name }) {
      const { skills } = await api("GET", "/api/skills");
      if (!name) return skills.map((s) => ({ name: s.name, about: s.about }));
      return workflow(skills, name);
    },
  },
};
const workflow = (skills, name) => {
  if (!skills.some((s) => s.name === name)) throw new Error(`No workflow called ${name}. There are: ${skills.map((s) => s.name).join(", ")}`);
  return fs.readFileSync(path.join(ROOT, ".claude/skills", name, "SKILL.md"), "utf8").replace(/^---[\s\S]*?\n---\s*/, "");
};

const METHODS = {
  initialize: (p) => ({
    protocolVersion: p.protocolVersion || "2025-06-18",
    capabilities: { tools: {}, prompts: {} },
    serverInfo: { name: "studio", version: "1.0.0" },
    instructions: `A local marketing studio: brands become finished videos and posts. Files are in ${ROOT}. Read the brand before writing for it, never invent prices, stats or reviews, and follow the matching workflow from get_workflow.`,
  }),
  ping: () => ({}),
  "tools/list": () => ({ tools: Object.entries(TOOLS).map(([name, t]) => ({ name, description: t.description, inputSchema: t.input })) }),
  async "tools/call"({ name, arguments: args }) {
    const tool = TOOLS[name];
    if (!tool) throw Object.assign(new Error(`Unknown tool ${name}`), { code: -32602 });
    try {
      const out = await tool.run(args || {});
      return { content: [{ type: "text", text: typeof out === "string" ? out : JSON.stringify(out, null, 1) }] };
    } catch (e) {
      return { content: [{ type: "text", text: e.message }], isError: true };
    }
  },
  // The workflows again, as prompts: many apps show these as slash commands
  "prompts/list": async () => ({ prompts: (await api("GET", "/api/skills")).skills.map((s) => ({ name: s.name, description: s.about, arguments: [{ name: "request", description: s.hint || "What you want", required: false }] })) }),
  "prompts/get": async ({ name, arguments: args }) => ({ messages: [{ role: "user", content: { type: "text", text: `${workflow((await api("GET", "/api/skills")).skills, name)}\n\nThe request: ${args?.request || "ask me what I want"}` } }] }),
};

if (process.stdin.isTTY) {
  console.log(`This connects other agents to the studio; they start it themselves. For Claude Code in any folder:\n\n  claude mcp add studio --scope user -- node "${path.join(ROOT, "scripts/mcp.mjs")}"\n\nFor Claude Desktop, Cursor and others, see Settings → Outside the app.`);
  process.exit(0);
}
const reply = (m) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\n");
readline.createInterface({ input: process.stdin }).on("line", async (line) => {
  let m;
  try {
    m = JSON.parse(line);
  } catch {
    return reply({ id: null, error: { code: -32700, message: "Not JSON" } });
  }
  if (m?.id === undefined) return; // a notification; none of them need an answer
  const method = METHODS[m.method];
  if (!method) return reply({ id: m.id, error: { code: -32601, message: `Unknown method ${m.method}` } });
  try {
    reply({ id: m.id, result: await method(m.params || {}) });
  } catch (e) {
    reply({ id: m.id, error: { code: e.code || -32603, message: e.message } });
  }
});
