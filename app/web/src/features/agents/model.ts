// Chat rules, kept out of components so they can be tested on their own.
import type { ChatEvent, JobDetail } from "@/shared/api/types";
import type { Skill, Thread } from "./api";

// ---------------------------------------------------------------- what the person is looking at
/** What a request is about. The agent gets the folder, the person sees the label */
export type About = { brand?: string; project?: string; research?: string; label: string };

/** "2026-12-20-tired-beans" → "Tired beans" */
const named = (id: string) => id.replace(/^\d{4}-\d{2}-\d{2}-/, "").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

/** The project, brand or report open in the page, from its address */
export function pageAbout(pathname: string, brandName: (slug: string) => string | undefined = () => undefined): About | null {
  const [page, brand, id] = pathname.split("/").filter(Boolean).map(decodeURIComponent);
  if (!brand) return null;
  const name = brandName(brand) || named(brand);
  if (page === "projects" && id) return { brand, project: id, label: named(id) };
  if (page === "research" && id) return { brand, research: id, label: `${named(id)}, ${name}` };
  return page === "brands" ? { brand, label: name } : null;
}

/** The folder a request is about, as the agent finds it */
export const aboutPath = (a: About) => (a.project ? `projects/${a.brand}/${a.project}` : a.research ? `brands/${a.brand}/research/social/${a.research}` : `brands/${a.brand}`);

/** "brand-dna" → "Brand DNA" */
export const skillName = (id: string) => named(id).replace(/\bdna\b/i, "DNA");

/** What's sent to the agent: the skill to follow, what was typed, and what it's about */
export function buildPrompt({ text, skill, about }: { text: string; skill?: string | null; about?: About | null }) {
  return [skill && `Use the ${skill} skill (.claude/skills/${skill}/SKILL.md).`, text.trim(), about && `(About ${aboutPath(about)})`].filter(Boolean).join("\n\n");
}

/** A conversation's title: the first line of its first message */
export const chatTitle = (text: string, skill?: string | null) => text.trim().split("\n")[0].slice(0, 70) || (skill ? skillName(skill) : "New task");

/** Skills matching what's typed after a slash: names first, then what they're for */
export function findSkills(skills: Skill[], q: string) {
  const t = q.trim().toLowerCase();
  const inName = skills.filter((s) => skillName(s.name).toLowerCase().includes(t) || s.name.includes(t));
  return [...inName, ...skills.filter((s) => !inName.includes(s) && `${s.about} ${s.when}`.toLowerCase().includes(t))];
}

// ---------------------------------------------------------------- suggestions
export type Suggestion = { label: string; text: string; skill?: string };
/** Requests that fit the page. Picking one fills the message box, so it can be changed before it's sent */
export function suggestions(about: About | null, { isStatic = false } = {}): Suggestion[] {
  if (about?.project)
    return [
      { label: "Write the script", text: `Write the script: three hook options in the brief, pick the strongest, then ${isStatic ? "every slide" : "each scene's on-screen text and voiceover line"}. Don't ${isStatic ? "export" : "record the voice"} yet.` },
      { label: "Make it punchier", text: `Tighten it: a stronger ${isStatic ? "first slide" : "hook"}, fewer words on screen${isStatic ? "" : ", shorter voiceover lines"}, same message.` },
      { label: "Write the captions", text: "Write the captions for every platform in the brief, in the brand's voice, with its hashtags." },
      { label: "Finish it", text: `Take it from here to finished: ${isStatic ? "" : "voiceover, "}build, look at the frames and fix problems, export, captions.`, skill: isStatic ? "static-post" : "short-video" },
    ];
  if (about?.research)
    return [
      { label: "What should we copy?", text: "What works on this account that we could use? Give me the three strongest patterns, with the posts that show them." },
      { label: "Turn it into ideas", text: "Give me five post ideas for our brand based on what works here. Don't make anything yet." },
    ];
  if (about?.brand)
    return [
      { label: "Plan a month", text: "Plan the next four weeks, four posts a week, balanced across the content pillars.", skill: "content-calendar" },
      { label: "Campaign ideas", text: "Give me three to five campaign concepts. Don't make the assets yet.", skill: "campaign" },
      { label: "Make a reel", text: "Make a reel about ", skill: "short-video" },
      { label: "Look at competitors", text: "Suggest three competitors, research them and tell me what to learn from them.", skill: "social-research" },
    ];
  return [
    { label: "Set up my brand from my website", text: "My website is ", skill: "brand-dna" },
    { label: "Create a new brand", text: "Here's the idea: ", skill: "brand-create" },
  ];
}

