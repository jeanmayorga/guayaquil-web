import { includeEventPaths } from "@/app/events/services";
import { supabase } from "@/lib/supabase";
import { cache } from "react";
import { notFound } from "next/navigation";
import { writer } from "@/scripts/writer";
import { publicRoutes } from "@/lib/public-routes";
import type { Live } from "@/lib/shop/services";
import { Showcase } from "./Showcase";

export const readService = cache(async (id: string): Promise<Live> => {
  const { data, error } = await writer.rpc("service_public", {
    input: { action: "read", id },
  });
  if (error?.code === "PT404") notFound();
  if (error || !data) throw Error("Servicio no disponible");
  const page: Live = data;
  if (page.events.length)
    page.events = await includeEventPaths(supabase, page.events);
  if (page.related)
    page.relatedPath = (await publicRoutes()).find(
      (r) => r.kind === "service" && r.key === page.related,
    )?.path;
  return page;
});
export function ServicePage({ data }: { data: Live }) {
  return (
    <div className="mx-auto max-w-2xl px-3 py-7 google-auto-adsense-exclude">
      <Showcase data={data} />
    </div>
  );
}
