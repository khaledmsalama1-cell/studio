// Getting it out: the finished files, the caption for each platform, when it goes, and how it did.
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check as Tick, Copy, Download, ExternalLink, Plus } from "lucide-react";
import { PLATFORMS, parsePosts } from "@studio/platforms.mjs";
import { useCopy } from "@/shared/hooks/useCopy";
import { Popover, popItem } from "@/shared/ui/Popover";
import { Button, Chip, ErrorNote, Field, Input, LinkButton, Panel, Textarea, cx } from "@/shared/ui/ui";
import { Stage } from "@/shared/scene/ScenePreview";
import { Disc } from "@/features/agents";
import { askAgent } from "@/features/agents/api";
import { projectName } from "@/features/projects";
import { setProjectStatus, setPublishAt } from "@/features/projects/api";
import { Checklist } from "./Checklist";
import { Conflict } from "./Conflict";
import { captionSections, joinSections, joinWhen, mainVideo, reviewPrompt, splitWhen } from "./model";
import { Results } from "./Results";
import { useTextDoc } from "./useTextDoc";
import { Frame, useEditor } from "./workspace";

export function PostView() {
  const ed = useEditor();
  const { data } = ed;
  const posted = data.project.status === "posted";
  const fixes = data.checks.some((c) => c.level === "fix");
  const review = async () => {
    if (await ed.save()) ed.run(() => askAgent({ text: "Review it before I post it", prompt: reviewPrompt(data.dir), about: { ...ed.about, label: projectName(ed.id) } }));
  };
  return (
    <div className="@container min-h-0 flex-1 overflow-y-auto bg-ground">
      <div className="mx-auto grid max-w-[1160px] items-start gap-5 p-4 @3xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)] @3xl:gap-7 @3xl:p-8">
        <Files />
        <div className="min-w-0 space-y-5">
          {data.handMade && (
            <Panel title="Made by hand" actions={<Button size="sm" icon={<Disc className="size-3.5" />} onClick={() => ed.ask("Change this in index.html, then export it again: ")}>Ask for a change</Button>}>
              <p className="text-body text-ink-2">This one has its own code, so there are no scenes to edit. {ed.who} can change it for you.</p>
            </Panel>
          )}
          {(posted || !!Object.keys(data.results).length) && <Results data={data} />}
          {!posted && (
            <Panel title={fixes ? "Before you post" : "Ready to post"} actions={<Button size="sm" busy={!!ed.busy("claude")} icon={<Disc className="size-3.5" />} onClick={review}>Ask {ed.who} to review it</Button>}>
              <Checklist />
            </Panel>
          )}
          <Captions />
          <When />
        </div>
      </div>
    </div>
  );
}

