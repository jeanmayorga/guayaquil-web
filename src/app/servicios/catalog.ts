import { type Service } from "@/lib/shop/services";
export const details = {
  poster: [
    "Una historia, una publicación y un QR que lleva a la ficha del evento.",
    "Diseñar afiche",
    "#ffe3a1",
    "#502512",
  ],
  weekly: [
    "Hasta cuatro funciones en una historia y un PDF con enlaces a las entradas.",
    "Armar cartelera",
    "#ceceff",
    "#19174c",
  ],
  menu: [
    "Edita platos y precios sin reimprimir tu QR. Recibe el pedido por WhatsApp.",
    "Crear menú",
    "#b9ecdc",
    "#043e37",
  ],
  profile: [
    "Reúne tus próximos eventos en un enlace y consulta visitas y clics.",
    "Crear mi página",
    "#e5d6ff",
    "#302252",
  ],
  booking: [
    "Define horarios y cupos por turno. Administra las reservas y los datos de tus clientes.",
    "Configurar reservas",
    "#ffb59d",
    "#471e21",
  ],
} satisfies Record<Service | "weekly", string[]>;
