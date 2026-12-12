"use client";
import { useState } from "react";
import Link from "next/link";
import {
  BadgePercent,
  LocateFixed,
  Sparkles,
  Ticket,
  MapPin,
  Utensils,
  ArrowUpRight,
} from "lucide-react";
import { useAgendaClock } from "../events/components/useAgendaClock";
import { distance } from "../events/venues";
import { track } from "@/components/analytics";
import { type Idea, label, money } from "@/lib/city/catalog";
import { fullCinema } from "@/lib/city/cinema-links";
import { activeDeal, deals } from "@/lib/city/dining";
import { routeUrl } from "@/lib/city/route";
import {
  type Slot,
  type RequestPlan,
  readPlan,
  nearNow,
  combinations,
} from "@/lib/city/today";
import { OriginPicker, area, type Origin } from "./Origin";

const example =
  "Somos dos, tenemos $30 y queremos cenar y ver una película después de las 7 cerca de San Marino.";
const hh = (t: string) => t.slice(11, 16);
const asIdea = (m: Slot): Idea => ({ ...m, tags: ["cine"], estimate: true });
const fee = (n: number | null) => (n == null ? "Por confirmar" : money(n));
const kmLabel = (km: number) =>
  km < 0.1 ? "A menos de 100 m" : km.toFixed(1).replace(".", ",") + " km";
type View = "cerca" | "promos" | "plan";
type Combo = ReturnType<typeof combinations>[number];

