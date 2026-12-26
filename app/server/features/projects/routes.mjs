// Project routes: HTTP in and out only; the work happens in projects.mjs.
import { jobJSON } from "../../core/http.mjs";
import { createProject, getProjectDetail, listProjects, runStep, saveAssets, saveContent, saveText, setPublishAt, setStatus } from "./projects.mjs";
import { deleteProject, duplicateProject, renameProject } from "./folders.mjs";
import { fetchBrandResults, removePost, savePost } from "./results.mjs";

/** Uploaded files as plain { name, bytes } */
const uploads = async (value) => Promise.all([value].flat().filter((f) => f && typeof f !== "string").map(async (f) => ({ name: f.name, bytes: Buffer.from(await f.arrayBuffer()) })));

export function registerProjects(app) {
  app.get("/api/projects", (c) => c.json(listProjects(c.req.query("brand") || undefined)));
  app.post("/api/projects", async (c) => {
    const body = await c.req.json();
    return c.json({ brand: body.brand, id: createProject(body) });
  });
  app.get("/api/projects/:brand/:id", (c) => c.json(getProjectDetail(c.req.param("brand"), c.req.param("id"))));
  app.put("/api/projects/:brand/:id/:file{content|brief|caption|status|plan}", async (c) => {
    const { brand, id, file } = c.req.param();
    const body = await c.req.json();
    // ?rev= is the version the editor started from, so it can't overwrite a newer one
    if (file === "content") return c.json({ rev: saveContent(brand, id, body, c.req.query("rev")) });
    if (file === "status") setStatus(brand, id, body.status);
    else if (file === "plan") setPublishAt(brand, id, body.publishAt);
    else saveText(brand, id, file, body.text, body.was);
    return c.json({ ok: true });
  });
  app.post("/api/projects/:brand/:id/duplicate", async (c) => c.json({ id: duplicateProject(c.req.param("brand"), c.req.param("id"), (await c.req.json()).name) }));
  app.post("/api/projects/:brand/:id/rename", async (c) => c.json({ id: await renameProject(c.req.param("brand"), c.req.param("id"), (await c.req.json()).name) }));
  app.delete("/api/projects/:brand/:id", async (c) => c.json(await deleteProject(c.req.param("brand"), c.req.param("id"))));
  app.post("/api/projects/:brand/:id/assets", async (c) => {
    const body = await c.req.parseBody({ all: true });
    return c.json({ saved: saveAssets(c.req.param("brand"), c.req.param("id"), await uploads(body.file)) });
  });
  app.put("/api/projects/:brand/:id/results", async (c) => {
    savePost(c.req.param("brand"), c.req.param("id"), await c.req.json());
    return c.json({ ok: true });
  });
  app.delete("/api/projects/:brand/:id/results/:platform", (c) => {
    removePost(c.req.param("brand"), c.req.param("id"), c.req.param("platform"));
    return c.json({ ok: true });
  });
  app.post("/api/projects/:brand/results", (c) => c.json(jobJSON(fetchBrandResults(c.req.param("brand")))));
  app.post("/api/projects/:brand/:id/run/:action{voice|build|render|snapshot|preview|sync|results}", async (c) => {
    const { brand, id, action } = c.req.param();
    return c.json(jobJSON(runStep(brand, id, action, await c.req.json().catch(() => ({})))));
  });
}
