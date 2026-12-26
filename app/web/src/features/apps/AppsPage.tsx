import { useMemo, useState, useEffect } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ExternalLink, FolderOpen, Link2, Plug, Trash2 } from "lucide-react";
import { useRun } from "@/shared/hooks/useRun";
import { useShell } from "@/app/Layout";
import { Button, Chip, Dialog, ErrorNote, Field, Input, LinkButton, PageHeader, SearchField, cx } from "@/shared/ui/ui";
import { ScrollRow } from "@/shared/ui/ScrollRow";
import { useWho } from "@/features/agents/api";
import { addAppFromLink, connectApp, installApp, refreshRegistry, removeApp, setAppFolder, useApps, useRegistry } from "./api";
import type { App, Source } from "./api";
import { filterApps } from "./model";
import { useCategoryName } from "./useCategoryName";

/** App mark: a solid tile in the app's colour with its initials */
function Mark({ app, size = 44 }: { app: Pick<App, "name" | "color">; size?: number }) {
  const initials = app.name.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || app.name.slice(0, 2);
  return (
    <span className="flex flex-none items-center justify-center rounded-xl font-display text-white ring-1 ring-white/10 ring-inset" style={{ width: size, height: size, background: app.color, fontSize: size * 0.36, letterSpacing: "-0.02em" }}>
      {initials}
    </span>
  );
}

const state = (a: App) => (a.builtin ? "Built in" : a.installed ? (a.connector ? "Connected" : a.folder ? "Connected" : "Installed") : a.connector ? "Connect in Claude" : a.install || a.keys || a.mcp || a.folder ? "Add" : "Info");

