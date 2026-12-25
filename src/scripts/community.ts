import { writer } from "./writer";
import { localNow } from "../app/events/calendar";

// Selección editorial. Revalidar fecha, punto de encuentro y tarifa en la fuente antes de publicar.
const city =
  "https://guayaquil.gob.ec/guayaquil-agenda-navidena-gratuita-desfiles-conciertos-ferias/";
const race =
  "https://runningecuador.com/carreras/the_last_of_the_year_sexta_edicion_2026/";
const museum =
  "https://guayaquil.gob.ec/museo-cacao-celebraciones-navidenas-talleres-familiares-agenda-cultural/";
const entries = [
  [
    "municipio-cacao-coro-2026",
    "Coro del Instituto Coello en el Museo Nacional del Cacao",
    "2026-12-19T14:00:00",
    "Museo Nacional del Cacao, Panamá e Imbabura, Guayaquil",
    "Concierto navideño en el museo. Consulta los cupos y las condiciones con el recinto.",
  ],
  ...["15", "16"].map((h) => [
    "municipio-cacao-chocolatada-" + h + "-2026",
    "Chocolatada navideña en el Museo Nacional del Cacao",
    "2026-12-20T" + h + ":00:00",
    "Museo Nacional del Cacao, Panamá e Imbabura, Guayaquil",
    "Encuentro navideño en el museo. Confirma el aforo y los requisitos de participación.",
  ]),
  [
    "municipio-desfile-guasmo-2026",
    "Desfile Guayaquil Magia Navideña en el Guasmo",
    "2026-12-12T17:00:00",
    "Av. Abdón Calderón y Cacique Tomalá, Guasmo, Guayaquil",
    "Desfile comunitario de Navidad. El punto anunciado está en el cruce de la avenida Abdón Calderón con la calle Cacique Tomalá.",
  ],
  [
    "municipio-arbol-playita-2026",
    "Encendido del árbol de Navidad en la Playita",
    "2026-12-13T18:00:00",
    "Playita del Guasmo, Guayaquil",
    "La Playita del Guasmo enciende su árbol al mismo tiempo que el sector de la 38 y la G. Puedes asistir a cualquiera de los dos puntos.",
  ],
  [
    "municipio-arbol-38-2026",
    "Encendido del árbol de Navidad en la 38 y la G",
    "2026-12-13T18:00:00",
    "Calle 38 y la G, Guayaquil",
    "Encuentro navideño en el suroeste. El encendido se realizará en simultáneo con el de la Playita del Guasmo.",
  ],
  [
    "municipio-desfile-malecon-2026",
    "Desfile Guayaquil Magia Navideña en el Malecón",
    "2026-12-20T16:00:00",
    "Av. Loja y Malecón, Guayaquil",
    "El recorrido de este desfile comunitario parte de la avenida Loja en el Malecón y continúa hasta la calle República de Guayaquil.",
  ],
  [
    "running-last-of-the-year-2026",
    "Carrera The Last of the Year · Sexta edición",
    "2026-12-20T08:00:00",
    "Estadio Christian Benítez, Parque Samanes, Guayaquil",
    "Cierre de año en el parque Samanes con distancias de 1, 2, 5 y 10 km. Revisa las categorías, los cupos y la entrega de kits antes de inscribirte.",
  ],
];
const rows = entries
  .filter(([, , start]) => start.slice(0, 10) >= localNow().slice(0, 10))
  .map(([slug, name, start_at, location_name, description]) => {
    const cacao = slug.startsWith("municipio-cacao-");
    const run = slug.startsWith("running-");
    const date = start_at.slice(0, 10),
      time = start_at.slice(11);
    return {
      slug,
      name,
      source_id: slug,
      location_name,
      description,
      information: null,
      url: cacao ? museum : run ? race : city,
      cover_image: cacao
        ? "/guia/calle-panama.jpg"
        : run
          ? "/carrera.svg"
          : slug.includes("arbol")
            ? "/encendido-navidad.webp"
            : "/desfile.svg",
      start_at,
      end_at: start_at,
      start_date: date,
      end_date: date,
      start_time: time,
      end_time: time,
      last_updated: new Date().toISOString(),
      sale_status: "unknown",
      tickets: cacao
        ? null
        : [
            {
              title: run ? "Running Ecuador" : "Municipio de Guayaquil",
              name: run ? "Inscripción" : "Acceso libre",
              price: run ? 25 : 0,
              description: run ? "IVA incluido. Sujeto a cupos." : "",
            },
          ],
    };
  });
if (process.argv.includes("--dry-run"))
  console.table(rows.map((r) => [r.slug, r.start_at, r.tickets?.[0]?.price]));
else if (rows.length) {
  const { error } = await writer
    .from("events")
    .upsert(rows, { onConflict: "slug" });
  if (error) throw error;
  console.log("Actividades actualizadas", rows.length);
}
