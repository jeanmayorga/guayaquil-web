import sharp from "sharp";
import { organizer, reply, problem, sameSite } from "@/lib/organizer/session";
import { supabase } from "@/lib/supabase";
import { adLink, routeSpace, salesEnd } from "@/lib/local/monigotes-ad";
export async function GET() {
  const { data, error } = await supabase.rpc("monigotes_ad");
  return error ? problem(503, "Espacio no disponible.") : reply(data);
}
export async function POST(req: Request) {
  if (!sameSite(req)) return problem(403, "Origen inválido.");
  const size = Number(req.headers.get("content-length"));
  if (!size || size > 3500000)
    return problem(413, "Usa una imagen de menos de 3 MB.");
  if (Date.now() >= salesEnd) return problem(409, "La venta terminó.");
  const user = await organizer();
  if (!user) return problem(401, "Inicia sesión.");
  const form = await req.formData().catch(() => null);
  const title = String(form?.get("title") || "").trim();
  const link = adLink(String(form?.get("link") || ""));
  const file = form?.get("image");
  if (
    !link ||
    title.length < 3 ||
    title.length > 90 ||
    /[<>]/.test(title) ||
    !(file instanceof File) ||
    form?.get("consent") !== "on"
  )
    return problem(422, "Revisa el anuncio, el enlace y la autorización.");
  let image: string;
  try {
    const input = sharp(await file.arrayBuffer(), {
      limitInputPixels: 25000000,
    });
    if (
      !["jpeg", "webp", "png"].includes((await input.metadata()).format || "")
    )
      throw Error();
    image = (
      await input
        .rotate()
        .resize(240, 240, { fit: "inside" })
        .webp({ quality: 75 })
        .toBuffer()
    ).toString("base64");
    if (image.length > 36000) throw Error();
  } catch {
    return problem(422, "Usa un logo JPG, PNG o WebP más pequeño.");
  }
  const { error } = await user.db.rpc("city_member", {
    input: {
      action: "campaign",
      target: routeSpace.id,
      details: { title, product: "sponsor", rate: 5, link, image },
    },
  });
  if (error)
    return problem(
      409,
      error.code === "PT409"
        ? "Espacio no disponible."
        : "No pudimos enviar el anuncio. Verifica tu cuenta e inténtalo más tarde.",
    );
  return reply({ ok: true });
}