// ---------------------------------------------------------------- what the agent did
type ToolEvent = Extract<ChatEvent, { t: "tool" }>;
type AskEvent = Extract<ChatEvent, { t: "ask" }>;
export type Step = ToolEvent & { result?: Extract<ChatEvent, { t: "tool_result" }> };
export type Block =
  | { kind: "text"; text: string }
  | { kind: "user"; text: string }
  | { kind: "skill"; name: string }
  | { kind: "steps"; steps: Step[] }
  | { kind: "role"; step: Step; blocks: Block[] }
  | { kind: "ask"; ask: AskEvent; answer?: Extract<ChatEvent, { t: "answer" }> };

/** The flat list of events as people read it: messages, runs of steps in one block, and a role's own work inside it */
export function toBlocks(events: ChatEvent[], parent?: string): Block[] {
  const results = new Map(events.flatMap((e) => (e.t === "tool_result" ? [[e.id, e] as const] : [])));
  const answers = new Map(events.flatMap((e) => (e.t === "answer" ? [[e.id, e] as const] : [])));
  const out: Block[] = [];
  for (const e of events) {
    if (("parent" in e ? e.parent : undefined) !== parent) continue;
    const last = out.at(-1);
    if (e.t === "text" || e.t === "user") out.push({ kind: e.t, text: e.text });
    else if (e.t === "ask") out.push({ kind: "ask", ask: e, answer: answers.get(e.id) });
    else if (e.t !== "tool" || /^(Enter|Exit)PlanMode$/.test(e.name)) continue; // a plan is shown as an ask
    else if (e.skill) {
      // An agent without a skill tool reads the skill's file, sometimes in parts
      if (!out.some((b) => b.kind === "skill" && b.name === e.skill)) out.push({ kind: "skill", name: e.skill });
    } else if (e.role && events.some((x) => "parent" in x && x.parent === e.id)) out.push({ kind: "role", step: { ...e, result: results.get(e.id) }, blocks: toBlocks(events, e.id) });
    else if (last?.kind === "steps") last.steps.push({ ...e, result: results.get(e.id) });
    else out.push({ kind: "steps", steps: [{ ...e, result: results.get(e.id) }] });
  }
  return out;
}

// The studio's own commands, in words: [while it runs, when it's done]
const COMMANDS: [RegExp, string, string][] = [
  [/\brun voice\b/, "Recording the voiceover", "Recorded the voiceover"],
  [/\brun build\b/, "Building", "Built it"],
  [/\brun render\b/, "Exporting", "Exported it"],
  [/\brun new\b/, "Creating a project", "Created a project"],
  [/\brun ready\b/, "Checking it's ready", "Checked it's ready"],
  [/\brun results\b/, "Getting post numbers", "Got post numbers"],
  [/\brun social\b(?!:)/, "Looking up posts", "Looked up posts"],
  [/hyperframes snapshot/, "Taking frames", "Took frames"],
  [/\brun social:/, "Studying posts", "Studied posts"],
  [/hyperframes check/, "Checking the video", "Checked the video"],
];
type Kind = "read" | "edit" | "run" | "search" | "web" | "plan" | "other";
const KINDS: [Kind, RegExp][] = [
  ["read", /^(Read|NotebookRead|read_file|read_many_files)$/],
  ["edit", /^(Edit|MultiEdit|Write|NotebookEdit|replace|write_file)$/],
  ["web", /^(WebFetch|WebSearch|web_fetch|google_web_search)$/],
  ["search", /^(Glob|Grep|LS|glob|search_file_content|grep_search|list_directory)$/],
  ["run", /^(Bash|PowerShell|Shell|run_shell_command)$/],
  ["plan", /^(TodoWrite|Task(Create|Update|List|Get))$/],
];
export const kindOf = (name: string): Kind => KINDS.find(([, re]) => re.test(name))?.[0] || "other";
const VERB: Record<Kind, [string, string]> = { read: ["Reading", "Read"], edit: ["Writing", "Wrote"], web: ["Looking up", "Looked up"], search: ["Searching", "Searched"], run: ["Running", "Ran"], plan: ["Planning", "Planned"], other: ["Using", "Used"] };

