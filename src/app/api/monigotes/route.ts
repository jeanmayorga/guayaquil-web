import sharp from "sharp";
import { z } from "zod";
import { problem, reply, organizer, sameSite } from "@/lib/organizer/session";
import { supabase } from "@/lib/supabase";
import { figures } from "@/lib/city/monigotes-vote";
import { readInput } from "@/lib/tickets/http";

export async function GET(request: Request) {
  const place = new URL(request.url).searchParams.get("stop") || "";
  if (!Object.hasOwn(figures, place)) return problem(400, "Parada inválida.");
  const { data, error } = await supabase.rpc("monigote_board", { place });
  return error ? problem(503, "No se pudo cargar la votación.") : reply(data);
}
const schema = z.discriminatedUnion("operation", [
  z.object({
    operation: z.literal("vote"),
    target: z.enum(Object.values(figures).flat()),
  }),
  z.object({
    operation: z.enum(["approve", "remove"]),
    target: z.string().uuid(),
  }),
  z.object({ operation: z.literal("pending"), target: z.literal("") }),
  z.object({
    operation: z.literal("published"),
    target: z.union([z.literal(""), z.string().datetime({ offset: true })]),
  }),
]);
export async function POST(request: Request) {
  if (!sameSite(request)) return problem(403, "Origen no permitido.");
  const user = await organizer();
  if (!user) return problem(401, "Inicia sesión para participar.");
  const place = new URL(request.url).searchParams.get("stop");
  let args: { operation: string; target: string; payload?: string };
  if (place) {
    if (
      !Object.hasOwn(figures, place) ||
      request.headers.get("content-type") !== "image/jpeg" ||
      request.headers.get("x-photo-consent") !== "yes" ||
      !(Number(request.headers.get("content-length")) <= 3500000)
    )
      return problem(400, "Foto inválida.");
    try {
      const image = sharp(await request.arrayBuffer(), {
        limitInputPixels: 30000000,
      });
      if ((await image.metadata()).format !== "jpeg") throw Error();
      const payload = (
        await image
          .rotate()
          .resize(800, 800, { fit: "inside", withoutEnlargement: true })
          .jpeg({ quality: 72 })
          .toBuffer()
      ).toString("base64");
      if (payload.length > 200000) throw Error();
      args = { operation: "photo", target: place, payload };
    } catch {
      return problem(422, "Prueba con una foto JPG más pequeña.");
    }
  } else {
    const input = await readInput(request, schema);
    if (input instanceof Response) return input;
    args = input;
  }
  const { data, error } = await user.db.rpc("monigote_action", args);
  if (error)
    return error.code === "23505"
      ? problem(409, "Ya enviaste una foto para esta parada.")
      : problem(503, "No se pudo completar la solicitud.");
  return reply(data);
}
