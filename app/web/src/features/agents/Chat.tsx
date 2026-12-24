import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { useShell } from "@/app/Layout";
import { useJob } from "@/features/jobs";
import { useProjects } from "@/features/projects/api";
import { STATIC } from "@/features/projects";
import { ErrorNote } from "@/shared/ui/ui";
import { Composer } from "./Composer";
import { Conversations } from "./Conversations";
import { skillName, suggestions, type Suggestion } from "./model";
import { Turn } from "./Turn";
import { useChat } from "./useChat";

/** The open conversation, or a place to start one. The same in the side panel and on its own page */
export function Chat({ wide }: { wide?: boolean }) {
  const chat = useChat();
  const { openThread } = useShell();
  const { box, inner, onScroll } = useStickToBottom(chat.id);
  const frame = wide ? "mx-auto w-full max-w-[760px]" : "";
  const offline = chat.agent && !chat.agent.ready;

  const composer = (
    <>
      <ErrorNote error={chat.error} />
      {offline && (
        <p className="mb-2 rounded-lg bg-ground px-3 py-2 text-caption text-ink-2">
          {chat.agent!.name} {chat.agent!.installed ? "isn't signed in" : "isn't installed"}.{" "}
          <Link to="/settings?s=agents" className="text-cobalt hover:underline">Connect it in Settings</Link>
        </p>
      )}
      <Composer key={chat.id || "new"} draft={chat.draft} setDraft={chat.setDraft} about={chat.about} onSend={chat.submit} pending={chat.pending} live={chat.live} agentId={chat.agentId} locked={!!chat.id} placeholder={chat.id ? "Reply, or type / for skills" : undefined} />
    </>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={box} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
        <div ref={inner} className={`${frame} ${chat.id ? "space-y-8 py-5" : "flex min-h-full flex-col py-5"}`}>
          {chat.id ? (
            chat.jobIds.map((id) => <TurnOf key={id} id={id} />)
          ) : (
            <Start chat={chat} wide={wide} onPick={(s) => chat.setDraft({ ...chat.draft, text: s.text, skill: s.skill || null, filled: Date.now() })} onOpen={openThread} />
          )}
        </div>
      </div>
      <div className={`flex-none px-3 pb-3 ${frame}`}>{composer}</div>
    </div>
  );
}

function TurnOf({ id }: { id: string }) {
  const live = useShell().jobs.find((j) => j.id === id);
  const job = useJob(id, live);
  return job && <Turn job={job} />;
}

/** An empty conversation: requests that fit the page, and the ones made before */
function Start({ chat, wide, onPick, onOpen }: { chat: ReturnType<typeof useChat>; wide?: boolean; onPick: (s: Suggestion) => void; onOpen: (id: string) => void }) {
  const { about, who } = chat;
  const { jobs } = useShell();
  const { data: projects } = useProjects(undefined, { enabled: !!about?.project });
  const isStatic = STATIC.has(projects?.find((p) => p.id === about?.project)?.format || "");
  const mine = (id: string) => jobs.some((j) => j.id === id && (about?.project ? j.meta.project === about.project : j.meta.brand === about?.brand));
  const [here, rest] = [chat.threads.filter((t) => t.jobs.some(mine)), chat.threads.filter((t) => !t.jobs.some(mine))];
  return (
    <>
      <h2 className={wide ? "mt-[12vh] text-title" : "mt-2 text-section"}>{about?.project ? `What should ${who} do with ${about.label}?` : `What should ${who} make?`}</h2>
      <ul className={wide ? "mt-5 grid grid-cols-2 gap-2 max-sm:grid-cols-1" : "mt-3 -mx-3"}>
        {suggestions(about, { isStatic }).map((s) => (
          <li key={s.label}>
            <button onClick={() => onPick(s)} className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-body transition-colors duration-150 hover:bg-hover ${wide ? "border border-line-soft" : ""}`}>
              <span className="min-w-0 flex-1 truncate">{s.label}</span>
              {s.skill && <span className="flex-none text-meta text-ink-3">{skillName(s.skill)}</span>}
            </button>
          </li>
        ))}
      </ul>
      {!wide && chat.threads.length > 0 && (
        <div className="mt-auto pt-8">
          <h3 className="mb-1 font-sans text-caption font-medium text-ink-3 [font-stretch:100%]">{here.length && about ? `Earlier on ${about.label}` : "Earlier"}</h3>
          <div className="-mx-3">
            <Conversations threads={(here.length ? here : rest).slice(0, 4)} onOpen={(t) => onOpen(t.id)} />
          </div>
        </div>
      )}
    </>
  );
}

/** Follows the newest text while it's written, unless the person scrolled up to read */
function useStickToBottom(key: unknown) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  useEffect(() => {
    stick.current = !!key;
    const follow = new ResizeObserver(() => stick.current && box.current?.scrollTo(0, box.current.scrollHeight));
    follow.observe(inner.current!);
    return () => follow.disconnect();
  }, [key]);
  const onScroll = () => {
    const el = box.current!;
    stick.current = !!key && el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };
  return { box, inner, onScroll };
}