export default function Apps() {
  const { data } = useApps();
  const { jobs } = useShell();
  const who = useWho();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("for-you");
  const [open, setOpen] = useState<App | null>(null);
  const [adding, setAdding] = useState(false);

  // Refresh statuses when an install job finishes
  const running = jobs.filter((j) => j.kind === "install" && j.status === "running").length;
  useEffect(() => {
    qc.invalidateQueries({ queryKey: ["apps"] });
  }, [running, qc]);

  const all = useMemo(() => [...(data?.apps || []), ...(data?.custom || [])], [data]);
  const searching = !!q.trim();
  const filtered = filterApps(all, q, cat);
  const current = open && all.find((a) => a.id === open.id);

  return (
    <>
      <PageHeader title="Apps" subtitle="Tools, skills and connectors your agent can use while it works" actions={<Button icon={<Link2 className="size-4" />} onClick={() => setAdding(true)}>Add from a link</Button>} />
      <div className="mb-10 space-y-4">
        <SearchField value={q} onChange={setQ} placeholder="Search apps, skills and connectors" className="max-w-[560px]" />
        <ScrollRow className="gap-2" label="Category">
          {[["for-you", "For you"], ["installed", "Installed"], ...(data?.categories || [])].map(([id, label]) => (
            <Chip key={id} on={cat === id && !searching} onClick={() => (setCat(id), setQ(""))}>
              {label}
            </Chip>
          ))}
        </ScrollRow>
      </div>

      {filtered ? (
        <section>
          <h2 className="mb-4 text-section">{searching ? `Results for “${q}”` : cat === "installed" ? "Installed" : data?.categories.find(([id]) => id === cat)?.[1]}</h2>
          {filtered.length ? (
            <AppGrid apps={filtered} onOpen={setOpen} />
          ) : (
            <p className="text-body text-ink-2">
              Nothing matches. You can add any skill repo or MCP connector with{" "}
              <button onClick={() => setAdding(true)} className="text-cobalt hover:underline">
                Add from a link
              </button>
            </p>
          )}
        </section>
      ) : (
        <>
          <Group title="Worth adding" apps={all.filter((a) => a.featured && !a.installed && !a.builtin)} onOpen={setOpen} />
          <Group title={`What ${who} has now`} apps={all.filter((a) => a.installed || a.builtin || a.custom)} max={6} more={() => setCat("installed")} onOpen={setOpen} />
          {(data?.categories || []).map(([id, label]) => (
            <Group key={id} title={label} apps={all.filter((a) => a.category === id && !a.custom)} max={6} more={() => setCat(id)} onOpen={setOpen} />
          ))}
        </>
      )}

      <Sources />

      <AppDialog app={current || null} all={all} onClose={() => setOpen(null)} />
      <AddLinkDialog open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

// ---------------------------------------------------------------- lists
/** One kind of app. Long ones show the first few, and the rest behind "See all" */
function Group({ title, apps, max = apps.length, more, onOpen }: { title: string; apps: App[]; max?: number; more?: () => void; onOpen: (a: App) => void }) {
  if (!apps.length) return null;
  return (
    <section className="mb-10">
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <h2 className="text-section">{title}</h2>
        {apps.length > max && <button onClick={more} className="text-caption text-cobalt hover:underline">See all {apps.length}</button>}
      </div>
      <AppGrid apps={apps.slice(0, max)} onOpen={onOpen} />
    </section>
  );
}

function AppGrid({ apps, onOpen }: { apps: App[]; onOpen: (a: App) => void }) {
  return (
    <ul className="-mx-3 grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-x-4">
      {apps.map((a) => (
        <li key={a.id}>
          <button onClick={() => onOpen(a)} className="flex w-full items-start gap-3.5 rounded-xl p-3 text-left transition-colors duration-150 hover:bg-hover">
            <Mark app={a} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate text-body font-medium">{a.name}</span>
                {(a.installed || a.builtin) && <Check className="size-4 flex-none text-ok" aria-label={state(a)} />}
              </span>
              <span className="line-clamp-2 text-caption text-ink-2">{a.tagline || a.description}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function StatusPill({ app }: { app: App }) {
  const s = state(app);
  const ok = app.installed || app.builtin;
  return <span className={cx("flex-none rounded-full px-2.5 py-1 text-meta whitespace-nowrap", ok ? "bg-ok-soft text-ok" : "bg-line-soft text-ink-2")}>{ok ? <span className="flex items-center gap-1"><Check className="size-3" />{s}</span> : s}</span>;
}

// ---------------------------------------------------------------- app detail
function AppDialog({ app, all, onClose }: { app: App | null; all: App[]; onClose: () => void }) {
  const catName = useCategoryName();
  const qc = useQueryClient();
  const { run, error: runErr } = useRun();
  const { jobs } = useShell();
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [folder, setFolder] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState<unknown>(null);
  useEffect(() => {
    setKeys({});
    setFolder(app?.folderPath || "");
    setErr(null);
  }, [app?.id, app?.folderPath]);
  if (!app) return <Dialog open={false} onClose={onClose} title="">{null}</Dialog>;
  const installing = jobs.some((j) => j.kind === "install" && j.status === "running" && (j.meta as { app?: string }).app === app.id);
  const missing = (app.needs || []).filter((d) => !all.find((x) => x.id === d)?.installed);
  const act = async (label: string, fn: () => Promise<unknown>) => {
    setBusy(label);
    setErr(null);
    try {
      await fn();
      qc.invalidateQueries({ queryKey: ["apps"] });
    } catch (e) {
      setErr(e);
    } finally {
      setBusy("");
    }
  };
  const allKeysSet = (app.keys || []).every((k) => app.keysSet?.[k]);

  return (
    <Dialog open={!!app} onClose={onClose} title={app.name} wide>
      <div className="grid gap-8 @2xl:grid-cols-[minmax(0,1fr)_240px]">
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            <Mark app={app} size={56} />
            <div>
              <p className="text-ui font-medium">{app.tagline}</p>
              <p className="text-caption text-ink-3">
                {[catName(app.category), app.custom ? "added from a link" : app.kind, app.pricing, app.license].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          <p className="text-body text-ink-2">{app.description}</p>
          {app.use && (
            <div className="rounded-xl bg-raised p-4">
              <p className="mb-1 text-caption font-medium text-ink-2">How it fits the workflow</p>
              <p className="text-body">{app.use}</p>
            </div>
          )}
          {!!app.skills?.length && (
            <div>
              <p className="mb-2 text-caption font-medium text-ink-2">Skills added</p>
              <div className="flex flex-wrap gap-1.5">
                {app.skills.map((s) => (
                  <span key={s} className="rounded-md bg-line-soft px-2 py-1 font-mono text-meta">/{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Keys */}
          {!!app.keys?.length && (
            <div className="space-y-3">
              {app.keys.map((k) => (
                <Field key={k} label={k} hint={app.keysSet?.[k] ? "Saved in .env. Type to replace it" : "Saved only in this computer's .env"}>
                  <div className="flex items-center gap-2">
                    <Input type="password" autoComplete="off" value={keys[k] || ""} onChange={(e) => setKeys({ ...keys, [k]: e.target.value })} placeholder={app.keysSet?.[k] ? "••••••••" : "Paste key"} className="font-mono text-caption" />
                    {app.keysSet?.[k] && <Check className="size-5 flex-none text-ok" aria-label="Saved" />}
                  </div>
                </Field>
              ))}
            </div>
          )}

          {/* Export folder for desktop apps */}
          {app.folder && (
            <Field label="Export folder" hint="Files the app saves here appear in the Library and can be used in projects">
              <div className="flex gap-2">
                <Input value={folder} onChange={(e) => setFolder(e.target.value)} placeholder={`~/Documents/${app.name} exports`} className="font-mono text-caption" />
                <Button icon={<FolderOpen className="size-4" />} busy={busy === "folder"} disabled={!folder.trim()} onClick={() => act("folder", () => setAppFolder(app.id, { folder }))}>
                  {app.folderPath ? "Update" : "Connect"}
                </Button>
              </div>
            </Field>
          )}

          {app.mcp?.oauth && !app.installed && <p className="rounded-lg bg-ground px-3 py-2 text-caption">After adding, sign in once: run <code className="font-mono">claude</code> in the studio folder, type <code className="font-mono">/mcp</code>, pick {app.name} and finish the browser sign-in.</p>}
          {missing.length > 0 && <p className="rounded-lg bg-ground px-3 py-2 text-caption">Needs {missing.map((m) => all.find((x) => x.id === m)?.name || m).join(", ")} first</p>}
          <ErrorNote error={err || runErr} />

          <div className="flex flex-wrap gap-2 border-t border-line-soft pt-5">
            {app.linkOnly ? (
              <LinkButton href={Object.values(app.links || {})[0]} variant="primary" icon={<ExternalLink className="size-4" />}>Open {Object.keys(app.links || {})[0] || "website"}</LinkButton>
            ) : app.builtin ? (
              <span className="flex items-center gap-2 text-body text-ok">
                <Check className="size-4" /> Built into the studio
              </span>
            ) : app.connector ? (
              <LinkButton href={Object.values(app.links || {})[0]} variant="primary" icon={<ExternalLink className="size-4" />}>Set up in Claude</LinkButton>
            ) : (
              <>
                {app.install && !app.installed && (
                  <Button variant="primary" busy={installing} disabled={missing.length > 0} onClick={() => run(() => installApp(app.id))}>
                    {installing ? "Installing…" : "Install"}
                  </Button>
                )}
                {(app.keys?.length || app.mcp) && (
                  <Button
                    variant={app.install && !app.installed ? "secondary" : "primary"}
                    icon={<Plug className="size-4" />}
                    busy={busy === "connect"}
                    disabled={!!app.keys?.length && !allKeysSet && !(app.keys || []).every((k) => keys[k]?.trim() || app.keysSet?.[k])}
                    onClick={() => act("connect", () => connectApp(app.id, { keys, mcp: true }))}
                  >
                    {app.mcp ? (app.mcpAdded ? "Save" : "Connect") : "Save key"}
                  </Button>
                )}
                {(app.installed || app.mcpAdded || app.custom) && !app.builtin && (app.mcp || app.install?.type === "skills-repo" || app.folder || app.custom) && (
                  <Button variant="danger" icon={<Trash2 className="size-4" />} busy={busy === "remove"} onClick={() => act("remove", async () => (await removeApp(app.id), app.custom && onClose()))}>
                    Remove
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-line-soft p-4">
            <p className="mb-2 text-caption font-medium text-ink-2">Status</p>
            {app.installed || app.builtin ? <StatusPill app={app} /> : <p className="text-body">{app.connector ? "Not connected" : "Not added yet"}</p>}
            {app.mcp && <p className="mt-3 text-caption text-ink-3">MCP connector: {app.mcpAdded ? "added to .mcp.json" : "not added"}</p>}
            {app.registry && <p className="mt-2 text-caption text-ink-3">Listed in the studio-apps registry</p>}
            {app.folderPath && <p className="mt-2 truncate font-mono text-meta text-ink-3" title={app.folderPath}>{app.folderPath}</p>}
          </div>
          {(app.links || app.url) && (
            <div className="rounded-xl border border-line-soft p-4">
              <p className="mb-2 text-caption font-medium text-ink-2">Links</p>
              <ul className="space-y-1.5">
                {Object.entries(app.links || (app.url ? { Source: app.url } : {})).map(([label, href]) => (
                  <li key={label}>
                    <a href={href} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-body text-cobalt hover:underline">
                      {label} <ExternalLink className="size-3.5" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-meta text-ink-3">
            Your agent finds installed apps in apps/INSTALLED.md. Start a new conversation after adding skills or connectors. Edit apps/catalog.json to add your own.
          </p>
        </aside>
      </div>
    </Dialog>
  );
}

// ---------------------------------------------------------------- add from a link
function AddLinkDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [input, setInput] = useState("");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<unknown>(null);
  const [done, setDone] = useState<string | null>(null);
  const qc = useQueryClient();
  const { openJob } = useShell();
  const kind = /github\.com|^[\w.-]+\/[\w.-]+$/.test(input.trim()) ? "skills" : /^https?:\/\//.test(input.trim()) ? "mcp-url" : input.trim() ? "package" : null;
  const examples: [string, string][] = [
    ["remotion-dev/skills", "Skills repo on GitHub"],
    ["https://mcp.apify.com", "Remote MCP connector"],
    ["@playwright/mcp", "MCP server from npm"],
  ];
  return (
    <Dialog open={open} onClose={() => (onClose(), setDone(null), setInput(""), setToken(""))} title="Add from a link">
      <div className="space-y-4">
        <p className="text-body text-ink-2">Paste a GitHub repo of agent skills (from skills.sh or anywhere), the URL of an MCP connector, or an MCP package name.</p>
        <Field label="Link or package">
          <Input value={input} onChange={(e) => (setInput(e.target.value), setDone(null))} placeholder="owner/repo, https://…/mcp, or @scope/package" autoFocus className="font-mono text-caption" />
        </Field>
        <div className="flex flex-wrap gap-2">
          {examples.map(([v, l]) => (
            <button key={v} onClick={() => setInput(v)} className="rounded-lg border border-line-soft px-2.5 py-1.5 text-left text-meta transition-colors duration-150 hover:border-ink-3/50">
              <span className="font-mono">{v}</span> <span className="text-ink-3">· {l}</span>
            </button>
          ))}
        </div>
        {kind && (
          <p className="text-caption text-ink-2">
            {kind === "skills" ? "Will copy every folder with a SKILL.md from this repo into .claude/skills. Nothing from it is run." : kind === "mcp-url" ? "Will add a remote MCP connector to .mcp.json." : "Will add an MCP server that runs with npx (or uvx if you start with “uvx ”)."}
          </p>
        )}
        {kind === "mcp-url" && (
          <Field label="API key (optional)" hint="Sent as a Bearer token. Saved in .env, not in .mcp.json">
            <Input type="password" value={token} onChange={(e) => setToken(e.target.value)} />
          </Field>
        )}
        <p className="rounded-lg bg-ground px-3 py-2 text-caption">Skills and connectors act with your agent's permissions. Only add ones from sources you trust, and read a skill's SKILL.md if you're unsure.</p>
        <ErrorNote error={err} />
        {done && <p className="rounded-lg bg-ok-soft px-3 py-2 text-caption text-ok">{done}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            busy={busy}
            disabled={!kind}
            onClick={async () => {
              setBusy(true);
              setErr(null);
              try {
                const r = await addAppFromLink({ input, token: token || undefined });
                if (r.job) openJob(r.job);
                setDone(r.job ? `Adding ${r.added.name}. Progress is under Activity` : `Added ${r.added.name} to .mcp.json`);
                setInput("");
                setToken("");
                qc.invalidateQueries({ queryKey: ["apps"] });
              } catch (e) {
                setErr(e);
              } finally {
                setBusy(false);
              }
            }}
          >
            Add
          </Button>
        </div>
        <p className="text-meta text-ink-3">
          Looking for skills? Browse{" "}
          <a href="https://skills.sh" target="_blank" rel="noreferrer" className="text-cobalt hover:underline">
            skills.sh
          </a>{" "}
          or the{" "}
          <a href="https://registry.modelcontextprotocol.io" target="_blank" rel="noreferrer" className="text-cobalt hover:underline">
            MCP Registry
          </a>
          . Manage everything else in <Link to="/settings" className="text-cobalt hover:underline">Settings</Link>
        </p>
      </div>
    </Dialog>
  );
}

// ---------------------------------------------------------------- registry sources
function Sources() {
  const qc = useQueryClient();
  const { data } = useRegistry();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<unknown>(null);
  if (!data) return null;
  const row = (label: string, s: Source) => (
    <a href={s.url} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-2 text-caption hover:text-ink">
      <span className={cx("size-2 flex-none rounded-full", s.error ? "bg-danger" : s.count ? "bg-ok" : "bg-line")} />
      <span className="font-medium text-ink">{label}</span>
      <span className="truncate font-mono text-meta text-ink-3">{s.repo}</span>
      <span className="text-ink-2 tabular-nums">{s.error ? "can't reach" : `${s.count}`}</span>
    </a>
  );
  const synced = [data.apps.fetchedAt, data.templates.fetchedAt].filter(Boolean).sort()[0];
  return (
    <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-line-soft bg-surface px-4 py-3">
      <span className="text-caption font-medium text-ink-2">Sources</span>
      {row("Apps", data.apps)}
      {row("Templates", data.templates)}
      <span className="ml-auto text-meta text-ink-3">{data.apps.syncing || data.templates.syncing ? "Syncing…" : synced ? `Synced ${new Date(synced).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "Not synced"}</span>
      <Button
        size="sm"
        busy={busy}
        onClick={async () => {
          setBusy(true);
          setErr(null);
          try {
            await refreshRegistry();
            qc.invalidateQueries({ queryKey: ["registry"] });
            qc.invalidateQueries({ queryKey: ["apps"] });
            qc.invalidateQueries({ queryKey: ["templates"] });
          } catch (e) {
            setErr(e);
          } finally {
            setBusy(false);
          }
        }}
      >
        Refresh
      </Button>
      {!!(data.apps.error || data.templates.error || err) && <p className="w-full text-caption text-danger">{String(data.apps.error || data.templates.error || (err as Error)?.message)}</p>}
    </div>
  );
}
