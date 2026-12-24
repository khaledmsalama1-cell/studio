import { useMemo, useState } from "react";
import type { ProjectDetail as PD } from "@/shared/api/types";
import { useRun } from "@/shared/hooks/useRun";
import { useJobs } from "@/app/Layout";
import { JobLog } from "@/features/jobs";
import { askAgent } from "@/features/agents/api";
import { reviewPrompt } from "./model";
import { Badge, Button, ErrorNote, Textarea, cx } from "@/shared/ui/ui";

const PRESETS = (dir: string, isStatic: boolean) => [
  { label: "Write the script", prompt: `Read ${dir}/brief.md and the brand, then write the scenes in ${dir}/content.json using the scriptwriter agent: 3 hook options in brief.md first, pick the strongest, then ${isStatic ? "the slides" : "each scene's on-screen text and voiceover line"}. Don't record the voice.` },
  { label: "Write post captions", prompt: `Write ${dir}/caption.md for every platform in the brand's voice (Instagram, TikTok, YouTube Shorts title + description, LinkedIn if relevant), using the brand's hashtags.` },
  { label: "Make it punchier", prompt: `Tighten ${dir}/content.json: a stronger hook in scene 1, fewer words on screen, shorter voiceover lines, same message.` },
  { label: "Review before posting", prompt: reviewPrompt(dir) },
  { label: "Finish everything", prompt: `Take ${dir} from its current state to a finished, rendered piece: script if missing, ${isStatic ? "" : "voiceover, "}build, look at frames and fix problems, render, captions. Follow the short-video or static-post skill.` },
];

/** Tasks for the agent, scoped to this project */
export function AskTab({ data, save, who }: { data: PD; save: () => Promise<boolean>; who: string }) {
  const { jobs } = useJobs();
  const { run, error } = useRun();
  const [prompt, setPrompt] = useState("");
  const mine = useMemo(() => jobs.filter((j) => j.kind === "claude" && j.meta.project === data.id), [jobs, data.id]);
  const [current, setCurrent] = useState<string | null>(null);
  const shown = current || mine[0]?.id;
  const send = async (text: string, title?: string) => {
    await save();
    const job = await run(() => askAgent({ prompt: text, title: title || text.slice(0, 60), meta: { brand: data.brand, project: data.id } }), { openDock: false });
    if (job) setCurrent(job.id);
    setPrompt("");
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {PRESETS(data.dir, data.project.static).map((p) => (
            <Button key={p.label} size="sm" onClick={() => send(p.prompt, `${p.label} · ${data.id.slice(11)}`)}>
              {p.label}
            </Button>
          ))}
        </div>
        <form onSubmit={(e) => (e.preventDefault(), prompt.trim() && send(`${prompt}\n\n(Project: ${data.dir})`))} className="space-y-2">
          <Textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Change scene 3 to a stat about…" />
          <Button type="submit" variant="primary" disabled={!prompt.trim()}>
            Send to {who}
          </Button>
        </form>
        <ErrorNote error={error} />
        {mine.length > 0 && (
          <ul className="divide-y divide-line-soft rounded-lg border border-line-soft bg-surface">
            {mine.map((j) => (
              <li key={j.id}>
                <button onClick={() => setCurrent(j.id)} className={cx("flex w-full items-center gap-2 px-3 py-2 text-left text-caption hover:bg-raised", shown === j.id && "bg-raised font-medium")}>
                  <Badge status={j.status} />
                  <span className="truncate">{j.title}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="h-[560px] overflow-hidden rounded-[var(--radius-panel)] border border-line-soft bg-surface">
        {shown ? <JobLog id={shown} /> : <div className="p-6 text-ink-2">{who} works directly on this project's scenes, brief and captions, and can record, build and render. Pick a task or describe a change.</div>}
      </div>
    </div>
  );
}
