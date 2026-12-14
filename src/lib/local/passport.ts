import { routeLabels } from "./sponsors";
import { food } from "./food";
type Visit = {
  id: string;
  place: string;
  address: string;
  task: string;
  source: string;
};
type Route = { id: string; name: string; badge: string; stops: Visit[] };
const culture = "https://turismo.guayaquil.gob.ec/es/experiencias/cultura",
  museums =
    "https://guayaquil.gob.ec/descubre-cultura-historia-guayaquil-caminando-museos/";
function stop(
  id: string,
  place: string,
  address: string,
  task: string,
  source: string,
): Visit {
  return { id, place, address, task, source };
}
export const routes: Route[] = [
  {
    id: "historia",
    name: routeLabels.historia,
    badge: "Cronista del Puerto",
    stops: [
      stop(
        "torre",
        "Torre Morisca",
        "Torre Morisca, Malecón Simón Bolívar",
        "Encuentra el reloj y observa los arcos de la torre.",
        culture,
      ),
      stop(
        "rotonda",
        "Hemiciclo de La Rotonda",
        "Hemiciclo de La Rotonda",
        "Busca a Bolívar y a San Martín de cara al malecón.",
        culture,
      ),
      stop(
        "penas",
        "Las Peñas",
        "Numa Pompilio Llona, Las Peñas",
        "Elige tu balcón favorito entre las casas de madera.",
        "/barrios/las-penas",
      ),
      stop(
        "puerto",
        "Puerto Santa Ana",
        "Paseo de Puerto Santa Ana",
        "Mira el río desde el paseo y ubica la otra orilla.",
        "/sobre-guayaquil/puerto-santa-ana",
      ),
      stop(
        "cristal",
        "Palacio de Cristal",
        "Palacio de Cristal, Malecón 2000",
        "Observa la estructura del antiguo mercado desde el paseo.",
        "/sobre-guayaquil/malecon-2000",
      ),
    ],
  },
  {
    id: "huecas",
    name: routeLabels.huecas,
    badge: "Catador de huecas",
    stops: food.map((f) =>
      stop(
        "sabor-" + f.id,
        f.name,
        f.address,
        "Pregunta por " +
          f.dish.toLowerCase() +
          " y descubre cómo lo preparan.",
        f.source,
      ),
    ),
  },
  {
    id: "museos",
    name: routeLabels.museos,
    badge: "Guía cultural",
    stops: [
      stop(
        "municipal",
        "Museo Municipal",
        "Museo Municipal, Sucre y Pedro Carbo",
        "Elige una pieza que cuente la historia de la ciudad.",
        museums,
      ),
      stop(
        "cacao",
        "Museo Nacional del Cacao",
        "Panamá e Imbabura",
        "Sigue el recorrido de la pepa de oro.",
        museums,
      ),
      stop(
        "maac",
        "MAAC",
        "Museo Antropológico y de Arte Contemporáneo",
        "Encuentra dos objetos de épocas distintas y compara sus materiales.",
        culture,
      ),
      stop(
        "bombero",
        "Museo del Bombero Ecuatoriano",
        "Museo del Bombero Ecuatoriano",
        "Busca un vehículo histórico en la colección.",
        museums,
      ),
      stop(
        "jj",
        "Museo de la Música Popular Julio Jaramillo",
        "Edificio Astillero 1, Puerto Santa Ana",
        "Anota el nombre de una canción que quieras escuchar después.",
        museums,
      ),
    ],
  },
  {
    id: "parques",
    name: routeLabels.parques,
    badge: "Explorador verde",
    stops: [
      stop(
        "iguanas",
        "Parque Seminario",
        "Parque Seminario, frente a la Catedral",
        "Observa las iguanas desde los senderos.",
        "/sobre-guayaquil/parque-seminario-iguanas",
      ),
      stop(
        "centenario",
        "Parque Centenario",
        "Parque Centenario, avenida 9 de Octubre",
        "Busca la Columna de los Próceres.",
        culture,
      ),
      stop(
        "urdesa",
        "Parque Ecológico de Urdesa",
        "Parque Luis Noboa Ycaza, Urdesa",
        "Identifica un ave cerca del estero.",
        "https://guayaquil.gob.ec/voluntarios-participaron-jornada-limpieza-parque-ecologico-urdesa-luis-noboa-ycaza/",
      ),
      stop(
        "alborada",
        "Parque de La Alborada",
        "Parque de La Alborada, etapa 14",
        "Encuentra la rayuela del barrio.",
        "/barrios/alborada",
      ),
      stop(
        "samanes",
        "Parque Samanes",
        "Parque Samanes",
        "Recorre un tramo de los senderos y ubica una cancha.",
        "https://guayaquil.gob.ec/parque-samanes-espacio-renovado-encuentro-recreacion-guayaquilenos/",
      ),
    ],
  },
  {
    id: "arte",
    name: routeLabels.arte,
    badge: "Mirada de artista",
    stops: [
      stop(
        "guayarte",
        "Plaza Guayarte",
        "Plaza Guayarte, Urdesa",
        "Fíjate en los detalles de un mural y busca su firma.",
        "https://guayaquil.gob.ec/murales-guayarte/",
      ),
      stop(
        "panama",
        "Mural de la calle Panamá",
        "Panamá y Luzárraga",
        "Busca el mensaje de la obra contra la violencia de género.",
        "https://guayaquil.gob.ec/nuevo-mural-calle-panama-despierta-conciencia-sobre-violencia-genero/",
      ),
      stop(
        "cangrejero",
        "El Cangrejero",
        "Panamá y Loja",
        "Reconoce el oficio que representa esta escultura.",
        "https://guayaquil.gob.ec/fundacion-guayaquil-siglo-xxi-restauro-escultura-cangrejero/",
      ),
      stop(
        "faro",
        "Faro del cerro Santa Ana",
        "Faro Mirador del Cerro Santa Ana",
        "Busca las referencias al mar y al río en el mural del faro.",
        "https://guayaquil.gob.ec/faro-cerro-santa-ana-convierte-lienzo-celebra-esencia-maritima-cultural/",
      ),
    ],
  },
  {
    id: "mercados",
    name: routeLabels.mercados,
    badge: "Vecino de mercado",
    stops: [
      stop(
        "flores",
        "Mercado Municipal de las Flores",
        "Machala y Piedrahíta",
        "Aprende el nombre de una flor que no conocías.",
        "https://guayaquil.gob.ec/mercado-de-flores-convierte-lugar-ideal-para-comprar-flores-amarillas/",
      ),
      stop(
        "machala",
        "Mercado Artesanal Machala",
        "Mercado Artesanal Machala",
        "Pregunta por los materiales de una artesanía.",
        "https://guayaquil.gob.ec/mercado-machala-ferias-emprendimientos-oferta-comercial/",
      ),
      stop(
        "portete",
        "Mercado de Portete",
        "Calle 40 y Portete",
        "Busca un puesto de cocina costeña y pregunta por el pescado del día.",
        "https://guayaquil.gob.ec/guayaquil-saborea-mercados-tradicion-sazon-cultura-cada-plato/",
      ),
    ],
  },
];
export const stopIds = routes.flatMap((r) => r.stops.map((s) => s.id));
export function readMarks(raw: string | null): string[] {
  try {
    const parsed: unknown = JSON.parse(raw || "[]");
    return Array.isArray(parsed)
      ? stopIds.filter((id) => parsed.includes(id))
      : [];
  } catch {
    return [];
  }
}
export function toggleMark(visited: string[], id: string) {
  if (!stopIds.includes(id)) return visited;
  return visited.includes(id)
    ? visited.filter((x) => x !== id)
    : [...visited, id];
}
