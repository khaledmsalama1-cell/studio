import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { BookOpen, Check, ChevronRight, CircleAlert, Terminal, UserRound } from "lucide-react";
import type { JobDetail } from "@/shared/api/types";
import { useMeta } from "@/shared/api/queries";
import { useCopy } from "@/shared/hooks/useCopy";
import { useProjects } from "@/features/projects/api";
import { FORMAT_LABEL, ProjectFrame } from "@/features/projects";
import { Markdown } from "@/shared/ui/Markdown";
import { cx } from "@/shared/ui/ui";
import { AGENT_SHORT, useAgents, useSkills, type AgentId } from "./api";
import { AskCard } from "./AskCard";
import { Disc } from "./Disc";
import { describeStep, resumeCommand, skillName, summarise, toBlocks, touched, type Block, type Step } from "./model";

/** One request and everything that came of it: what was asked, the work in readable steps, questions, the answer, what was made */
export function Turn({ job }: { job: JobDetail }) {
  const blocks = useMemo(() => toBlocks(job.events), [job.events]);
  const running = job.status === "running";
  const who = AGENT_SHORT[(job.meta.agent as AgentId) || "claude"];
  // Some agents only give their answer at the end
  const missing = !running && job.result?.text && !job.result.error && !blocks.some((b) => b.kind === "text") ? job.result.text : "";
  return (
    <article className="space-y-3">
      <Bubble text={job.meta.text || job.meta.prompt || job.title} skill={job.meta.skill} about={job.meta.about} />
      <Blocks blocks={blocks} job={job} live={running} who={who} />
      {(job.draft || missing) && <Markdown text={job.draft || missing} className="text-body" />}
      {running && !job.draft && <Now blocks={blocks} waiting={job.waiting} who={who} />}
      {!running && <Ending job={job} who={who} />}
    </article>
  );
}

function Bubble({ text, skill, about }: { text: string; skill?: string; about?: string }) {
  const [all, setAll] = useState(false);
  const long = text.length > 420;
  return (
    <div className="ml-auto w-fit max-w-[88%] rounded-xl rounded-br-[4px] bg-ground px-3.5 py-2.5 text-body">
      {skill && (
        <p className={cx("flex items-center gap-1.5 text-caption font-medium", text && "mb-1")}>
          <BookOpen className="size-3.5 text-ink-3" strokeWidth={1.75} /> {skillName(skill)}
        </p>
      )}
      <p className="break-words whitespace-pre-wrap">{long && !all ? `${text.slice(0, 380).trimEnd()}…` : text}</p>
      {long && <button onClick={() => setAll(!all)} className="mt-1 text-caption text-cobalt hover:underline">{all ? "Show less" : "Show all"}</button>}
      {about && <p className="mt-1 text-meta text-ink-3">{about}</p>}
    </div>
  );
}

function Blocks({ blocks, job, live, who }: { blocks: Block[]; job: JobDetail; live: boolean; who: string }) {
  return blocks.map((b, i) => {
    if (b.kind === "text") return <Markdown key={i} text={b.text} className="text-body" />;
    if (b.kind === "user") return <Bubble key={i} text={b.text} />;
    if (b.kind === "skill") return <SkillRow key={i} name={b.name} />;
    if (b.kind === "ask") return <AskCard key={b.ask.id} jobId={job.id} ask={b.ask} answer={b.answer} live={live} who={who} />;
    if (b.kind === "role") return <RoleRow key={b.step.id} step={b.step} live={live}><Blocks blocks={b.blocks} job={job} live={live && !b.step.result} who={who} /></RoleRow>;
    return <Steps key={i} steps={b.steps} live={live} />;
  });
}

const row = "flex min-h-7 w-full items-center gap-2 text-left text-caption";

function SkillRow({ name }: { name: string }) {
  const { data } = useSkills();
  return (
    <p className={cx(row, "text-ink-2")} title={data?.skills.find((s) => s.name === name)?.about}>
      <BookOpen className="size-4 flex-none text-ink-3" strokeWidth={1.75} />
      <span>
        Using the <span className="font-medium text-ink">{skillName(name)}</span> skill
      </span>
    </p>
  );
}

/** A specialist the agent brought in, with its own work folded inside */
function RoleRow({ step, live, children }: { step: Step; live: boolean; children: ReactNode }) {
  const working = live && !step.result;
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(!open)} aria-expanded={open} className={cx(row, "text-ink-2 hover:text-ink")}>
        <UserRound className="size-4 flex-none text-ink-3" strokeWidth={1.75} />
        <span className="min-w-0 truncate">
          <span className="font-medium text-ink">{step.role === "general-purpose" ? "Helper" : skillName(step.role!)}</span> {working ? "is on it" : "helped"}
          {step.input && `: ${step.input}`}
        </span>
        <ChevronRight className={cx("size-3.5 flex-none text-ink-3 transition-transform duration-150", open && "rotate-90")} />
      </button>
      {open && <div className="mt-2 ml-2 space-y-3 border-l border-line-soft pl-4">{children}</div>}
    </div>
  );
}

/** A run of steps on one line; open it to see each one */
function Steps({ steps, live }: { steps: Step[]; live: boolean }) {
  const [open, setOpen] = useState(false);
  // While it's working the line below ("Now") says what's happening, so this one counts what's finished
  const done = live ? steps.filter((s) => s.result) : steps;
  if (!done.length) return null;
  const failed = done.filter((s) => s.result?.error).length;
  const only = done.length === 1 ? describeStep(done[0]) : null;
  return (
    <div>
      <button onClick={() => setOpen(!open)} aria-expanded={open} className={cx(row, "text-ink-2 hover:text-ink")}>
        <Check className="size-4 flex-none text-ink-3" strokeWidth={1.75} />
        <span className="min-w-0 truncate">
          {only ? `${only.does} ${only.what}` : summarise(done)}
          {failed > 0 && <span className="text-ink-3">, {only ? "but it didn't work" : `${failed} didn't work`}</span>}
        </span>
        <ChevronRight className={cx("size-3.5 flex-none text-ink-3 transition-transform duration-150", open && "rotate-90")} />
      </button>
      {open && (
        <ul className="mt-1 ml-2 border-l border-line-soft pl-4">
          {done.map((s) => <StepRow key={s.id} step={s} />)}
        </ul>
      )}
    </div>
  );
}

