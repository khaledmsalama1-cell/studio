// Trash data layer: deleted projects and brands, until they're restored or deleted for good.
import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/api/client";

export type TrashItem = { key: string; path: string; kind: "project" | "brand"; name: string; brand: string; id: string | null; deleted: number };
export const useTrash = () => useQuery({ queryKey: ["trash"], queryFn: () => api.get<TrashItem[]>("/api/trash") });
export const restoreFromTrash = (key: string) => api.post<TrashItem>(`/api/trash/${key}/restore`);
export const purgeFromTrash = (key: string) => api.del(`/api/trash/${key}`);
