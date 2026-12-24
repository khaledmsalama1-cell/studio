// The last mile: what's left to fix, when it goes out, captions to copy per platform, and the files to upload.
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check as Tick, CircleAlert, Copy, Download, ExternalLink, Lightbulb } from "lucide-react";
import type { Check, PlatformPost, ProjectDetail as PD } from "@/shared/api/types";
import { useCopy } from "@/shared/hooks/useCopy";
import { Button, Empty, ErrorNote, Field, Input, LinkButton, Panel, cx } from "@/shared/ui/ui";
import { setProjectStatus, setPublishAt } from "./api";
import { mainVideo, splitWhen, joinWhen } from "./model";
import { Results } from "./Results";

export function PublishTab({ data, go, onReview, reviewing, who }: { data: PD; go: (c: Pick<Check, "scene" | "tab" | "step">) => void; onReview: () => void; reviewing: boolean; who: string }) {
  const posts = data.posts.filter((p) => p.text || p.title);
  return (
    <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">
        {(data.project.status === "posted" || !!Object.keys(data.results).length) && <Results data={data} />}
        {data.project.status !== "posted" && <Checklist checks={data.checks} isStatic={data.content.static} go={go} onReview={onReview} reviewing={reviewing} who={who} />}
        <Panel title="Captions" actions={<Button size="sm" variant="ghost" onClick={() => go({ tab: "caption" })}>Edit</Button>}>
          {posts.length ? (
            <ul className="-my-5 divide-y divide-line-soft">{posts.map((p) => <PostRow key={p.heading} post={p} />)}</ul>
          ) : (
            <p className="text-body text-ink-2">Each platform's caption shows up here, ready to copy. Write them under Post caption, or ask {who} to.</p>
          )}
        </Panel>
      </div>
      <div className="min-w-0 space-y-6">
        <Schedule data={data} />
        <Files data={data} />
      </div>
    </div>
  );
}

