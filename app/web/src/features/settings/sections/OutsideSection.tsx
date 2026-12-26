import { Check, Copy } from "lucide-react";
import { AGENT_SHORT, useAgents, useSkills } from "@/features/agents";
import { useMeta } from "@/shared/api/queries";
import { useCopy } from "@/shared/hooks/useCopy";
import { Button } from "@/shared/ui/ui";
import { Rows, Section } from "../controls";
import { connectWays } from "../model";

/** Using the agent without this window: in a terminal, or from another app */
export function OutsideSection() {
  const { data: meta } = useMeta();
  const { data } = useSkills();
  const { activeId } = useAgents();
  const who = AGENT_SHORT[activeId];
  if (!meta) return null;
  return (
    <>
      <Section title="In a terminal" desc={`Start ${who} in the studio folder and it has the same brands, projects and skills as here. What it changes shows up in this window as it happens.`}>
        <Command text={`cd "${meta.root}"\n${activeId}`} />
        {!!data?.skills.length && (
          <p className="mt-3 text-caption text-ink-2">
            {activeId === "claude" ? "The skills are commands there: " : "Ask for a skill by name: "}
            {data.skills.map((s, i) => (
              <span key={s.name} title={s.about}>
                {i > 0 && ", "}
                <code className="font-mono text-meta whitespace-nowrap text-ink">{activeId === "claude" && "/"}{s.name}</code>
              </span>
            ))}
          </p>
        )}
      </Section>
      <Section title="From another app or folder" desc="Connect the studio once, and an agent working anywhere on this computer can look up your brands, write scripts, record, export and follow the same skills. The studio has to be running.">
        <Rows>
          {connectWays(meta.root).map((w) => (
            <div key={w.name} className="px-5 py-4">
              <p className="text-body font-medium">{w.name}</p>
              <p className="mb-3 text-caption text-ink-2">{w.how}</p>
              <Command text={w.code} />
            </div>
          ))}
        </Rows>
      </Section>
      <Section title="Carry on somewhere else" desc="Every answer here has Continue in terminal under it. It copies the command that opens that conversation where you left it, with everything the agent already knows.">{null}</Section>
    </>
  );
}

function Command({ text }: { text: string }) {
  const { copied, copy } = useCopy();
  return (
    <div className="flex items-start gap-2 rounded-lg bg-stage py-1.5 pr-1.5 pl-4">
      <pre className="min-w-0 flex-1 overflow-x-auto py-1.5 font-mono text-meta leading-relaxed text-stage-ink">{text}</pre>
      <Button size="sm" variant="ghost" className="!text-stage-ink hover:!bg-white/10" icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />} onClick={() => copy(text)}>
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}
