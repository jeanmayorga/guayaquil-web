import { domain } from "@/lib/urls";
import {
  monigotesPath,
  monigotesStops,
  stopPath,
  type Stop,
} from "@/lib/city/monigotes";

export const guideName = "Ruta de los Monigotes Gigantes 2026 en Guayaquil";

function place(stop: Stop) {
  return {
    "@type": "Place",
    name: stop.name,
    url: domain + stopPath(stop),
    address: {
      "@type": "PostalAddress",
      streetAddress: stop.address,
      addressLocality: "Guayaquil",
      addressCountry: "EC",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: stop.point[0],
      longitude: stop.point[1],
    },
    image: stop.photos
      ?.filter((photo) => !photo.workshop)
      .map((photo) => photo.src),
  };
}

export function guideGraph(stop?: Stop) {
  const trail = [
    ["Guayaquil", "/"],
    [guideName, monigotesPath],
  ];
  if (stop) trail.push([stop.name, stopPath(stop)]);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: trail.map(([name, path], i) => ({
          "@type": "ListItem",
          position: i + 1,
          name,
          item: domain + path,
        })),
      },
      stop
        ? place(stop)
        : {
            "@type": "ItemList",
            name: guideName,
            url: domain + monigotesPath,
            numberOfItems: monigotesStops.length,
            itemListElement: monigotesStops.map((s, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: place(s),
            })),
          },
    ],
  };
}

// Referencias de la ruta publicada. Las distancias se calculan por separado.
export const notes: Record<string, string> = {
  encebollado:
    "Esta es la primera parada del recorrido completo. La Décima también se conoce como Santa Elena. Desde Ayacucho puedes seguir hacia la 15 y subir hasta Alcedo para ver a Avatar.",
  avatar:
    "En la esquina de Alcedo y Augusto Dillon, conocida como la 15, se reúnen los tres personajes. Para seguir hacia Jorgito, busca Pedro Pablo Gómez y continúa hasta la 16.",
  jorgito:
    "Busca el cruce de Pedro Pablo Gómez con Balzar, la calle 16. Siguiendo por la misma calle hacia Ayacucho llegas a las figuras de Toy Story y al inicio del recorrido corto.",
  "toy-story":
    "Aquí empieza la ruta corta de seis paradas. En la calle 16, también llamada Balzar, puedes continuar por Huancavilca hacia Street Fighter y después buscar a Roblox.",
  "street-fighter":
    "Esta esquina queda entre la parada de Toy Story en Ayacucho y la cuadra de Roblox. Las tres se pueden recorrer siguiendo la calle 16, también conocida como Balzar.",
  roblox:
    "Busca la figura a lo largo de esta cuadra de la 16. El punto del mapa marca la mitad del tramo. Al llegar a Capitán Nájera, busca al Coyote y el Correcaminos.",
  coyote:
    "En Capitán Nájera hay varias exhibiciones. El Coyote y Scary Movie están en la 16. Si buscas a Doctor Doom, sigue hacia la 15. El Castillo Koopa está en la 20.",
  rugrats:
    "Carlitos está en el tramo de Febres Cordero que conecta Balzar y Augusto Dillon. El mapa señala el centro de esa cuadra. Sigue hasta la 15 para continuar hacia Doctor Doom.",
  doom: "La figura de Avengers está en la esquina de Capitán Nájera y Augusto Dillon, la 15. Es el final del recorrido corto. Para seguir por la ruta completa, camina por la 15 hasta Medardo Ángel Silva.",
  gollum:
    "Busca las tres figuras en la cuadra entre Augusto Dillon y Balzar. El punto indica el centro del tramo. Desde aquí queda el último trayecto de la ruta completa hacia el Castillo Koopa.",
  koopa:
    "El castillo marca el extremo de la ruta completa en la calle 20, también conocida como Genaro Cucalón. Si empiezas aquí, puedes hacer el recorrido en sentido inverso hacia la 16.",
};
