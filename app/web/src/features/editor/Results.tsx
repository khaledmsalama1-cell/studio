// After posting: a link per platform, the numbers it got, and how they compare with the brand's other posts.
import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import type { PostResult, ProjectDetail as PD } from "@/shared/api/types";
import { ago, fmt } from "@/shared/format";
import { useConfirm } from "@/shared/hooks/useConfirm";
import { useRun } from "@/shared/hooks/useRun";
import { Button, ErrorNote, Field, Input, Panel, cx } from "@/shared/ui/ui";
import { PLATFORM_LABEL } from "@/features/research";
import { removePostResult, runProjectStep, savePostResult } from "@/features/projects/api";
import { FETCHED } from "./model";

/** "1.2K likes · 1 comment": what the platform showed besides views */
const otherNumbers = (r: PostResult) =>
  (["like", "comment", "share", "save"] as const).flatMap((k) => (r[`${k}s`] == null ? [] : `${fmt(r[`${k}s`])} ${k}${r[`${k}s`] === 1 ? "" : "s"}`)).join(" · ");

export function Results({ data }: { data: PD }) {
  const { brand, id } = data;
  const qc = useQueryClient();
  const { run, running, error: runError } = useRun();
  const [error, setError] = useState<unknown>(null);
  const [link, setLink] = useState("");
  const posts = Object.entries(data.results);
  const typed = posts.filter(([p]) => !FETCHED.has(p)).map(([p]) => PLATFORM_LABEL[p]);
  const waiting = posts.some(([p, r]) => FETCHED.has(p) && r.views == null);

  /** Save something, then show it; false when it didn't work */
  const act = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      await qc.invalidateQueries();
      return true;
    } catch (e) {
      setError(e);
      return false;
    }
  };
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (await act(() => savePostResult(brand, id, { url: link }))) setLink("");
  };

  return (
    <Panel
      title="How it did"
      actions={
        posts.length > typed.length && (
          <Button size="sm" variant={waiting ? "primary" : "secondary"} busy={!!running("results", { brand, project: id })} onClick={() => run(() => runProjectStep(brand, id, "results"))}>
            Get the numbers
          </Button>
        )
      }
    >
      {posts.length > 0 && (
        <ul className="-mt-5 mb-5 divide-y divide-line-soft border-b border-line-soft">
          {posts.map(([platform, r]) => (
            <Post key={platform} brand={brand} platform={platform} result={r} usual={data.typicalViews[platform]} save={(views) => act(() => savePostResult(brand, id, { url: r.url, views }))} remove={() => act(() => removePostResult(brand, id, platform))} />
          ))}
        </ul>
      )}
      <form onSubmit={add} className="flex flex-wrap items-end gap-3">
        <Field label={posts.length ? "Posted it somewhere else too?" : "Link to the post"} className="min-w-0 flex-1 basis-60">
          <Input type="url" required value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" />
        </Field>
        <Button type="submit" variant={posts.length ? "secondary" : "primary"}>Add link</Button>
      </form>
      <p className="mt-3 text-caption text-ink-2">
        {!posts.length ? "The studio compares it with your other posts, and your agent plans the next ones from what worked." : typed.length > 0 && `${typed.join(" and ")} only show${typed.length === 1 ? "s" : ""} the numbers to you, so type the views in.`}
      </p>
      <ErrorNote error={error || runError} />
    </Panel>
  );
}

function Post({ brand, platform, result, usual, save, remove }: { brand: string; platform: string; result: PostResult; usual?: number; save: (views: string) => Promise<boolean>; remove: () => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const { armed, confirm } = useConfirm();
  const { views } = result;
  const name = PLATFORM_LABEL[platform] || platform;
  const times = usual && views != null ? views / usual : null;
  const others = otherNumbers(result);
  const commit = async () => {
    if (draft === null) return;
    if (!draft || draft === String(views ?? "") || (await save(draft))) setDraft(null);
  };
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
      <div className="min-w-0 flex-1 basis-44">
        <a href={result.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium hover:text-cobalt">
          {name} <ExternalLink className="size-3.5 text-ink-3" aria-label="Open the post" />
        </a>
        <p className="mt-0.5 text-caption text-ink-2 tabular-nums">
          {times != null && <span className={cx("font-medium", times >= 2 ? "text-ok" : "text-ink")}>{fmt(times)}× your usual</span>}
          {times != null && others && " · "}
          {others || (views == null && "No numbers yet")}
        </p>
        {result.checked_at && (
          <p className="mt-0.5 text-meta text-ink-3">
            Checked {ago(result.checked_at)} · <Link to={`/research/${brand}/posted-${platform}`} className="text-cobalt hover:underline">Compare your posts</Link>
          </p>
        )}
      </div>
      <label className="flex items-center gap-2 text-caption text-ink-2">
        Views
        <Input
          type="number"
          min={0}
          step={1}
          className="h-9 w-28 tabular-nums"
          value={draft ?? String(views ?? "")}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && commit()}
        />
      </label>
      <Button size="sm" variant={armed ? "danger" : "ghost"} aria-label={armed ? `Remove the ${name} link?` : `Remove the ${name} link`} onClick={() => confirm(remove)}>
        {armed ? "Remove it?" : "Remove"}
      </Button>
    </li>
  );
}
