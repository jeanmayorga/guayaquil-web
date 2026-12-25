export const monigotesPath = "/planes/ruta-monigotes-gigantes-2026";
export const monigotesSources = {
  municipio:
    "https://guayaquil.gob.ec/figuras-cine-television-galeria-arte-popular-suroeste-guayaquil/",
  recorrido:
    "https://www.teleamazonas.com/actualidad/noticias/guayaquil/guayaquil-inaugura-ruta-monigotes-gigantes-19-figuras-suburbio-136565/",
};
export const monigotesStops = [
  {
    id: "doom",
    name: "Avengers: Doomsday (Doctor Doom)",
    address: "Capitán Nájera y calle 15",
  },
  {
    id: "avatar",
    name: "Avatar, Ghost Rider y WALL·E",
    address: "Alcedo y calle 15",
  },
  {
    id: "encebollado",
    name: "Encebollado Guayaco y Jurassic World",
    address: "Calle Décima y Ayacucho",
  },
  {
    id: "jorgito",
    name: "Jorgito el Guayaco",
    address: "Pedro Pablo Gómez y calle 16",
  },
  {
    id: "toy-story",
    name: "Yoshi, Toy Story 5 y Cocardo",
    address: "Ayacucho y calle 16",
  },
  {
    id: "street-fighter",
    name: "Street Fighter y Tasmania",
    address: "Huancavilca y calle 16",
  },
  {
    id: "gollum",
    name: "American Gothic, Orko y Gollum",
    address: "Medardo Ángel Silva entre calles 15 y 16",
  },
  {
    id: "coyote",
    name: "El Coyote y el Correcaminos, Scary Movie",
    address: "Capitán Nájera y calle 16",
  },
  {
    id: "rugrats",
    name: "Carlitos (Rugrats)",
    address: "Febres Cordero entre calles 15 y 16",
  },
  { id: "koopa", name: "Castillo Koopa", address: "Capitán Nájera y calle 20" },
  {
    id: "roblox",
    name: "Roblox",
    address: "Calle 16 entre Capitán Nájera y Medardo Ángel Silva",
  },
] as const;

export function monigotesStatus(day: string) {
  if (day < "2026-12-21") return "upcoming";
  if (day <= "2027-01-10") return "season";
  if (day <= "2027-01-16") return "verify";
  return "archive";
}

// Fechas locales; se retira el aviso de agenda al llegar al cierre más temprano publicado.
export function showMonigotes(now: string) {
  return monigotesStatus(now.slice(0, 10)) === "season";
}

export function monigotesMapUrl(address: string, embed = false) {
  const query = encodeURIComponent(address + ", Guayaquil, Ecuador");
  return embed
    ? "https://maps.google.com/maps?q=" + query + "&z=17&output=embed"
    : "https://www.google.com/maps/search/?api=1&query=" + query;
}