function StepRow({ step }: { step: Step }) {
  const [open, setOpen] = useState(false);
  const { does, what } = describeStep(step);
  return (
    <li>
      <button onClick={() => setOpen(!open)} aria-expanded={open} className={cx(row, "text-ink-2 hover:text-ink")} title={step.input}>
        <span className="flex-none">{does}</span>
        <span className="min-w-0 truncate font-mono text-meta text-ink-3">{what}</span>
        {step.result?.error && <span className="ml-auto flex-none text-meta text-danger">Didn't work</span>}
      </button>
      {open && <pre className="mb-2 max-h-56 overflow-auto rounded-lg bg-stage p-3 font-mono text-meta whitespace-pre-wrap text-stage-ink">{`${step.input}\n\n${step.result?.text || "(no output)"}`.trim()}</pre>}
    </li>
  );
}

/** What's happening this second */
function Now({ blocks, waiting, who }: { blocks: Block[]; waiting: number; who: string }) {
  const steps = blocks.flatMap((b) => (b.kind === "steps" ? b.steps : b.kind === "role" ? [b.step] : []));
  const step = steps.filter((s) => !s.result).at(-1);
  const said = step && !step.role ? describeStep(step) : null;
  return (
    <p role="status" className={cx(row, "text-ink-2")}>
      <Disc working className="mx-0.5 size-3" />
      <span className="min-w-0 truncate">{waiting ? "Waiting for your answer" : said ? `${said.does} ${said.what}` : `${who} is ${step?.role ? "getting help" : "thinking"}`}</span>
    </p>
  );
}

// ---------------------------------------------------------------- when it's done
function Ending({ job, who }: { job: JobDetail; who: string }) {
  const { data } = useAgents();
  const seconds = Math.round(((job.ended || job.started) - job.started) / 1000);
  // The price is only real for people who pay by API key; plans include it
  const cost = job.result?.cost && data?.agents.find((a) => a.id === (job.meta.agent || "claude"))?.mode === "key" ? ` · $${job.result.cost.toFixed(2)}` : "";
  const failure = job.status === "failed" || job.result?.error ? job.result?.text || job.log.slice(-12).join("\n") || `${who} stopped without saying why. Check that it's connected in Settings → Agents` : "";
  return (
    <>
      {failure && <pre role="alert" className="max-h-60 overflow-auto rounded-lg bg-danger-soft p-3 font-sans text-caption whitespace-pre-wrap text-danger">{failure}</pre>}
      {!!job.result?.denials?.length && (
        <p className="flex gap-2 text-caption text-ink-2">
          <CircleAlert className="mt-0.5 size-4 flex-none text-ink-3" strokeWidth={1.75} />
          <span>
            Not allowed: {job.result.denials.join("; ")}. You can allow it in <Link to="/settings?s=claude" className="text-cobalt hover:underline">Settings</Link>
          </span>
        </p>
      )}
      <Made job={job} />
      <div className="flex items-center gap-1 text-meta text-ink-3">
        <span className="tabular-nums">
          {job.status === "cancelled" ? "Stopped after " : job.status === "interrupted" ? "Cut off when the studio closed" : ""}
          {job.status !== "interrupted" && (seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`)}
          {cost}
        </span>
        <TerminalButton job={job} />
      </div>
    </>
  );
}

/** Projects this request made or changed, one click away */
function Made({ job }: { job: JobDetail }) {
  const found = useMemo(() => touched(job.events), [job.events]);
  const { data: projects } = useProjects(undefined, { enabled: found.length > 0 });
  const made = found.flatMap(({ brand, id }) => projects?.find((p) => p.brand === brand && p.id === id) || []);
  if (!made.length) return null;
  return (
    <ul className="space-y-2">
      {made.map((p) => (
        <li key={p.brand + p.id}>
          <Link to={`/projects/${p.brand}/${p.id}`} className="flex items-center gap-3 rounded-lg border border-line-soft p-2 pr-3 transition-colors duration-150 hover:bg-hover">
            <span className="flex w-12 flex-none justify-center">
              <ProjectFrame p={p} size={56} className="rounded-[3px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body font-medium">{p.name}</span>
              <span className="block truncate text-meta text-ink-3">{FORMAT_LABEL[p.format] || p.format}</span>
            </span>
            <ChevronRight className="size-4 flex-none text-ink-3" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Copies what carries this conversation on in a terminal */
function TerminalButton({ job }: { job: JobDetail }) {
  const { data: meta } = useMeta();
  const { copied, copy } = useCopy();
  if (!job.meta.sessionId || !meta) return null;
  return (
    <button onClick={() => copy(resumeCommand(job.meta.agent || "claude", job.meta.sessionId!, meta.root))} title="Copies the command. Paste it in a terminal to carry on there" className="ml-auto inline-flex h-7 items-center gap-1.5 rounded-md px-2 transition-colors duration-150 hover:bg-hover hover:text-ink">
      {copied ? <Check className="size-3.5 text-ok" /> : <Terminal className="size-3.5" strokeWidth={1.75} />}
      {copied ? "Copied, paste it in a terminal" : "Continue in terminal"}
    </button>
  );
}
