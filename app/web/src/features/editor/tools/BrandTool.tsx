import { RefreshCw } from "lucide-react";
import { Button, LinkButton } from "@/shared/ui/ui";
import { useEditor } from "../workspace";
import { Backgrounds } from "../Toolbar";
import { Group } from "./ToolPanel";

/** What this brand looks and sounds like, next to where it's used */
export function BrandTool() {
  const ed = useEditor();
  const { look, data, scene, sel } = ed;
  const b = data.brandFile || {};
  const avoid: string[] = b.voice?.vocabulary?.avoid || [];
  const dont: string[] = b.voice?.dont || [];
  const ctas: string[] = b.ctas || [];
  const old = data.checks.some((c) => c.step === "sync");
  return (
    <>
      {old && (
        <div className="mb-6 rounded-xl bg-ground p-4 text-body">
          <p className="text-ink-2">The brand's colours or fonts changed after this project was made.</p>
          <Button size="sm" variant="primary" className="mt-3" busy={!!ed.busy("sync")} icon={<RefreshCw className="size-4" />} onClick={() => ed.action("sync")}>Use the new ones</Button>
        </div>
      )}
      <Group title="Colours" hint={`Click one to use it behind this ${ed.noun}`}>
        <Backgrounds className="size-11" />
      </Group>
      <Group title="Type">
        <p className="truncate text-[26px] leading-tight" style={{ fontFamily: `"${look.fonts.display?.family}", sans-serif`, fontWeight: look.fonts.display?.weight || 800 }}>{look.fonts.display?.family || "Inter"}</p>
        <p className="mt-1 truncate text-ui" style={{ fontFamily: `"${look.fonts.body?.family}", sans-serif` }}>{look.fonts.body?.family || "Inter"}</p>
      </Group>
      {ctas.length > 0 && (
        <Group title="Calls to action" hint={scene.type === "cta" ? "Click one to use it as the button" : "Click one to end with it"}>
          <ul className="space-y-1.5">
            {ctas.map((c) => (
              <li key={c}>
                <button onClick={() => (scene.type === "cta" ? ed.patch(sel, { button: c }) : ed.insert(ed.scenes.length, { type: "cta", text: b.tagline || look.brandName || "", button: c, say: "" }))} className="w-full rounded-lg bg-ground px-3 py-2 text-left text-body font-medium transition-colors duration-150 hover:bg-press">{c}</button>
              </li>
            ))}
          </ul>
        </Group>
      )}
      {avoid.length > 0 && (
        <Group title="Words it avoids">
          <p className="text-body text-ink-2">{avoid.join(", ")}</p>
        </Group>
      )}
      {dont.length > 0 && (
        <Group title="How it doesn't sound">
          <ul className="list-disc space-y-1 pl-4 text-body text-ink-2 marker:text-ink-3">{dont.map((d) => <li key={d}>{d}</li>)}</ul>
        </Group>
      )}
      <LinkButton to={`/brands/${ed.brand}`} size="sm" className="mt-1">Edit {look.brandName}</LinkButton>
    </>
  );
}
