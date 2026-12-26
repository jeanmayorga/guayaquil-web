import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  WalletCards,
  ChartNoAxesCombined,
  CalendarDays,
  Inbox,
  Flag,
  Store,
  Megaphone,
  MapPin,
  CopyCheck,
  Activity,
  History,
  Users,
  Ticket,
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  Clapperboard,
  CheckCircle2,
  X,
  AlertCircle,
  type LucideIcon,
} from "lucide-react";
import type { Metrics } from "@/lib/city/metrics";
import type { coverage } from "@/lib/city/coverage";
import { Activity as TodayActivity, GoogleLinks } from "./Metrics";
import type { Report } from "./Desk";
import { providers as labels } from "../events/discover";

export type CinemaStatus = ReturnType<typeof coverage>;
const navItems: [string, string, LucideIcon][] = [
  ["resumen", "Resumen", LayoutDashboard],
  ["metricas", "Métricas", ChartNoAxesCombined],
  ["usuarios", "Usuarios", Users],
  ["event", "Propuestas", Inbox],
  ["report", "Reportes", Flag],
  ["business", "Negocios", Store],
  ["campaign", "Publicidad", Megaphone],
  ["weekly", "Carteleras semanales", WalletCards],
  ["comunidad", "Comunidad", Users],
  ["agenda", "Cartelera", CalendarDays],
  ["map", "Ubicaciones", MapPin],
  ["duplicates", "Duplicados", CopyCheck],
  ["contributors", "Organizadores", Users],
  ["sources", "Fuentes", Activity],
  ["audit", "Historial", History],
];
const groups: Record<string, string> = {
  event: "Revisión",
  agenda: "Agenda",
  contributors: "Gestión",
};
export const titles: Record<string, string> = Object.fromEntries(
  navItems.map(([id, name]) => [id, name]),
);
export const providers: Record<string, string> = Object.fromEntries(
  ["m2g", "ts", "ligapro", "exito", "smart", "bp", "omt"].map((k) => [
    k,
    labels[k],
  ]),
);
export const dateTime = (date: string) =>
  new Intl.DateTimeFormat("es-EC", {
    timeZone: "America/Guayaquil",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(date));
export const sourceOK = (run: Report["runs"][number]) =>
  run.ok && Date.now() - Date.parse(run.created_at) < 14 * 3600000;
type Navigate = (section: string) => void;
type Counts = Record<string, number>;
export function SideNav({
  tab,
  go,
  counts,
  tickets,
}: {
  tab: string;
  go: Navigate;
  counts: Counts;
  tickets?: number;
}) {
  return (
    <nav aria-label="Administración" className="min-w-0 lg:sticky lg:top-5">
      <div className="hidden lg:block">
        {navItems.map(([id, name, Icon]) => (
          <div key={id}>
            {groups[id] && (
              <p className="mb-1 mt-5 px-3 text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground">
                {groups[id]}
              </p>
            )}
            <button
              className={
                "my-0.5 flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm font-bold transition-colors " +
                (tab === id
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-secondary")
              }
              aria-current={id === tab ? "page" : undefined}
              onClick={() => go(id)}
            >
              <Icon size={17} />
              {name}
              {!!counts[id] && (
                <span className="ml-auto rounded-full bg-[#ffe5cd] px-2 py-0.5 text-xs text-[#753200]">
                  {counts[id]}
                </span>
              )}
            </button>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 lg:hidden">
        {navItems.slice(0, 2).map(([id, name, Icon]) => (
          <button
            className="chip !rounded-xl"
            aria-current={id === tab ? "page" : undefined}
            aria-pressed={id === tab}
            key={id}
            onClick={() => go(id)}
          >
            <Icon size={17} />
            {name}
          </button>
        ))}
        <select
          className="field-input !min-h-10 !w-auto flex-[1_1_140px] font-bold"
          aria-label="Ir a sección"
          value={tab === "resumen" || tab === "metricas" ? "" : tab}
          onChange={(e) => go(e.target.value)}
        >
          <option disabled value="">
            Más secciones
          </option>
          {navItems.slice(2).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
              {counts[id] ? " (" + counts[id] + ")" : ""}
            </option>
          ))}
        </select>
      </div>
      {tickets !== undefined && (
        <Link
          className="mt-2 inline-flex items-center gap-2 px-3 pt-1 text-sm font-bold hover:underline lg:mt-3 lg:flex lg:border-t lg:pt-4"
          href="/tickets/revision"
        >
          <Ticket size={17} />
          Revisar tickets {tickets || ""}
          <ArrowUpRight className="ml-auto" size={15} />
        </Link>
      )}
    </nav>
  );
}
const colors = [
  "bg-[#d4f2e9] text-[#006259]",
  "bg-[#ffe8bb] text-[#864400]",
  "bg-[#e0edff] text-[#1b547c]",
  "bg-[#ffe0d4] text-[#9b3924]",
];
function Quick({
  icon: Icon,
  title,
  count,
  color,
  click,
  href,
}: {
  icon: LucideIcon;
  title: string;
  count: number | string;
  color: number;
  click?: () => void;
  href?: string;
}) {
  const classes =
    "paper group flex min-w-0 flex-col gap-3 p-3.5 text-left hover:border-[var(--sea)] sm:p-4";
  const content = (
    <>
      <span className="flex w-full items-center justify-between">
        <span
          className={
            "grid size-9 place-items-center rounded-xl " + colors[color]
          }
        >
          <Icon size={19} />
        </span>
        <ArrowUpRight
          size={16}
          className="text-muted-foreground group-hover:text-[var(--sea)]"
        />
      </span>
      <span>
        <strong className="block text-3xl font-extrabold tracking-tight tabular-nums">
          {count}
        </strong>
        <span className="text-sm font-semibold text-muted-foreground">
          {title}
        </span>
      </span>
    </>
  );
  return href ? (
    <Link href={href} className={classes}>
      {content}
    </Link>
  ) : (
    <button onClick={click} className={classes}>
      {content}
    </button>
  );
}
export function Summary({
  state,
  stats,
  cinema,
  counts,
  total,
  go,
}: {
  state: Report;
  stats?: Metrics;
  cinema?: CinemaStatus;
  counts: Counts;
  total: number | null;
  go: Navigate;
}) {
  const pending = state.rows.filter((r) => r.status === "pending");
  const missing = counts.sources;
  const ok = Object.keys(providers).length - missing;
  const rows = [
    ...["event", "report", "business", "campaign"]
      .filter((key) => counts[key])
      .map((key) => ({
        key,
        title: titles[key] + " por revisar",
        n: counts[key],
      })),
    ...(counts.map
      ? [{ key: "map", title: "Ubicaciones sin verificar", n: counts.map }]
      : []),
    ...(counts.duplicates
      ? [
          {
            key: "duplicates",
            title: "Fichas con posibles duplicados",
            n: counts.duplicates,
          },
        ]
      : []),
    ...(missing
      ? [{ key: "sources", title: "Fuentes sin actualizar", n: missing }]
      : []),
    ...(cinema && !cinema.ok
      ? [
          {
            key: "sources",
            title: "Cines con cobertura incompleta",
            n: cinema.sources.filter(
              (s) => s.state === "missing" || s.state === "partial",
            ).length,
          },
        ]
      : []),
  ];
  const ticketCount = stats?.tickets
    ? stats.tickets.pending + stats.tickets.inquiries
    : 0;
  const m = () => go("metricas");
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Quick
          icon={CalendarDays}
          title="Eventos en agenda"
          count={total ?? "—"}
          color={0}
          click={() => go("agenda")}
        />
        <Quick
          icon={Inbox}
          title="Por revisar"
          count={pending.length}
          color={1}
          click={() => go(pending.at(-1)?.kind ?? "event")}
        />
        {stats?.tickets ? (
          <Quick
            icon={Ticket}
            title="Tickets y consultas"
            count={ticketCount}
            color={2}
            href="/tickets/revision"
          />
        ) : (
          <Quick
            icon={Users}
            title="Organizadores"
            count={state.contributors.length}
            color={2}
            click={() => go("contributors")}
          />
        )}
        <Quick
          icon={Activity}
          title="Fuentes al día"
          count={ok + "/" + Object.keys(providers).length}
          color={3}
          click={() => go("sources")}
        />
      </div>
      {(!!rows.length || !!ticketCount) && (
        <section className="paper mt-4 divide-y overflow-hidden">
          <h2 className="flex items-center gap-2 p-4 text-base font-extrabold">
            <AlertCircle size={18} className="text-[var(--flame)]" />
            Necesita atención
          </h2>
          {rows.map(({ key, title, n }) => (
            <button
              key={title}
              className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-bold hover:bg-secondary"
              onClick={() => go(key)}
            >
              {title}
              <span className="sea ml-auto">{n}</span>
              <ChevronRight size={16} />
            </button>
          ))}
          {!!ticketCount && (
            <Link
              href="/tickets/revision"
              className="flex items-center gap-2 px-4 py-3 text-sm font-bold hover:bg-secondary"
            >
              Tickets y consultas pendientes
              <span className="sea ml-auto">{ticketCount}</span>
              <ChevronRight size={16} />
            </Link>
          )}
        </section>
      )}
      <div className="mt-4">
        <GoogleLinks />
      </div>
      {stats && (
        <div className="mt-4">
          <TodayActivity stats={stats} more={m} />
        </div>
      )}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <section className="paper grid content-start gap-3 p-5">
          <h2 className="text-lg font-extrabold">Bandeja editorial</h2>
          {!pending.length ? (
            <p className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="sea shrink-0" size={17} />
              Todo al día. No hay solicitudes pendientes.
            </p>
          ) : (
            pending
              .slice(-3)
              .reverse()
              .map((r) => (
                <button
                  className="flex items-center gap-2 border-t pt-2 text-left text-sm font-bold"
                  key={r.id}
                  onClick={() => go(r.kind)}
                >
                  <span className="min-w-0 truncate">
                    {r.details.fields?.name ||
                      r.details.name ||
                      r.details.title ||
                      r.target}
                  </span>
                  <ArrowRight className="ml-auto shrink-0" size={16} />
                </button>
              ))
          )}
          <button
            className="link-more justify-self-start text-sm"
            onClick={() => go("audit")}
          >
            Ver historial <ArrowRight size={15} />
          </button>
        </section>
        <section className="paper grid content-start gap-3 p-5">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Clapperboard className="sea" size={18} />
            Cine de hoy
          </h2>
          <p className="text-sm">
            {cinema
              ? cinema.sources.reduce((n, s) => n + s.upcoming, 0) +
                " funciones próximas · " +
                cinema.sources.filter((s) => s.sessions > 0).length +
                " cines con horarios"
              : "Sin datos de cine en esta actualización."}
          </p>
          <button
            className="link-more justify-self-start text-sm"
            onClick={() => go("sources")}
          >
            Revisar cobertura <ArrowRight size={15} />
          </button>
        </section>
      </div>
    </div>
  );
}
export function MetricsView({ stats }: { stats?: Metrics }) {
  if (!stats) return <GoogleLinks />;
  return (
    <>
      <div className="mb-4">
        <GoogleLinks />
      </div>
      <TodayActivity stats={stats} />
      <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">
        {[
          [stats.saved, "Guardados en 7 días"],
          [stats.lists, "Listas en 30 días"],
          [stats.subscriptions, "Suscripciones a avisos"],
        ].map(([n, t]) => (
          <div key={t} className="paper p-3 sm:p-4">
            <strong className="text-2xl">{n}</strong>
            <p className="mt-1 text-xs font-semibold text-muted-foreground sm:text-sm">
              {t}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}

export const decisions: Record<string, string> = {
  approve: "Aprobar",
  reject: "Devolver",
  hide: "Ocultar ficha",
  restore: "Restaurar ficha",
  pin: "Guardar ubicación",
  unpin: "Quitar corrección",
  close: "Retirar",
  football: "Sincronizar LigaPro",
};
export type Decision = {
  action: string;
  id: string;
  details?: object;
  subject: string;
  label: string;
};
export function DecisionDialog({
  decision,
  close,
  submit,
}: {
  decision: Decision;
  close: () => void;
  submit: (reason: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const valid = text.trim().length >= 3 && !/[<>\x00-\x1f]/.test(text);
  return (
    <dialog
      className="m-auto w-[min(92%,440px)] rounded-3xl border bg-card p-6 text-foreground shadow-xl backdrop:bg-black/45"
      ref={ref}
      onCancel={close}
      aria-labelledby="decision-title"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) submit(text.trim());
        }}
        className="grid min-w-0 gap-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="decision-title" className="text-2xl font-extrabold">
            {decision.label}
          </h2>
          <button type="button" aria-label="Cerrar" onClick={close}>
            <X size={22} />
          </button>
        </div>
        <p className="break-words text-sm">{decision.subject}</p>
        <label className="text-sm font-bold">
          Motivo de la decisión
          <input
            className="field-input mt-2 font-normal"
            required
            minLength={3}
            maxLength={220}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <p className="text-xs text-muted-foreground">
          Escribe de 3 a 220 caracteres. El motivo quedará registrado en el
          historial.
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="chip" onClick={close}>
            Cancelar
          </button>
          <button className="pill disabled:opacity-50" disabled={!valid}>
            {decision.label}
          </button>
        </div>
      </form>
    </dialog>
  );
}
