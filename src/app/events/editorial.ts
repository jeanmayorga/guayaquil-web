// Resúmenes breves contrastados con la programación de cada fuente.
export const summaries: Record<string, string> = {
  "m2g-dapawnenvivogye":
    "Da Pawn presenta su disco V en vivo en el Teatro Fedenador. Las localidades se distribuyen entre box, VIP y balcón.",
  "omt-pura-salsa":
    "Rey Ruiz y Luis Enrique comparten escenario en Arena Park, en la vía a Samborondón. El ingreso se abre a las 18h30.",
  "m2g-bienvenidosabelengye":
    "Vulá presenta Bienvenidos a Belén en el auditorio del centro comercial Alhambra. Elige el día y la hora para ver las entradas de cada función.",
  "exito-el-cascanueses-y-el-rey-de-los-ratones-guayaquil":
    "La historia navideña de El Cascanueces y el Rey de los Ratones llega al Teatro Fedenador en una función de diciembre.",
  "m2g-ensusalsafindeano2026":
    "Monowave presenta una fiesta de Año Nuevo en Sociedad Anónima. Empieza en la madrugada del 1 de enero. Se exige documento de identidad.",
  "omt-neurodesarrollo-360":
    "Congreso sobre neurodesarrollo en el auditorio Alhambra. La jornada reúne ponencias de profesionales de salud y educación.",
  "exito-el-mundial-del-vallenato-gye-2027":
    "El Mundial del Vallenato reúne a los seguidores del género en el Coliseo Voltaire Paladines Polo. La función de Guayaquil está anunciada para febrero.",
  "smart-tierra-de-gracia":
    "La organización anunció la reprogramación de Tierra de Gracia. Consulta el comunicado antes de desplazarte al Teatro Centro Cívico.",
  "smart-maravillosamente-hecha-la-conferencia":
    "Maravillosamente Hecha se presenta en formato de conferencia en el Centro Cristiano de Guayaquil.",
  "m2g-thashoutsgye":
    "The Shouts se presenta en el Teatro Centro de Arte. El recinto ofrece localidades en box, VIP y preferencia.",
  "bp-nsqk-2027-guayaquil":
    "La parada guayaquileña de Mosca World Tour de NSQK será en el Coliseo Voltaire Paladines Polo. BuenPlan publica los valores de cada localidad antes de IVA.",
};
export const practical: Record<
  string,
  { doors?: string; age?: string; access?: string; parking?: string }
> = {
  "omt-pura-salsa": { doors: "18h30" },
  "omt-neurodesarrollo-360": { doors: "08h30" },
  "m2g-ensusalsafindeano2026": { age: "Mayores de 18 años con identificación" },
};

export function practicalLine(text: string, pattern: RegExp) {
  return text
    .replace(/<[^>]+>/g, "\n")
    .split(/[\n.!?]/)
    .map((s) => s.trim().replace(/\s+/g, " "))
    .find((s) => s.length < 135 && pattern.test(s));
}
