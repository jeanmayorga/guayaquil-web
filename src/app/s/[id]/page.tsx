import { notFound } from "next/navigation";
import { z } from "zod";
import { writer } from "@/scripts/writer";
import { Showcase } from "../../servicios/Showcase";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "En Guayaquil",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data, error } = await writer.rpc("service_public", {
    input: { action: "read", id },
  });
  if (error?.code === "PT404") notFound();
  if (error || !data) throw Error("Servicio no disponible");
  return (
    <div className="mx-auto max-w-2xl px-3 py-7 google-auto-adsense-exclude">
      <Showcase data={data} />
    </div>
  );
}
