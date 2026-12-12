import Link from "next/link";
import { Clapperboard } from "lucide-react";
import { cinema, movieIdeas } from "@/lib/city/data";
import { theatres } from "@/lib/city/cinema";
import { localNow } from "../events/calendar";
import { slugify } from "@/lib/utils";
import { CityNav } from "../descubrir/CityNav";
export const metadata = {
  title: "Cartelera de cine en Guayaquil",
  alternates: { canonical: "/cine" },
};
export default async function Cine({
  searchParams,
}: {
  searchParams: Promise<{ sala?: string; q?: string; desde?: string }>;
}) {
  const [shows, filters] = await Promise.all([cinema(), searchParams]);
  const now = localNow(),
    sala = typeof filters.sala === "string" ? filters.sala : "",
    query = typeof filters.q === "string" ? filters.q : "",
    desde = typeof filters.desde === "string" ? filters.desde : "";
  const movies = new Map<string, Map<string, ReturnType<typeof movieIdeas>>>();
  for (const film of movieIdeas(shows, now)) {
    if (
      (sala && sala !== film.zone) ||
      !slugify(film.name).includes(slugify(query)) ||
      film.start!.slice(11, 16) < desde
    )
      continue;
    if (!movies.has(film.name)) movies.set(film.name, new Map());
    const groups = movies.get(film.name)!;
    if (!groups.has(film.info)) groups.set(film.info, []);
    groups.get(film.info)!.push(film);
  }
  return (
    <div className="wrap pt-6">
      <CityNav current="cine" />
      <section className="flex items-center justify-between rounded-3xl bg-[#0b3441] px-6 py-9 text-white sm:p-10">
        <div>
          <p className="eyebrow mb-3 text-[#ffdb96]">
            Multicines · {now.slice(0, 10).split("-").reverse().join("/")}
          </p>
          <h1 className="page-title">Hoy en el cine</h1>
          <p className="mt-3">
            Elige una hora para agregar la función a tu ruta.
          </p>
        </div>
        <Clapperboard
          size={90}
          className="hidden -rotate-12 text-[#ffdb96] sm:block"
        />
      </section>
      <form className="my-5 grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
        <input
          className="field-input min-w-0 max-lg:col-span-2"
          name="q"
          placeholder="Busca una película"
          aria-label="Película"
          defaultValue={query}
          maxLength={120}
        />
        <select
          name="sala"
          aria-label="Complejo"
          className="field-input min-w-0 max-sm:col-span-2"
          defaultValue={sala}
        >
          <option value="">Todos los cines</option>
          {Object.keys(theatres).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <label className="flex min-w-0 items-center gap-2 text-sm font-bold max-sm:col-span-2">
          Desde
          <input
            type="time"
            name="desde"
            className="field-input"
            defaultValue={desde}
          />
        </label>
        <button className="pill max-lg:col-span-2">Buscar</button>
      </form>
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <b>{movies.size} películas</b>
        <Link href="/cine" className="link-more">
          Ver todas
        </Link>
      </div>
      {!movies.size && (
        <p className="paper mb-5 p-6">
          No tenemos funciones próximas confirmadas para esta selección.
          Consulta la cartelera de la cadena.
        </p>
      )}
      <div className="mb-6 flex flex-wrap gap-4 text-sm">
        <a
          className="link-more"
          href="https://www.multicines.com.ec/?cityId=12"
        >
          Horarios y compra en Multicines ↗
        </a>
        <a className="link-more" href="https://www.supercines.com/">
          Consultar Supercines ↗
        </a>
      </div>
      <div className="grid items-start gap-5 md:grid-cols-2">
        {Array.from(movies, ([name, groups]) => (
          <article key={name} className="paper p-5 sm:p-7">
            <h2 className="mb-5 text-2xl capitalize">
              {name.toLocaleLowerCase("es")}
            </h2>
            {[...groups].map(([group, rows]) => (
              <div
                key={group}
                className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3"
              >
                <p className="text-sm font-bold">{group}</p>
                <div className="flex flex-wrap gap-2">
                  {rows.map((row) => (
                    <Link
                      key={row.id}
                      prefetch={false}
                      className="chip"
                      href={"/armar-plan?idea=" + row.id}
                      aria-label={
                        name + " · " + group + " · " + row.start!.slice(11, 16)
                      }
                    >
                      {row.start!.slice(11, 16)}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </article>
        ))}
      </div>
      <p className="mt-6 text-sm">
        Horarios locales de Multicines Ecuador. Confirma sala, idioma,
        clasificación y disponibilidad con la cadena antes de salir.
      </p>
    </div>
  );
}
