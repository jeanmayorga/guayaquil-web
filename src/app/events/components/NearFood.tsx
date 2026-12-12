import { applyPins, cityData, approvedDining } from "@/lib/city/data";
import { directory, isOpen, label } from "@/lib/city/catalog";
import { activeDeal, closeFood } from "@/lib/city/dining";
import { shift } from "@/lib/city/today";
import { routeUrl } from "@/lib/city/route";
import { position } from "../venues";
import { venue } from "../discover";
import type { EventCard } from "../types";
export async function NearFood({
  card,
  start,
  now,
}: {
  card: EventCard;
  start: string;
  now: string;
}) {
  const { pins, businesses } = await cityData();
  const geo = position(applyPins([card], pins)[0]);
  const food = [...directory(), ...approvedDining({ businesses, pins })];
  const meal = shift(start, -85);
  const list = (geo ? closeFood(food, geo.point) : [])
    .map(({ place, km }) => ({
      place,
      km,
      open:
        meal >= now &&
        isOpen(place.hours, meal) &&
        isOpen(place.hours, shift(meal, 44)),
      known: place.hours?.some(Boolean),
    }))
    .filter((row) => row.open || !row.known)
    .sort((a, b) => Number(b.open) - Number(a.open) || a.km - b.km)
    .slice(0, 3);
  const map =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(
      "restaurantes cerca de " + venue(card) + ", Guayas, Ecuador",
    );
  return (
    <div className="mt-5 border-t pt-4">
      <h3 className="text-lg">Dónde comer cerca del evento</h3>
      {list.length > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          Distancias en línea recta desde el recinto. Confirma el horario y el
          trayecto antes de salir.
        </p>
      )}
      {list.map(({ place, km, open }) => (
        <article
          key={place.id}
          className="mt-3 rounded-xl bg-secondary p-3 text-sm"
        >
          <h4 className="font-bold">
            {place.name} · {km.toFixed(1)} km
          </h4>
          <p>
            {label(place)} ·{" "}
            {open
              ? "Abierto según horario a las " + meal.slice(11, 16)
              : "Consultar horario"}
          </p>
          {open && activeDeal(place, meal) && (
            <p className="mt-1 font-medium">{place.promo}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-3">
            <a className="link-more" data-action="event_meal" href={place.menu}>
              Consultar local ↗
            </a>
            <a
              className="link-more"
              data-action="event_meal_route"
              href={routeUrl([place])}
            >
              Cómo llegar ↗
            </a>
          </div>
        </article>
      ))}
      <a
        className="link-more mt-3 text-sm"
        href={map}
        data-action="event_meal_map"
      >
        Buscar restaurantes en el mapa ↗
      </a>
    </div>
  );
}
