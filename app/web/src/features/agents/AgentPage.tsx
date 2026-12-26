import { useNavigate } from "react-router";
import { PanelRight, SquarePen } from "lucide-react";
import { useShell } from "@/app/Layout";
import { Button } from "@/shared/ui/ui";
import { Chat } from "./Chat";
import { Conversations } from "./Conversations";
import { useChat } from "./useChat";

/** The agent on its own page: more room to read, and every conversation at hand */
export default function AgentPage() {
  const { openThread, openPanel } = useShell();
  const { threads, thread, who } = useChat();
  const nav = useNavigate();
  return (
    <div className="flex h-full">
      <aside className="flex w-[280px] flex-none flex-col border-r border-line-soft @max-3xl:hidden">
        <div className="flex h-14 flex-none items-center justify-between gap-2 pr-3 pl-5">
          <h1 className="text-ui">Conversations</h1>
          <Button size="sm" variant="ghost" icon={<SquarePen className="size-4" strokeWidth={1.75} />} onClick={() => openThread(null)}>New</Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          <Conversations threads={threads} current={thread?.id} onOpen={(t) => openThread(t.id)} empty={`What you ask ${who} is kept here`} />
        </div>
      </aside>
      <section className="flex min-w-0 flex-1 flex-col" aria-label={`Conversation with ${who}`}>
        <div className="flex h-14 flex-none items-center gap-2 pr-3 pl-5">
          <h2 className="min-w-0 flex-1 truncate text-ui">{thread?.title}</h2>
          <Button size="sm" variant="ghost" icon={<PanelRight className="size-4" strokeWidth={1.75} />} onClick={() => (nav("/"), openPanel("chat"))}>Beside your work</Button>
        </div>
        <div className="min-h-0 flex-1">
          <Chat wide />
        </div>
      </section>
    </div>
  );
}
