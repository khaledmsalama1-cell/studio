// Projects data layer: project lists, one project, edits, uploads and pipeline steps.
import { useQuery } from "@tanstack/react-query";
import { api, startJob } from "@/shared/api/client";
import type { Content, ProjectDetail, ProjectSummary } from "@/shared/api/types";

/** All projects, or one brand's */
export const useProjects = (brand?: string, opts: { enabled?: boolean } = {}) =>
  useQuery({ queryKey: ["projects", brand || ""], queryFn: () => api.get<ProjectSummary[]>(brand ? `/api/projects?brand=${brand}` : "/api/projects"), ...opts });
export const getProject = (brand: string, id: string) => api.get<ProjectDetail>(`/api/projects/${brand}/${id}`);
export const useProject = (brand: string, id: string) => useQuery({ queryKey: ["project", brand, id], queryFn: () => getProject(brand, id) });

export type NewProject = { brand: string; format: string; name: string; engine?: string; width?: number; height?: number; template?: string; topic?: string; publishAt?: string };
export const createProject = (body: NewProject) => api.post<{ brand: string; id: string }>("/api/projects", body);
/** Save the scenes. `rev` is the version these edits started from; the server answers 409 if a newer one is on disk */
export const saveProjectContent = (brand: string, id: string, content: Content, rev?: string) => api.put<{ rev: string }>(`/api/projects/${brand}/${id}/content${rev ? `?rev=${rev}` : ""}`, content);
export const setProjectStatus = (brand: string, id: string, body: { status: string }) => api.put(`/api/projects/${brand}/${id}/status`, body);
/** When it goes out: "2026-12-28", "2026-12-28T18:00", or "" to take it off the plan */
export const setPublishAt = (brand: string, id: string, publishAt: string) => api.put(`/api/projects/${brand}/${id}/plan`, { publishAt });
export const duplicateProject = (brand: string, id: string) => api.post<{ id: string }>(`/api/projects/${brand}/${id}/duplicate`);
export const renameProject = (brand: string, id: string, name: string) => api.post<{ id: string }>(`/api/projects/${brand}/${id}/rename`, { name });
/** Moves it to the trash; `key` restores it */
export const deleteProject = (brand: string, id: string) => api.del<{ key: string }>(`/api/projects/${brand}/${id}`);
/** brief.md or caption.md. `was` is the text being replaced, so a newer version isn't overwritten */
export const saveProjectText = (brand: string, id: string, file: string, body: { text: string; was?: string }) => api.put(`/api/projects/${brand}/${id}/${file}`, body);
export const uploadProjectAssets = (brand: string, id: string, form: FormData) => api.post<{ saved: string[] }>(`/api/projects/${brand}/${id}/assets`, form);
/** Save a post's link, and its views when they're typed by hand */
export const savePostResult = (brand: string, id: string, body: { url: string; views?: string }) => api.put(`/api/projects/${brand}/${id}/results`, body);
export const removePostResult = (brand: string, id: string, platform: string) => api.del(`/api/projects/${brand}/${id}/results/${platform}`);
/** Fetch the numbers of everything a brand posted */
export const fetchBrandResults = (brand: string) => startJob(`/api/projects/${brand}/results`);
/** voice | build | render | snapshot | preview | sync | results */
export const runProjectStep = (brand: string, id: string, step: string, body?: unknown) => startJob(`/api/projects/${brand}/${id}/run/${step}`, body);