/** One step in words: { does: "Reading", what: "ember/brand.json" } */
export function describeStep(s: Step): { does: string; what: string } {
  const kind = kindOf(s.name);
  const tense = s.result ? 1 : 0;
  const known = kind === "run" && COMMANDS.find(([re]) => re.test(s.input));
  if (known) return { does: known[1 + tense] as string, what: "" };
  if (kind === "read" || kind === "edit") return { does: VERB[kind][tense], what: s.input.split(/[\\/]/).slice(-2).join("/") };
  return { does: VERB[kind][tense], what: kind === "plan" ? "" : kind === "other" ? s.name : s.input };
}

/** "Read 4 files, wrote 2, ran 3 commands" */
export function summarise(steps: Step[]): string {
  const n = (kind: Kind) => (kind === "read" || kind === "edit" ? new Set(steps.filter((s) => kindOf(s.name) === kind).map((s) => s.input)).size : steps.filter((s) => kindOf(s.name) === kind).length);
  const many = (c: number, one: string) => `${c} ${one}${c === 1 ? "" : "s"}`;
  const files = n("read");
  const edits = n("edit");
  const parts = [
    files && `read ${many(files, "file")}`,
    edits && (files ? `wrote ${edits}` : `wrote ${many(edits, "file")}`),
    n("run") && `ran ${many(n("run"), "command")}`,
    n("search") && (files ? "searched" : "searched the files"),
    n("web") && `looked up ${many(n("web"), "page")}`,
    n("other") && `used ${many(n("other"), "other tool")}`,
  ].filter(Boolean) as string[];
  const line = parts.join(", ") || "planned the work";
  return line[0].toUpperCase() + line.slice(1);
}

/** Projects a task wrote to, in the order it got to them, from the paths in what it did */
export function touched(events: ChatEvent[]): { brand: string; id: string }[] {
  const found = new Map<string, { brand: string; id: string }>();
  for (const e of events) {
    const text = e.t === "result" ? e.text : e.t === "tool" && ["edit", "run"].includes(kindOf(e.name)) ? e.input : "";
    for (const [, brand, id] of (text || "").matchAll(/projects[\\/]([\w-]+)[\\/](\d{4}-\d{2}-\d{2}-[\w-]+)/g)) found.set(`${brand}/${id}`, { brand, id });
  }
  return [...found.values()];
}

// ---------------------------------------------------------------- conversations
/** A conversation is known by its first job until the agent names its session */
export const threadOf = (threads: Thread[] | undefined, id?: string | null) => (id ? threads?.find((t) => t.id === id || t.jobs.includes(id)) : undefined);

/** What a conversation needs from you: an answer, nothing yet, or a look */
export const threadState = (t: Pick<Thread, "jobs" | "status">, jobs: Pick<JobDetail, "id" | "status" | "waiting">[]): "waiting" | "working" | "done" => {
  const live = jobs.find((j) => j.status === "running" && t.jobs.includes(j.id));
  return live ? (live.waiting ? "waiting" : "working") : t.status === "running" && !jobs.length ? "working" : "done";
};

const RESUME: Record<string, (id: string) => string> = { claude: (id) => `claude --resume ${id}`, codex: (id) => `codex resume ${id}`, gemini: (id) => `gemini --resume ${id}` };
/** Two lines that carry a conversation on in a terminal */
export const resumeCommand = (agent: string, sessionId: string, root: string) => `cd "${root}"\n${(RESUME[agent] || RESUME.claude)(sessionId)}`;
