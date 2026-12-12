import { z } from "zod";
import { clubFor, stadiumFor } from "@/app/futbol/clubs";

// El carrusel oficial de LigaPro publica fechas y horas de Ecuador continental.
const endpoint = "https://ligapro.ec/informacion/fixtures/dataPartidos.php";
const team = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[\p{L}\p{M}\d .&'’-]+$/u);
const score = z.number().int().nonnegative().nullish().catch(null);
const game = z.object({
  idPartido: z.string().regex(/^[a-z0-9]{1,64}$/i),
  estadoComet: z.string().min(1),
  fechaPartido: z.string().nullish(),
  horaPartido: z.string().nullish(),
  clubLocal: z.object({ razonSocialLocal: team, scoreLocal: score }),
  clubVisitante: z.object({
    razonSocialVisitante: team,
    scoreVisitante: score,
  }),
  estadio: z.object({ estadio: z.string().nullish() }).nullish(),
});
const feed = z.object({
  result: z.array(z.object({ partidos: z.array(game) })).min(1),
});
function teamName(name: string) {
  return (
    clubFor(name)?.team ??
    name
      .replace(/^(?:CSD|CD|SD) /, "")
      .replace(/ SC$/, "")
      .replace("Liga Deportiva Universitaria de Quito", "Liga de Quito")
      .replace("Universidad Católica del Ecuador", "Universidad Católica")
  );
}

export function parseSchedule(data: unknown) {
  const games = feed.parse(data).result.flatMap((round) => round.partidos);
  if (
    !games.length ||
    new Set(games.map((g) => g.idPartido)).size !== games.length
  )
    throw Error("Calendario de LigaPro vacío o con identificadores repetidos");
  return games.map((g) => {
    const date = g.fechaPartido,
      time = g.horaPartido;
    const start =
      date &&
      time &&
      z.iso.date().safeParse(date).success &&
      /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time) &&
      !time.startsWith("00:00")
        ? date + "T" + time.slice(0, 5) + ":00"
        : null;
    const home = teamName(g.clubLocal.razonSocialLocal);
    const away = teamName(g.clubVisitante.razonSocialVisitante);
    return {
      slug: "ligapro-" + g.idPartido,
      status: g.estadoComet,
      start,
      home,
      away,
      homeScore: g.clubLocal.scoreLocal,
      awayScore: g.clubVisitante.scoreVisitante,
      venue: g.estadio?.estadio?.trim(),
      stadium: stadiumFor(g.estadio?.estadio ?? ""),
    };
  });
}
export type Match = ReturnType<typeof parseSchedule>[number];

export async function schedule(cached = false) {
  const res = await fetch(endpoint, {
    ...(cached ? { next: { revalidate: 3600 } } : { cache: "no-store" }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error("LigaPro HTTP " + res.status);
  return parseSchedule(await res.json());
}

export async function recentResults() {
  try {
    return (await schedule(true))
      .filter(
        (g) =>
          g.status === "Played" &&
          g.stadium &&
          g.start &&
          g.homeScore != null &&
          g.awayScore != null,
      )
      .sort((a, b) => b.start!.localeCompare(a.start!));
  } catch {
    // La agenda y las entradas se siguen leyendo de la última sincronización.
    console.warn("No se pudieron actualizar los resultados de LigaPro");
    return [];
  }
}
