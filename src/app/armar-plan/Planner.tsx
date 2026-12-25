"use client";
import { useEffect, useState } from "react";
import { MapPin, Trash2, Plus, Send, Route, Sparkles } from "lucide-react";
import Link from "next/link";
import {
  type Idea,
  label,
  money,
  isOpen,
  matchesIdea,
} from "@/lib/city/catalog";
import { community, itemKey } from "@/lib/city/social";
import { suggest, routeUrl, minutes, clock } from "@/lib/city/route";
import type { Plan } from "@/lib/city/input";
import { useSaved } from "../events/components/SavePlan";
import { sessionLabel } from "../events/sessions";
type Ballot = {
  plan: Plan;
  votes: Record<number, number>;
  mine: number | null;
};
export function Planner({
  ideas,
  now,
  initial,
  list,
}: {
  ideas: Idea[];
  now: string;
  initial: string;
  list: string;
}) {
  const today = now.slice(0, 10);
  const first = ideas.find((i) => i.id === initial);
  const initialHour =
    first?.start?.slice(11, 16) ||
    clock(Math.min(1439, Math.max(1020, minutes(now.slice(11, 16)) + 15)));
  const [plan, setPlan] = useState<Plan>({
    people: 2,
    budget: 40,
    date: first?.start?.slice(0, 10) || today,
    stops: first ? [{ id: first.id, at: initialHour }] : [],
  });
  const [earliest, setEarliest] = useState("");
  const [topic, setTopic] = useState(""),
    [q, setQ] = useState(""),
    [ballot, setBallot] = useState<Ballot>(),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    [token, setToken] = useState(list);
  const saved = useSaved();
  const { date, people, budget, stops } = plan;
  useEffect(() => {
    if (!list) return;
    let current = true;
    community<Ballot>({ action: "view", id: list })
      .then((v) => {
        if (current) {
          setPlan(v.plan);
          setBallot(v);
        }
      })
      .catch((e) => {
        if (current) setStatus(e.message);
      });
    return () => {
      current = false;
    };
  }, [list]);
  function update(p: Partial<Plan>) {
    setPlan({ ...plan, ...p });
    setToken("");
    setBallot(undefined);
    setStatus("");
    history.replaceState(null, "", "/armar-plan");
  }
  const entries = stops.map((s) => ideas.find((i) => i.id === s.id));
  const present = entries.filter((i): i is Idea => !!i);
  const total = present.reduce((n, i) => n + (i.price || 0) * people, 0);
  const unknown = present.some((i) => i.price == null);
  const options = ideas
    .filter(
      (i) =>
        (!i.start ||
          (i.start.slice(0, 10) === date &&
            i.start.slice(11, 16) >= earliest)) &&
        matchesIdea(i, topic, q, now) &&
        !entries.includes(i),
    )
    .sort(
      (a, b) =>
        Number(saved.includes(itemKey(b))) - Number(saved.includes(itemKey(a))),
    );
  const url =
    typeof window !== "undefined"
      ? location.origin + "/armar-plan?lista=" + token
      : "";
  const summary = [
    plan.alternatives ? "Votemos por un evento" : "Nuestro plan · " + date,
    ...stops.map((s, n) => s.at + " · " + (entries[n]?.name || "Retirado")),
    plan.alternatives
      ? "Elige tu favorito"
      : "Estimado: " +
        money(total) +
        (unknown ? " + valores por confirmar" : ""),
    url,
  ].join("\n");
  const conflict =
    !plan.alternatives &&
    stops.some((s, n) => {
      const i = entries[n];
      return (
        !i ||
        !!(
          i.start &&
          (!i.start.startsWith(date) || s.at !== i.start.slice(11, 16))
        ) ||
        !!(
          i.hours?.some(Boolean) && !isOpen(i.hours, date + "T" + s.at + ":00")
        ) ||
        date + "T" + s.at + ":59" < now
      );
    });
  async function share() {
    setBusy(true);
    try {
      const { id } = await community<{ id: string }>({
        action: "create",
        plan,
      });
      setToken(id);
      history.replaceState(null, "", "/armar-plan?lista=" + id);
      setBallot({ plan, votes: {}, mine: null });
      setStatus(
        "Lista creada por 30 días. Quien tenga el enlace podrá ver el presupuesto y votar.",
      );
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function vote(choice?: number) {
    setBusy(true);
    try {
      setBallot(
        await community<Ballot>({
          action: choice == null ? "view" : "vote",
          id: token,
          choice,
        }),
      );
      setStatus(
        choice == null
          ? "Votos actualizados."
          : "Voto guardado. Puedes cambiarlo.",
      );
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function changeStops(next: Plan["stops"]) {
    update({ stops: next.sort((a, b) => a.at.localeCompare(b.at)) });
    if (!stops.length && next.length && window.innerWidth < 1024)
      requestAnimationFrame(() =>
        document.getElementById("ruta")?.scrollIntoView(),
      );
  }
  if (list && token && !ballot)
    return (
      <p className="paper p-6" role="status">
        {status || "Abriendo la lista…"}{" "}
        <Link className="link-more" href="/armar-plan" prefetch={false}>
          Crear otra lista
        </Link>
      </p>
    );
  return (
    <>
      <h1 className="page-title mb-5">
        {token ? "¿Cuál prefieren?" : "Arma tu plan"}
      </h1>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.05fr]">
        <section
          id="ruta"
          className={
            "paper min-w-0 p-5 sm:p-7 " +
            (!stops.length && !token ? "order-2 " : "") +
            (token
              ? "lg:col-span-2 lg:mx-auto lg:w-full lg:max-w-2xl"
              : "lg:order-2")
          }
        >
          <p className="eyebrow mb-4">
            {plan.alternatives
              ? "Lista compartida"
              : date.split("-").reverse().join("/") +
                " · " +
                people +
                (people === 1 ? " persona" : " personas")}
          </p>
          <h2 className="mb-4 text-3xl">
            {plan.alternatives ? "Eventos para elegir" : "Tu recorrido"}
          </h2>
          {!stops.length && (
            <p className="my-6 text-muted-foreground">
              Elige un plan sugerido o agrega hasta diez paradas. Las ordenamos
              por hora.
            </p>
          )}
          <ol>
            {stops.map((s, k) => {
              const i = entries[k];
              return (
                <li
                  key={s.id}
                  className="flex flex-wrap items-start gap-3 border-t py-4"
                >
                  <div className="grid size-8 shrink-0 place-items-center rounded-full bg-[#ffdb99] font-bold text-[#123849]">
                    {k + 1}
                  </div>
                  <div className="min-w-0 flex-1 basis-40">
                    {i ? (
                      <Link className="font-bold hover:underline" href={i.href}>
                        {i.name}
                      </Link>
                    ) : (
                      "Esta opción ya no está disponible"
                    )}
                    <p className="mt-1 text-sm text-muted-foreground">
                      {plan.alternatives &&
                        i?.start &&
                        sessionLabel(i.start) + " · "}
                      {i?.address}
                    </p>
                    <p className="text-sm">{i && label(i)}</p>
                  </div>
                  {token || i?.start ? (
                    <b>{s.at}</b>
                  ) : (
                    <input
                      type="time"
                      aria-label={"Hora de " + i?.name}
                      className="field-input !w-36"
                      value={s.at}
                      onChange={(e) => {
                        if (e.target.value)
                          changeStops(
                            stops.map((x) =>
                              x === s ? { ...x, at: e.target.value } : x,
                            ),
                          );
                      }}
                    />
                  )}
                  {token ? (
                    <button
                      disabled={!i || busy}
                      className="chip"
                      aria-pressed={ballot?.mine === k}
                      onClick={() => vote(k)}
                    >
                      {ballot?.mine === k ? "Mi voto" : "Votar"} ·{" "}
                      {ballot?.votes[k] || 0}
                    </button>
                  ) : (
                    <button
                      className="p-2"
                      aria-label={"Quitar " + i?.name}
                      onClick={() => changeStops(stops.filter((x) => x !== s))}
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
          {conflict && (
            <p role="alert" className="my-3 text-destructive">
              Una parada ya pasó, está cerrada a esa hora o cambió de fecha.
              Ajusta la ruta.
            </p>
          )}
          {!plan.alternatives && (
            <div className="rounded-2xl bg-secondary p-5">
              <p className="font-bold">Total estimado</p>
              <b className="display text-3xl">
                {money(total)}{" "}
                <span className="text-lg">de {money(budget)}</span>
              </b>
              {total > budget && (
                <p className="font-bold text-destructive">
                  Superas el presupuesto por {money(total - budget)}.
                </p>
              )}
              <p className="mt-2 text-sm">
                {unknown ? "Faltan precios por confirmar. " : ""}No incluye
                transporte ni cargos adicionales. Revisa la duración y los
                traslados.
              </p>
            </div>
          )}
          {!!stops.length && (
            <div className="mt-5 flex flex-wrap gap-3">
              {!plan.alternatives && !!present.length && (
                <a
                  href={routeUrl(present)}
                  className="chip"
                  target="_blank"
                  rel="noreferrer"
                >
                  <Route size={17} /> Ver ruta en Maps
                </a>
              )}
              {token ? (
                <>
                  <button
                    className="chip"
                    disabled={busy}
                    onClick={() => vote()}
                  >
                    Actualizar votos
                  </button>
                  <button
                    className="chip"
                    onClick={() => update({ alternatives: false })}
                  >
                    Editar una copia
                  </button>
                  <a
                    className="pill"
                    href={"https://wa.me/?text=" + encodeURIComponent(summary)}
                  >
                    <Send size={16} /> WhatsApp
                  </a>
                  <button
                    className="chip"
                    onClick={() =>
                      navigator.clipboard
                        ? navigator.clipboard.writeText(url).then(
                            () => setStatus("Enlace copiado."),
                            () => setStatus(url),
                          )
                        : setStatus(url)
                    }
                  >
                    Copiar enlace
                  </button>
                </>
              ) : (
                <button
                  className="pill"
                  disabled={
                    busy || conflict || !people || people > 20 || budget < 0
                  }
                  onClick={share}
                >
                  Crear enlace para votar
                </button>
              )}
            </div>
          )}
          {stops.some((s, k) => k > 0 && s.at === stops[k - 1].at) &&
            !plan.alternatives && (
              <p className="text-sm">
                Hay paradas a la misma hora. Ajusta el recorrido antes de salir.
              </p>
            )}
          <p role="status" className="mt-4 break-words text-sm">
            {status}
          </p>
        </section>
        {!token && (
          <section className="min-w-0">
            <div className="mb-6 rounded-3xl bg-secondary p-5 sm:p-7">
              <div className="grid grid-cols-2 gap-3 font-bold">
                <label className="min-w-0 max-[375px]:col-span-2">
                  Día
                  <input
                    className="field-input mt-1"
                    type="date"
                    min={today}
                    value={date}
                    onChange={(e) => {
                      if (e.target.value) update({ date: e.target.value });
                    }}
                  />
                </label>
                <label className="min-w-0 max-[375px]:col-span-2">
                  Desde
                  <input
                    type="time"
                    className="field-input mt-1"
                    value={earliest}
                    onChange={(e) => setEarliest(e.target.value)}
                  />
                </label>
                <label>
                  Personas
                  <input
                    className="field-input mt-1"
                    type="number"
                    min={1}
                    max={20}
                    value={people || ""}
                    onChange={(e) => update({ people: Number(e.target.value) })}
                  />
                </label>
                <label>
                  Total en USD
                  <input
                    className="field-input mt-1"
                    type="number"
                    min={0}
                    max={50000}
                    value={budget}
                    onChange={(e) => update({ budget: Number(e.target.value) })}
                  />
                </label>
                <select
                  className="field-input col-span-2"
                  aria-label="Compañía"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                >
                  <option value="">Cualquier ambiente</option>
                  <option value="familias">Con niños</option>
                  <option value="pareja">En pareja</option>
                  <option value="amigos">Con amigos</option>
                  <option value="lluvia">Bajo techo</option>
                </select>
              </div>
              <button
                disabled={
                  people < 1 || people > 20 || budget < 0 || date < today
                }
                className="pill mt-4"
                onClick={() => {
                  const picks = suggest(ideas, plan, topic, now, earliest);
                  if (picks.length) changeStops(picks);
                  else
                    setStatus("Prueba otra fecha o un presupuesto diferente.");
                }}
              >
                <Sparkles size={17} />
                {stops.length
                  ? "Reemplazar con sugerencias"
                  : "Sugiéreme una salida"}
              </button>
            </div>
            <h2 className="mb-4 text-2xl">Agrega paradas</h2>
            <input
              className="field-input mb-3"
              type="search"
              placeholder="Busca un evento, lugar o película"
              aria-label="Buscar paradas"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <div className="max-h-[35rem] overflow-y-auto">
              {!options.length && <p>Sin opciones para esta búsqueda.</p>}
              {options.map((i) => (
                <button
                  key={i.id}
                  disabled={stops.length >= 10}
                  onClick={() =>
                    changeStops([
                      ...stops,
                      {
                        id: i.id,
                        at:
                          i.start?.slice(11, 16) ||
                          clock(
                            Math.min(
                              1439,
                              stops.length
                                ? minutes(stops.at(-1)!.at) + 90
                                : Math.max(
                                    earliest ? minutes(earliest) : 600,
                                    date === today
                                      ? minutes(now.slice(11, 16)) + 10
                                      : 0,
                                  ),
                            ),
                          ),
                      },
                    ])
                  }
                  className="flex w-full items-center gap-3 border-b py-4 pr-2 text-left hover:bg-secondary"
                >
                  <MapPin size={19} className="sea shrink-0" />
                  <span className="flex-1">
                    <b>{i.name}</b>
                    <span className="block text-sm">
                      {i.start && sessionLabel(i.start) + " · "}
                      {i.tags.includes("cine") ? i.info : i.zone} · {label(i)}
                    </span>
                  </span>
                  <Plus size={18} />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
