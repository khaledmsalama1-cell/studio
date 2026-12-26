import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { Button, ErrorNote, Field, IconButton, Input } from "@/shared/ui/ui";
import { setMediaFolders } from "./api";

/** Folders other tools save to: their files show up here, where they are */
export function Folders({ folders }: { folders: string[] }) {
  const qc = useQueryClient();
  const [path, setPath] = useState("");
  const [error, setError] = useState<unknown>(null);
  const save = async (next: string[]) => {
    setError(null);
    try {
      await setMediaFolders({ folders: next });
      setPath("");
      qc.invalidateQueries({ queryKey: ["library"] });
    } catch (e) {
      setError(e);
    }
  };
  return (
    <div className="space-y-4">
      <p className="text-body text-ink-2">Files in a folder you watch, like the one your voice or video tool saves to, show up in the library. Nothing is copied or changed.</p>
      {folders.length > 0 && (
        <ul>
          {folders.map((f) => (
            <li key={f} className="flex items-center gap-2 rounded-lg bg-ground py-1 pr-1 pl-3 text-body not-first:mt-1.5">
              <span className="min-w-0 flex-1 truncate">{f}</span>
              <IconButton size="sm" label={`Stop watching ${f}`} onClick={() => save(folders.filter((x) => x !== f))}><X /></IconButton>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(e) => (e.preventDefault(), path.trim() && save([...folders, path.trim()]))} className="flex items-end gap-2">
        <Field label="Folder" className="flex-1"><Input value={path} onChange={(e) => setPath(e.target.value)} placeholder="~/Music/Voice exports" /></Field>
        <Button type="submit" variant="primary" disabled={!path.trim()}>Watch</Button>
      </form>
      <ErrorNote error={error} />
    </div>
  );
}
