import { useState } from "react";
import { useWho } from "@/features/agents/api";
import { Button, Dialog, ErrorNote } from "@/shared/ui/ui";
import { NewBrand } from "./NewBrand";
import { Starters } from "./Starters";
import { useNewBrand } from "./useNewBrand";

/** The very first screen. Everything is styled from a brand, so that's the only thing asked for */
export function FirstBrand() {
  const who = useWho();
  const { fromWebsite, busy, error } = useNewBrand();
  const [url, setUrl] = useState("");
  const [idea, setIdea] = useState(false);
  return (
    <>
      <section className="on-cobalt mb-12 rounded-panel bg-cobalt-fill px-5 py-9 text-white @2xl:px-10 @2xl:py-14">
        <h1 className="max-w-[16ch] text-title @2xl:text-display">Start with your brand</h1>
        <p className="mt-4 max-w-[52ch] text-ui text-white/85">Every reel, post and story takes its colours, type and voice from it. Give {who} your website and it's done in a few minutes.</p>
        <form onSubmit={(e) => (e.preventDefault(), fromWebsite(url))} className="mt-7 flex max-w-[600px] flex-wrap gap-2 rounded-xl bg-white p-2 dark:bg-raised">
          <input required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="yourbrand.com" aria-label="Your website" inputMode="url" autoCapitalize="none" className="h-12 min-w-[180px] flex-1 bg-transparent px-3 text-ui text-ink placeholder:text-ink-3 focus:outline-none focus-visible:outline-none" />
          <Button type="submit" variant="primary" size="lg" busy={busy} className="max-sm:w-full">Read my website</Button>
        </form>
        <div className="mt-3 max-w-[600px] empty:hidden"><ErrorNote error={error} /></div>
        <button onClick={() => setIdea(true)} className="mt-4 h-9 text-body font-medium underline decoration-white/40 underline-offset-4 hover:decoration-white">No website yet, just an idea</button>
      </section>
      <Starters brands={[]} title="Or borrow one that's ready" />
      <Dialog open={idea} onClose={() => setIdea(false)} title="Your brand"><NewBrand start="idea" /></Dialog>
    </>
  );
}