function Files() {
  const { data, scenes, look, assetUrl, isStatic, width: W, height: H, action, busy } = useEditor();
  const files = data.outputs.filter((o) => o.kind !== "file");
  const video = mainVideo(files);
  const rest = files.filter((f) => f !== video);
  const picture = "w-full overflow-hidden rounded-[6px] bg-stage";
  if (!files.length)
    return (
      <div className="@3xl:sticky @3xl:top-0">
        <div className={cx(picture, "opacity-60")}>
          <Stage width={W} height={H}><Frame scene={scenes[0]} index={0} total={scenes.length} look={look} mediaUrl={assetUrl(scenes[0].src)} caption={null} /></Stage>
        </div>
        <p className="mt-4 mb-3 text-body text-ink-2">Not exported yet. The {isStatic ? "images" : "video"} you upload will be here.</p>
        <Button variant={data.project.status === "posted" ? "secondary" : "primary"} className="w-full" busy={!!busy("render")} onClick={() => action("render", { variants: [] })}>{busy("render") ? "Exporting" : "Export"}</Button>
      </div>
    );
  return (
    <div>
      {video && (
        <>
          <video src={video.url} controls preload="metadata" className="mx-auto max-h-[60vh] rounded-[6px] bg-stage" style={{ aspectRatio: `${W} / ${H}` }} />
          <LinkButton href={`${video.url}&download`} variant="primary" className="mt-3 w-full" icon={<Download className="size-[18px]" />}>Download the video</LinkButton>
        </>
      )}
      <ul className={cx("grid grid-cols-2 gap-3", video && "mt-5")}>
        {rest.map((o, i) => (
          <li key={o.name} className={cx(!video && i === 0 && "col-span-2")}>
            <a href={`${o.url}&download`} title={`Download ${o.name}`} className="group block">
              <span className="relative block overflow-hidden rounded-[6px]">
                {o.kind === "image" ? <img src={o.url} alt="" className="w-full" /> : <video src={o.url} preload="metadata" muted className="w-full bg-stage" />}
                <span className="absolute right-2 bottom-2 flex size-8 items-center justify-center rounded-lg bg-white text-[#12141f] shadow-lift transition-transform duration-150 group-hover:scale-105"><Download className="size-4" /></span>
              </span>
              <span className="mt-1.5 block truncate text-meta text-ink-2">{o.name}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One caption per platform, written, counted and copied in one place. They're the sections of caption.md */
function Captions() {
  const { brand, id, data, ask, who } = useEditor();
  const doc = useTextDoc(brand, id, "caption", data.caption);
  const parts = captionSections(doc.text);
  const posts = parsePosts(doc.text);
  const [at, setAt] = useState(0);
  const i = Math.min(at, parts.sections.length - 1);
  const section = parts.sections[i];
  const post = posts[i];
  const over = !!post?.max && post.length > post.max;
  const missing = PLATFORMS.filter((p) => !posts.some((x) => p.match.test(x.heading)));
  const add = (name: string) => {
    doc.setText(joinSections({ ...parts, sections: [...parts.sections, { heading: name, body: "" }] }));
    setAt(parts.sections.length);
  };
  return (
    <Panel title="Captions" actions={<><span role="status" className="text-meta text-ink-3">{doc.state}</span><Button size="sm" icon={<Disc className="size-3.5" />} onClick={() => ask("Write the caption for every platform in the brief. ")}>Ask {who} to write them</Button></>}>
      {doc.conflict ? <Conflict what="The captions" resolve={doc.resolve} /> : <ErrorNote error={doc.error} />}
      <div className="mb-4 flex flex-wrap gap-2">
        {parts.sections.map((s, j) => (
          <Chip key={`${s.heading}${j}`} on={i === j} onClick={() => setAt(j)}>
            {s.heading}
            {s.body && <Tick className="ml-1.5 -mr-1 inline size-4" strokeWidth={2.25} aria-label="Written" />}
          </Chip>
        ))}
        {missing.length > 0 && (
          <Popover label="Add a platform" triggerClass="flex h-9 items-center gap-1.5 rounded-full px-3 text-body font-medium text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink" trigger={<><Plus className="size-4" />{parts.sections.length ? "Add" : "Add a platform"}</>}>
            {missing.map((p) => <button key={p.id} className={popItem} onClick={() => add(p.name)}>{p.name}</button>)}
          </Popover>
        )}
      </div>
      {section && post && (
        <>
          <Textarea
            value={section.body}
            onChange={(e) => doc.setText(joinSections({ ...parts, sections: parts.sections.map((s, j) => (j === i ? { ...s, body: e.target.value } : s)) }))}
            aria-label={`${section.heading} caption`}
            placeholder={post.titleMax ? "Title on the first line, then the description" : "What goes under the post"}
            className="min-h-44 [field-sizing:content] !text-ui"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={cx("mr-auto text-caption tabular-nums", over ? "font-medium text-danger" : "text-ink-3")}>
              {post.length.toLocaleString()}{post.max && ` of ${post.max.toLocaleString()}`} characters{over && `, ${(post.length - post.max!).toLocaleString()} too many`}
            </span>
            {post.title && <CopyButton text={post.title} label="Copy title" />}
            {post.text && <CopyButton text={post.text} label="Copy caption" />}
            {post.url && <LinkButton href={post.url} size="sm" variant="ghost" icon={<ExternalLink className="size-4" />}>Open {post.name}</LinkButton>}
          </div>
        </>
      )}
    </Panel>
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

function When() {
  const { brand, id, data } = useEditor();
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
    if (!next.date || next.date >= "2000") act(() => setPublishAt(brand, id, joinWhen(next.date, next.time)));
  };
  return (
    <Panel title="When it goes out" actions={<LinkButton to="/plan" size="sm" variant="ghost">See the plan</LinkButton>}>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Date" className="min-w-0 flex-1 basis-40"><Input type="date" value={when.date} onChange={(e) => plan({ ...when, date: e.target.value })} /></Field>
        <Field label="Time" className="w-36"><Input type="time" value={when.time} disabled={!when.date} onChange={(e) => plan({ ...when, time: e.target.value })} /></Field>
        <Button variant={posted || data.checks.some((c) => c.level === "fix") ? "secondary" : "primary"} onClick={() => act(() => setProjectStatus(brand, id, { status: posted ? "ready" : "posted" }))}>
          {posted ? "Not posted after all" : "Mark as posted"}
        </Button>
      </div>
      {!posted && <p className="mt-3 text-caption text-ink-2">The studio doesn't post for you. Upload the file, paste the caption, then mark it here.</p>}
      <ErrorNote error={error} />
    </Panel>
  );
}
