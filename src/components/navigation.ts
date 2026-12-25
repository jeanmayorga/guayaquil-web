import {
  BadgePercent,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  CalendarRange,
  Clapperboard,
  Compass,
  Heart,
  LocateFixed,
  LogIn,
  MailOpen,
  Map,
  Megaphone,
  Music2,
  PanelsTopLeft,
  Plus,
  Popcorn,
  ScanLine,
  ShoppingBag,
  Store,
  Sun,
  Tag,
  Target,
  Ticket,
  Trophy,
  UserRound,
  Utensils,
  type LucideIcon,
} from "lucide-react";

export type Destination = {
  href: string;
  label: string;
  icon: LucideIcon;
  hint?: string;
  heading?: string;
};

const today = { href: "/planes/hoy", label: "Eventos de hoy", icon: Sun };
const weekend = {
  href: "/planes/fin-de-semana",
  label: "Fin de semana",
  icon: CalendarRange,
};
const free = { href: "/planes/gratis", label: "Eventos gratis", icon: Ticket };
const nearby = {
  href: "/hoy?ver=cerca",
  label: "Cerca de mí",
  icon: LocateFixed,
};
const dinner = {
  href: "/hoy",
  label: "Cena y cine",
  icon: Popcorn,
  hint: "Según tu hora y presupuesto",
};

export const shortcuts = [
  today,
  weekend,
  { ...free, label: "Gratis" },
  nearby,
  dinner,
];

export const discover: Destination[] = [
  { href: "/descubrir", label: "Explorar todos los planes", icon: Compass },
  nearby,
  { href: "/barrios", label: "Mi barrio", icon: Map },
  { href: "/comer", label: "Dónde comer", icon: Utensils },
  dinner,
  { href: "/hoy?ver=promos", label: "Promos de hoy", icon: BadgePercent },
  { href: "/armar-plan", label: "Armar una ruta", icon: Map },
  { href: "/sobre-guayaquil", label: "Guía de Guayaquil", icon: BookOpen },
];

export const events: Destination[] = [
  { href: "/eventos", label: "Todos los eventos", icon: CalendarDays },
  today,
  weekend,
  free,
  { href: "/planes/conciertos", label: "Conciertos", icon: Music2 },
  { href: "/futbol", label: "Fútbol", icon: Trophy },
];

export const tickets: Destination[] = [
  { href: "/tickets", label: "Comprar tickets", icon: Ticket },
  { href: "/tickets/vender", label: "Vender mis tickets", icon: Tag },
];

export const account: Destination[] = [
  { href: "/login", label: "Iniciar sesión", icon: LogIn },
  { href: "/publicar", label: "Mis eventos", icon: CalendarCheck },
  {
    href: "/espacios#pedidos",
    label: "Mis compras e invitados",
    icon: ShoppingBag,
  },
  {
    href: "/negocios/cartelera#pedidos",
    label: "Mis carteleras",
    icon: PanelsTopLeft,
  },
  { href: "/negocios#solicitudes", label: "Mis anuncios", icon: Megaphone },
];

export const publish: Destination[] = [
  {
    heading: "Eventos e invitaciones",
    href: "/publicar",
    label: "Publicar mi evento",
    hint: "Aparece en la agenda de la ciudad",
    icon: CalendarPlus,
  },
  {
    href: "/invitaciones",
    label: "Crear una invitación",
    hint: "Confirmaciones y pases QR",
    icon: MailOpen,
  },
  {
    heading: "Para negocios y organizadores",
    href: "/negocios#editor",
    label: "Registrar mi local",
    icon: Store,
  },
  {
    href: "/publicidad",
    label: "Anúnciate aquí",
    hint: "$100 por 30 días · IVA incluido",
    icon: Megaphone,
  },
  { href: "/espacios", label: "Destacar mi evento o local", icon: Target },
  {
    href: "/servicios",
    label: "Servicios para negocios",
    hint: "Afiches, carteleras, menús QR, perfiles y reservas",
    icon: ScanLine,
  },
];

type Menu = {
  id: string;
  label: string;
  icon: LucideIcon;
} & ({ links: Destination[]; href?: never } | { href: string; links?: never });

export const navigation: Menu[] = [
  { id: "descubrir", label: "Descubrir", icon: Compass, links: discover },
  { id: "eventos", label: "Eventos", icon: CalendarDays, links: events },
  { id: "cine", label: "Cine", icon: Clapperboard, href: "/cine" },
  { id: "tickets", label: "Tickets", icon: Ticket, links: tickets },
  { id: "planes", label: "Mis planes", icon: Heart, href: "/mis-planes" },
  { id: "cuenta", label: "Cuenta", icon: UserRound, links: account },
  { id: "publicar", label: "Publicar", icon: Plus, links: publish },
];
