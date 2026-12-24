import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { ArrowUp, BookOpen, Check, ChevronDown, Clapperboard, Mic, Square, X } from "lucide-react";
import type { BrandSummary } from "@/shared/api/types";
import { useBrands } from "@/features/brands/api";
import { cancelJob } from "@/features/jobs/api";
import { useProjects } from "@/features/projects/api";
import { cx } from "@/shared/ui/ui";
import { Popover, popItem } from "@/shared/ui/Popover";
import { AGENT_SHORT, useAgents, useSkills, type AgentId, type Skill } from "./api";
import { findSkills, pageAbout, skillName, type About } from "./model";
import { useAbout, type Draft } from "./useChat";

const quiet = "flex h-8 min-w-0 items-center gap-1.5 rounded-lg px-2 text-caption text-ink-2 transition-colors duration-150 hover:bg-hover hover:text-ink";

/**
 * The message box. Typing "/" lists the skills; the row below says what the request is about and who answers.
 * `live` is the task that's still running: Claude reads messages while it works, the others can only be stopped.
 */
export function Composer({ draft, setDraft, about, onSend, pending, live, agentId, locked, placeholder, big }: {
  draft: Draft; setDraft: (d: Draft) => void; about: About | null; onSend: () => void; pending?: boolean; live?: { id: string };
  agentId: AgentId; locked?: boolean; placeholder?: string; big?: boolean;
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  const agents = useAgents();
  const who = AGENT_SHORT[agentId];
  const canTalk = !live || !!agents.data?.agents.find((a) => a.id === agentId)?.talks;
  const ready = canTalk && !pending && !!(draft.text.trim() || (draft.skill && !live));
  const skills = useSkillMenu(draft, setDraft);

  // Grows with the text, up to a third of the window
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, window.innerHeight / 3)}px`;
  }, [draft.text]);
  // A suggestion or skill was picked: carry on typing where it ends
  useEffect(() => {
    if (!draft.filled || Date.now() - draft.filled > 1000) return; // older: restored after a reload
    const el = box.current;
    el?.focus();
    el?.setSelectionRange(el.value.length, el.value.length);
  }, [draft.filled]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (skills.onKeyDown(e)) return;
    if (e.key === "Backspace" && !draft.text && draft.skill) setDraft({ ...draft, skill: null });
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (ready) onSend();
  };

  return (
    <div className="relative rounded-xl border border-line bg-raised transition-[border-color,box-shadow] duration-150 focus-within:border-ink-3 hover:border-ink-3/60">
      {skills.open && <SkillMenu {...skills} below={big} />}
      {draft.skill && (
        <p className={cx("flex pt-3", big ? "px-4" : "px-3")}>
          <span className="inline-flex h-7 items-center gap-1.5 rounded-md bg-ground pr-1 pl-2 text-caption font-medium">
            <BookOpen className="size-3.5 text-ink-3" strokeWidth={1.75} />
            {skillName(draft.skill)}
            <button type="button" onClick={() => (setDraft({ ...draft, skill: null }), box.current?.focus())} className="rounded p-1 text-ink-3 hover:text-ink" aria-label={`Don't use ${skillName(draft.skill)}`}>
              <X className="size-3.5" />
            </button>
          </span>
        </p>
      )}
      <textarea
        ref={box}
        rows={big ? 2 : 1}
        value={draft.text}
        onChange={(e) => setDraft({ ...draft, text: e.target.value })}
        onKeyDown={onKeyDown}
        disabled={!canTalk}
        placeholder={!canTalk ? `${who} works on its own until it's done` : live ? `Add something while ${who} works` : draft.skill ? "Add details, or send it as it is" : placeholder || "Message, or type / for skills"}
        aria-label={`Message ${who}`}
        {...skills.input}
        className={cx("block w-full resize-none bg-transparent text-ui placeholder:text-ink-3 focus:outline-none focus-visible:outline-none", big ? "min-h-[76px] px-4 pt-4 pb-2" : "min-h-[44px] px-3.5 pt-3 pb-1.5")}
      />
      <div className={cx("flex items-center gap-0.5", big ? "p-2.5" : "p-1.5")}>
        <button type="button" onClick={skills.toggle} className={cx(quiet, "flex-none")} aria-label="Skills" title={`Skills: ways of working ${who} knows`}>
          <BookOpen className="size-4" strokeWidth={1.75} />
          {big && "Skills"}
        </button>
        <AboutPicker about={about} onPick={(a) => setDraft({ ...draft, about: a })} below={big} />
        {!locked && <AgentPicker agentId={agentId} below={big} />}
        <span className="flex-1" />
        <MicButton onText={(t) => setDraft({ ...draft, text: draft.text ? `${draft.text} ${t}` : t })} />
        {live && !draft.text.trim() ? (
          <button type="button" onClick={() => cancelJob(live.id)} className="flex size-9 flex-none items-center justify-center rounded-lg bg-inverse text-on-inverse transition-transform duration-150 active:scale-[0.97]" aria-label={`Stop ${who}`} title={`Stop ${who}`}>
            <Square className="size-3.5" fill="currentColor" />
          </button>
        ) : (
          <button type="button" onClick={onSend} disabled={!ready} className="flex size-9 flex-none items-center justify-center rounded-lg bg-cobalt-fill text-white transition-[background-color,transform,opacity] duration-150 hover:bg-cobalt-fill-hover active:scale-[0.97] disabled:opacity-35" aria-label="Send">
            <ArrowUp className="size-5" />
          </button>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- skills
function useSkillMenu(draft: Draft, setDraft: (d: Draft) => void) {
  const id = useId();
  const { data } = useSkills();
  const [active, setActive] = useState(0);
  const [closed, setClosed] = useState(false);
  const typed = draft.skill ? undefined : draft.text.match(/^\/([\w-]*)$/)?.[1];
  const found = typed === undefined ? [] : findSkills(data?.skills || [], typed);
  const open = typed !== undefined && !closed;
  useEffect(() => (setActive(0), setClosed(false)), [typed]);
  const pick = (s: Skill) => setDraft({ ...draft, skill: s.name, text: "" });
  return {
    id,
    found,
    active,
    setActive,
    open,
    pick,
    toggle: () => setDraft(open ? { ...draft, text: "" } : { ...draft, skill: null, text: "/" }),
    input: { role: "combobox", "aria-expanded": open, "aria-controls": id, "aria-autocomplete": "list", "aria-activedescendant": open && found.length ? `${id}-${active}` : undefined } as const,
    /** true when the menu took the key */
    onKeyDown(e: KeyboardEvent) {
      if (!open) return false;
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step && found.length) setActive((active + step + found.length) % found.length);
      else if ((e.key === "Enter" || e.key === "Tab") && found[active]) pick(found[active]);
      else if (e.key === "Escape") setClosed(true);
      else return false;
      e.preventDefault();
      e.stopPropagation();
      return true;
    },
  };
}

function SkillMenu({ id, found, active, setActive, pick, below }: ReturnType<typeof useSkillMenu> & { below?: boolean }) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: "nearest" }); // newer browsers return a promise here, which isn't a cleanup
  }, [active]);
  return (
    <ul ref={list} id={id} role="listbox" aria-label="Skills" className={cx("absolute inset-x-0 z-20 max-h-[min(380px,50vh)] overflow-y-auto rounded-xl border border-line-soft bg-raised p-1.5 text-left shadow-float", below ? "top-full mt-2" : "bottom-full mb-2")}>
      {found.map((s, i) => (
        <li key={s.name} id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseMove={() => setActive(i)} onMouseDown={(e) => (e.preventDefault(), pick(s))} className={cx("cursor-pointer rounded-lg px-3 py-2", i === active && "bg-hover")}>
          <span className="block text-body font-medium">{skillName(s.name)}</span>
          <span className="line-clamp-2 text-caption text-ink-2">{s.about}</span>
        </li>
      ))}
      {!found.length && <li className="px-3 py-2 text-caption text-ink-2">No skill like that. Send it as a message instead</li>}
    </ul>
  );
}

