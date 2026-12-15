import { permanentRedirect } from "next/navigation";
import { cinema } from "@/lib/city/data";
import { withQuery, type Query } from "@/lib/urls";
import { Cartelera } from "./Cartelera";

export const metadata = {
  title: "Cartelera de cine en Guayaquil",
  alternates: { canonical: "/cine" },
};
export default async function Cine({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const [shows, filters] = await Promise.all([cinema(), searchParams]);
  const film = shows.find((s) => s.title === filters.pelicula);
  if (film?.publicPath)
    permanentRedirect(withQuery(film.publicPath, filters, "pelicula"));
  return <Cartelera shows={shows} filters={filters} />;
}
