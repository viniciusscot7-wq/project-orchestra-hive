// Shared form pieces for the study tools, kept out of the layout module so the
// exam-mode picker can use them without importing the layout back in.
export type Level = "fundamental" | "medio" | "adulto";

export const LEVELS: { id: Level; label: string }[] = [
  { id: "fundamental", label: "Ensino fundamental" },
  { id: "medio", label: "Ensino médio / ENEM" },
  { id: "adulto", label: "Adulto / concursos" },
];

export const inputCls =
  "min-w-0 w-full rounded-md border border-border bg-card px-3 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring/50";
