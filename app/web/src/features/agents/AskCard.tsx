import { useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import type { ChatEvent, Question } from "@/shared/api/types";
import { Markdown } from "@/shared/ui/Markdown";
import { Button, ErrorNote, Input, cx } from "@/shared/ui/ui";
import { answerAgent, type Answer } from "./api";
import { kindOf, skillName } from "./model";

type Ask = Extract<ChatEvent, { t: "ask" }>;
type Answered = Extract<ChatEvent, { t: "answer" }>;

const WANTS = { read: "read a file outside the studio", edit: "change a file", run: "run a command", search: "search your files", web: "open a web page", plan: "plan the work", other: "use a tool" };

/** Something the agent can't decide alone: a command to approve, a plan to agree to, or a question */
export function AskCard({ jobId, ask, answer, live, who }: { jobId: string; ask: Ask; answer?: Answered; live: boolean; who: string }) {
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const reply = async (body: Answer) => {
    setBusy(true);
    setError(null);
    try {
      await answerAgent(jobId, ask.id, body);
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  };
  if (answer || !live) return <Settled ask={ask} answer={answer} who={who} />;
  const deny = () => reply({ decision: "deny" });

  if (ask.questions) return <Questions questions={ask.questions} busy={busy} error={error} who={who} onAnswer={(answers) => reply({ decision: "allow", answers })} onSkip={deny} />;
  if (ask.plan)
    return (
      <Card title={`${who}'s plan`}>
        <Markdown text={ask.plan} className="max-h-[50vh] overflow-y-auto text-body" />
        <ErrorNote error={error} />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="primary" busy={busy} onClick={() => reply({ decision: "allow" })}>Go ahead</Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={deny}>Not yet</Button>
        </div>
      </Card>
    );
  return (
    <Card title={`${who} wants to ${WANTS[kindOf(ask.tool)]}`}>
      {ask.why && <p className="text-caption text-ink-2">{ask.why}</p>}
      <pre className="max-h-40 overflow-auto rounded-lg bg-stage p-3 font-mono text-meta whitespace-pre-wrap text-stage-ink">{ask.input || skillName(ask.tool)}</pre>
      <ErrorNote error={error} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="primary" busy={busy} onClick={() => reply({ decision: "allow" })}>Allow</Button>
        {!!ask.rules?.length && (
          <Button size="sm" disabled={busy} onClick={() => reply({ decision: "always" })} title={`Also from now on: ${ask.rules.join(", ")}. You can take it back in Settings → Permissions`}>
            Always allow
          </Button>
        )}
        <Button size="sm" variant="ghost" disabled={busy} onClick={deny}>Don't allow</Button>
      </div>
    </Card>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="space-y-3 rounded-xl border border-signal-line/60 bg-signal-soft p-4">
      <h3 className="font-sans text-body tracking-normal [font-stretch:100%]">{title}</h3>
      {children}
    </section>
  );
}

function Settled({ ask, answer, who }: { ask: Ask; answer?: Answered; who: string }) {
  const said = answer?.decision;
  const yes = said === "allow" || said === "always";
  const what = ask.questions ? (yes ? `You chose ${answer?.text}` : "You left it to " + who) : ask.plan ? (yes ? "You agreed to the plan" : "You held the plan back") : yes ? `You allowed ${ask.input || ask.tool}` : `You didn't allow ${ask.input || ask.tool}`;
  return (
    <p className="flex min-h-7 items-center gap-2 text-caption text-ink-2">
      {yes ? <Check className="size-4 flex-none text-ink-3" strokeWidth={1.75} /> : <X className="size-4 flex-none text-ink-3" strokeWidth={1.75} />}
      <span className="min-w-0 truncate" title={ask.input}>
        {!said || said === "gone" ? `${who} asked, and moved on without an answer` : what}
        {said === "always" && ", from now on"}
      </span>
    </p>
  );
}

function Questions({ questions, busy, error, who, onAnswer, onSkip }: { questions: Question[]; busy: boolean; error: unknown; who: string; onAnswer: (a: Record<string, string[]>) => void; onSkip: () => void }) {
  const [picked, setPicked] = useState<Record<string, string[]>>({});
  const [other, setOther] = useState<Record<string, string>>({});
  const answerOf = (q: Question) => [...(picked[q.question] || []), ...(other[q.question]?.trim() ? [other[q.question].trim()] : [])];
  const pick = (q: Question, label: string) => {
    const now = picked[q.question] || [];
    const on = now.includes(label);
    setPicked({ ...picked, [q.question]: q.multiSelect ? (on ? now.filter((x) => x !== label) : [...now, label]) : [label] });
    if (!q.multiSelect) setOther({ ...other, [q.question]: "" });
  };
  return (
    <Card title={questions.length > 1 ? `${who} has ${questions.length} questions` : `${who} has a question`}>
      {questions.map((q) => (
        <fieldset key={q.question} className="space-y-2">
          <legend className="mb-2 text-body text-ink-2">{q.question}</legend>
          {q.options.map((o) => {
            const on = !!picked[q.question]?.includes(o.label);
            return (
              <button key={o.label} type="button" role={q.multiSelect ? "checkbox" : "radio"} aria-checked={on} onClick={() => pick(q, o.label)} className={cx("flex w-full items-start gap-2.5 rounded-lg border bg-raised px-3 py-2 text-left transition-colors duration-150", on ? "border-ink" : "border-line-soft hover:border-ink-3/60")}>
                <span className={cx("mt-0.5 flex size-4 flex-none items-center justify-center border", q.multiSelect ? "rounded" : "rounded-full", on ? "border-ink bg-inverse text-on-inverse" : "border-line")}>{on && <Check className="size-3" strokeWidth={3} />}</span>
                <span>
                  <span className="block text-body font-medium">{o.label}</span>
                  {o.description && <span className="block text-caption text-ink-2">{o.description}</span>}
                </span>
              </button>
            );
          })}
          <Input
            className="h-9"
            value={other[q.question] || ""}
            placeholder="Something else"
            aria-label={`Another answer to: ${q.question}`}
            onChange={(e) => {
              setOther({ ...other, [q.question]: e.target.value });
              if (!q.multiSelect && e.target.value) setPicked({ ...picked, [q.question]: [] });
            }}
          />
        </fieldset>
      ))}
      <ErrorNote error={error} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="primary" busy={busy} disabled={!questions.every((q) => answerOf(q).length)} onClick={() => onAnswer(Object.fromEntries(questions.map((q) => [q.question, answerOf(q)])))}>
          Answer
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={onSkip}>You decide</Button>
      </div>
    </Card>
  );
}
