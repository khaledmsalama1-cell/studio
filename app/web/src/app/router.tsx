import type { ComponentType } from "react";
import { createBrowserRouter, redirect, useRouteError } from "react-router";
import { Button, Empty } from "@/shared/ui/ui";
import { HomePage } from "@/features/home";
import { Layout } from "./Layout";

/** A page fetched when it's first opened, so the studio starts without loading every page */
const page = (load: () => Promise<ComponentType>) => async () => ({ Component: await load() });

/** Shown in place of a page that crashed; the menu and running jobs stay usable */
function PageError() {
  const error = useRouteError();
  return (
    <Empty title="This page ran into a problem" action={<Button variant="primary" onClick={() => location.reload()}>Reload</Button>}>
      Your files are safe. {error instanceof Error ? error.message : "Reload to try again"}
    </Empty>
  );
}

// One route per page; every page lives in its feature folder
export const router = createBrowserRouter([
  {
    element: <Layout />,
    HydrateFallback: () => null,
    children: [
      {
        errorElement: <PageError />,
        children: [
          { path: "/", element: <HomePage /> },
          { path: "/brands", lazy: page(() => import("@/features/brands").then((m) => m.BrandsPage)) },
          { path: "/brands/:slug", lazy: page(() => import("@/features/brands").then((m) => m.BrandDetailPage)) },
          { path: "/projects", lazy: page(() => import("@/features/projects").then((m) => m.ProjectsPage)) },
          { path: "/projects/:brand/:id", lazy: page(() => import("@/features/editor").then((m) => m.EditorPage)) },
          { path: "/templates", lazy: page(() => import("@/features/create").then((m) => m.TemplatesPage)) },
          { path: "/plan", lazy: page(() => import("@/features/plan").then((m) => m.PlanPage)) },
          { path: "/library", lazy: page(() => import("@/features/library").then((m) => m.LibraryPage)) },
          { path: "/apps", lazy: page(() => import("@/features/apps").then((m) => m.AppsPage)) },
          { path: "/research", lazy: page(() => import("@/features/research").then((m) => m.ResearchPage)) },
          { path: "/research/:brand/:key", lazy: page(() => import("@/features/research").then((m) => m.ResearchDetailPage)) },
          { path: "/agent", lazy: page(() => import("@/features/agents").then((m) => m.AgentPage)) },
          { path: "/claude", loader: () => redirect("/agent") }, // its old address
          { path: "/jobs", lazy: page(() => import("@/features/jobs").then((m) => m.JobsPage)) },
          { path: "/settings", lazy: page(() => import("@/features/settings").then((m) => m.SettingsPage)) },
          { path: "*", element: <p className="text-ink-2">This page doesn't exist. Use the menu to find your way back.</p> },
        ],
      },
    ],
  },
]);