function Suggestion({ plan, people }: { plan: Combo; people: number }) {
  const {
    movie,
    food,
    depart,
    meal,
    end,
    transfer,
    km,
    before,
    foodCost,
    movieCost,
    total,
    known,
  } = plan;
  const name = fullCinema(movie.zone);
  const items = before ? [food, asIdea(movie)] : [asIdea(movie), food];
  const route = routeUrl(items);
  const dinner =
    hh(meal) +
    " · " +
    food.name +
    (meal.slice(0, 10) !== movie.start.slice(0, 10) ? " (madrugada)" : "");
  const film = hh(movie.start) + " · " + movie.name + " en " + name;
  const summary =
    total !== null
      ? money(total) + " aprox."
      : known
        ? money(known) + " + " + (foodCost === null ? "comida" : "entradas")
        : "Total por confirmar";
  const share = [
    "¿Vamos hoy? Salida a las " + hh(depart),
    before ? dinner : film,
    before ? film : dinner,
    summary + " para " + people,
    "https://www.guayaquil.app/hoy?funcion=" + movie.id,
    route,
  ].join("\n");
  const metrics = { "data-title": movie.name, "data-cinema": name };
  return (
    <article className="paper flex min-w-0 flex-col gap-4 p-5">
      <div>
        <p className="eyebrow mb-2">
          Salir a las {hh(depart)} · {people}{" "}
          {people === 1 ? "persona" : "personas"}
        </p>
        <h3 className="text-2xl font-extrabold">{summary}</h3>
      </div>
      <ol className="grid gap-3 text-sm">
        {items.map((i, n) => {
          const eat = i.id === food.id;
          return (
            <li key={i.id}>
              {n === 1 && (
                <p className="mb-3 border-y py-2 text-xs text-muted-foreground">
                  {kmLabel(km)} · {transfer} min de traslado + 10 min de margen
                </p>
              )}
              <p className="font-bold">{eat ? dinner : film}</p>
              <p className="mt-1 text-muted-foreground">
                {eat
                  ? "45 min para comer"
                  : movie.info.split(" · ").slice(1).join(" · ") +
                    (end ? " · Fin aprox. " + hh(end) : " · Fin por confirmar")}
              </p>
              <p className="sea mt-1 font-bold">
                {eat ? "Comida" : "Entradas"} ·{" "}
                {fee(eat ? foodCost : movieCost)}
              </p>
            </li>
          );
        })}
      </ol>
      {activeDeal(food, meal) && (
        <p className="rounded-xl bg-accent p-3 text-sm">
          {food.promo}{" "}
          <a
            href={food.promoSource ?? food.menu}
            data-action="promo_open"
            className="underline"
          >
            Condiciones
          </a>
        </p>
      )}
      <div className="mt-auto grid gap-3">
        <a
          className="pill"
          target="_blank"
          rel="noopener noreferrer"
          href={movie.buy}
          data-action="cine_buy"
          {...metrics}
        >
          <Ticket size={17} />
          Comprar en{" "}
          {name.startsWith("Supercines") ? "Supercines" : "Multicines"}
        </a>
        <div className="flex flex-wrap gap-4 text-sm">
          <a className="link-more" href={food.menu} data-action="meal_menu">
            <Utensils size={16} />
            Consultar local
          </a>
          <a className="link-more" href={route} data-action="plan_route">
            <MapPin size={16} />
            Ruta
          </a>
          <a
            className="link-more"
            href={"https://wa.me/?text=" + encodeURIComponent(share)}
            data-action="plan_whatsapp"
          >
            Compartir por WhatsApp ↗
          </a>
        </div>
      </div>
    </article>
  );
}
export function Today({
  places,
  films,
  now: initial,
  view,
  dining,
  selected,
}: {
  places: Idea[];
  films: Slot[];
  now: string;
  view: View;
  dining: boolean;
  selected: string;
}) {
  const now = useAgendaClock(initial);
  const fixed = films.find((s) => s.id === selected);
  const [tab, change] = useState(view);
  const [origin, setOrigin] = useState<Origin | undefined>(
    view === "plan" ? area(fixed?.zone ?? "San Marino") : undefined,
  );
  const [request, setRequest] = useState<RequestPlan>(
    fixed
      ? {
          from: "",
          people: 2,
          budget: null,
          title: fixed.name,
          radius: 3,
          order: "either",
        }
      : readPlan(example),
  );
  const [text, setText] = useState("");
  const [topic, setTopic] = useState(dining ? "comer" : "");
  const [message, setMessage] = useState("");
  const names = [...new Set(films.map((m) => m.name))].sort();
  const options =
    tab === "plan" && origin
      ? combinations(films, places, request, origin.point, now, selected)
      : [];
  const nearby =
    tab === "cerca" && origin
      ? nearNow(
          [...places, ...films.map(asIdea)],
          origin.point,
          now,
          request.radius,
          topic,
        )
      : [];
  const promotions = deals(places, now)
    .map((i) => ({
      ...i,
      km: origin && i.point ? distance(origin.point, i.point) : undefined,
    }))
    .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));
  function patch(values: Partial<RequestPlan>) {
    setRequest({ ...request, ...values });
  }
  return (
    <>
      <header className="mb-5">
        <p className="eyebrow mb-2">Guayaquil · {hh(now)}</p>
        <h1 className="page-title">¿Qué hacemos hoy?</h1>
      </header>
      <div className="mb-5 flex flex-wrap gap-2">
        {(
          [
            ["plan", "Cena y cine", Sparkles],
            ["cerca", "Cerca de mí", LocateFixed],
            ["promos", "Promos de hoy", BadgePercent],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            className="chip"
            key={key}
            aria-pressed={tab === key}
            onClick={() => {
              change(key);
              track("today_tab", { view: key });
            }}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
      {tab === "plan" && !selected && (
        <form
          className="mb-4 grid gap-3 rounded-3xl bg-[#0b3441] p-5 text-white"
          onSubmit={(e) => {
            e.preventDefault();
            if (
              /mañana|pasado mañana|pr[oó]xim[oa]/i.test(
                text.replace(/de la mañana/gi, ""),
              )
            ) {
              setMessage(
                "Este plan usa la cartelera de hoy. Prueba otra hora de hoy.",
              );
              return;
            }
            const parsed = readPlan(text, names);
            const next = area(parsed.area ?? "") ?? origin;
            setOrigin(next);
            setRequest(parsed);
            setMessage(
              "Revisa los filtros que interpreté y ajusta lo que necesites.",
            );
            track("today_request");
          }}
        >
          <label className="text-xl font-bold" htmlFor="request">
            Cuéntame tu plan
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <textarea
              id="request"
              required
              maxLength={300}
              rows={2}
              className="field-input min-h-20 flex-[1_1_380px] resize-y py-3 text-foreground"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={example}
            />
            <button className="pill !bg-[#ffdb96] !text-[#0b3441]">
              <Sparkles size={17} />
              Buscar planes
            </button>
          </div>
          <p className="text-sm text-white/85">
            Indica cuántos son, presupuesto, hora y sector.{" "}
            <button
              type="button"
              className="font-bold underline"
              onClick={() => setText(example)}
            >
              Usar el ejemplo
            </button>
          </p>
          {message && <p role="status">{message}</p>}
        </form>
      )}
      {tab === "plan" && selected && (
        <p className="mb-4 rounded-xl bg-secondary p-4 font-bold">
          {fixed && fixed.start >= now
            ? fixed.name +
              " · " +
              fullCinema(fixed.zone) +
              " · " +
              hh(fixed.start)
            : "Esta función ya no está disponible."}{" "}
          <Link className="link-more" href="/cine">
            Cambiar función →
          </Link>
        </p>
      )}
      {tab !== "promos" && (
        <section className="paper mb-5 grid items-start gap-4 p-4 md:grid-cols-2">
          <div className="grid gap-2">
            <h2 className="font-bold">
              {tab === "cerca" ? "Buscar alrededor de" : "Punto de salida"}
            </h2>
            <OriginPicker origin={origin} onChange={setOrigin} />
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm font-bold sm:grid-cols-3">
            <label>
              Radio
              <select
                className="field-input mt-1"
                value={request.radius}
                onChange={(e) => patch({ radius: Number(e.target.value) })}
              >
                {[1, 3, 5, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} km
                  </option>
                ))}
              </select>
            </label>
            {tab === "cerca" ? (
              <label className="sm:col-span-2">
                Mostrar
                <select
                  className="field-input mt-1"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                >
                  <option value="">Todo</option>
                  <option value="comer">Comida</option>
                  <option value="cine">Cine</option>
                  <option value="gratis">Gratis</option>
                  <option value="musica">Música</option>
                  <option value="teatro">Teatro</option>
                </select>
              </label>
            ) : (
              <>
                <label>
                  Personas
                  <select
                    className="field-input mt-1"
                    value={request.people}
                    onChange={(e) => patch({ people: Number(e.target.value) })}
                  >
                    {Array.from({ length: 20 }, (_, i) => (
                      <option key={i}>{i + 1}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Tope total ($)
                  <input
                    className="field-input mt-1"
                    type="number"
                    min="0"
                    step=".01"
                    placeholder="Sin tope"
                    value={request.budget ?? ""}
                    onChange={(e) =>
                      patch({
                        budget:
                          e.target.value === ""
                            ? null
                            : Math.max(0, Number(e.target.value)),
                      })
                    }
                  />
                </label>
                <label>
                  Salir desde
                  <input
                    className="field-input mt-1"
                    type="time"
                    value={request.from}
                    onChange={(e) => patch({ from: e.target.value })}
                  />
                </label>
                <label>
                  Comer
                  <select
                    className="field-input mt-1"
                    value={request.order}
                    onChange={(e) =>
                      patch({ order: e.target.value as RequestPlan["order"] })
                    }
                  >
                    <option value="either">Indistinto</option>
                    <option value="before">Antes</option>
                    <option value="after">Después</option>
                  </select>
                </label>
                <label>
                  Película
                  <select
                    className="field-input mt-1"
                    disabled={!!fixed}
                    value={request.title}
                    onChange={(e) => patch({ title: e.target.value })}
                  >
                    <option value="">Todas</option>
                    {names.map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>
        </section>
      )}
      {tab === "plan" ? (
        <>
          <h2 className="section-title">Opciones para hoy</h2>
          <p className="mb-4 mt-2 text-sm text-muted-foreground">
            Costos estimados para el grupo, sin transporte ni descuentos. Los
            planes con precios pendientes pueden superar tu presupuesto.
            Considera el tráfico y confirma el horario en boletería.
          </p>
          {!origin ? (
            <p>Elige un punto de salida para calcular los traslados.</p>
          ) : options.length ? (
            <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
              {options.map((p) => (
                <Suggestion
                  plan={p}
                  people={request.people}
                  key={p.movie.id + p.food.id + p.before}
                />
              ))}
            </div>
          ) : (
            <div className="paper p-5">
              <p>
                No encontramos una combinación con estos filtros y tiempo para
                llegar.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="chip"
                  onClick={() =>
                    patch({ radius: 5, from: "", order: "either" })
                  }
                >
                  Desde ahora y hasta 5 km
                </button>
                {request.budget != null && (
                  <button
                    className="chip"
                    onClick={() => patch({ budget: null })}
                  >
                    Quitar tope
                  </button>
                )}
                <Link className="chip" href="/cine">
                  Ver cartelera
                </Link>
              </div>
            </div>
          )}
          <p className="mt-4 text-sm">
            Reservamos 45 min para comer y 10 min adicionales en el cine. Para
            comer después usamos la duración publicada.{" "}
            <Link className="link-more" href="/armar-plan">
              Armar mi propia ruta →
            </Link>
          </p>
        </>
      ) : tab === "cerca" ? (
        <>
          <h2 className="section-title">Ahora y en las próximas dos horas</h2>
          <p className="my-3 text-sm text-muted-foreground">
            Locales abiertos según su horario y actividades con tiempo estimado
            para llegar. La distancia se mide desde el punto elegido.
          </p>
          {!origin ? (
            <p className="paper p-5">
              Usa tu ubicación o elige un sector para empezar.
            </p>
          ) : !nearby.length ? (
            <p className="paper p-5">
              No encontramos opciones con horario confirmado cerca. Amplía el
              radio o cambia la categoría.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {nearby.map(({ item: i, km }) => (
                <article className="paper grid gap-2 p-4" key={i.id}>
                  <p className="eyebrow">
                    {kmLabel(km)} · {i.start ? hh(i.start) : "Abierto ahora"}
                  </p>
                  <h3 className="text-lg font-bold">{i.name}</h3>
                  <p className="text-sm">
                    {i.start ? i.info : i.address} · {label(i)}
                  </p>
                  {activeDeal(i, now) && (
                    <p className="rounded-xl bg-accent p-2 text-sm">
                      {i.promo}
                    </p>
                  )}
                  <div className="mt-auto flex flex-wrap gap-4 text-sm">
                    <a
                      className="link-more"
                      data-action="nearby_open"
                      href={
                        i.menu ??
                        (i.tags.includes("cine")
                          ? i.href + "&sala=" + encodeURIComponent(i.zone)
                          : i.href)
                      }
                    >
                      Ver detalles <ArrowUpRight size={16} />
                    </a>
                    <a className="link-more" href={routeUrl([i])}>
                      Cómo llegar
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <h2 className="section-title">Descuentos vigentes hoy</h2>
          <p className="my-3 text-sm text-muted-foreground">
            Verifica tarjetas, platos y locales participantes en las
            condiciones. La fecha de vigencia se calcula con la hora de
            Guayaquil.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {promotions.map((i) => (
              <article
                key={i.name + i.href}
                className="paper flex flex-col gap-3 p-5"
              >
                <p className="eyebrow">
                  {i.zone}
                  {i.km != null ? " · " + kmLabel(i.km) : ""}
                </p>
                <h3 className="text-xl font-extrabold">{i.name}</h3>
                <p>{i.promo}</p>
                <p className="text-sm text-muted-foreground">
                  Hasta el {i.until!.split("-").reverse().join("/")}
                </p>
                <a
                  className="link-more mt-auto"
                  data-action="promo_open"
                  href={i.promoSource ?? i.menu ?? i.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {i.promoSource ? "Ver condiciones" : "Consultar al local"}{" "}
                  <ArrowUpRight size={16} />
                </a>
              </article>
            ))}
          </div>
          {!promotions.length && (
            <p className="paper p-5">
              Hoy no hay promociones verificadas.{" "}
              <Link className="link-more" href="/comer">
                Ver restaurantes →
              </Link>
            </p>
          )}
        </>
      )}
    </>
  );
}