// ---------------------------------------------------------------- what it's about, who answers
export function BrandDot({ brand, className = "size-3.5" }: { brand?: BrandSummary; className?: string }) {
  return <span className={cx("flex-none rounded-full", className)} style={{ background: `linear-gradient(135deg, ${brand?.colors.primary || "#888"} 50%, ${brand?.colors.accent || "#bbb"} 50%)` }} />;
}

function AboutPicker({ about, onPick, below }: { about: About | null; onPick: (a: About | null | undefined) => void; below?: boolean }) {
  const [opened, setOpened] = useState(false);
  const { data: brands } = useBrands();
  const { data: projects } = useProjects(undefined, { enabled: opened });
  const { page } = useAbout();
  const brand = brands?.find((b) => b.slug === about?.brand);
  if (!brands?.length) return null;
  const item = (label: string, on: boolean, icon: ReactNode, pick: () => void, key = label) => (
    <button key={key} type="button" onClick={pick} className={popItem}>
      {icon}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {on && <Check className="size-4 flex-none text-cobalt" />}
    </button>
  );
  const folder = <Clapperboard className="size-4 flex-none text-ink-3" strokeWidth={1.5} />;
  return (
    <Popover
      area={below ? "bottom span-right" : "top span-right"}
      label="What it's about"
      onOpen={() => setOpened(true)}
      className="w-[280px]"
      triggerClass={quiet}
      trigger={
        <>
          {about && (about.project ? <Clapperboard className="size-3.5 flex-none" strokeWidth={1.75} /> : <BrandDot brand={brand} />)}
          <span className="truncate">{about?.label || "Nothing in particular"}</span>
          <ChevronDown className="size-3.5 flex-none text-ink-3" />
        </>
      }
    >
      <p className="px-4 pt-1 pb-1 text-meta text-ink-3">This request is about</p>
      {page && item(page.label, about?.label === page.label, page.project ? folder : <BrandDot brand={brands.find((b) => b.slug === page.brand)} />, () => onPick(undefined), "page")}
      {brands.filter((b) => b.slug !== page?.brand || page.project).map((b) => item(b.name, !about?.project && about?.brand === b.slug, <BrandDot brand={b} className="size-4" />, () => onPick({ brand: b.slug, label: b.name }), b.slug))}
      <p className="mt-1.5 border-t border-line-soft px-4 pt-2.5 pb-1 text-meta text-ink-3">Recent projects</p>
      {(projects || []).filter((p) => p.id !== page?.project).slice(0, 6).map((p) => item(p.name, about?.project === p.id, folder, () => onPick({ ...pageAbout(`/projects/${p.brand}/${p.id}`)!, label: p.name }), p.id))}
      <span className="mt-1.5 block border-t border-line-soft pt-1.5">{item("Nothing in particular", !about, <span className="size-4" />, () => onPick(null))}</span>
    </Popover>
  );
}

