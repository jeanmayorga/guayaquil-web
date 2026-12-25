import { publicRoutes } from "@/lib/public-routes";
import { unstable_cache } from "next/cache";
import { publicPreview, writer } from "@/scripts/writer";
import type { Listing, Topic } from "./board";
export const listings = unstable_cache(
  async (kind: Topic): Promise<Listing[]> => {
    if (publicPreview) return [];
    const { data, error } = await writer.rpc("local_board", {
      input: { action: "catalog", kind },
    });
    if (error) throw Error("No se pudo leer el directorio local");
    const routes = await publicRoutes();
    return data.map((row: Listing) => ({
      ...row,
      path: routes.find((r) => r.kind === "board" && r.key === row.id)?.path,
    }));
  },
  ["comunidad-v2"],
  { revalidate: 180, tags: ["comunidad"] },
);
