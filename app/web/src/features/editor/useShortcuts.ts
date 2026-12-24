import { useEffect } from "react";
import type { Workspace } from "./workspace";

/** Shown in the shortcuts list, in this order */
export const SHORTCUTS: [string, string][] = [
  ["Space", "Play or pause"],
  ["← →", "Previous or next"],
  ["Enter", "Edit the headline"],
  ["Ctrl B", "Colour the selected words"],
  ["Ctrl D", "Duplicate"],
  ["Alt ← →", "Move it earlier or later"],
  ["Delete", "Delete"],
  ["Ctrl Z", "Undo"],
  ["Ctrl Shift Z", "Redo"],
  ["Ctrl J", "Talk with your agent"],
  ["?", "This list"],
];

/** The editor's keys. They leave typing, dialogs and the agent panel alone */
export function useShortcuts(ed: Workspace, showHelp: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const at = e.target as HTMLElement;
      if (at.closest("dialog, #side-panel, [popover]")) return;
      const ctrl = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const typing = at.isContentEditable || at.matches("input:not([type=checkbox], [type=radio], [type=range]), textarea, select");
      const did = (action: () => void) => (e.preventDefault(), action());

      // Text that belongs to the scenes has the editor's undo; any other field keeps the browser's
      if (ctrl && (!typing || at.isContentEditable || at.dataset.scenes !== undefined)) {
        if (key === "z") return did(e.shiftKey ? ed.redo : ed.undo);
        if (key === "y") return did(ed.redo);
      }
      if (typing || ed.view === "post") return;
      if (ctrl && key === "d") return did(ed.duplicate);
      if (e.key === "?") return did(showHelp);
      if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) return did(() => ed.move(ed.sel, ed.sel + (e.key === "ArrowLeft" ? -1 : 1)));
      if (ctrl || e.altKey || at.closest("[role=slider], [role=radiogroup], input")) return;
      if (e.key === "ArrowLeft" && ed.sel > 0) return did(() => ed.select(ed.sel - 1));
      if (e.key === "ArrowRight" && ed.sel < ed.scenes.length - 1) return did(() => ed.select(ed.sel + 1));
      if (e.key === "Delete" || e.key === "Backspace") return did(ed.remove);
      if (at.closest("button, a, summary")) return;
      if (e.key === " " && !ed.isStatic) return did(ed.player.toggle);
      if (e.key === "Enter") return did(() => ed.edit("text"));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });
}