/** Which agent answers. A conversation stays with the agent it started with */
function AgentPicker({ agentId, below }: { agentId: AgentId; below?: boolean }) {
  const { data, setActive } = useAgents();
  const cur = data?.agents.find((a) => a.id === agentId);
  return (
    <Popover
      area={below ? "bottom span-right" : "top span-right"}
      label="Choose the agent"
      className="w-[300px]"
      triggerClass={cx(quiet, "flex-none")}
      trigger={
        <>
          {cur && !cur.ready && <span className="size-1.5 rounded-full bg-danger" />}
          {AGENT_SHORT[agentId]}
          <ChevronDown className="size-3.5 text-ink-3" />
        </>
      }
    >
      <p className="px-4 pt-1 pb-1 text-meta text-ink-3">Who answers new conversations</p>
      {data?.agents.map((a) => (
        <button key={a.id} type="button" disabled={!a.ready} onClick={() => setActive(a.id)} className={popItem}>
          <span className="min-w-0 flex-1">
            <span className={cx("block", !a.ready && "text-ink-3")}>{a.name}</span>
            <span className="block truncate text-meta text-ink-3">{a.ready ? (a.talks ? "Asks and listens while it works" : "Works on its own until it's done") : a.installed ? "Not signed in" : "Not installed"}</span>
          </span>
          {a.id === agentId && <Check className="size-4 text-cobalt" />}
        </button>
      ))}
      <Link to="/settings?s=agents" className="mt-1.5 block border-t border-line-soft px-4 pt-2.5 pb-1 text-caption text-cobalt hover:underline">
        Connect agents
      </Link>
    </Popover>
  );
}

/** Dictation through the browser's speech recognition; hidden where the browser doesn't have it */
function MicButton({ onText }: { onText: (t: string) => void }) {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  const [on, setOn] = useState(false);
  const [err, setErr] = useState("");
  const rec = useRef<any>(null);
  if (!SR) return null;
  const toggle = () => {
    if (on) return rec.current?.stop();
    setErr("");
    const r = new SR();
    r.lang = navigator.language || "en-US";
    r.interimResults = false;
    r.onresult = (e: any) => onText(Array.from(e.results).map((x: any) => x[0].transcript).join(" "));
    r.onerror = (e: any) => setErr(e.error === "network" || e.error === "not-allowed" || e.error === "service-not-allowed" ? "Not available here" : "Didn't catch that");
    r.onend = () => setOn(false);
    rec.current = r;
    r.start();
    setOn(true);
  };
  return (
    <>
      {err && <span role="status" className="truncate text-meta text-ink-3">{err}</span>}
      <button type="button" onClick={toggle} className={cx("flex size-9 flex-none items-center justify-center rounded-lg transition-colors duration-150", on ? "bg-danger-soft text-danger" : "text-ink-2 hover:bg-hover hover:text-ink")} aria-label={on ? "Stop dictation" : "Dictate"} aria-pressed={on}>
        <Mic className="size-[18px]" strokeWidth={1.5} />
      </button>
    </>
  );
}
