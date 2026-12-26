import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { History, Maximize2, SquarePen, X } from "lucide-react";
import { Chat, Conversations, Disc, agentState, useChat, useWho } from "@/features/agents";
import { Activity } from "@/features/jobs";
import { Popover } from "@/shared/ui/Popover";
import { cx, iconButton } from "@/shared/ui/ui";
import { useShell, type PanelView } from "./Layout";

const icon = `${iconButton} size-9`;

/** Beside the page: the agent, and everything the studio is running. On small screens it lies over the page */
export function SidePanel() {
  const { panel, openPanel, jobs } = useShell();
  const who = useWho();
  const ref = useRef<HTMLElement>(null);
  const over = () => window.matchMedia("(max-width: 1279px)").matches;
  const close = () => openPanel(null);

  // Over the page it takes the focus, and gives it back when it closes
  useEffect(() => {
    if (!over()) return;
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => before?.focus();
  }, []);
  const running = jobs.filter((j) => j.kind !== "claude" && j.status === "running").length;
  const tab = (id: PanelView, label: string, n?: number) => (
    <button role="tab" aria-selected={panel === id} onClick={() => openPanel(id)} className={cx("flex h-9 items-center gap-2 rounded-lg px-3 text-body transition-colors duration-150", panel === id ? "bg-hover font-semibold text-ink" : "font-medium text-ink-2 hover:text-ink")}>
      {id === "chat" && <Disc {...agentState(jobs)} className="size-4" />}
      {label}
      {!!n && <span className="text-meta text-ink-3 tabular-nums">{n}</span>}
    </button>
  );
  return (
    <>
      <div aria-hidden onClick={close} className="fixed inset-0 z-30 bg-black/40 xl:hidden" />
      <aside
        ref={ref}
        id="side-panel"
        tabIndex={-1}
        aria-label={`${who} and activity`}
        onKeyDown={(e) => e.key === "Escape" && !e.defaultPrevented && over() && close()}
        className="flex w-[400px] flex-none flex-col border-l border-line-soft bg-surface outline-none max-xl:sheet max-xl:fixed max-xl:inset-y-0 max-xl:right-0 max-xl:z-40 max-xl:w-[min(420px,100vw)] 2xl:w-[440px]"
      >
        <header className="flex h-14 flex-none items-center gap-0.5 pr-2 pl-3">
          <div role="tablist" className="flex min-w-0 flex-1 gap-0.5">
            {tab("chat", who)}
            {tab("activity", "Activity", running)}
          </div>
          {panel === "chat" && <ChatActions />}
          <button onClick={close} className={icon} aria-label="Close" title="Close (Ctrl J)">
            <X />
          </button>
        </header>
        <div className="min-h-0 flex-1">{panel === "chat" ? <Chat /> : <Activity />}</div>
      </aside>
    </>
  );
}

function ChatActions() {
  const { openThread } = useShell();
  const { threads, thread } = useChat();
  const nav = useNavigate();
  return (
    <>
      <button onClick={() => openThread(null)} className={icon} aria-label="New conversation" title="New conversation">
        <SquarePen />
      </button>
      <Popover area="bottom span-left" label="Conversations" triggerClass={icon} trigger={<History />} className="w-[320px] max-w-[calc(100vw-24px)] px-1.5">
        <Conversations threads={threads} current={thread?.id} onOpen={(t) => openThread(t.id)} />
      </Popover>
      <button onClick={() => nav("/agent")} className={icon} aria-label="Open on its own page" title="Open on its own page">
        <Maximize2 />
      </button>
    </>
  );
}
