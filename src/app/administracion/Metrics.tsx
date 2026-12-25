import { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ChartNoAxesColumn,
  Download,
  Eye,
  MousePointerClick,
  Search,
  CircleDollarSign,
  type LucideIcon,
} from "lucide-react";
import {
  actions,
  sections,
  byDay,
  dayOffset,
  summarize,
  summarizeCampaigns,
  type Metrics,
} from "@/lib/city/metrics";
import { utmKeys } from "@/lib/city/campaign";
const format = new Intl.NumberFormat("es-EC", { maximumFractionDigits: 1 });
const number = (n: number) => format.format(n);
const short = new Intl.DateTimeFormat("es-EC", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const date = (s: string) => short.format(new Date(s + "T00:00:00Z"));
const reports = [
  {
    label: "Google Analytics",
    href: "https://analytics.google.com/analytics/web/#/a399139167p543162108/reports/intelligenthome",
    icon: ChartNoAxesColumn,
  },
  {
    label: "Search Console",
    href: "https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Aguayaquil.app&num_of_days=28",
    icon: Search,
  },
  {
    label: "Google AdSense",
    href: "https://adsense.google.com/adsense/new/pub-9957192797804577/home",
    icon: CircleDollarSign,
  },
];

export function GoogleLinks() {
  return (
    <nav
      aria-label="Informes de Google"
      className="paper grid divide-y overflow-hidden sm:grid-cols-3 sm:divide-x sm:divide-y-0"
    >
      {reports.map(({ label, href, icon: Icon }) => (
        <a
          key={href}
          className="group flex items-center gap-2 px-4 py-3.5 text-sm font-bold hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-offset-[-3px]"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon size={18} className="sea shrink-0" aria-hidden="true" />
          {label}
          <ArrowUpRight
            size={16}
            className="ml-auto shrink-0 text-muted-foreground group-hover:text-[var(--sea)]"
            aria-hidden="true"
          />
          <span className="sr-only"> (abre en otra pestaña)</span>
        </a>
      ))}
    </nav>
  );
}

function Figures({
  title,
  count,
  Icon,
}: {
  title: string;
  count: number;
  Icon: LucideIcon;
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
        <Icon className="shrink-0" size={15} />
        {title}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <strong className="text-3xl font-extrabold tracking-tight tabular-nums">
          {number(count)}
        </strong>
      </div>
    </div>
  );
}

type Pair = [string, number];
function Ranking({ rows, title }: { rows: Pair[]; title: string }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <section className="min-w-0">
      <h3 className="mb-3 text-base font-extrabold">{title}</h3>
      {rows.length ? (
        <ol className="grid gap-3">
          {rows.map(([name, n]) => (
            <li key={name} className="min-w-0 text-sm">
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <span>{name}</span>
                <b className="tabular-nums">{number(n)}</b>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-[var(--sea)]"
                  style={{ width: (100 * n) / max + "%" }}
                />
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">
          Aún no hay registros en este período.
        </p>
      )}
    </section>
  );
}

function ActivityDays({ stats, period }: { stats: Metrics; period: number }) {
  const rows = byDay(stats, period);
  const max = Math.max(...rows.map((d) => d.total), 1);
  return (
    <details className="mt-4 text-sm" open={rows.length <= 7}>
      <summary className="sea cursor-pointer font-bold">
        Actividad por día
      </summary>
      <table className="mt-2 w-full text-right text-xs tabular-nums sm:text-sm">
        <thead>
          <tr>
            <th className="py-1 text-left">Fecha</th>
            <th>Vistas</th>
            <th>Clics a boleterías</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ day, total, outbound }) => (
            <tr className="border-t" key={day}>
              <td className="py-2 text-left">{date(day)}</td>
              <td className="w-2/5">
                <div className="flex items-center justify-end gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                    <span
                      className="block h-full rounded-full bg-[var(--sea)]"
                      style={{ width: (total / max) * 100 + "%" }}
                    />
                  </span>
                  <b className="min-w-8">{number(total)}</b>
                </div>
              </td>
              <td>{number(outbound)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
function downloadCsv(rows: (string | number)[][], file: string) {
  const csv = rows.map((row) => row.join(";")).join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = file + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const indicators = [
  ["visits", "Visitas"],
  ["views", "Vistas"],
  ["event_views", "Fichas vistas"],
  ["saves", "Guardados"],
  ["ticket_clicks", "Boleterías"],
] as const;

function Campaigns({
  stats,
  start,
  period,
}: {
  stats: Metrics;
  start: string;
  period: number;
}) {
  const [filter, setFilter] = useState("");
  const days = stats.campaigns.filter(
    (row) => row.day >= start && row.day <= stats.today,
  );
  const sources = [...new Set(days.map((row) => row.utm_source))].sort();
  const source = sources.includes(filter) ? filter : "";
  const rows = source ? days.filter((row) => row.utm_source === source) : days;
  const { totals, ranked } = summarizeCampaigns(rows);
  function download() {
    downloadCsv(
      [
        ["Fecha", ...utmKeys, ...indicators.map(([, label]) => label)],
        ...rows.map((row) => [
          row.day,
          ...utmKeys.map((k) => row[k]),
          ...indicators.map(([k]) => row[k]),
        ]),
      ],
      "guayaquil-utm-" + stats.today + "-" + period + "d",
    );
  }
  return (
    <section className="mt-5 border-t pt-4" aria-labelledby="campaigns-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="campaigns-title" className="text-lg font-extrabold">
          Campañas UTM
        </h3>
        {!!days.length && (
          <div className="flex max-w-full flex-wrap items-center gap-2">
            {sources.length > 1 && (
              <select
                className="field-input !min-h-10 !w-auto max-w-full !text-sm font-semibold"
                aria-label="Fuente de la campaña"
                value={source}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="">Todas las fuentes</option>
                {sources.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            )}
            <button onClick={download} className="chip !px-3 !py-2 !text-xs">
              <Download size={15} /> CSV de campañas
            </button>
          </div>
        )}
      </div>
      {ranked.length ? (
        <>
          <dl className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-secondary p-3 sm:grid-cols-5 sm:p-4">
            {indicators.map(([k, label]) => (
              <div key={k}>
                <dt className="text-xs font-semibold text-muted-foreground">
                  {label}
                </dt>
                <dd className="text-xl font-extrabold tabular-nums">
                  {number(totals[k])}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-2 max-h-[28rem] overflow-auto">
            <table className="w-full text-left text-sm tabular-nums max-sm:block sm:text-right">
              <caption className="sr-only">
                Rendimiento por fuente, medio, campaña y contenido
              </caption>
              <thead className="top-0 bg-background text-xs text-muted-foreground max-sm:sr-only sm:sticky">
                <tr>
                  <th className="py-3 text-left" scope="col">
                    Fuente y campaña
                  </th>
                  {indicators.map(([k, label]) => (
                    <th key={k} className="py-3 pl-3" scope="col">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="max-sm:block">
                {ranked.map(([key, row]) => (
                  <tr
                    key={key}
                    className="border-t max-sm:grid max-sm:grid-cols-3 max-sm:gap-x-3 max-sm:gap-y-2 max-sm:px-3 max-sm:pb-3"
                  >
                    <th
                      scope="row"
                      className="col-span-full pt-3 text-left font-normal [overflow-wrap:anywhere] sm:min-w-40 sm:pb-3"
                    >
                      <strong>{row.utm_source}</strong>
                      {row.utm_medium && (
                        <span className="text-xs text-muted-foreground">
                          {" "}
                          / {row.utm_medium}
                        </span>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                        {row.utm_campaign}
                        {row.utm_content && (
                          <span className="sea max-w-full rounded-md bg-secondary px-2 py-0.5 font-bold">
                            {row.utm_content}
                          </span>
                        )}
                      </div>
                      {row.utm_term && (
                        <span className="text-xs text-muted-foreground">
                          Término · {row.utm_term}
                        </span>
                      )}
                    </th>
                    {indicators.map(([k, label]) => (
                      <td key={k} className="max-sm:font-semibold sm:pl-3">
                        <span
                          aria-hidden
                          className="block text-xs text-muted-foreground sm:hidden"
                        >
                          {label}
                        </span>
                        {number(row[k])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Contamos una visita por campaña y pestaña. Las recargas suman
            vistas. La visita termina al cambiar de campaña o tras 30 minutos
            sin actividad. Boleterías incluye clics de eventos y cine.
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          Aún no hay visitas con UTM en este período.
        </p>
      )}
      {start <= stats.campaignSince && (
        <p className="mt-2 text-xs text-muted-foreground">
          Medición de campañas desde el {date(stats.campaignSince)} de{" "}
          {stats.campaignSince.slice(0, 4)}.
        </p>
      )}
    </section>
  );
}

export function Activity({
  stats,
  more,
}: {
  stats: Metrics;
  more?: () => void;
}) {
  const [period, select] = useState(1);
  const { total, views, clicks, outbound } = summarize(
    stats.daily,
    stats.today,
    period,
  );
  const ranks = (
    counts: Record<string, number>,
    labels: Record<string, string>,
  ): Pair[] =>
    Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => [labels[k], v]);
  const start = dayOffset(stats.today, 1 - period);
  function download() {
    downloadCsv(
      [
        ["Fecha", "Sección", "Acción", "Cantidad"],
        ...stats.daily
          .filter((r) => r.day >= start)
          .map((r) => [
            r.day,
            sections[r.section],
            r.action === "view" ? "Vista" : actions[r.action],
            r.n,
          ]),
      ],
      "guayaquil-" + stats.today + "-" + period + "d",
    );
  }
  return (
    <section className="paper min-w-0 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <span className="size-2 rounded-full bg-emerald-500" />
          Actividad {more ? "de hoy" : "del sitio"}
        </h2>
        {more ? (
          <button className="link-more text-sm" onClick={more}>
            Ver métricas <ArrowRight size={15} />
          </button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {[1, 7, 28].map((n) => (
              <button
                key={n}
                aria-pressed={period === n}
                className="chip !px-3 !py-2 !text-xs"
                onClick={() => select(n)}
              >
                {n === 1 ? "Hoy" : n + " días"}
              </button>
            ))}
            <button
              onClick={download}
              className="chip !px-3 !py-2 !text-xs"
              disabled={!total && !Object.keys(clicks).length}
            >
              <Download size={15} />
              CSV
            </button>
          </div>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-x-2 gap-y-4 md:grid-cols-4">
        <Figures title="Vistas públicas" count={total} Icon={Eye} />
        <Figures title="Boleterías" count={outbound} Icon={MousePointerClick} />
        <Figures
          title="Planes buscados"
          count={clicks.today_request ?? 0}
          Icon={Search}
        />
        <Figures
          title="Promociones"
          count={clicks.promo_open ?? 0}
          Icon={ArrowUpRight}
        />
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        Contadores propios desde el {date(stats.since)} de{" "}
        {stats.since.slice(0, 4)}.{" "}
        {start < stats.since ? "Este período tiene cobertura parcial. " : ""}
        Boleterías y promociones cuentan clics. Las compras se completan fuera
        de Guayaquil.app.
      </p>
      {!more && <Campaigns stats={stats} start={start} period={period} />}
      {!more && period > 1 && (
        <ActivityDays key={period} stats={stats} period={period} />
      )}
      {!more && (
        <div className="mt-5 grid grid-cols-1 gap-7 border-t pt-4 md:grid-cols-2">
          <Ranking title="Vistas por sección" rows={ranks(views, sections)} />
          <Ranking
            title="Acciones de los visitantes"
            rows={ranks(clicks, actions)}
          />
        </div>
      )}
    </section>
  );
}
