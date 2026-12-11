export const EMAIL = "jpmayorga@outlook.com";
export function reportUrl(name: string, url: string) {
  const subject = "Corrección de evento · " + name.replace(/[\r\n]/g, " ");
  const body = [
    "Quiero reportar un dato de esta ficha",
    url,
    "",
    "Función o localidad afectada",
    "",
    "Dato que se debe corregir",
    "",
    "Enlace de respaldo, si está disponible",
    "",
  ].join("\r\n");
  return (
    "mailto:" +
    EMAIL +
    "?subject=" +
    encodeURIComponent(subject) +
    "&body=" +
    encodeURIComponent(body)
  );
}
