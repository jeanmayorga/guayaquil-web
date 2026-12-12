import { maxBytes } from "@/lib/organizer/event";
import { preparePhoto } from "@/lib/organizer/photo";
import { organizer, problem, reply, sameSite } from "@/lib/organizer/session";
import { objectRequest } from "@/lib/organizer/storage";

export async function POST(request: Request) {
  if (!sameSite(request)) return problem(403, "Origen no permitido.");
  const length = Number(request.headers.get("content-length"));
  if (!length || length > maxBytes)
    return problem(413, "Cada imagen puede pesar hasta 4 MB.");
  const session = await organizer();
  if (!session)
    return problem(401, "Vuelve a iniciar sesión para subir fotos.");
  const image = await preparePhoto(new Uint8Array(await request.arrayBuffer()));
  if (!image)
    return problem(
      422,
      "Elige un JPG, PNG o WebP sin animación, de al menos 160 × 160 píxeles y hasta 25 megapíxeles.",
    );
  const { data, error } = await session.db.rpc("reserve_event_image");
  if (error?.code === "PT429")
    return problem(429, "Alcanzaste el límite de fotos. Intenta en una hora.");
  if (!error && data) {
    try {
      const response = await objectRequest(data, session.token, "PUT", image);
      if (response.ok) return reply({ name: data }, 201);
      console.error("No se pudo guardar el afiche en S3", response.status);
    } catch {
      console.error("Sin conexión con S3");
    }
  }
  return problem(503, "No se pudo guardar la imagen. Vuelve a intentarlo.");
}
