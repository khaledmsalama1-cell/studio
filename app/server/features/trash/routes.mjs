// Trash routes: HTTP in and out only; the work happens in core/trash.mjs.
import { listTrash, purge, restore } from "../../core/trash.mjs";

export function registerTrash(app) {
  app.get("/api/trash", (c) => c.json(listTrash()));
  app.post("/api/trash/:key/restore", async (c) => c.json(await restore(c.req.param("key"))));
  app.delete("/api/trash/:key", (c) => (purge(c.req.param("key")), c.json({ ok: true })));
}
