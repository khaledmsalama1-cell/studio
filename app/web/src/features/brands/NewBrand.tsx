import { useState } from "react";
import { useWho } from "@/features/agents/api";
import { Button, ErrorNote, Field, Input, Segmented, Textarea } from "@/shared/ui/ui";
import { useNewBrand } from "./useNewBrand";

/** A brand from what you already have: a website to read, or an idea to work out */
export function NewBrand({ start = "website" }: { start?: "website" | "idea" }) {
  const who = useWho();
  const { fromWebsite, fromIdea, busy, error } = useNewBrand();
  const [from, setFrom] = useState(start);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [idea, setIdea] = useState("");
  return (
    <form onSubmit={(e) => (e.preventDefault(), from === "website" ? fromWebsite(url, name) : fromIdea(name, idea))} className="space-y-5">
      <Segmented label="Start from" value={from} onChange={setFrom} options={[{ id: "website", label: "I have a website" }, { id: "idea", label: "I have an idea" }]} />
      {from === "website" ? (
        <Field label="Website" hint={`${who} reads up to five pages for the colours, fonts, logo, products and tone, and fills in your brand`}>
          <Input required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="yourbrand.com" autoFocus inputMode="url" autoCapitalize="none" />
        </Field>
      ) : (
        <>
          <Field label="Working name"><Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="It can change later" autoFocus /></Field>
          <Field label="The idea" hint="What you sell, who to, how it should feel, and brands you admire">
            <Textarea required value={idea} onChange={(e) => setIdea(e.target.value)} rows={5} />
          </Field>
        </>
      )}
      <ErrorNote error={error} />
      <Button type="submit" variant="primary" size="lg" busy={busy}>{from === "website" ? "Read my website" : `Work it out with ${who}`}</Button>
    </form>
  );
}
