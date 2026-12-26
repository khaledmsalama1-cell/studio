/** brand.json as it's being edited, and how a section changes it: `set("visual.colors.accent", "#f00")` */
export type Edit = { draft: any; set: (path: string, value: unknown) => void };
