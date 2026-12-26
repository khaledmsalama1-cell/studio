import { useState } from "react";
import { useNavigate } from "react-router";
import { useDelete } from "@/features/trash";
import { Button, Textarea } from "@/shared/ui/ui";
import { Section } from "./Section";
import { deleteBrand } from "../api";

/** The brand's file, for what the other tabs don't show */
export function JsonTab({ draft, setDraft }: { draft: any; setDraft: (d: any) => void }) {
  const [text, setText] = useState(() => JSON.stringify(draft, null, 2));
  const [err, setErr] = useState<string | null>(null);
  return (
    <Section title="brand.json" actions={<span className="text-meta text-ink-3">Everything on the other tabs, in one file</span>}>
      <Textarea
        rows={28}
        spellCheck={false}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          try {
            setDraft(JSON.parse(e.target.value));
            setErr(null);
          } catch (x) {
            setErr((x as Error).message);
          }
        }}
        className="font-mono text-meta"
      />
      {err && <p className="mt-2 text-caption text-danger">{err}</p>}
    </Section>
  );
}

/** Moves the brand to the trash. The server refuses while projects still use it */
export function DeleteBrand({ slug, name }: { slug: string; name: string }) {
  const nav = useNavigate();
  const toTrash = useDelete();
  return (
    <Section title="Delete this brand" className="mt-14">
      <div className="flex flex-wrap items-center gap-4">
        <p className="min-w-0 flex-1 text-body text-ink-2">Its profile, logos, media and research go to the trash, where you can restore them.</p>
        <Button variant="danger" onClick={async () => (await toTrash(name, () => deleteBrand(slug))) && nav("/brands")}>Delete brand</Button>
      </div>
    </Section>
  );
}
