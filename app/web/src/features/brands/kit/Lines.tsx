import { useEffect, useState } from "react";
import { Textarea } from "@/shared/ui/ui";

/** A list, written one per line */
export function Lines({ value, onChange, rows = 4, placeholder }: { value: string[] | undefined; onChange: (v: string[]) => void; rows?: number; placeholder?: string }) {
  const [text, setText] = useState((value || []).join("\n"));
  useEffect(() => {
    if ((value || []).join("\n") !== text.split("\n").filter(Boolean).join("\n")) setText((value || []).join("\n"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <Textarea rows={rows} value={text} placeholder={placeholder} onChange={(e) => { setText(e.target.value); onChange(e.target.value.split("\n").map((s) => s.trim()).filter(Boolean)); }} />;
}
