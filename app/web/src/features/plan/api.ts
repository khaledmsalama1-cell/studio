// Plan data layer: calendars and campaign plans agents wrote. Dates themselves live on projects (projects/api.ts).
import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/api/client";

export type PlanDoc = { brand: string; kind: "calendar" | "campaign"; title: string; path: string; text: string; updated: number };
export const usePlanDocs = () => useQuery({ queryKey: ["plan-docs"], queryFn: () => api.get<PlanDoc[]>("/api/plan/docs") });