function Checklist({ checks, isStatic, go, onReview, reviewing, who }: { checks: Check[]; isStatic: boolean; go: (c: Check) => void; onReview: () => void; reviewing: boolean; who: string }) {
  const fixes = checks.filter((c) => c.level === "fix").length;
  const label = (c: Check) => (c.step === "sync" ? "Update" : c.step ? "Show step" : c.tab ? "Edit captions" : isStatic ? "Open slide" : "Open scene");
  return (
    <Panel
      title={
        <span className="flex items-center gap-2">
          {!fixes && <Tick className="size-[18px] text-ok" strokeWidth={2} />}
          {fixes ? "Before you post" : "Ready to post"}
        </span>
      }
      actions={<Button size="sm" busy={reviewing} onClick={onReview}>Ask {who} for a review</Button>}
    >
      {checks.length ? (
        <ul className="-my-5 divide-y divide-line-soft">
          {checks.map((c) => (
            <li key={c.text} className="flex items-start gap-3 py-3">
              {c.level === "fix" ? <CircleAlert className="mt-0.5 size-[18px] flex-none text-danger" strokeWidth={1.5} aria-label="Fix" /> : <Lightbulb className="mt-0.5 size-[18px] flex-none text-ink-3" strokeWidth={1.5} aria-label="Worth a look" />}
              <span className={cx("min-w-0 flex-1 text-body", c.level === "tip" && "text-ink-2")}>{c.text}</span>
              <button onClick={() => go(c)} className="flex-none text-caption text-cobalt hover:underline">{label(c)}</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body text-ink-2">Text, brand words, voiceover, export and captions all check out. The hook and the look are yours to judge, or ask {who} for a second opinion.</p>
      )}
    </Panel>
  );
}

function PostRow({ post }: { post: PlatformPost }) {
  const over = post.max !== null && post.length > post.max;
  return (
    <li className="py-4">
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="font-medium">{post.name}</span>
        <span className={cx("text-meta tabular-nums", over ? "text-danger" : "text-ink-3")}>
          {post.length.toLocaleString()}
          {post.max && ` of ${post.max.toLocaleString()}`} characters
        </span>
        <span className="ml-auto flex flex-wrap gap-2">
          {post.title && <CopyButton text={post.title} label="Copy title" />}
          {post.text && <CopyButton text={post.text} label="Copy caption" />}
          {post.url && <LinkButton href={post.url} size="sm" variant="ghost" icon={<ExternalLink className="size-4" />}>Open {post.name}</LinkButton>}
        </span>
      </div>
      {post.title && <p className="text-body font-medium">{post.title}</p>}
      <p className="max-h-44 max-w-[75ch] overflow-y-auto text-body whitespace-pre-line text-ink-2">{post.text}</p>
    </li>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const { copied, copy } = useCopy();
  return (
    <Button size="sm" onClick={() => copy(text)} icon={copied ? <Tick className="size-4 text-ok" /> : <Copy className="size-4" />}>
      {copied ? "Copied" : label}
    </Button>
  );
}

function Schedule({ data }: { data: PD }) {
  const qc = useQueryClient();
  const [error, setError] = useState<unknown>(null);
  const [when, setWhen] = useState(() => splitWhen(data.project.publishAt));
  const posted = data.project.status === "posted";
  const act = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      await qc.invalidateQueries();
    } catch (e) {
      setError(e);
    }
  };
  const plan = (next: typeof when) => {
    setWhen(next);
    // Typing a year goes through 0002, 0020 and 0202 first
    if (!next.date || next.date >= "2000") act(() => setPublishAt(data.brand, data.id, joinWhen(next.date, next.time)));
  };
  return (
    <Panel title="When it goes out" actions={<LinkButton to="/plan" size="sm" variant="ghost">See the plan</LinkButton>}>
      <div className="grid grid-cols-[minmax(0,1fr)_140px] gap-3">
        <Field label="Date">
          <Input type="date" value={when.date} onChange={(e) => plan({ ...when, date: e.target.value })} />
        </Field>
        <Field label="Time">
          <Input type="time" value={when.time} disabled={!when.date} onChange={(e) => plan({ ...when, time: e.target.value })} />
        </Field>
      </div>
      <p className="mt-3 text-caption text-ink-2">{posted ? "Marked as posted." : "The studio doesn't post for you. Upload the file, paste the caption, then mark it here."}</p>
      <Button className="mt-4 w-full" variant={posted || data.checks.some((c) => c.level === "fix") ? "secondary" : "primary"} onClick={() => act(() => setProjectStatus(data.brand, data.id, { status: posted ? "ready" : "posted" }))}>
        {posted ? "Not posted after all" : "Mark as posted"}
      </Button>
      <ErrorNote error={error} />
    </Panel>
  );
}

function Files({ data }: { data: PD }) {
  const video = mainVideo(data.outputs);
  const rest = data.outputs.filter((o) => o !== video);
  if (!data.outputs.length) return <Empty title="Nothing exported yet">Render the project and the files appear here, ready to download</Empty>;
  return (
    <Panel title="Files">
      {video && (
        <div className="mb-4">
          <video src={video.url} controls preload="metadata" className="max-h-[420px] w-full rounded-lg bg-stage" />
          <LinkButton href={`${video.url}&download`} size="sm" className="mt-2 w-full" icon={<Download className="size-4" />}>Download video</LinkButton>
        </div>
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3">
        {rest.map((o) => (
          <a key={o.name} href={`${o.url}&download`} title={`Download ${o.name}`} className="group overflow-hidden rounded-lg border border-line-soft bg-raised transition-colors duration-150 hover:border-ink-3/50">
            {o.kind === "image" ? <img src={o.url} alt="" className="max-h-44 w-full object-contain" /> : o.kind === "video" ? <video src={o.url} preload="metadata" muted className="max-h-44 w-full bg-stage" /> : null}
            <span className="flex items-center justify-between gap-2 px-2.5 py-2 text-meta">
              <span className="truncate">{o.name}</span>
              <Download className="size-4 flex-none text-ink-3 group-hover:text-ink" />
            </span>
          </a>
        ))}
      </div>
    </Panel>
  );
}
