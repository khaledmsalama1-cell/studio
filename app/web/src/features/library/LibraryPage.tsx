import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { FolderPlus, Upload } from "lucide-react";
import { useStudioBrand } from "@/features/brands";
import { Button, Dialog, Empty, ErrorNote, PageHeader, SearchField, Tabs, buttonClass, cx } from "@/shared/ui/ui";
import { useLibrary } from "./api";
import { AudioRows } from "./AudioRows";
import { FileWall, WallBones } from "./FileWall";
import { Folders } from "./Folders";
import { filterMedia, inOrder } from "./model";
import { useImport } from "./useImport";
import { Voices } from "./Voices";

const EMPTY: Record<string, [string, string]> = {
  "": ["Nothing here yet", "Videos, pictures and voiceovers land here as you export them. Drop in files from anywhere else"],
  video: ["No videos yet", "Every video you export is kept here"],
  image: ["No pictures yet", "Exported posts, carousels and stories are kept here"],
  audio: ["No audio yet", "Voiceovers from your designs and recordings you add are kept here"],
};

/** Everything made or brought in, as it looks, and every voice, as it sounds */
export default function Library() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "";
  const [q, setQ] = useState("");
  const { data, error } = useLibrary();
  const { chosen } = useStudioBrand();
  const files = useImport();
  const [folders, setFolders] = useState(false);
  const [over, setOver] = useState(false);

  const all = useMemo(() => inOrder(filterMedia(data?.items || [], { brand: chosen?.slug })), [data, chosen]);
  const list = useMemo(() => filterMedia(all, { kind: tab, q }), [all, tab, q]);
  const count = (kind: string) => (data ? filterMedia(all, { kind }).length : undefined);
  const [none, hint] = EMPTY[tab] || EMPTY[""];

  return (
    <div
      // Files can be dropped anywhere on the page
      onDragOver={(e) => e.dataTransfer.types.includes("Files") && (e.preventDefault(), setOver(true))}
      onDragLeave={(e) => e.currentTarget.contains(e.relatedTarget as Node) || setOver(false)}
      onDrop={(e) => (e.preventDefault(), setOver(false), files.add(e.dataTransfer.files))}
      className={cx("min-h-full rounded-panel", over && "outline-3 outline-offset-8 outline-cobalt")}
    >
      <PageHeader
        title="Library"
        subtitle={chosen && `${chosen.name}'s files, and ones you brought in`}
        actions={
          <>
            <Button variant="ghost" icon={<FolderPlus className="size-[18px]" strokeWidth={1.75} />} onClick={() => setFolders(true)}>Watch a folder</Button>
            <label className={buttonClass({ variant: "primary", className: cx("cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cobalt", files.busy && "opacity-60") })}>
              <Upload className="size-[18px]" strokeWidth={2} />
              {files.busy ? "Adding…" : "Add files"}
              <input type="file" multiple accept="audio/*,video/*,image/*" className="sr-only" onChange={(e) => (files.add(e.target.files), (e.target.value = ""))} />
            </label>
          </>
        }
      />
      <Tabs
        value={tab}
        onChange={(t) => setParams(t ? { tab: t } : {}, { replace: true })}
        tabs={[
          { id: "", label: "Everything" },
          { id: "video", label: "Videos", count: count("video") },
          { id: "image", label: "Pictures", count: count("image") },
          { id: "audio", label: "Audio", count: count("audio") },
          { id: "voices", label: "Voices" },
        ]}
      />
      <div className="mt-7">
        <ErrorNote error={error} />
        {tab === "voices" ? (
          <Voices />
        ) : !data ? (
          !error && <WallBones />
        ) : !count(tab) ? (
          <Empty title={none}>{hint}</Empty>
        ) : (
          <>
            {all.length > 8 && <SearchField value={q} onChange={setQ} placeholder="File or project" className="mb-6 h-10 w-full @xl:w-[260px]" />}
            {!list.length ? <Empty title="Nothing matches" action={<Button onClick={() => setQ("")}>Clear search</Button>} /> : tab === "audio" ? <AudioRows items={list} /> : <FileWall items={list} />}
          </>
        )}
      </div>
      <Dialog open={folders} onClose={() => setFolders(false)} title="Watch a folder"><Folders folders={data?.folders || []} /></Dialog>
    </div>
  );
}
