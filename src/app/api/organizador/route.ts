import { includeEventPaths } from "@/app/events/services";
import { after } from "next/server";
import { refreshAgenda } from "@/app/events/revalidate";
import { safeLink } from "@/app/events/sanitize";
import {
  mutation,
  validationMessage,
  type OwnedEvent,
} from "@/lib/organizer/event";
import { organizer, problem, reply, sameSite } from "@/lib/organizer/session";
import { removeDiscarded } from "@/lib/organizer/storage";
import { slugify } from "@/lib/utils";

export async function GET() {
  const session = await organizer();
  if (!session) return reply({ email: null });
  const { data, error } = await session.db.rpc("my_events");
  if (error)
    return problem(503, "No se pudieron cargar tus eventos. Intenta de nuevo.");
  after(() =>
    removeDiscarded(session.db, session.token).catch(() =>
      console.error("Hay afiches pendientes de eliminar"),
    ),
  );
  return reply({
    email: session.email,
    events: await includeEventPaths(session.db, data),
  });
}

export async function POST(request: Request) {
  if (!sameSite(request)) return problem(403, "Origen no permitido.");
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    !Number(request.headers.get("content-length")) ||
    Number(request.headers.get("content-length")) > 32000
  )
    return problem(400, "Solicitud inválida.");
  const session = await organizer();
  if (!session)
    return problem(401, "La sesión terminó. Vuelve a entrar para guardar.");
  const parsed = mutation.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return problem(
      422,
      "Revisa el nombre, los horarios y el precio. Usa texto sin etiquetas HTML.",
    );
  const input = parsed.data;
  if (input.action === "publish") {
    const check = await session.db.rpc("city_member", {
      input: { action: "mine" },
    });
    if (check.error)
      return problem(
        503,
        "La revisión editorial aún no está disponible. Guarda tu borrador.",
      );
    if (!check.data?.verified)
      return problem(
        403,
        "Confirma tu correo en Mi cuenta antes de enviar el evento. Puedes guardar el borrador.",
      );
  }
  const editing = input.action !== "unpublish";
  if (editing) {
    const message = validationMessage(input.fields, input.action === "publish");
    if (message) return problem(422, message);
    if (input.fields.url) {
      const url = safeLink(input.fields.url);
      if (!url)
        return problem(
          422,
          "Usa un enlace HTTPS de una de las boleterías admitidas o deja el campo vacío.",
        );
      input.fields.url = url;
    }
  }
  const { data, error } = await session.db.rpc("save_my_event", {
    event_key: input.id,
    expected_version: input.version,
    operation: input.action,
    content: editing ? input.fields : null,
    photos: editing ? input.images : null,
    slug_base: editing
      ? slugify(input.fields.name).slice(0, 72) || "evento"
      : null,
  });
  if (error) {
    if (error.code === "PT403")
      return problem(
        403,
        "Confirma tu correo en Mi cuenta antes de enviar el evento. Puedes guardar el borrador.",
      );
    if (error.code === "PT409")
      return problem(
        409,
        "Este evento cambió en otra pestaña. Recarga antes de editarlo.",
      );
    if (error.code === "PT404")
      return problem(404, "No encontramos ese evento en tu cuenta.");
    if (error.code === "PT422")
      return problem(422, "Revisa las imágenes o vuelve a subirlas.");
    if (error.code === "PT429")
      return problem(
        429,
        "Alcanzaste el límite de eventos. Intenta en una hora.",
      );
    return problem(503, "No se pudo guardar el evento. Intenta de nuevo.");
  }
  const event = data as OwnedEvent;
  if (input.action !== "draft") refreshAgenda(event.slug);
  const cleanupPending = await removeDiscarded(session.db, session.token).then(
    () => false,
    () => true,
  );
  return reply({ event, cleanupPending });
}
