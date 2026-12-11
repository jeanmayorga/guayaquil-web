export const pages = {
  hoy: {
    title: "Eventos de hoy en Guayaquil",
    intro:
      "Funciones y conciertos que todavía puedes disfrutar hoy. Los horarios corresponden a Ecuador continental.",
  },
  "fin-de-semana": {
    title: "Este fin de semana en Guayaquil",
    intro:
      "Encuentra una salida entre el viernes y el domingo en Guayaquil y sus alrededores.",
  },
  gratis: {
    title: "Planes gratis en Guayaquil",
    intro:
      "Eventos con al menos una entrada gratuita publicada y paseos por espacios públicos. Las actividades dentro de cada lugar pueden tener costo.",
  },
  conciertos: {
    title: "Conciertos en Guayaquil",
    intro:
      "Desde música en vivo en Las Peñas hasta giras internacionales. Compara fechas, escenarios y precios antes de elegir.",
  },
  lugares: {
    title: "Dónde ver eventos en Guayaquil",
    intro:
      "Explora teatros, salas y otros escenarios con programación vigente. Abre la ficha de cada función para ver la ubicación y cómo llegar.",
  },
};
export type Plan = keyof typeof pages;
