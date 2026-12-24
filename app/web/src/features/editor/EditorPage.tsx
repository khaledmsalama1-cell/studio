import { useState } from "react";
import { useParams } from "react-router";
import { useShell } from "@/app/Layout";
import { Button, Dialog, Empty } from "@/shared/ui/ui";
import { Canvas } from "./Canvas";
import { Conflict } from "./Conflict";
import { Header } from "./Header";
import { PostView } from "./PostView";
import { Strip } from "./Strip";
import { Toolbar } from "./Toolbar";
import { ToolPanel, ToolRail } from "./tools/ToolPanel";
import { useProjectEditor } from "./useProjectEditor";
import { SHORTCUTS, useShortcuts } from "./useShortcuts";
import { WorkspaceProvider, useWorkspace } from "./workspace";

export default function EditorPage() {
  const { brand = "", id = "" } = useParams();
  // Keyed, so opening another project never carries over this one's edits
  return <Open key={`${brand}/${id}`} brand={brand} id={id} />;
}

function Open({ brand, id }: { brand: string; id: string }) {
  const { say, jobs } = useShell();
  const project = useProjectEditor(brand, id, () => {
    const agent = jobs.some((j) => j.kind === "claude" && j.status === "running" && j.meta.project === id);
    say({ text: agent ? "Your agent changed this" : "Updated with changes from outside the editor", action: { label: "Undo", run: project.undo } });
  });
  const { data, content, error } = project;
  if (error) return <div className="p-8"><Empty title="This project couldn't be opened" action={<Button variant="primary" onClick={() => location.reload()}>Try again</Button>}>{error.message}</Empty></div>;
  if (!data || !content) return <Loading />;
  return <Desk brand={brand} id={id} project={{ ...project, data, content }} />;
}

function Desk({ brand, id, project }: { brand: string; id: string; project: Parameters<typeof useWorkspace>[2] }) {
  const ed = useWorkspace(brand, id, project);
  const [help, setHelp] = useState(false);
  useShortcuts(ed, () => setHelp(true));
  return (
    <WorkspaceProvider value={ed}>
      <div className="flex h-full flex-col">
        <Header />
        {ed.conflict && <Conflict what="This project" resolve={ed.resolve} />}
        {ed.view === "post" ? (
          <PostView />
        ) : (
          <div className="relative flex min-h-0 flex-1 max-md:flex-col">
            <ToolRail />
            <ToolPanel />
            <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-desk">
              <Toolbar showShortcuts={() => setHelp(true)} />
              <Canvas />
              <Strip />
            </div>
          </div>
        )}
      </div>
      <Dialog open={help} onClose={() => setHelp(false)} title="Keyboard shortcuts">
        <dl className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2.5 text-body">
          {SHORTCUTS.filter(([keys]) => !ed.isStatic || keys !== "Space").map(([keys, does]) => (
            <div key={keys} className="contents">
              <dt>{does}</dt>
              <dd className="flex gap-1">{keys.split(" ").map((k) => <kbd key={k} className="flex h-7 min-w-7 items-center justify-center rounded-md bg-hover px-2 font-sans text-meta font-semibold">{k}</kbd>)}</dd>
            </div>
          ))}
        </dl>
      </Dialog>
    </WorkspaceProvider>
  );
}

/** The editor's shape while the project is read */
function Loading() {
  return (
    <div className="flex h-full flex-col" aria-busy="true" aria-label="Opening the project">
      <div className="h-14 flex-none bg-[#2747e8]" />
      <div className="flex min-h-0 flex-1 bg-desk">
        <div className="w-[76px] flex-none bg-surface max-md:hidden" />
        <div className="flex flex-1 items-center justify-center"><div className="bone h-[70%] w-[min(60%,340px)]" /></div>
      </div>
    </div>
  );
}
