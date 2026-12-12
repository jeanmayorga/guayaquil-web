import { z } from "zod";

// Las fichas importadas ya tienen un campo de información pública. Conservar
// las indicaciones de la fuente y añadir el crédito en una línea separada.
export function withOrganizer(info: string | null, name: unknown) {
  const label =
    typeof name === "string" ? name.trim().replace(/\s+/g, " ") : "";
  if (
    !label ||
    label.length > 120 ||
    /[<>@]/.test(label) ||
    /^(?:evento|n\/a|null|undefined|por confirmar|sin definir|-)$/i.test(label)
  )
    return info;
  return ["Organiza " + label, info].filter(Boolean).join("\n");
}

const saleTime = z.iso.datetime({ offset: true });

// Meet2Go publica la fecha de venta en hora local. Las demás fuentes
// deben indicar la zona. Nunca tomar la fecha de alta o de rastreo.
export function saleStart(value: unknown, local = false) {
  if (typeof value !== "string") return undefined;
  const input =
    local && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(value)
      ? value + "-05:00"
      : value;
  return saleTime.safeParse(input).success && Number.isFinite(Date.parse(input))
    ? input
    : undefined;
}
