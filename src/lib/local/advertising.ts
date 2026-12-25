import { topics } from "@/lib/city/catalog";
import { placements } from "./sponsors";

export const adSpaces = [
  ...placements,
  ...Object.entries(topics).map(([id, name]) => ({
    id,
    name,
    path: id === "comer" ? "/comer" : "/descubrir?tema=" + id,
  })),
];
export const adSpace = (id: string | null) => adSpaces.find((s) => s.id === id);
export const forOrder = (target: string) =>
  target.startsWith("sponsor:") ? adSpace(target.slice(8)) : undefined;
