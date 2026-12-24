// Plan routes: HTTP in and out only; the work happens in plan.mjs. Posting dates live on each project (projects feature).
import { listPlanDocs } from "./plan.mjs";

export function registerPlan(app) {
  app.get("/api/plan/docs", (c) => c.json(listPlanDocs()));
}
