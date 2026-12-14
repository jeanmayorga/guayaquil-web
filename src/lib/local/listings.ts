import { unstable_cache } from "next/cache";
import { writer } from "@/scripts/writer";
import type { Listing, Topic } from "./board";
export const listings = unstable_cache(
  async (kind: Topic): Promise<Listing[]> => {
    const { data, error } = await writer.rpc("local_board", {
      input: { action: "catalog", kind },
    });
    if (error) throw Error("No se pudo leer el directorio local");
    return data;
  },
  ["comunidad-v1"],
  { revalidate: 180, tags: ["comunidad"] },
);
