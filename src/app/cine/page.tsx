import { movieKey } from "@/lib/city/movie-identity";
import { permanentRedirect } from "next/navigation";
import { cinema } from "@/lib/city/data";
import { withQuery, type Query } from "@/lib/urls";
import { Cartelera } from "./Cartelera";

export { listingMeta as metadata } from "./metadata";
export default async function Cine({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const [shows, filters] = await Promise.all([cinema(), searchParams]);
  const key =
    typeof filters.pelicula === "string" ? movieKey(filters.pelicula) : "";
  const film =
    key &&
    shows.find(
      (s) =>
        movieKey(s.title) === key ||
        (s.sourceTitle && movieKey(s.sourceTitle) === key),
    );
  if (film && film.publicPath)
    permanentRedirect(withQuery(film.publicPath, filters, "pelicula"));
  return <Cartelera shows={shows} filters={filters} />;
}
