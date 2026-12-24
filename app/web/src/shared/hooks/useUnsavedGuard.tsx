import { useEffect } from "react";
import { useBlocker } from "react-router";
import { Button, Dialog } from "@/shared/ui/ui";

/** For pages with a Save button: asks before leaving with unsaved changes. Render what it returns */
export function useUnsavedGuard(dirty: boolean) {
  // Deleting the thing being edited leaves with { deleted } as state: nothing is left to save
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname && !nextLocation.state?.deleted);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return (
    <Dialog open={blocker.state === "blocked"} onClose={() => blocker.reset?.()} title="Leave without saving?">
      <p className="text-body text-ink-2">Your changes to this page haven't been saved.</p>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={() => blocker.reset?.()}>
          Keep editing
        </Button>
        <Button variant="danger" onClick={() => blocker.proceed?.()}>
          Leave without saving
        </Button>
      </div>
    </Dialog>
  );
}
