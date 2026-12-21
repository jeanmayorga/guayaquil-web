import { domain } from "@/lib/urls";
import { type CinemaPage, chainPath } from "@/lib/city/cinema-venues";
import { cinemaPoints } from "@/lib/city/locations";
export type FilmInfo = {
  name: string;
  path: string;
  poster?: string;
  synopsis?: string;
  minutes?: number;
  genre?: string;
  opening?: string;
};
export function cinemaGraph(
  path: string,
  name: string,
  films: FilmInfo[],
  single?: FilmInfo,
  page?: CinemaPage,
) {
  const crumbs = [
    ["Guayaquil", "/"],
    ["Cine en Guayaquil", "/cine"],
  ];
  const nodes: object[] = [];
  if (page?.venue) {
    crumbs.push([page.brand, chainPath(page.brand)]);
    const [latitude, longitude] = cinemaPoints[page.venue];
    nodes.push({
      "@type": "MovieTheater",
      name: page.name,
      url: domain + path,
      geo: { "@type": "GeoCoordinates", latitude, longitude },
    });
  }
  if (path !== "/cine") crumbs.push([name, path]);
  nodes.push({
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([label, url], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: label,
      item: domain + url,
    })),
  });
  if (single) {
    nodes.push({
      "@type": "Movie",
      name: single.name,
      url: domain + single.path,
      image: single.poster,
      description: single.synopsis,
      duration: single.minutes ? "PT" + single.minutes + "M" : undefined,
      genre: single.genre,
      releasedEvent: single.opening
        ? {
            "@type": "PublicationEvent",
            startDate: single.opening,
            location: { "@type": "Country", name: "Ecuador" },
          }
        : undefined,
    });
  } else if (films.length) {
    nodes.push({
      "@type": "ItemList",
      name,
      itemListElement: films.map((film, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: domain + film.path,
        name: film.name,
      })),
    });
  }
  return { "@context": "https://schema.org", "@graph": nodes };
}
export function Schema({ graph }: { graph: ReturnType<typeof cinemaGraph> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(graph).replace(/</g, "\\u003c"),
      }}
    />
  );
}
