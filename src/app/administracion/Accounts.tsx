import { useEffect, useState } from "react";
import { ChevronRight, Heart } from "lucide-react";
import type { Arrival } from "@/lib/city/acquisition";
import { requestApi } from "../publicar/client";
import { dateTime } from "./Panel";
type AccountRow = {
  email: string;
  registered: string;
  login: string | null;
  verified: boolean;
  sharing: boolean;
  arrival: Arrival | null;
  favorites: string[] | null;
  activity: { at: string; action: "view" | "add" | "remove"; detail: string }[];
};
type Report = {
  total: number;
  since: string;
  visits: number;
  registered: number;
  sharing: number;
  saved: number;
  returned: number;
  rows: AccountRow[];
};
const actions = { view: "Visitó", add: "Guardó", remove: "Quitó" };
const fullDate = (date: string) =>
  new Intl.DateTimeFormat("es-EC", {
    timeZone: "America/Guayaquil",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));

function planName(id: string) {
  if (id === "guia-monigotes-2026")
    return "Ruta de los Monigotes Gigantes 2026";
  if (id === "guia-fin-de-ano-2026") return "Fin de año 2026";
  const label = id
    .replace(/^guia-monigotes-2026-/, "Monigotes · ")
    .replace(/^pelicula-/, "Película · ")
    .replace(/^salacine-/, "Cine · ")
    .replace(/^seguir-/, "Sigue a ");
  return label === id ? id : label.replaceAll("-", " ");
}

function Funnel({ report: r }: { report: Report }) {
  const steps = [
    ["Visitas", r.visits],
    ["Registros", r.registered],
    ["Comparten actividad", r.sharing],
    ["Guardaron", r.saved],
    ["Volvieron", r.returned],
  ] as const;
  return (
    <section className="paper p-4 sm:p-6">
      <h2 className="text-xl">De la visita al regreso</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Desde el {fullDate(r.since)} · hasta 28 días · sin cuentas del equipo
      </p>
      <ol className="my-4 grid gap-2 sm:grid-cols-5">
        {steps.map(([label, n], index) => (
          <li
            key={label}
            className="flex items-baseline justify-between gap-2 rounded-xl bg-secondary p-3 sm:block"
          >
            <span className="text-xs font-bold">{label}</span>
            <strong className="sea block text-2xl tabular-nums">
              {n.toLocaleString("es-EC")}
            </strong>
            {index > 1 && steps[index - 1][1] > 0 && (
              <span className="text-xs text-muted-foreground">
                {(n / steps[index - 1][1]).toLocaleString("es-EC", {
                  style: "percent",
                  maximumFractionDigits: 1,
                })}{" "}
                del paso anterior
              </span>
            )}
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted-foreground">
        Cada pestaña inicia una visita. Tras 30 minutos de inactividad comienza
        otra. Una persona puede hacer varias visitas. Los registros cuentan
        cuentas nuevas. Solo medimos guardados y regresos con permiso. Un
        regreso requiere actividad en un día posterior al primer guardado.
      </p>
    </section>
  );
}

function Member({ row: r }: { row: AccountRow }) {
  const latest = r.activity[0]?.at;
  const last =
    latest && (!r.login || Date.parse(latest) > Date.parse(r.login))
      ? latest
      : r.login;
  return (
    <details className="paper group overflow-hidden">
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4">
        <span className="min-w-0 flex-1 basis-48">
          <strong className="block break-all">{r.email}</strong>
          <span className="text-xs text-muted-foreground">
            {dateTime(r.registered)} ·{" "}
            {r.verified ? "Correo confirmado" : "Confirmación pendiente"}
          </span>
        </span>
        <span className="min-w-0 max-w-full break-words text-sm">
          {r.arrival?.source ?? "Sin dato de origen"}
        </span>
        <span className="flex items-center gap-2 text-sm">
          <Heart size={15} className="sea" />
          {r.favorites?.length ?? "Privado"}
          <ChevronRight className="group-open:rotate-90" size={18} />
        </span>
      </summary>
      <div className="space-y-4 border-t p-4 text-sm">
        <p>
          Registro el {fullDate(r.registered)}.{" "}
          {last
            ? "Última actividad registrada el " + dateTime(last) + "."
            : "Sin accesos registrados."}
        </p>
        {r.arrival && (
          <dl className="grid gap-2 sm:grid-cols-2">
            {[
              ["Fuente", r.arrival.source],
              ["Medio", r.arrival.medium],
              ["Campaña", r.arrival.campaign],
              ["Primera página", r.arrival.page],
            ].map(([name, value]) => (
              <div key={name} className="min-w-0">
                <dt className="text-xs font-bold text-muted-foreground">
                  {name}
                </dt>
                <dd className="break-words">{value || "Sin dato"}</dd>
              </div>
            ))}
          </dl>
        )}
        {!r.sharing ? (
          <p>No comparte su actividad. Sus favoritos son privados.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <h3 className="font-bold">Favoritos actuales</h3>
              {r.favorites?.length ? (
                <ul className="max-h-60 overflow-auto">
                  {r.favorites.map((s, i) => (
                    <li key={i} className="break-words py-1">
                      {planName(s)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Sin favoritos.</p>
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-bold">Actividad reciente</h3>
              {r.activity.length ? (
                <ol className="max-h-60 overflow-auto">
                  {r.activity.map((a, i) => (
                    <li className="break-words py-1" key={i}>
                      <span className="block text-xs text-muted-foreground">
                        {dateTime(a.at)}
                      </span>
                      {actions[a.action]} ·{" "}
                      {a.action === "view" ? a.detail : planName(a.detail)}
                    </li>
                  ))}
                </ol>
              ) : (
                <p>Sin actividad compartida.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </details>
  );
}

export function Accounts() {
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<Report | string | null>(null);
  useEffect(() => {
    let active = true;
    requestApi<Report>("/api/administracion/usuarios?pagina=" + page)
      .then((r) => {
        if (active) setResult(r);
      })
      .catch((err) => {
        if (active) setResult(err.message);
      });
    return () => {
      active = false;
    };
  }, [page]);
  function go(next: number) {
    setResult(null);
    setPage(next);
  }
  if (!result) return <p role="status">Cargando las cuentas…</p>;
  if (typeof result === "string")
    return <p role="alert">{result} Usa Actualizar para reintentar.</p>;
  return (
    <div className="space-y-4">
      <Funnel report={result} />
      <h2 className="text-xl">Cuentas registradas · {result.total}</h2>
      <p className="text-sm text-muted-foreground">
        Abre una cuenta para ver el detalle. El origen solo se recoge durante el
        registro con permiso. Los registros anteriores no tienen atribución.
      </p>
      {result.rows.map((r) => (
        <Member key={r.email} row={r} />
      ))}
      {result.total === 0 && <p>Aún no hay registros externos.</p>}
      {(page > 0 || result.total > 25) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            className="chip"
            disabled={!page}
            onClick={() => go(page - 1)}
          >
            Anterior
          </button>
          <span>Página {page + 1}</span>
          <button
            className="chip"
            disabled={(page + 1) * 25 >= result.total}
            onClick={() => go(page + 1)}
          >
            Siguiente
          </button>
        </div>
      )}
    </div>
  );
}
